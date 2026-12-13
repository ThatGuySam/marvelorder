import { calendar } from "../site/ics.js";

const origin = "https://marvelorder.com";
const base = "/timeline/api/calendar";
const headers = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
};
const reply = (status, data = { ok: false }) => Response.json(data, { status, headers });
const utf8 = new TextEncoder();
const encode = bytes => btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const issue = () => encode(crypto.getRandomValues(new Uint8Array(32)));
const digest = async value => encode(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(value))));

async function allowed(db, ip, method) {
    const salt = await db.prepare("SELECT value FROM calendar_salt WHERE id = 1").first();
    const window = Math.floor(Date.now() / 3600000);
    const sender = await digest([salt.value, window, method, ip].join("|"));
    const max = { POST: 8, PUT: 120, DELETE: 120, GET: 1200 }[method];
    const count = await db.prepare(`INSERT INTO calendar_throttle (window, sender, hits) VALUES (?, ?, 1)
        ON CONFLICT (window, sender) DO UPDATE SET hits = hits + 1 WHERE hits < ? RETURNING hits`)
        .bind(window, sender, max).first();
    if (count?.hits === 1) await db.prepare("DELETE FROM calendar_throttle WHERE window < ?").bind(window).run();
    return !!count;
}

async function parse(request, assets) {
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return;
    const length = Number(request.headers.get("content-length"));
    if (!length || length > 65536) return;
    const body = await request.json().catch(() => null);
    if (!Array.isArray(body?.events) || Object.keys(body).length !== 1 ||
        !body.events.length || body.events.length > 300) return;
    const catalog = await assets.fetch("https://assets.invalid/catalog.json");
    if (!catalog.ok) throw new Error("Catalog unavailable");
    const names = new Map((await catalog.json()).filter(r => !r.archived)
        .map(r => [r.slug, [r.title, r.season].filter(Boolean).join(" · ")]));
    const events = [];
    for (const event of body.events) {
        if (!event || Object.keys(event).length !== 2 || !names.has(event.slug) ||
            typeof event.start !== "string" || !/^[1-9]\d{3}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(event.start) ||
            !Number.isFinite(Date.parse(event.start)) || new Date(event.start).toISOString() !== event.start ||
            event.start.startsWith("9999-")) return;
        events.push({ slug: event.slug, start: event.start, title: names.get(event.slug) });
        names.delete(event.slug);
    }
    return JSON.stringify(events);
}

export async function handleCalendar(request, env) {
    const url = new URL(request.url);
    const db = env.ACCOUNT_DB;
    const method = request.method;
    if (url.origin !== origin || url.search) return reply(404);
    if (url.pathname === base && method === "GET") return reply(200, { enabled: !!db });
    const feed = /^\/timeline\/api\/calendar\/([\w-]{43})\.ics$/.exec(url.pathname);
    if (!db || (!feed && url.pathname !== base)) return reply(404);
    if (feed ? !["GET","HEAD"].includes(method) : !["POST","PUT","DELETE"].includes(method)) return reply(405);
    if (!feed && request.headers.get("origin") !== origin) return reply(403);
    const ip = request.headers.get("cf-connecting-ip");
    if (!ip) return reply(403);
    const edit = /^Bearer ([\w-]{43})$/.exec(request.headers.get("authorization") || "");
    if (!feed && method !== "POST" && !edit) return reply(401);
    try {
        if (!await allowed(db, ip, feed ? "GET" : method)) return reply(429);
        if (feed) {
            const row = await db.prepare("SELECT id, revision, modified, events FROM calendar_feeds WHERE read_digest = ?")
                .bind(await digest(feed[1])).first();
            if (!row) return reply(404);
            return new Response(method === "HEAD" ? null : calendar(row), {
                headers: { ...headers, "Content-Type": "text/calendar; charset=utf-8" },
            });
        }
        if (method === "DELETE") {
            const result = await db.prepare("DELETE FROM calendar_feeds WHERE edit_digest = ?")
                .bind(await digest(edit[1])).run();
            return result.meta.changes ? reply(200, { ok:true }) : reply(404);
        }
        const events = await parse(request, env.ASSETS);
        if (!events) return reply(400);
        if (method === "PUT") {
            const result = await db.prepare(`UPDATE calendar_feeds SET events = ?, revision = revision + 1,
                modified = ? WHERE edit_digest = ?`).bind(events, Date.now(), await digest(edit[1])).run();
            return result.meta.changes ? reply(200, { ok:true }) : reply(404);
        }
        const readToken = issue(), editToken = issue();
        await db.prepare(`INSERT INTO calendar_feeds (id, read_digest, edit_digest, events, modified)
            VALUES (?, ?, ?, ?, ?)`).bind(crypto.randomUUID(), await digest(readToken), await digest(editToken), events, Date.now()).run();
        return reply(201, { readToken, editToken });
    } catch {
        return reply(503);
    }
}
