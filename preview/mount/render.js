// Puts a page's text into a page that Astro built. build.mjs proves that doing this with the
// packaged catalog gives back every page byte for byte, so newer data changes only what it touches.
import { page } from "../document.js";
import { phases, phasePath } from "../site/routes.js";

const origin = "https://marvelorder.com";
// The homepage and the eras list many titles. /timeline/title/ pages hold one each.
export const listPages = new Set(["/", ...phases.map((_, p) => phasePath(p))]);
export const isTitlePage = (route) => /^\/title\/[a-z0-9-]+\/$/.test(route);

// The timeline is the homepage. /timeline/ stays up as a second address for it.
export const canonical = (route) => origin + (route === "/" ? "/" : "/timeline" + route);
export const mountLinks = (html) => html.replaceAll(/(href|src)="\/(?!\/)/g, '$1="/timeline/');

// Escape the way Astro does, in text and in attributes
const text = (value) =>
    value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("'", "&#39;").replaceAll('"', "&quot;");
const attribute = (value) => value.replaceAll("&", "&#38;").replaceAll('"', "&#34;");

function put(html, start, end, value) {
    const from = html.indexOf(start) + start.length;
    const to = html.indexOf(end, from);
    if (from < start.length || to < 0) throw new Error("No place for " + start);
    return html.slice(0, from) + value + html.slice(to);
}

export function render(html, rows, route, lists) {
    const { title, description, content } = page(rows, route, lists);
    html = put(html, "<title>", "</title>", text(title));
    html = put(html, '<meta name="description" content="', '">', attribute(description));
    html = put(html, '<link rel="canonical" href="', '">', canonical(route));
    return put(html, '<main id="directory">', "</main>", mountLinks(content));
}
