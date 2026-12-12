import { defineConfig } from "astro/config";
export default defineConfig({
    publicDir: "./site",
    outDir: "./dist",
    build: { format: "directory" },
    trailingSlash: "always",
    devToolbar: { enabled: false },
});
