import { realms } from "./realms.js";
import { referenceURL } from "./references.js";
const map =
    "https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/";
const film =
    "https://www.cinemablend.com/movies/avengers-doomsday-made-reference-credits-scene-you-might-have-missed-savage-land";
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
        "Residents depend on armored suits to survive. A futuristic city in the closing montage has prompted comparisons with this domain.",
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
        "Doom’s seat of power in the comics. The pale crown above the central rift suggests a setting for the film’s marble court.",
    ],
    shield: [
        "The Shield",
        "A wall guards the populated domains against the Deadlands, Perfection and New Xandar.",
    ],
    greenland: [
        "Greenland",
        "A population of Hulks makes this a candidate for the credits scene. Reed’s mention of the Savage Land suggests another possibility.",
    ],
    city: [
        "The City",
        "The divided metropolis includes the walled communities of Yinsen City and Mondo City.",
    ],
}).forEach(([key, value]) => records.set(key, value));
// Longitude first. The warm cleft, green spur and pale cap guide the film estimates.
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
    [6, 32],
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
        "Reed mentions witches in Avalon. We placed them on the misty northern shelf near Higher Avalon, its possible comics counterpart.",
    ],
    [
        "savage-land",
        "Savage Land",
        -5,
        21,
        "Reed describes red inhabitants. We chose the green spur between snowy plates. The dinosaur in the credits is a clue, but the region remains disputed.",
    ],
    [
        "helios",
        "Fighting pits of Helios",
        -13,
        -9,
        "Reed names the pits. The amber basin looks like a natural arena. Its association with Egyptia is speculative.",
    ],
];
export const points = [
    ...movie.map(([id, name, lon, lat, text]) => ({
        id,
        name,
        lon,
        lat,
        text,
        group: "Doomsday",
        url: film,
    })),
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
