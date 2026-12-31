// These fixed camera links reproduce the angles of the early concept work.
// Gallery and capture tool only. Visitors can share them as normal city links.
export const studies = {
    aerial: "-0.638,0.524,2554.143,-22.1556,5,235.175,28.9",
    avenue: "-0.114,-0.088,814,55,141,48,39.14",
    terrace: "0.37,-0.037,764,0,195,0,36.61",
    crossing: "0.28,0.35,84,-16,9,396,45",
    tracery: "court,0.05,0.083,4.72,0.04,2.61,0.009,38",
};
export const plates = {
    skyline: {},
    evening: { angle: "skyline", dusk: true },
    latveria: { angle: "gate", portrait: true, dusk: true },
    white: { angle: "gate", portrait: true },
    gate: {},
    crown: {},
    emerald: { angle: "crown", dusk: true },
    court: {},
    garden: {},
    market: {},
    arena: {},
    map: {},
    ...Object.fromEntries(
        Object.entries(studies).map(([k, angle]) => [k, { angle }])
    ),
};
export const concepts = ["aerial", "gate", "split", "court"];
