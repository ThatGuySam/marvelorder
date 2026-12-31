// Static plates live on a separate page so a visit to the globe never requests them.
import { copyFile, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { studies, plates, concepts } from "./references.js";

const source = "../../docs/research/doomstadt-2026-12-31";
const city = (name) => `./?city=${studies[name] ?? name}#doomstadt`;
const pairs = [
    {
        study: "aerial",
        model: "aerial",
        title: "The ring wall",
        text: "From above, four straight roads meet at the foot of the tower. We kept the white walls low between clusters of watchtowers so the city roofs would catch the last light over the mountains.",
        conceptAlt:
            "A white citadel with an unbroken crown inside a circular wall.",
        modelAlt:
            "The forest, four gateways and central platform seen from the southwest.",
    },
    {
        study: "gate",
        model: "avenue",
        title: "The south avenue",
        text: `In the first study, a diamond fills the front of the tower. The closer views show a circle around it. Follow that motif down to the <a href="${city("crossing")}">banners and patterned paving</a> between the pools.`,
        conceptAlt:
            "A broad avenue leading from an arched gate to a flared tower.",
        modelAlt:
            "Cypresses, domes and gold-tipped banners along the avenue to the palace.",
    },
    {
        study: "split",
        model: "terrace",
        title: "Four guardians",
        text: 'Two guards stand on projecting corners. The other pair stands farther back so you can see all four from the front. For the window, we looked at the diamond medallions inside the <a href="https://www.cathedrale-chartres.org/en/what-can-we-see/">north rose at Chartres</a>.',
        conceptAlt:
            "Statues surrounding a split white spire with a round golden window.",
        modelAlt:
            "An oblique view of the guardian figures and curved stone feet.",
    },
    {
        study: "court",
        model: "court",
        title: "The white court",
        text: `Look closely at <a href="${city("tracery")}">the gold lattice on the throne</a>. It picks up the pattern in the windows. The diagonal lines in the <a href="https://s-media.nyc.gov/agencies/lpc/lp/0996.pdf#page=5">Chrysler Building lobby</a> helped us imagine how the inlaid floor might continue down the hall.`,
        conceptAlt: "An empty hall with amber windows and a gold throne.",
        modelAlt:
            "A seven-step dais and diamond-shaped opening reflected in polished marble.",
    },
];
const places = [
    [
        "market",
        "Market",
        "Three copper caps recall Memmingen’s town hall. Marvel used its market square to promote Latveria.",
    ],
    [
        "garden",
        "Garden",
        "Behind the palace, the World Tree spreads its roots between two memorial pools.",
    ],
    [
        "arena",
        "Arena",
        "An oval by the southwest wall gave us a possible site for the Killiseum from the comics.",
    ],
    [
        "map",
        "City plan",
        "Look straight down to trace the four roads from the palace into the forest.",
    ],
];

function plate(name, alt, study = false) {
    const file = (study ? "study-" : "render-") + name + ".webp";
    const image = `<img loading="lazy" src="tile-${file}" alt="${alt}" width="960" height="540" />`;
    return `<figure><a href="${file}">${image}</a><figcaption>${study ? "Generated study" : "3D model"}</figcaption></figure>`;
}
function article({ study, model, title, text, conceptAlt, modelAlt }) {
    return `<article>
        <div class="caption">
            <div><h3>${title}</h3><p>${text}</p></div>
            <a aria-label="Explore ${title.toLowerCase()} in 3D" href="${city(model)}">Explore in 3D ↗</a>
        </div>
        <div class="images">${plate(study, conceptAlt, true)}${plate(model, modelAlt)}</div>
    </article>`;
}
function place([name, title, text]) {
    return `<a href="${city(name)}"><img loading="lazy" src="tile-render-${name}.webp" width="960" height="540" alt="" />
        <span>${title} ↗</span><p>${text}</p></a>`;
}

async function downloads(dir) {
    const links = [];
    for (const [file, label] of [
        ["doomstadt.glb", "Walled city"],
        ["doomstadt-tower.glb", "Tower and approaches"],
        ["throne-room.glb", "Throne room"],
    ]) {
        const { size } = await stat(join(dir, file));
        links.push(
            `<a href="${file}" download>${label} <span>${(size / 1e6).toFixed(2)} MB ↓</span></a>`
        );
    }
    return links.join("\n");
}
export async function gallery(dir) {
    const links = await downloads(dir);
    const index = (await readFile("index.html", "utf8")).replace(
        "{{downloads}}",
        links
    );
    const page = (await readFile("doomstadt.html", "utf8"))
        .replace("{{comparisons}}", pairs.map(article).join("\n"))
        .replace("{{destinations}}", places.map(place).join("\n"))
        .replace("{{downloads}}", links);
    if (page.includes("{{") || index.includes("{{"))
        throw Error("Incomplete gallery template");
    // The gallery grid is at most 638 CSS pixels wide per plate. Keep
    // full-sized images for the comparison, the skyline and direct links.
    for (const [, tile, type, name] of page.matchAll(
        /src="(tile-)?(render|study)-([a-z]+)\.webp"/g
    )) {
        const study = type === "study";
        if (study ? !concepts.includes(name) : !Object.hasOwn(plates, name))
            throw Error("Unknown plate " + name);
        const from = (study ? "" : "render-") + name + ".webp";
        const file = type + "-" + name + ".webp";
        if (tile)
            await sharp(join(source, from))
                .resize(960, 540)
                .webp({ quality: 86 })
                .toFile(join(dir, tile + file));
        await copyFile(join(source, from), join(dir, file));
    }
    await writeFile(join(dir, "index.html"), index);
    await writeFile(join(dir, "doomstadt.html"), page);
}
