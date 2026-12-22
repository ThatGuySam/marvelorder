import { handleCalendar } from "./calendar.js";
import { account } from './account/index.js';
import { handleCorrections } from './corrections.js';
import routes from "./routes.json" with { type: "json" };
const pages = new Map(routes.map((route, i) => [route, "/pages/" + i + ".html"]));
const prefix = "/timeline";
const missing = () => new Response("Not found", { status: 404 });

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = url.pathname;
        if (path !== prefix && !path.startsWith(prefix + "/")) return missing();
        if (path === "/timeline/api/calendar" || path.startsWith("/timeline/api/calendar/")) return handleCalendar(request, env);
        if (path.startsWith('/timeline/api/auth/') || path === '/timeline/api/list') return account(request, env);
        if (path === '/timeline/api/corrections') return handleCorrections(request, env);
        if (!["GET", "HEAD"].includes(request.method))
            return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
        const local = path.slice(prefix.length);
        const redirect = route => Response.redirect(url.origin + prefix + route + url.search, 308);
        if (local === "/title/untitled-x-men-film-1293690/")
            return redirect("/title/x-men-1293690/");
        if (/^\/for\/(disc-two|techradar|a-bit-of-everything)$/.test(local)) return redirect(local + "/");
        if (pages.has(local + "/")) return redirect(local + "/");
        let response;
        if (local === "/sitemap.xml") {
            // The timeline's front page is listed as / by the site's own sitemap.
            const urls = routes.filter(path => path !== "/" && !path.startsWith("/title/"))
                .map(path => "<url><loc>https://marvelorder.com/timeline" + path + "</loc></url>");
            return new Response(request.method === "HEAD" ? null :
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join("") + "</urlset>",
                {headers: {"Content-Type":"application/xml; charset=utf-8"}});
        }
        if (local === "/motion") {
            const video = url.searchParams.get("url");
            if (!/^https:\/\/youtu\.be\/[\w-]{11}$/.test(video)) return missing();
            const media = new URL("https://media.invalid/motion");
            media.searchParams.set("url", video);
            response = await env.MEDIA.fetch(media.href);
        } else {
            const page = pages.get(/^\/for\/(disc-two|techradar|a-bit-of-everything)\/$/.test(local) ? "/" : local);
            if (!page && !/^\/(?:_astro\/|logos\/)?[\w.-]+\.(?:css|js|webp|png|ttf|json|txt)$/.test(local))
                return missing();
            const file = page || (local === "/data.json" ? "/catalog.json" : local);
            response = await env.ASSETS.fetch("https://assets.invalid" + file);
        }
        if (response.status >= 300 && response.status < 400) return missing();
        const headers = new Headers(response.headers);
        if (!pages.has(local) || local.startsWith("/title/") || url.hostname !== "marvelorder.com")
            headers.set("X-Robots-Tag", "noindex");
        return new Response(request.method === "HEAD" ? null : response.body,
            { status: response.status, headers });
    }
};
