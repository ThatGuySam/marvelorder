import { videoId } from "./video-id.js";
const pending = new Map();
export function storyboard(html, id) {
    const match = html.match(
        /"playerStoryboardSpecRenderer":\{"spec":("(?:[^"\\]|\\.)*")/
    );
    if (!match) return;
    const [base, ...levels] = JSON.parse(match[1]).split("|");
    const url = new URL(base);
    if (
        url.origin !== "https://i.ytimg.com" ||
        !url.pathname.startsWith("/sb/" + id + "/")
    )
        return;
    for (let i = levels.length - 1; i >= 0; i--) {
        const fields = levels[i].split("#");
        const [width, height, count, cols, rows, interval] = fields.map(Number);
        if (
            ![width, height, count, cols, rows, interval].every(
                Number.isSafeInteger
            ) ||
            width < 80 ||
            height < 45 ||
            cols < 2 ||
            rows < 2 ||
            cols * rows > 100 ||
            count < 6 ||
            interval < 1 ||
            fields[6] !== "M$M"
        )
            continue;
        const mid = Math.floor(count / 2),
            size = cols * rows,
            sheet = Math.floor(mid / size);
        const total = Math.min(size, count - sheet * size);
        if (total < 6) continue;
        url.pathname = url.pathname
            .replace("$L", String(i))
            .replace("$N", "M" + sheet);
        url.searchParams.set("sigh", fields[7]);
        return {
            url,
            frames: [
                cols,
                rows,
                Math.max(0, Math.min(total - 6, (mid % size) - 3)),
                6,
            ],
        };
    }
}
async function load(env, id, encode) {
    const key = "motion-v1:" + id;
    const cached = await env.CATALOG.getWithMetadata(key, "arrayBuffer");
    if (cached.value && cached.metadata?.type === "video/mp4") return cached;
    const asset = await env.ASSETS.fetch(
        new Request("https://local/clips/" + id + ".mp4")
    );
    if (
        asset.ok &&
        asset.headers.get("content-type")?.startsWith("video/mp4")
    ) {
        const value = await asset.arrayBuffer();
        if (
            value.byteLength > 256 &&
            value.byteLength < 2500000 &&
            new DataView(value).getUint32(4) === 0x66747970
        ) {
            const metadata = { type: "video/mp4" };
            await env.CATALOG.put(key, value, { metadata });
            return { value, metadata };
        }
    }
    if (cached.value) {
        if (cached.metadata?.frames && encode) {
            try {
                return await save(cached.value, cached.metadata.frames);
            } catch {
                return cached;
            }
        }
        return cached;
    }
    async function save(bytes, frames) {
        const value = encode ? encode(bytes, frames) : bytes;
        const metadata = encode
            ? { type: "image/webp" }
            : { type: "image/jpeg", frames };
        await env.CATALOG.put(key, value, { metadata });
        return { value, metadata };
    }
    if (await env.CATALOG.get("skip:" + id)) return;
    try {
        const page = await fetch("https://www.youtube.com/watch?v=" + id, {
            redirect: "manual",
            signal: AbortSignal.timeout(6500),
        });
        if (!page.ok) throw Error();
        const spec = storyboard(await page.text(), id);
        if (!spec) throw Error();
        const res = await fetch(spec.url, {
            redirect: "manual",
            signal: AbortSignal.timeout(5000),
        });
        if (
            !res.ok ||
            !res.headers.get("content-type")?.startsWith("image/jpeg")
        )
            throw Error();
        const value = await res.arrayBuffer();
        if (
            value.byteLength < 2000 ||
            value.byteLength > 1500000 ||
            new DataView(value).getUint16(0) !== 65496
        )
            throw Error();
        return await save(value, spec.frames);
    } catch {
        await env.CATALOG.put("skip:" + id, "1", { expirationTtl: 86400 });
    }
}
export async function motion(url, env, encode) {
    const id = videoId(url.searchParams.get("url"));
    const missing = () =>
        new Response(null, {
            status: 404,
            headers: { "Cache-Control": "public,max-age=600" },
        });
    if (!id) return missing();
    const rows = await (
        await env.ASSETS.fetch(new Request("https://local/data.json"))
    ).json();
    if (!rows.some((r) => r.trailer?.id === id)) return missing();
    if (!pending.has(id))
        pending.set(
            id,
            load(env, id, encode).finally(() => pending.delete(id))
        );
    const result = await pending.get(id);
    if (!result) return missing();
    const { value, metadata } = result;
    const headers = {
        "Content-Type": metadata.type,
        "Cache-Control": "public,max-age=31536000,immutable",
        "X-Content-Type-Options": "nosniff",
    };
    if (metadata.type === "image/webp")
        headers["Cache-Control"] = "public,max-age=86400";
    if (metadata.frames) {
        headers["X-Frames"] = metadata.frames.join(",");
        headers["Cache-Control"] = "public,max-age=86400";
    }
    return new Response(value.slice(0), { headers });
}
