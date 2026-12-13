// MarvelOrder's editorial starting points. Keep the original creator reference
// separate from any additions and leave the v1 hash links editable.
const doomsday = "avengers-doomsday-1003596";
const firstSteps = "the-fantastic-4-first-steps-617126";
export const creators = {
    "disc-two": {
        label: "X-Men after Doomsday",
        intro: "Already seen Doomsday? Meet the original cast in X-Men, continue with X2, or jump to Days of Future Past if you remember the trilogy.",
        slugs: [
            doomsday,
            "x-men-36657",
            "x2-36658",
            "x-men-the-last-stand-36668",
            "x-men-first-class-49538",
            "x-men-days-of-future-past-127585",
            "x-men-apocalypse-246655",
            "logan-263115",
            "dark-phoenix-320288",
            "deadpool-and-wolverine-533535",
        ],
    },
    "a-bit-of-everything": {
        label: "VisionQuest to Doomsday",
        intro: "The first nine titles follow A bit of Everything’s slide. MarvelOrder added Doomsday at the end. Move VisionQuest to try another story order.",
        source: "https://www.youtube.com/watch?v=86MHHwhB9qI&t=1539s",
        dates: false,
        slugs: [
            "daredevil-born-again-202555-season-1",
            "captain-america-brave-new-world-822119",
            "thunderbolts-986056",
            firstSteps,
            "wonder-man-198178",
            "daredevil-born-again-202555-season-2",
            "the-punisher-one-last-kill-1657196",
            "spider-man-brand-new-day-969681",
            "visionquest-213375",
            doomsday,
        ],
    },
    techradar: {
        label: "Before Secret Wars",
        intro: "After Doomsday, take the four-hour, one-minute shortcut with Multiverse of Madness and First Steps. For the longer route, follow the list below through both seasons of Loki.",
        slugs: [
            doomsday,
            "avengers-endgame-299534",
            "wandavision-85271",
            "loki-84958-season-1",
            "spider-man-no-way-home-634649",
            "doctor-strange-in-the-multiverse-of-madness-453395",
            "loki-84958-season-2",
            "deadpool-and-wolverine-533535",
            firstSteps,
            "avengers-secret-wars-1003598",
        ],
    },
};

export function creatorTimeline(slug, catalog) {
    if (!Object.hasOwn(creators, slug)) return null;
    const seed = creators[slug];
    const index = new Map(catalog.map((r) => [r.slug, r]));
    const records = seed.slugs.map((id) => index.get(id));
    if (records.some((r) => !r || r.archived)) return null;
    return {
        records,
        label: seed.label,
        dates: seed.dates !== false,
        frame: "wide",
        sky: "Nebula",
        seconds: 6,
    };
}
