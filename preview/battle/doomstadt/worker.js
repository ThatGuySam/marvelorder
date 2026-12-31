import { fortress } from "./fortress.js";
import { plan, surface } from "./plan.js";
import { valley } from "./valley.js";
import { cityHeight, horizons } from "./light.js";

export function buildCity(small) {
    const { batches, trees, solids, counts, wood } = plan();
    const heights = cityHeight(solids);
    const light = horizons(heights);
    const land = valley(small);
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

if (
    typeof WorkerGlobalScope !== "undefined" &&
    self instanceof WorkerGlobalScope
) {
    self.onmessage = (event) => {
        const city = buildCity(event.data.small);
        const arrays = [
            ...Object.values(city.batches),
            city.trees,
            ...Object.values(city.wood),
            city.heights,
            ...Object.values(city.light),
            ...Object.values(city.land),
            ...Object.values(city.palace),
        ];
        self.postMessage(
            city,
            arrays.map((a) => a.buffer)
        );
        self.close();
    };
}
