// Each exception is scoped to a stable listing ID and dated source.
// Saga names describe editorial eras, including parallel continuities.
const checked = "2026-12-12";
const animation =
    "https://www.murphysmultiverse.com/marvel-studios-confirms-release-windows-for-x-men-97-seasons-3-and-4/";
const disney =
    "https://thewaltdisneycompany.com/news/marvel-studios-comic-con-2026/";
export function enrich(rows) {
    const byId = (id: number) => rows.find((r) => r.url.endsWith("-" + id));
    const changes = [
        // U.S. theatrical opening and Disney+ premieres, checked against
        // the distributor and the day-of-release announcement for VisionQuest.
        [
            340102,
            {
                date: "2020-08-28",
                source: "https://www.20thcenturystudios.com/movies/the-new-mutants",
            },
        ],
        [
            774752,
            {
                date: "2022-11-25",
                source: "https://thewaltdisneycompany.com/news/marvel-studios-unwraps-the-guardians-of-the-galaxy-holiday-special-trailer/",
            },
        ],
        [
            213375,
            {
                date: "2026-10-13",
                source: "https://thewaltdisneycompany.com/news/marvel-television-visionquest-disney-plus/",
            },
        ],
        [
            1293690,
            {
                title: "X-Men",
                date: "2028-05-05",
                phase: 8,
                status: "Announced",
                source: "https://au.variety.com/2026/film/news/x-men-release-date-marvel-reboot-39422/",
                description:
                    "Jake Schreier directs Marvel Studios’ new X-Men film, set to arrive after Avengers: Secret Wars.",
            },
        ],
        [
            617127,
            {
                title: "Blade",
                date: "",
                phase: 7,
                status: "Shelved",
                archived: true,
                source: "https://www.latimes.com/entertainment-arts/story/2026-08-03/why-mahershala-ali-is-no-longer-starring-in-marvels-blade",
                description:
                    "The version announced with Mahershala Ali did not move forward. It has no scheduled release.",
            },
        ],
        [1738010, { phase: 8, source: disney, status: "2028 window" }],
        [1386618, { phase: 8, source: disney }],
    ] as const;
    for (const [id, fields] of changes) {
        const r = byId(id);
        if (r) Object.assign(r, fields, { checked });
    }
    for (const [n, date] of [
        [3, "2027"],
        [4, "2028"],
    ] as const) {
        const show = byId(138502);
        const season = "Season " + n;
        if (
            show &&
            !rows.some((r) => r.url === show.url && r.season === season)
        )
            rows.push({
                ...show,
                season,
                date,
                phase: n === 3 ? 6 : 8,
                status: "Release window",
                source: animation,
                checked,
                description:
                    "Marvel Animation’s continuation of the 1990s series. The announced window for season " +
                    n +
                    " is " +
                    date +
                    ". No day has been confirmed.",
            });
    }
    for (const r of rows) {
        r.slug =
            new URL(r.url).pathname.split("/").pop() +
            (r.season ? "-" + r.season.toLowerCase().replaceAll(" ", "-") : "");
        if (r.tmdb === "movie/1293690") r.slug = "x-men-1293690";
        if (r.logo) r.logo = "/" + r.logo;
    }
    return rows.sort((a, b) => (a.date || "z").localeCompare(b.date || "z"));
}
