import relief from "./assets/tatra.bin";
import { buildCity as model } from "./model.js";

// Package elevation with the worker. A visit has no external map dependency.
export function buildCity(small) {
    return model(small, relief);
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
