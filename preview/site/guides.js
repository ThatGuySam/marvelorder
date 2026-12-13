export const guides = [
    ["doomsday", "what-to-watch-before-avengers-doomsday", "Before Avengers: Doomsday"],
    ["first-time", "first-time-mcu", "Your first MCU watch"],
    ["x-men", "x-men-movies-in-order", "X-Men viewing order"],
].map(([id, slug, label]) => ({ id, label, path: "/guides/" + slug + "/" }));
