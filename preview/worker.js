import * as photon from "@cf-wasm/photon/workerd";
import { animate } from "./webp.js";
import { motion } from "./motion.js";
import { applyArt, refreshArt, serveArt } from "./sync/art.js";
import { publishable, distinctArt } from "./policy.js";
import { catalog, refresh } from "./sync/index.js";
import { paths, page, sitemap } from "./document.js";

export async function releases(env) {
    const baseline = await (
        await env.ASSETS.fetch(new Request("https://local/data.json"))
    ).json();
    const updates = distinctArt(
        await applyArt(env, (await catalog(env, baseline)).filter(publishable))
    );
    return updates
        .map((r) => {
            if (!r.syncIdentity) return r;
            const phase = [
                "2008-04",
                "2013-04",
                "2016-04",
                "2021",
                "2023",
                "2025-07",
            ].filter((d) => r.date >= d).length;
            return { ...r, phase: !r.date ? 7 : r.date >= "2028" ? 8 : phase };
        })
        .sort((a, b) => (a.date || "z").localeCompare(b.date || "z"));
}

export default {
    async scheduled(event, env) {
        const [report, art] = await Promise.all([
            refresh(env, event.scheduledTime),
            refreshArt(env, event.scheduledTime).catch(() => ({
                retained: true,
            })),
        ]);
        console.log(JSON.stringify({ art }));
        console.log(JSON.stringify(report));
        if (!report.ok) throw new Error("Refresh retained last good catalog");
    },
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = url.pathname;
        if (!["GET", "HEAD"].includes(request.method))
            return new Response(null, { status: 405 });
        if (path === "/motion")
            return motion(url, env, (src, frames) =>
                animate(photon, src, frames)
            );
        if (path.startsWith("/auto/")) return serveArt(env, path);
        if (path === "/title/untitled-x-men-film-1293690/")
            return Response.redirect(url.origin + "/title/x-men-1293690/", 301);
        if (
            path !== "/catalog.json" &&
            path !== "/sitemap.xml" &&
            path.includes(".")
        )
            return env.ASSETS.fetch(request);
        if (path.startsWith("/guides/")) {
            const asset = await env.ASSETS.fetch(request);
            const response = new Response(asset.body, asset);
            response.headers.set("X-Robots-Tag", "noindex");
            return response;
        }
        const rows = await releases(env);
        const headers = { "Cache-Control": "public, max-age=60" };
        if (url.hostname.endsWith(".workers.dev"))
            headers["X-Robots-Tag"] = "noindex";
        if (path === "/catalog.json") return Response.json(rows, { headers });
        const origin = "https://marvelorder.com";
        if (path === "/sitemap.xml")
            return new Response(sitemap(rows, origin), {
                headers: { ...headers, "Content-Type": "application/xml" },
            });
        const route = path.replace(/\/?$/, "/");
        if (!paths(rows).includes(route))
            return new Response("Release not found", { status: 404 });
        if (path !== route)
            return Response.redirect(url.origin + route + url.search, 308);
        // Keep new discoveries and changed dates available without a rebuild.
        const lists = await env.ASSETS.fetch(new Request(url.origin + "/lists.json"));
        const doc = page(rows, route, await lists.json());
        const shell = await env.ASSETS.fetch(new Request(url.origin + "/"));
        const response = new HTMLRewriter()
            .on("title", {
                element(e) {
                    e.setInnerContent(doc.title);
                },
            })
            .on("meta[name=description]", {
                element(e) {
                    e.setAttribute("content", doc.description);
                },
            })
            .on("link[rel=canonical]", {
                element(e) {
                    e.setAttribute("href", origin + route);
                },
            })
            .on('link[rel=icon], meta[property^="og:"], meta[name^="twitter:"], script[type="application/ld+json"], #list', {
                element(e) {
                    if (route !== "/") e.remove();
                },
            })
            .on("#directory", {
                element(e) {
                    e.setInnerContent(doc.content, { html: true });
                },
            })
            .transform(shell);
        return new Response(request.method === "HEAD" ? null : response.body, {
            headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
        });
    },
};
