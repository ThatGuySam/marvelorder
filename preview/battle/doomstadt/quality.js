// Pixel budgets are upper bounds. The viewport, actual screen density
// and WebGL limits still apply. No device names or stored benchmarks.
const UHD = 3840 * 2160;
export function quality(small, maxSide, limited = false) {
    const steps = [390000, 760000, 1100000, 1560000, 2180000, 3000000, 4150000];
    const floor = small ? 0 : 1;
    let tier = small ? 1 : 2;
    let ceiling = limited ? 4150000 : UHD;
    let quick = 0,
        slow = 0;
    let prior = null;
    let sample, target, started, finished, cost;
    function restart() {
        sample = 0;
        target = 0;
        started = null;
        finished = false;
        cost = 0;
    }
    restart();
    // Read elapsed time only when the existing non-blocking GPU fence
    // completes. A single upload or program link should not reduce quality.
    function complete(ms) {
        const draw = prior;
        prior = null;
        if (!draw || ms <= 0 || ms > 350) return;
        if (!draw.motion) {
            if (sample && draw.index === sample - 1) cost = ms;
            return;
        }
        quick = ms <= 34 ? quick + 1 : 0;
        slow = ms >= 49 ? slow + 1 : 0;
        if (quick >= 8 || slow >= 3) {
            if (quick && !draw.capped)
                tier = Math.min(tier + 1, steps.length - 1);
            if (slow) tier = Math.max(floor, tier - 1);
            quick = slow = 0;
        }
    }
    function next(now, motion, width, height, density, stamp = false) {
        const area = width * height;
        const side = maxSide / Math.max(width, height);
        const fit = (pixels, scale) =>
            Math.min(side, scale, Math.sqrt(pixels / area));
        const motionRatio = fit(Math.min(ceiling, steps[tier]), density);
        if (motion) {
            restart();
            prior = { motion: true, capped: motionRatio >= density };
            return { ratio: motionRatio, index: -1 };
        }
        if (finished) return null;
        started ??= now;
        // Don't step down to the preview when a fast orbit is already sharper.
        let ratio = Math.max(
            motionRatio,
            fit(small ? 1536000 : 2840000, Math.min(density, small ? 2 : 2.25))
        );
        // Two quick passes give a stable preview and a measurement without
        // the first allocation. Allow roughly 125 ms per stationary pass.
        if (!target && sample === 2) {
            const scale = cost > 0 ? Math.min(4, Math.max(1, 125 / cost)) : 1.5;
            const full = fit(ceiling, Math.max(1.5, density));
            const estimate = ratio * Math.sqrt(scale);
            // Avoid fractional resampling when native is within 8% per axis.
            target = estimate >= full * 0.92 ? full : estimate;
            if (target > ratio * 1.06) {
                sample = 0;
                cost = 0;
            } else target = ratio;
        }
        ratio = target || ratio;
        if (sample >= 4) {
            if (sample >= 8 || (sample === 4 && cost > 95)) {
                finished = true;
                return null;
            }
            if (!stamp && now - started < 500) return null;
        }
        prior = { motion: false, index: sample };
        return { ratio, index: sample++ };
    }
    return {
        restart,
        complete,
        next,
        get done() {
            return finished;
        },
        recover() {
            ceiling = Math.min(ceiling, small ? 1536000 : 2840000);
            tier = floor;
            quick = slow = 0;
            prior = null;
            restart();
        },
    };
}
