// Only an explicit reference link sets a starting pose. The finish
// buttons have no effect on this pose or the current zoom. Angles
// are yaw, pitch and roll in degrees, applied in that order.
export const poses = {
    tabletop: [-20.5, -3.5, 3.5],
    ivory: [13.5, 19.5, -21.5],
    core: [-12, -5, 0],
};

// The orthographic camera can crop an off-center landmark without rotating it
// into different light. Coordinates are in globe radii, with +y pointing up.
export function reframe(focus, oldRadius, newRadius, zoom, from, to = from) {
    let x = focus.x + from.x / oldRadius - to.x / newRadius;
    let y = focus.y + from.y / oldRadius - to.y / newRadius;
    const limit = Math.min(0.9, Math.max(0, 1 - 1 / zoom));
    const distance = Math.hypot(x, y);
    if (distance > limit) {
        x *= limit / distance;
        y *= limit / distance;
    }
    return { x, y };
}
