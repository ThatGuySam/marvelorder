import { logoFrom } from "../media.js";
const KEY = "art-v1";
const pattern = /^[a-zA-Z0-9]{15,48}$/;
const day = 86400000;
export async function applyArt(env, rows) {
    const state = await env.CATALOG.get(KEY, "json").catch(() => null);
    return rows.map((r) => {
        const art = state?.live?.[r.tmdb];
        if (
            !art ||
            !pattern.test(art.key) ||
            art.base !== (r.logo || "") ||
            art.key === r.artKey
        )
            return r;
        return {
            ...r,
            logo: "/auto/" + art.key + ".png",
            box: undefined,
            tile: undefined,
        };
    });
}
export async function serveArt(env, path) {
    const key = path.match(/^\/auto\/([a-zA-Z0-9]{15,48})\.png$/)?.[1];
    const bytes = key && (await env.CATALOG.get("png:" + key, "arrayBuffer"));
    return bytes
        ? new Response(bytes, {
              headers: {
                  "Content-Type": "image/png",
                  "Cache-Control": "public,max-age=86400",
                  "X-Content-Type-Options": "nosniff",
              },
          })
        : new Response(null, { status: 404 });
}
// Two daily checks per batch. Existing reviewed artwork is protected unless
// the provider identifies a locked or primary replacement.
export async function refreshArt(env, now) {
    const rows = await (
        await env.ASSETS.fetch("https://local/data.json")
    ).json();
    const state = (await env.CATALOG.get(KEY, "json")) || {
        live: {},
        pending: {},
        cursor: 0,
    };
    const unique = [
        ...new Map(
            rows
                .filter((r) => /^(movie|tv)\/\d+$/.test(r.tmdb))
                .sort(
                    (a, b) =>
                        Number(!!a.logo) - Number(!!b.logo) ||
                        b.date.localeCompare(a.date)
                )
                .map((r) => [r.tmdb, r])
        ).values(),
    ];
    const batch = unique.slice(state.cursor, state.cursor + 6);
    let promoted = 0,
        checked = 0;
    for (const r of batch) {
        try {
            const res = await fetch(
                "https://www.themoviedb.org/" + r.tmdb + "/images/logos",
                { signal: AbortSignal.timeout(6000) }
            );
            if ([403, 429].includes(res.status)) break;
            if (!res.ok) continue;
            checked++;
            const choice = logoFrom(await res.text());
            const current = state.live[r.tmdb];
            if (
                !choice ||
                choice.key === r.artKey ||
                choice.key === current?.key ||
                choice.score <
                    (current?.score ?? r.artScore ?? (r.logo ? 2 : 0))
            )
                continue;
            if (
                rows.some(
                    (other) =>
                        other.tmdb !== r.tmdb &&
                        (other.artKey === choice.key ||
                            state.live[other.tmdb]?.key === choice.key)
                )
            )
                continue;
            const prev = state.pending[r.tmdb];
            if (prev?.key !== choice.key || now - prev.at > 3 * day) {
                state.pending[r.tmdb] = { key: choice.key, at: now };
                continue;
            }
            if (now - prev.at < day) continue;
            const img = await fetch(
                "https://image.tmdb.org/t/p/w500/" + choice.key + ".png",
                { signal: AbortSignal.timeout(6000), redirect: "manual" }
            );
            if (
                !img.ok ||
                !img.headers.get("content-type")?.startsWith("image/png")
            )
                continue;
            const bytes = new Uint8Array(await img.arrayBuffer());
            if (
                bytes.length > 1800000 ||
                bytes.length < 512 ||
                new DataView(bytes.buffer).getUint32(0) !== 0x89504e47 ||
                bytes[25] !== 6
            )
                continue;
            await env.CATALOG.put("png:" + choice.key, bytes);
            state.live[r.tmdb] = { ...choice, base: r.logo || "" };
            promoted++;
        } catch {
            continue;
        }
    }
    if (state.second) {
        state.cursor = state.cursor + 6 >= unique.length ? 0 : state.cursor + 6;
        state.pending = {};
    }
    state.second = !state.second;
    state.audit = { checked, promoted, now };
    await env.CATALOG.put(KEY, JSON.stringify(state));
    return state.audit;
}
