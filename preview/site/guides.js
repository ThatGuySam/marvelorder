export const guides = [
    ["doomsday", "what-to-watch-before-avengers-doomsday", "Before Avengers: Doomsday"],
    ["first-time", "first-time-mcu", "Your first MCU watch"],
    ["x-men", "x-men-movies-in-order", "X-Men viewing order"],
    ["after-doomsday", "what-to-watch-after-avengers-doomsday", "After Avengers: Doomsday"],
    ["secret-wars", "what-to-watch-before-avengers-secret-wars", "Before Avengers: Secret Wars"],
    ["skip", "what-can-i-skip-before-avengers-doomsday", "What can I skip before Doomsday?"],
].map(([id, slug, label]) => ({ id, label, path: "/guides/" + slug + "/" }));

// Keep submissions public and reviewable. Nothing writes directly to the catalog.
export function correctionURL(title, path) {
    const page = path.startsWith("/timeline/") ? path : "/timeline" + path;
    const issue = new URL("https://github.com/ThatGuySam/marvelorder/issues/new");
    issue.searchParams.set("title", "Correction or suggestion for " + title);
    issue.searchParams.set("body", [
        "Page: https://marvelorder.com" + page,
        "What should change and why? ",
        "Source URL and exact passage or timestamp: ",
        "For dates, include country and format (premiere, theaters or streaming): ",
        "For viewing order, specify release order or story chronology: ",
        "Please leave spoilers and personal information out of this public report.",
    ].join("\n\n"));
    return issue.href;
}
