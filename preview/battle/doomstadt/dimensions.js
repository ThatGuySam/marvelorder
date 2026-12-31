// Nominal metres. +Z points down the south processional avenue.
export const RADIUS = 920,
    HEIGHT = 410,
    DECK = 36,
    BODY = 168;
export const SUN_BEARING = 0.813;
export const SUN_SLOPE = 0.325;
export const MARKET = { x: 114, z: 489 };
export const ARENA = { x: -661, z: 261, yaw: -Math.PI / 2 };
// The guardians flanking the avenue project beyond the clipped corners.
// The pair facing the garden stand slightly closer together.
export const GUARDS = [
    { x: 139, z: 146, scale: 1.54 },
    { x: 122, z: -127, scale: 1.36 },
];
export const ROOF_FALL = 0.95,
    SILL = DECK + 82;
export const ROSE = 342,
    APERTURE = 29.6,
    SLIT = 10.2,
    FRONT = 58;

export function flare(y) {
    const t = Math.sqrt(Math.min(1, Math.max(0, (y - DECK - 6) / 72)));
    return (1 - t) ** 3;
}
export function slot(y) {
    return Math.max(
        SLIT,
        Math.sqrt(Math.max(0, APERTURE ** 2 - (y - ROSE) ** 2))
    );
}
export function footprint(y) {
    const f = flare(y);
    return {
        outer: BODY * 0.5 + 56 * f,
        front: FRONT + 66 * f,
        edge: 1 + 76 * f,
        back: -61 - 53 * f,
    };
}
export function envelope(x, y, z) {
    x = Math.abs(x);
    const { outer, front, edge, back } = footprint(y);
    if (
        y >
            HEIGHT -
                (ROOF_FALL * Math.max(0, x - SLIT)) / (BODY * 0.5 - SLIT) ||
        x > outer
    )
        return false;
    if (x < slot(y))
        return (
            y <= HEIGHT - 11 &&
            z >= -51 &&
            z <= (Math.abs(y - ROSE) < 26 ? 47 : 41)
        );
    const t = (x - SLIT) / (outer - SLIT);
    return (
        z <= front + (edge - front) * t &&
        z >= back + (-21 - 39 * flare(y) - back) * t
    );
}
