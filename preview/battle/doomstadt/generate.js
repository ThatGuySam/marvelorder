// Keep the same module as a last resort in browsers where module workers
// are blocked. Never leave a visitor waiting on a silent worker or retry twice.
export function generate(
    small,
    source = new URL("doomstadt-worker.js", document.baseURI),
    WorkerType = globalThis.Worker,
    timeout = 5500
) {
    const fallback = () =>
        import(source.href).then((module) => module.buildCity(small));
    if (!WorkerType) return fallback();
    return new Promise((resolve, reject) => {
        let worker,
            done = false;
        const timer = setTimeout(retry, timeout);
        function stop() {
            if (done) return false;
            done = true;
            clearTimeout(timer);
            worker?.terminate();
            return true;
        }
        function retry() {
            if (stop()) fallback().then(resolve, reject);
        }
        try {
            worker = new WorkerType(source, { type: "module" });
            worker.onmessage = (event) => {
                if (stop()) resolve(event.data);
            };
            worker.onmessageerror = retry;
            worker.onerror = (event) => {
                event.preventDefault();
                retry();
            };
            worker.postMessage({ small });
        } catch {
            retry();
        }
    });
}
