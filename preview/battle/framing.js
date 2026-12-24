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
