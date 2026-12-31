// Sweep the horizon in azimuth so the sun never cuts through the ground.
// Keep the original skyline and western ridge compositions at the endpoints.
export function sunDirection(t) {
    const bearing = 0.813 + (-1.37 - 0.813) * t;
    const slope = 0.072 + (0.028 - 0.072) * t;
    const scale = 1 / Math.hypot(1, slope);
    return [Math.sin(bearing) * scale, slope * scale, -Math.cos(bearing) * scale];
}

// Reverse along the same path on another tap, even during a camera flight.
export function daylightCycle() {
    let phase = 0, last = 0, target = 0;
    return {
        set(dark, now, instant) {
            target = Number(dark);
            if (instant) phase = target;
            last = now;
        },
        get moving() {
            return phase !== target;
        },
        advance(now, instant) {
            const delta = Math.max(0, now - last) / 1800;
            last = Math.max(now, last);
            if (instant) phase = target;
            else if (target) phase = Math.min(1, phase + delta);
            else phase = Math.max(0, phase - delta);
            return phase * phase * (3 - 2 * phase);
        },
    };
}
