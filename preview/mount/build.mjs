// Package the reviewed Astro output separately. Do not publish the raw snapshot,
// duplicate clips, or expose static HTML aliases through the asset binding.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { guides } from "../site/guides.js";
import { paths } from "../document.js";
import { canonical, isTitlePage, listPages, mountLinks, render } from "./render.js";
import snapshot from "../snapshot.json" with { type: "json" };
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

process.chdir(import.meta.dirname);
const src = "../dist", dest = "dist";
assert(!existsSync(dest), "Use a clean mount build directory");
const read = path => readFileSync(src + "/" + path, "utf8");
const write = (path, data) => writeFileSync(dest + "/" + path, data);
const rows = JSON.parse(read("data.json"));
assert.equal(createHash("sha256").update(read("data.json")).digest("hex"), snapshot.sha256,
    "preview/snapshot.json describes another data.json. Run bun preview/build.ts, or restore the one it describes.");
mkdirSync(dest);
for (const file of ["_astro", "logos", "bebas.ttf", "OFL.txt", "style.css", "localforage.js",
    "guide.css", "studio.css", "dust0.webp", "dust1.webp", "overview.webp", "studio.js", "share.js", "planner.js", "planner.css", "watch.js", "account.js", "corrections.js", "creators.js", "schedule.js", "schedule.css", "ics.js"])
    cpSync(src + "/" + file, dest + "/" + file, {recursive:true});

// Keep the preview build independent. Fail closed on changed client literals.
const replacements = {
    "guides.js": ['"/guides/"'],
    "routes.js": ['"/" + phases', '"/title/'],
    "ui.js": ['"/catalog.json"', '"/data.json"'],
    "space.js": ['"/dust"'],
    "main.js": ['"/overview.webp"'],
    "cinema.js": ['"/motion?'],
    "export.js": ["'/dust0.webp'", "'/dust1.webp'"],
};
for (const [file, literals] of Object.entries(replacements)) {
    let code = read(file);
    for (const literal of literals) {
        assert.equal(code.split(literal).length, 2, file + " " + literal);
        code = code.replace(literal, literal.replace("/", "/timeline/"));
    }
    write(file, code);
}
for (const row of rows) {
    if (!row.logo) continue;
    assert(/^\/logos\/[\w.-]+$/.test(row.logo) && existsSync(dest + row.logo));
    row.logo = "/timeline" + row.logo;
}
write("catalog.json", JSON.stringify(rows));
mkdirSync(dest + "/pages");
// Not reachable from outside, like the pages themselves
write("pages/lists.json", read("lists.json"));
const lists = JSON.parse(read("lists.json"));
const routes = [...paths(rows), "/planner/", ...guides.map(g => g.path)];
assert.equal(new Set(routes).size, routes.length);
let titlePage;
for (const [i, route] of routes.entries()) {
    const html = mountLinks(read(route.slice(1) + "index.html")
        .replace('"url":"https://marvelorder.com/guides/', '"url":"https://marvelorder.com/timeline/guides/'))
        .replace('rel="canonical" href="https://marvelorder.com' + route + '"', 'rel="canonical" href="' + canonical(route) + '"');
    assert.equal(html.split('rel="canonical" href="' + canonical(route) + '"').length, 2, route);
    for (const [, path] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
        assert(path.startsWith("/timeline/"));
        const local = path.slice(9);
        assert(routes.includes(local) || existsSync(dest + local), path);
    }
    // The Worker writes newer release data into these pages. With the packaged data it has to
    // give back the same page, and one title page has to work as a start for any other.
    if (listPages.has(route)) assert.equal(render(html, rows, route, lists), html, route);
    if (isTitlePage(route)) {
        titlePage ??= html;
        assert.equal(render(titlePage, rows, route, lists), html, route);
    }
    write("pages/" + i + ".html", html);
}
writeFileSync("routes.json", JSON.stringify(routes));
console.log(routes.length, "mounted pages verified");
