// Do the README and the website show the same upcoming titles, seasons and dates?
//   node preview/updater/agree.mjs [README] [ORIGIN]
// README is a file or an address. By default both are the live ones.
import { readFileSync } from "node:fs";
import { formatReleaseDate, isFutureDate } from "../../src/helpers/node/updater/release-date.ts";
import { getCatalogUpcoming } from "../../src/helpers/node/updater/timeline-catalog.ts";

const [readme = "https://raw.githubusercontent.com/ThatGuySam/marvelorder/main/README.md", site = "https://marvelorder.com"] = process.argv.slice(2);
const get = async (path) => {
    const response = await fetch(path);
    if (!response.ok) throw Error(path + " answered " + response.status);
    return response;
};
const today = new Date().toISOString().slice(0, 10);
const label = ({ title, season, date }) =>
    title + (season ? ": " + (/^\d+$/.test(season) ? "Season " + season : season) : "") + " | " + (date ? formatReleaseDate(date) : "no date");

const feed = await (await get(site + "/timeline/releases.json")).json();
const rows = await (await get(site + "/timeline/data.json")).json();
const home = await (await get(site + "/")).text();
const text = readme.startsWith("https://") ? await (await get(readme)).text() : readFileSync(readme, "utf8");
const block = text.split("<!-- start-upcoming-list -->")[1]?.split("<!-- end-upcoming-list -->")[0];
if (!block) throw Error("The README has no Upcoming list.");

const lists = {
    "releases.json": feed.releases.filter(({ state, date }) => state === "undated" || isFutureDate(date, today)).map(label),
    "website": getCatalogUpcoming(rows, today).map(label),
    // - July 28, 2028 - [Ghost Rider](https://...) - [Edit](https://...)
    "README": [...block.matchAll(/^- (.+?) - (?:\[(.+?)\]\(|(.+?)$)/gm)]
        .map(([, date, linked, plain]) => (linked ?? plain) + " | " + (/\d{4}/.test(date) ? date : "no date")),
};
const all = [...new Set(Object.values(lists).flat())];
let isEqual = true;
for (const entry of all) {
    const absent = Object.keys(lists).filter((list) => !lists[list].includes(entry));
    if (absent.length) isEqual = false;
    console.log(absent.length ? "DIFFERENT" : "same     ", entry, absent.length ? "· not in " + absent.join(", ") : "");
}
const count = home.split("<li>").length;
if (count < 100) throw Error("The homepage has no list of titles.");
for (const row of rows) if (!home.includes(">" + row.title.replaceAll("&", "&amp;"))) throw Error("Not on the homepage: " + row.title);
console.log(isEqual ? "PASS the README and the website agree on" : "FAIL, compared", all.length, "titles. Last checked", feed.checkedAt,
    "Failing:", feed.sources.filter((source) => source.failingSince).map((source) => source.id + " since " + source.failingSince).join(", ") || "nothing");
process.exitCode = isEqual ? 0 : 1;
