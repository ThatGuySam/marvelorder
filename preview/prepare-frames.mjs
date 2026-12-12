// Fill missing storyboard entries ahead of deployment. Never replace cached clips.
import fs from "node:fs";
import { storyboard } from "./motion.js";
const folder = ".artifacts/motion-cache/";
fs.mkdirSync(folder, { recursive: true });
const rows = JSON.parse(fs.readFileSync("preview/site/data.json"));
const known = new Set(
    JSON.parse(fs.readFileSync(process.argv[2])).map((k) => k.name)
);
const ids = new Set(rows.flatMap((r) => (r.trailer ? [r.trailer.id] : [])));
const batch = [];
for (const id of ids) {
    const key = "motion-v1:" + id;
    const file = folder + id + ".json";
    if (
        !/^[\w-]{11}$/.test(id) ||
        known.has(key) ||
        fs.existsSync("preview/site/clips/" + id + ".mp4")
    )
        continue;
    if (fs.existsSync(file)) {
        batch.push(JSON.parse(fs.readFileSync(file)));
        continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
    try {
        const page = await fetch("https://www.youtube.com/watch?v=" + id, {
            signal: AbortSignal.timeout(10000),
        });
        if ([403, 429].includes(page.status)) break;
        const spec = page.ok && storyboard(await page.text(), id);
        if (!spec) {
            console.log(id, "missing");
            continue;
        }
        const res = await fetch(spec.url, {
            redirect: "manual",
            signal: AbortSignal.timeout(8000),
        });
        if ([403, 429].includes(res.status)) break;
        if (
            !res.ok ||
            !res.headers.get("content-type")?.startsWith("image/jpeg")
        )
            continue;
        const bytes = Buffer.from(await res.arrayBuffer());
        if (
            bytes.length < 2000 ||
            bytes.length > 1500000 ||
            bytes.readUInt16BE(0) !== 65496
        )
            continue;
        const entry = {
            key,
            value: bytes.toString("base64"),
            base64: true,
            metadata: { type: "image/jpeg", frames: spec.frames },
        };
        fs.writeFileSync(file, JSON.stringify(entry));
        batch.push(entry);
        console.log(id, batch.length);
    } catch {
        console.log(id, "unavailable");
    }
}
fs.writeFileSync(folder + "batch.json", JSON.stringify(batch));
console.log("Prepared", batch.length);
