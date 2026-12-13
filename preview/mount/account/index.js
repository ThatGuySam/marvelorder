import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins/email-otp";

const origin = "https://marvelorder.com";
const basePath = "/timeline/api/auth";
const send = basePath + "/email-otp/send-verification-otp";
const verify = basePath + "/sign-in/email-otp";
const logout = basePath + "/sign-out";
const list = "/timeline/api/list";
const reply = (status, data = {}) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

function authFor(env) {
    return betterAuth({
        baseURL: origin,
        basePath,
        secret: env.BETTER_AUTH_SECRET,
        database: env.ACCOUNT_DB,
        advanced: {
            cookiePrefix: "mo-list",
            defaultCookieAttributes: { path: "/timeline/api", sameSite: "strict", httpOnly: true, secure: true },
            ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
        },
        rateLimit: { enabled: true, storage: "database", window: 60, max: 8 },
        plugins: [emailOTP({
            storeOTP: "hashed",
            expiresIn: 300,
            allowedAttempts: 3,
            async sendVerificationOTP({ email, otp, type }) {
                if (type !== "sign-in") throw new Error("Unsupported request");
                const result = await fetch("https://api.resend.com/emails", {
                    method: "POST",
                    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
                    body: JSON.stringify({
                        from: env.ACCOUNT_FROM, to: [email], subject: "Sign in to MarvelOrder",
                        text: "Your MarvelOrder code is " + otp + ". It expires in five minutes. If you didn't request it, ignore this email."
                    }),
                });
                if (!result.ok) throw new Error("Unable to send code");
            },
        })],
    });
}

const valid = keys => Array.isArray(keys) && keys.length <= 600 &&
    new Set(keys).size === keys.length &&
    keys.every(key => typeof key === "string" && /^[a-zA-Z0-9_:/.-]{1,128}$/.test(key));

export async function account(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (url.origin !== origin || ![list, send, verify, logout].includes(path)) return reply(404);
    if (!env.ACCOUNT_DB || !env.BETTER_AUTH_SECRET || !env.RESEND_API_KEY || !env.ACCOUNT_FROM)
        return path === list && request.method === "GET" ? reply(200, {disabled:true}) : reply(404);
    if (path === list && request.method === "GET" && !request.headers.get("cookie"))
        return reply(401);
    let data;
    if (path !== list || request.method !== "GET") {
        if (request.method !== (path === list ? "PUT" : "POST")) return reply(405);
        if (request.headers.get("origin") !== origin ||
            request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply(403);
        const limit = path === list ? 65536 : 1024;
        const length = Number(request.headers.get("content-length"));
        if (!length || length > limit) return reply(413);
        try { data = await request.clone().json(); } catch { return reply(400); }
        if (!data || typeof data !== "object" || Array.isArray(data)) return reply(400);
        if (path === send && data.type !== "sign-in") return reply(400);
        if (path === send || path === verify) {
            const allowed = path === send ? ["email","type"] : ["email","otp"];
            if (Object.keys(data).some(key => !allowed.includes(key))) return reply(400);
        }
    }
    try {
        const auth = authFor(env);
        if (path !== list) {
            const response = await auth.handler(request);
            const headers = new Headers(response.headers);
            headers.set("Cache-Control", "private, no-store");
            return new Response(response.body, { status: response.status, headers });
        }
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user.emailVerified) return reply(401);
        const user = session.user.id;
        const db = env.ACCOUNT_DB;
        if (request.method === "GET") {
            const row = await db.prepare("SELECT revision, snapshot FROM watchlist WHERE user_id = ?").bind(user).first();
            return reply(200, { user, email: session.user.email, revision: row?.revision ?? 0, ...(row ? JSON.parse(row.snapshot) : { list: [], seen: [] }) });
        }
        const { list: picks, seen, revision } = data;
        if (data.user !== user || !Number.isSafeInteger(revision) || revision < 0 ||
            !valid(picks) || !valid(seen)) return reply(400);
        const snapshot = JSON.stringify({ list: picks, seen });
        const result = revision === 0
            ? await db.prepare("INSERT OR IGNORE INTO watchlist (user_id, revision, snapshot) VALUES (?, 1, ?)").bind(user, snapshot).run()
            : await db.prepare("UPDATE watchlist SET revision = revision + 1, snapshot = ? WHERE user_id = ? AND revision = ?")
                .bind(snapshot, user, revision).run();
        return result.meta.changes ? reply(200, { revision: revision + 1 }) : reply(409);
    } catch {
        return reply(503);
    }
}
