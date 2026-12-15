// Only enable a location after checking a view of its setting. A mention,
// map, costume or character portrait cannot establish the environment.
// Values are seconds into New Rockstars' Battleworld tour.
export const frames = Object.freeze({
    magneto: 337,
    denver: 358,
    manhattan: 441,
    technopolis: 1387,
    sinister: 670,
    2099: 1115,
    apocalypse: 723,
    egyptia: 681,
    "valley-doom": 833,
    regency: 865,
    1602: 871,
    weirdworld: 884,
    "kun-lun": 896,
    utopolis: 641,
    "new-mars": 907,
    doomgard: 619,
    marville: 956,
    eye: 1393,
    doomstadt: 648,
    warzone: 1065,
    quack: 1072,
    greenland: 777,
    "spider-island": 845,
    arcadia: 1249,
    deadlands: 751,
    flame: 1090,
    hydra: 1100,
    hala: 1134,
    monarchy: 1158,
    sentinel: 1174,
    wastelands: 1193,
    westchester: 1229,
    killville: 1245,
    limbo: 695,
    perfection: 1259,
    xandar: 1277,
    shield: 1264,
    attilan: 995,
    swamp: 351,
});
export function referenceURL(slug) {
    return Object.hasOwn(frames, slug)
        ? "https://youtu.be/4xv8Z0LrlPc?t=" + frames[slug]
        : null;
}
