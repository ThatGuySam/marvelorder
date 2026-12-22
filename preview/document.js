import {
    trailerURL,
    phases,
    phasePath,
    titlePath,
    name,
    when,
    liveRows,
} from "./site/routes.js";
import { guides } from "./site/guides.js";
export function paths(rows) {
    return ["/", ...phases.map((_, p) => phasePath(p)), ...rows.map(titlePath)];
}
const escape = (value) =>
    String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
const link = (path, text) =>
    '<a href="' + escape(path) + '">' + escape(text) + "</a>";
const home = {
    title: "Marvel Movies and Shows in Order | Marvel Order",
    description:
        "Marvel movies and shows in release order, with watch orders for the MCU, X-Men and Avengers: Doomsday. Browse by phase, search titles and save a watchlist.",
};
// The site's own pages for each title, list and story. The timeline's title
// pages ask not to be indexed, so the homepage links to these instead.
const homeContent = (rows, lists) => {
    const list = (links) =>
        '<ul class="links">' + links.map(([url, label]) => "<li>" + link(url, label) + "</li>").join("") + "</ul>";
    const site = "https://marvelorder.com/";
    const slugs = phases.map((_, p) => (p ? phasePath(p).slice(1, -1) : "phase-zero"));
    const links = (match) => lists.filter(({ slug }) => match(slug)).map(({ url, label }) => [url, label]);
    const listing = (r) =>
        r.url?.startsWith(site + "en/") ? r.url.replace(/\/?$/, "/") : titlePath(r);
    return (
        "<h1>Marvel movies and shows in order</h1><p>" + escape(home.description) +
        " Each phase also lists the other Marvel films and shows from those years.</p>" +
        list([
            ...phases.map((label, p) => ["#" + slugs[p], label]).filter((_, p) => rows.some((r) => r.phase === p)),
            ["#lists", "Sagas and stories"],
        ]) +
        "<h2>Watch orders</h2>" +
        list([
            [site + "marvel-cinematic-universe-movies-in-order/", "Every MCU movie and series in release order"],
            [site + "marvel-cinematic-universe-in-timeline-order/", "The MCU in story order"],
            ...guides.map((g) => [g.path, g.label]),
            ["/planner/", "Build your own watchlist"],
        ]) +
        phases.map((label, p) => {
            // Shelved titles stay listed, with their status in place of a date.
            const titles = rows.filter((r) => r.phase === p);
            if (!titles.length) return "";
            return (
                '<h2 id="' + slugs[p] + '">' + escape(label) + "</h2>" +
                list([
                    [phasePath(p), label + " on the timeline"],
                    ...(p ? [] : [[site + "marvel-phase-0/", "Marvel before the MCU"]]),
                    ...links((slug) => slug === slugs[p]),
                ]) +
                '<ol class="titles">' +
                titles.map((r) => "<li>" + link(listing(r), name(r)) + " <span>" + escape(when(r)) + "</span></li>").join("") +
                "</ol>"
            );
        }).join("") +
        '<h2 id="lists">Sagas and stories</h2>' +
        list(links((slug) => !slugs.includes(slug)))
    );
};
export function page(rows, path, lists = []) {
    if (path === "/") return { ...home, content: homeContent(rows, lists) };
    const item = rows.find((r) => titlePath(r) === path);
    const phase =
        item?.phase ?? phases.findIndex((_, p) => phasePath(p) === path);
    const list = liveRows(rows).filter(
        (r) => phase === -1 || r.phase === phase
    );
    const heading = item
        ? name(item)
        : phases[phase] ?? "Marvel release timeline";
    const title = heading + " — Marvel Order";
    const description = (
        item?.description ||
        "Explore " +
            heading +
            " in release order, including films, series, seasons and upcoming releases."
    ).slice(0, 220);
    const intro = item
        ? "<p>" +
          escape(when(item)) +
          " · " +
          link(phasePath(phase), phases[phase]) +
          "</p><p>" +
          escape(item.description || "") +
          "</p>"
        : "<p>" + escape(description) + "</p>";
    const youtube = item && trailerURL(item);
    const entries = item
        ? ""
        : "<ol>" +
          list
              .map(
                  (r) =>
                      "<li>" +
                      link(titlePath(r), name(r)) +
                      " " +
                      escape(when(r)) +
                      "</li>"
              )
              .join("") +
          "</ol>";
    const content =
        "<h1>" +
        escape(heading) +
        "</h1>" +
        intro +
        (youtube ? link(youtube, "Watch on YouTube") : "") +
        entries +
        "<h2>Explore eras</h2>" +
        phases.map((label, p) => link(phasePath(p), label)).join(" ") +
        " " +
        link("/", "All releases") +
        "<h2>Viewing guides</h2>" +
        guides.map((g) => link(g.path, g.label)).join(" ");
    return { title, description, content };
}
export function sitemap(rows, origin) {
    return (
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        [...paths(rows), ...guides.map(g => g.path)]
            .map((p) => "<url><loc>" + escape(origin + p) + "</loc></url>")
            .join("") +
        "</urlset>"
    );
}
