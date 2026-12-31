import { fortress } from "./fortress.js";
import { plan, surface } from "./plan.js";
import { valley } from "./valley.js";
import { cityHeight, horizons } from "./light.js";

export function buildCity(small, relief) {
    const { batches, trees, solids, counts, wood } = plan();
    const heights = cityHeight(solids);
    const light = horizons(heights);
    const land = valley(small, relief);
    return {
        batches,
        trees,
        wood,
        counts,
        heights,
        light,
        land,
        palace: fortress(surface),
    };
}
