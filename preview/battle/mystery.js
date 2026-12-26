import { transcript } from "./atlas.js";

const spry = [
    "Jeff Spry",
    "https://www.space.com/entertainment/space-movies-shows/avengers-doomsday-mid-credits-and-post-credits-scenes-explained",
];
const milici = [
    "Lauren Milici",
    "https://www.gamesradar.com/entertainment/marvel-movies/avengers-doomsday-post-credits-scene-is-meant-to-tease-the-concept-of-battleworld-in-secret-wars-the-russos-say/",
];
const preview = [
    "See the comic preview",
    "https://comicbook.com/comicbook/news/exclusive-marvel-preview-planet-hulk-1/",
];

const dinosaur = {
    title: "The dinosaur says Savage Land",
    text: "Jeff Spry at Space.com thinks the prehistoric setting looks like the Savage Land. Reed names that place too, but gives no directions.",
    links: [spry, ["Reed’s words", transcript]],
    pins: "savage-land",
    labels: true,
};
const hulks = {
    title: "The Hulks say Greenland",
    text: "Lauren Milici at GamesRadar+ picks Greenland because of the Hulks. The 2015 comics map ties it to Planet Hulk.",
    links: [
        milici,
        [
            "The 2015 map",
            "https://lowbrowcomics.wordpress.com/2015/05/22/secret-wars-battleworld-maps/",
        ],
    ],
    pins: "greenland",
    labels: true,
};
const twist = (title, text) => ({
    over: "One more clue",
    title,
    text,
    links: [preview],
    pins: "greenland",
    labels: true,
    actions: [
        ["Could it be both?", "blend", true],
        ["Change my pick", "compare"],
    ],
});

// Slugs appear in shared links, so they must not give away the film.
// Each action is [label, next slug, primary].
export const story = {
    start: {
        title: "Where are these riders?",
        text: "The credits show riders and a dinosaur. Two writers disagree about where they are. Both pins are guesses. Pick a clue.",
        pins: "both",
        labels: false,
        actions: [
            ["Follow the dinosaur", "clue-a"],
            ["Follow the Hulks", "clue-b"],
        ],
    },
    "clue-a": {
        ...dinosaur,
        over: "Clue 1 of 2",
        actions: [
            ["Hear the other side", "clue-b-next", true],
            ["Back", "start"],
        ],
    },
    "clue-b": {
        ...hulks,
        over: "Clue 1 of 2",
        actions: [
            ["Hear the other side", "clue-a-next", true],
            ["Back", "start"],
        ],
    },
    "clue-a-next": {
        ...dinosaur,
        over: "Clue 2 of 2",
        actions: [
            ["Compare them", "compare", true],
            ["Back", "clue-b"],
        ],
    },
    "clue-b-next": {
        ...hulks,
        over: "Clue 2 of 2",
        actions: [
            ["Compare them", "compare", true],
            ["Back", "clue-a"],
        ],
    },
    // Greenland comes first because its pin sits to the left on the globe.
    compare: {
        title: "Which clue do you trust?",
        table: [
            ["", "Greenland", "Savage Land"],
            ["Clue", "The Hulks", "The dinosaur"],
            ["Also", "Planet Hulk comics", "Reed names it"],
            ["Read", milici, spry],
        ],
        pins: "both",
        labels: true,
        // No primary action here. The reader makes the call.
        actions: [
            ["The Hulks", "twist-b"],
            ["The dinosaur", "twist-a"],
            ["Not sure", "twist-c"],
        ],
    },
    "twist-a": twist(
        "One dinosaur, two clues",
        "A 2015 Planet Hulk preview puts Devil Dinosaur in Greenland with a gladiator named Steve Rogers. Your clue now fits both places."
    ),
    "twist-b": twist(
        "Greenland has a dinosaur too",
        "A 2015 Planet Hulk preview puts Devil Dinosaur there with a gladiator named Steve Rogers. That helps your pick, but a comic can’t prove where the film is set."
    ),
    "twist-c": twist(
        "One more dinosaur",
        "A 2015 Planet Hulk preview puts Devil Dinosaur in Greenland with a gladiator named Steve Rogers. The dinosaur fits both places."
    ),
    blend: {
        title: "Maybe it’s a bit of both",
        text: "Eric Diaz at Nerdist suggests the film may borrow from both places. Matthew Trask at Radio Times calls it the Savage Land and still sees a blend.",
        links: [
            [
                "Eric Diaz",
                "https://nerdist.com/article/avengers-doomsday-post-credits-red-hulk-scene-reveals-secret-wars/",
            ],
            [
                "Matthew Trask",
                "https://www.radiotimes.com/movies/scifi/avengers-doomsday-post-credits-scene",
            ],
        ],
        pins: "both",
        labels: true,
        actions: [
            ["What did the director say?", "open", true],
            ["Change my pick", "compare"],
        ],
    },
    open: {
        over: "Still unsolved",
        title: "What would change your mind?",
        text: "Entertainment Weekly’s Nick Romano asked Joe Russo about the scene. Russo wouldn’t confirm the setting. Both pins are our guesses.",
        links: [
            [
                "Read the December 24 interview",
                "https://ew.com/avengers-secret-wars-battleworld-cross-pollination-of-genres-12407570",
            ],
        ],
        pins: "both",
        labels: true,
        actions: [
            ["Compare again", "compare", true],
            ["Start over", "start"],
        ],
    },
};

function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
}

const link = ([label, href]) =>
    el("a", { href, target: "_blank", rel: "noopener" }, label + " ↗");

function table([head, ...rows]) {
    const [corner, ...names] = head;
    return el(
        "table",
        {},
        el(
            "thead",
            {},
            el(
                "tr",
                {},
                el("td", {}, corner),
                ...names.map((name) => el("th", { scope: "col" }, name))
            )
        ),
        el(
            "tbody",
            {},
            ...rows.map(([name, ...cells]) =>
                el(
                    "tr",
                    {},
                    el("th", { scope: "row" }, name),
                    ...cells.map((cell) =>
                        el("td", {}, Array.isArray(cell) ? link(cell) : cell)
                    )
                )
            )
        )
    );
}

export function renderMystery(root, step, { advance, show }) {
    const node = story[Object.hasOwn(story, step) ? step : "start"];
    const parts = [];
    if (node.over) parts.push(el("small", {}, node.over));
    parts.push(el("h3", { tabIndex: -1 }, node.title));
    if (node.text) parts.push(el("p", {}, node.text));
    if (node.table) parts.push(table(node.table));
    if (node.links)
        parts.push(
            el(
                "p",
                {},
                ...node.links.flatMap((item, i) =>
                    i ? [" · ", link(item)] : [link(item)]
                )
            )
        );
    parts.push(
        el(
            "div",
            { className: "actions" },
            ...node.actions.map(([label, next, primary]) =>
                el(
                    "button",
                    {
                        type: "button",
                        className: primary ? "primary" : "",
                        onclick() {
                            advance(next);
                            // The pressed button is gone. Move keyboard and
                            // screen reader users to the new step.
                            root.querySelector("h3")?.focus();
                        },
                    },
                    label
                )
            )
        )
    );
    root.replaceChildren(...parts);
    show(node.pins, node.labels);
}
