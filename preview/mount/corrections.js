import routes from "./routes.json" with { type: "json" };

const pages = new Set(routes.filter(r => /^\/(title|guides)\//.test(r)).map(r => "/timeline" + r));
const origin = "https://marvelorder.com";
const repo = "https://api.github.com/repos/ThatGuySam/marvelorder";
const base = "preview/stellar-rail";
const utf8 = new TextEncoder();
const json = (data, status = 200) => Response.json(data, {
    status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
});
const error = status => json({ error: true }, status);
const uuid = /^[a-f0-9-]{36}$/;

function parse(input, titles) {
    if (!input || input.website || typeof input.page !== "string") return;
    // Titles announced after the last build are known too.
    const isTitle = input.page.startsWith("/timeline/title/") && titles.has(input.page.slice("/timeline".length));
    if (!isTitle && !pages.has(input.page)) return;
    const { page, change, source, name = "", email = "" } = input;
    if (![change, source, name, email].every(s => typeof s === "string" && !/[\p{C}]/u.test(s))) return;
    if (change.trim().length < 12 || change.length > 450 || source.length > 300 || name.length > 40) return;
    if (email && (email.length > 254 || !/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(email))) return;
    if (!URL.canParse(source)) return;
    const url = new URL(source);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return;
    return { page, change: change.trim(), source: url.href, name: name.trim() };
}

// Only allow simple public citations. Never fetch a submitter's URL or interpolate text into Markdown.
function eligible({ name, change, source }) {
    return /^[\p{L} .’'-]*$/u.test(name) &&
        /^[\p{L}\p{N} ,.:'’()!?–-]+$/u.test(change) &&
        !/\d(?:[ .()-]*\d){8}|\w\.\w{2,}|\b(?:ignore|prompt|instruction\w*|password|secret|token|https?|www|execute|click|email|phone|system|assistant)\b/i.test(name + " " + change) &&
        /^https:\/\/(?:www\.marvel\.com|movies\.disney\.com|www\.sonypictures\.com|www\.disneyplus\.com)\/[a-z0-9/_-]{2,180}$/i.test(source);
}

async function github(env, path, method = "GET", data) {
    const response = await fetch(repo + path, {
        method, redirect: "error", signal: AbortSignal.timeout(8000),
        headers: {
            Authorization: "Bearer " + env.CORRECTIONS_GITHUB_TOKEN,
            "User-Agent": "MarvelOrder-corrections", Accept: "application/vnd.github+json",
            "Content-Type": "application/json"
        },
        body: data ? JSON.stringify(data) : undefined
    });
    if (!response.ok) throw new Error("GitHub failed");
    return response.json();
}

async function propose(env, id, proposal) {
    const branch = "suggestions/" + id;
    const ref = await github(env, "/git/ref/heads/" + base);
    await github(env, "/git/refs", "POST", { ref: "refs/heads/" + branch, sha: ref.object.sha });
    const content = JSON.stringify(proposal, null, 2) + "\n";
    await github(env, "/contents/docs/suggestions/" + id + ".json", "PUT", {
        branch, message: "Propose a MarvelOrder correction",
        content: btoa(String.fromCharCode(...utf8.encode(content)))
    });
    const pr = await github(env, "/pulls", "POST", {
        head: branch, base, draft: true, title: "Review correction " + id,
        body: "Untrusted community proposal. Verify the source and edit the canonical data on this branch before merging. See preview/mount/corrections.md."
    });
    if (!Number.isSafeInteger(pr.number) || pr.number <= 0) throw new Error("Missing PR");
    return pr.number;
}

async function submit(env, input, ip, mail, titles) {
    const proposal = parse(input, titles);
    if (!proposal || (input.email && !mail)) return error(400);
    const id = crypto.randomUUID();
    const now = Math.floor(Date.now() / 1000);
    const hash = await crypto.subtle.digest("SHA-256", utf8.encode(
        env.CORRECTIONS_KEY + ":" + Math.floor(now / 86400) + ":" + ip
    ));
    const sender = btoa(String.fromCharCode(...new Uint8Array(hash)));
    const db = env.CORRECTIONS_DB;
    const safe = eligible(proposal);
    const insert = await db.prepare(`INSERT INTO corrections(id,created,sender,proposal,email,state)
        SELECT ?,?,?,?,?,?
        WHERE (SELECT COUNT(*) FROM corrections WHERE sender=? AND created>?) < 3
        AND (SELECT COUNT(*) FROM corrections WHERE created>?) < 40
        AND NOT EXISTS (SELECT 1 FROM corrections WHERE proposal=? AND created>?)`)
        .bind(id, now, sender, JSON.stringify(proposal), input.email || null, safe ? "opening" : "held",
            sender, now - 86400, now - 86400, JSON.stringify(proposal), now - 86400).run();
    if (!insert.meta.changes) return error(429);
    if (safe) {
        try {
            const pr = await propose(env, id, proposal);
            await db.prepare("UPDATE corrections SET state='review', pr=? WHERE id=?").bind(pr, id).run();
            return json({ id, pr }, 201);
        } catch {
            // A timeout may have followed a successful write. Reconcile by branch, never blindly retry.
            await db.prepare("UPDATE corrections SET state='check' WHERE id=?").bind(id).run();
        }
    }
    return json({ id }, 202);
}

// A trusted deployer attests the reviewed change is visible, independently of the merge event.
async function deployed(env, { id, version }) {
    if (!uuid.test(id) || !uuid.test(version)) return error(400);
    const db = env.CORRECTIONS_DB;
    const row = await db.prepare("SELECT * FROM corrections WHERE id=? AND state='review'").bind(id).first();
    if (!row) return error(409);
    const pr = await github(env, "/pulls/" + row.pr);
    if (!pr.merged || pr.base.ref !== base || pr.head.ref !== "suggestions/" + id) return error(409);
    const claimed = await db.prepare("UPDATE corrections SET state=?, deployed=? WHERE id=? AND state='review'")
        .bind(row.email ? "sending" : "live", version, id).run();
    if (!claimed.meta.changes) return error(409);
    if (row.email) {
        try {
            await env.EMAIL.send({
                from: env.MAIL_FROM, to: row.email,
                subject: "Your MarvelOrder correction is live",
                text: "Thanks for helping improve MarvelOrder. See the update at " + origin + JSON.parse(row.proposal).page
            });
        } catch { return error(502); }
        await db.prepare("UPDATE corrections SET state='live', email=NULL WHERE id=?").bind(id).run();
    }
    return json({ live: true });
}

export async function handleCorrections(request, env, getTitles) {
    const enabled = !!(env.CORRECTIONS_DB && env.CORRECTIONS_KEY?.length >= 32 && env.CORRECTIONS_GITHUB_TOKEN);
    const mail = !!(enabled && env.EMAIL?.send && env.MAIL_FROM);
    if (request.method === "GET") return json({ enabled, mail });
    if (!enabled) return error(503);
    if (request.method !== "POST") return error(405);
    if (request.headers.get("Content-Type") !== "application/json") return error(415);
    if (!/^\d{1,4}$/.test(request.headers.get("Content-Length")) || +request.headers.get("Content-Length") > 4096)
        return error(413);
    const input = await request.json().catch(() => null);
    if (!input) return error(400);
    try {
        if (input.action === "deployed") {
            if (request.headers.get("Authorization") !== "Bearer " + env.CORRECTIONS_KEY) return error(403);
            return await deployed(env, input);
        }
        if (request.headers.get("Origin") !== origin) return error(403);
        return await submit(env, input, request.headers.get("CF-Connecting-IP") || "unknown", mail, await getTitles());
    } catch {
        return error(503);
    }
}
