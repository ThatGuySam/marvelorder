// Package the reviewed Astro output separately. Do not publish the raw snapshot,
// duplicate clips, or expose static HTML aliases through the asset binding.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { guides } from "../site/guides.js";
import { paths } from "../document.js";
import assert from "node:assert/strict";

process.chdir(import.meta.dirname);
const src = "../dist", dest = "dist";
assert(!existsSync(dest), "Use a clean mount build directory");
const read = path => readFileSync(src + "/" + path, "utf8");
const write = (path, data) => writeFileSync(dest + "/" + path, data);
const rows = JSON.parse(read("data.json"));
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
const routes = [...paths(rows), "/planner/", ...guides.map(g => g.path)];
assert.equal(new Set(routes).size, routes.length);
for (const [i, route] of routes.entries()) {
    // The timeline is the homepage. /timeline/ stays up as a second address for it.
    const canonical = "https://marvelorder.com" + (route === "/" ? "/" : "/timeline" + route);
    const html = read(route.slice(1) + "index.html")
        .replace('"url":"https://marvelorder.com/guides/', '"url":"https://marvelorder.com/timeline/guides/')
        .replaceAll(/(href|src)="\/(?!\/)/g, '$1="/timeline/')
        .replace('rel="canonical" href="https://marvelorder.com' + route + '"', 'rel="canonical" href="' + canonical + '"');
    assert.equal(html.split('rel="canonical" href="' + canonical + '"').length, 2, route);
    for (const [, path] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
        assert(path.startsWith("/timeline/"));
        const local = path.slice(9);
        assert(routes.includes(local) || existsSync(dest + local), path);
    }
    write("pages/" + i + ".html", html);
}
writeFileSync("routes.json", JSON.stringify(routes));
console.log(routes.length, "mounted pages verified");
