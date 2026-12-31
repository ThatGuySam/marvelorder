import { realms } from "./realms.js";
import { referenceURL } from "./references.js";
const map =
    "https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/";
export const transcript =
    "https://thedirect.com/article/avengers-doomsday-ending-explained-secret-wars-battleworld-savage-land-reed-richards";
const wiki = "https://en.wikipedia.org/wiki/Secret_Wars";
const ids =
    "greenland dystopia apocalypse egyptia technopolis valley-doom spider-island regency 1602 weirdworld kun-lun utopolis new-mars doomgard avalon arachnia marville eye doomstadt manhattan city warzone quack far-east flame hydra 2099 hala monarchy sentinel wastelands mutopia westchester killville arcadia sinister limbo deadlands perfection xandar shield".split(
        " "
    );
const records = new Map(realms.map(([id, label, text]) => [id, [label, text]]));
Object.entries({
    eye: [
        "The Eye of Agamotto",
        "Sheriff Strange watches the domains from this island.",
    ],
    manhattan: [
        "Manhattan",
        "Two versions of Manhattan share a kingdom after the final incursion. New Attilan floats above them.",
    ],
    technopolis: [
        "Technopolis",
        "Residents depend on armored suits to survive.",
    ],
    sinister: [
        "Bar Sinister",
        "A colony of Mister Sinister’s clones inhabits this crystalline domain.",
    ],
    2099: [
        "2099",
        "A corporate version of the Avengers operates in a future ruled by Alchemax.",
    ],
    doomstadt: [
        "Doomstadt",
        "Castle Doom overlooks the capital. We placed it above the rift, east of Manhattan and southeast of Doomgard.",
    ],
    shield: [
        "The Shield",
        "A wall guards the populated domains against the Deadlands, Perfection and New Xandar.",
    ],
    greenland: [
        "Greenland",
        "A domain of Hulks in the 2015 comics. The 2015 map gives it the number 1.",
    ],
    city: [
        "The City",
        "The divided metropolis includes the walled communities of Yinsen City and Mondo City.",
    ],
}).forEach(([key, value]) => records.set(key, value));
// Longitude first. The comic map supplies the numbers. We chose the coordinates.
const coords = [
    [-65, 18],
    [85, 28],
    [118, 12],
    [39, -18],
    [-44, 13],
    [-97, -17],
    [146, 29],
    [94, 0],
    [-153, 36],
    [171, 8],
    [63, 49],
    [-118, 30],
    [131, -21],
    [-90, 68],
    [-23, 52],
    [74, -19],
    [-82, 39],
    [-54, -22],
    [6, 26],
    [-35, -4],
    [107, 52],
    [148, -4],
    [-129, -12],
    [170, 55],
    [-21, -35],
    [42, 11],
    [-62, -5],
    [102, -33],
    [-156, 0],
    [12, -22],
    [-143, -34],
    [153, -36],
    [23, 4],
    [-110, 6],
    [5, 63],
    [-9, 12],
    [64, 4],
    [-71, -62],
    [21, -68],
    [139, -64],
    [5, -47],
];
const movie = [
    [
        "avalon-film",
        "Avalon",
        -43,
        39,
        "Reed mentions witches in Avalon.",
        "We chose the northern shelf near the comics’ Higher Avalon. They may be different places.",
    ],
    [
        "savage-land",
        "Savage Land",
        -5,
        21,
        "Reed describes red inhabitants of the Savage Land.",
        "The dark notch between two ledges looked sheltered. We picked it for that shape. The dialogue gives no coordinates.",
    ],
    [
        "helios",
        "Fighting pits of Helios",
        -13,
        -9,
        "Reed names the fighting pits of Helios.",
        "The curved rim of this basin looks like an arena. That resemblance is our only reason for putting the pin here.",
    ],
];
export const spoken = movie.map(([id, name, lon, lat, text, placement]) => ({
    id,
    name,
    lon,
    lat,
    text,
    placement,
    group: "Doomsday",
    url: transcript,
}));

export const comics = [
    ...ids.map((id, i) => {
        const [name, text] = records.get(id),
            [lon, lat] = coords[i];
        return {
            id,
            name,
            text,
            lon,
            lat,
            group: "Secret Wars · " + String(i + 1).padStart(2, "0"),
            url: referenceURL(id) || map,
        };
    }),
    ...[
        ["attilan", -34, 3],
        ["monster-metropolis", -30, -9],
        ["earth-1610", -42, -7],
        ["earth-311", -145, 41],
    ].map(([id, lon, lat]) => {
        const [name, text] = records.get(id);
        return {
            id,
            name,
            text,
            lon,
            lat,
            group: "Comics · detail",
            url: referenceURL(id) || wiki,
        };
    }),
    ...[
        ["denver", "Denver", -99, 11, "A neighborhood taken from Colorado."],
        [
            "magneto",
            "Magneto’s fortress",
            -163,
            -19,
            "A stronghold on the Plain of Worms.",
        ],
        [
            "swamp",
            "The Swamp",
            128,
            34,
            "Wetlands from the Beyonder’s earlier Battleworld.",
        ],
    ].map(([id, name, lon, lat, text]) => ({
        id,
        name,
        lon,
        lat,
        text,
        group: "1984 · parallel",
        url: referenceURL(id),
    })),
];

export const points = [...spoken, ...comics];
