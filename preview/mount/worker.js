import { handleCalendar } from "./calendar.js";
import { account } from './account/index.js';
import { loadCatalog } from "./catalog.js";
import { handleCorrections } from './corrections.js';
import { isTitlePage, listPages, render } from "./render.js";
import routes from "./routes.json" with { type: "json" };
const pages = new Map(routes.map((route, i) => [route, "/pages/" + i + ".html"]));
const prefix = "/timeline";
const creatorPage = /^\/for\/(disc-two|techradar|a-bit-of-everything)\/$/;
const feeds = ["/data.json", "/catalog.json", "/releases.json"];
const missing = () => new Response("Not found", { status: 404 });
const asset = (env, file) => env.ASSETS.fetch("https://assets.invalid" + file);

// Titles announced after the last build have no page of their own yet. They borrow another
// title's page, which differs only in the parts that render() replaces.
const borrowed = [...pages].find(([route]) => isTitlePage(route))[1];
let lists;

async function servePage(env, catalog, route) {
    const file = pages.get(route) ?? borrowed;
    // Nothing newer than the build
    if (!catalog.feed) return asset(env, file);
    if (catalog.pages.has(route)) return catalog.pages.get(route)();
    const response = await asset(env, file);
    if (!response.ok) return response;
    const html = await response.text();
    let fresh = html;
    try {
        lists ??= await (await asset(env, "/pages/lists.json")).json();
        fresh = render(html, catalog.rows, route, lists);
    } catch (error) {
        console.error({ event: "page not updated", route, error: String(error) });
        if (!pages.has(route)) return missing();
    }
    const headers = new Headers(response.headers);
    if (fresh !== html) headers.delete("ETag");
    headers.delete("Content-Length");
    const answer = () => new Response(fresh, { headers });
    // The lists are long and there are ten of them. Title pages are short and there are hundreds.
    if (listPages.has(route)) catalog.pages.set(route, answer);
    return answer();
}

// The same headers as the packaged file
function data(catalog, local) {
    if (local === "/releases.json") {
        return catalog.feed
            ? new Response(catalog.feed, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } })
            : new Response(null, { status: 404 });
    }
    catalog.json ??= JSON.stringify(catalog.rows);
    return new Response(catalog.json, {
        headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=0, must-revalidate" },
    });
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = url.pathname;
        if (path !== prefix && !path.startsWith(prefix + "/")) return missing();
        if (path === "/timeline/api/calendar" || path.startsWith("/timeline/api/calendar/"))
            return handleCalendar(request, env, async () => (await loadCatalog(env)).rows);
        if (path.startsWith('/timeline/api/auth/') || path === '/timeline/api/list') return account(request, env);
        if (path === '/timeline/api/corrections')
            return handleCorrections(request, env, async () => (await loadCatalog(env)).titles);
        if (!["GET", "HEAD"].includes(request.method))
            return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
        const local = path.slice(prefix.length);
        const redirect = route => Response.redirect(url.origin + prefix + route + url.search, 308);
        if (local === "/title/untitled-x-men-film-1293690/")
            return redirect("/title/x-men-1293690/");
        if (creatorPage.test(local + "/")) return redirect(local + "/");
        // Creator links open their watchlists in the homepage document.
        const route = creatorPage.test(local) ? "/" : local;
        const needsCatalog = listPages.has(route) || feeds.includes(route) || route.startsWith("/title/");
        // Without a catalog the packaged pages still work.
        const catalog = needsCatalog && await loadCatalog(env).catch(error =>
            console.error({ event: "catalog unavailable", error: String(error) }));
        const known = route => catalog && isTitlePage(route) ? catalog.titles.has(route) : pages.has(route);
        if (known(local + "/")) return redirect(local + "/");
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
        } else if (known(route)) {
            response = catalog ? await servePage(env, catalog, route) : await asset(env, pages.get(route));
        } else if (catalog?.feed && feeds.includes(local)) {
            response = data(catalog, local);
        } else {
            if (!/^\/(?:_astro\/|logos\/)?[\w.-]+\.(?:css|js|webp|png|ttf|json|txt)$/.test(local))
                return missing();
            response = await asset(env, local === "/data.json" ? "/catalog.json" : local);
        }
        if (response.status >= 300 && response.status < 400) return missing();
        const headers = new Headers(response.headers);
        if (!pages.has(local) || local.startsWith("/title/") || url.hostname !== "marvelorder.com")
            headers.set("X-Robots-Tag", "noindex");
        return new Response(request.method === "HEAD" ? null : response.body,
            { status: response.status, headers });
    }
};
