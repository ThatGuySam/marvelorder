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
export function page(rows, path) {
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
