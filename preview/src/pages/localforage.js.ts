import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// Serve the same dependency as the original SeenButton, without a CDN.
export function GET() {
    const require = createRequire(import.meta.url);
    return new Response(readFileSync(require.resolve("localforage/dist/localforage.min.js")), {
        headers: { "Content-Type": "text/javascript" },
    });
}
