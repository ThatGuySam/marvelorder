// Seed full-motion thumbnails once on a machine with native yt-dlp and FFmpeg.
import { execFileSync } from "node:child_process";
import {
    existsSync,
    mkdirSync,
    renameSync,
    statSync,
    readFileSync,
} from "node:fs";
import { videoId } from "./video-id.js";
const rows = JSON.parse(readFileSync("preview/site/data.json"));
mkdirSync("preview/site/clips", { recursive: true });
mkdirSync(".artifacts/clips", { recursive: true });
const run = (name, args) =>
    execFileSync(name, args, {
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 90000,
    });
for (const input of process.argv.slice(2)) {
    const id = videoId(input);
    const row = rows.find((r) => r.trailer?.id === id);
    if (!id || !row) throw Error("Expected a catalog trailer URL");
    const out = "preview/site/clips/" + id + ".mp4",
        raw = ".artifacts/clips/" + id + ".mp4",
        tmp = raw + ".part.mp4";
    if (existsSync(out)) continue;
    const start = row.trailer.start;
    try {
        if (!existsSync(raw))
            run("yt-dlp", [
                "--ignore-config",
                "--no-playlist",
                "--no-warnings",
                "--retries",
                "0",
                "--socket-timeout",
                "10",
                "--download-sections",
                "*" + start + "-" + (start + 6),
                "-f",
                "bv[height<=480][ext=mp4]/b[height<=480]/bv[height<=720]",
                "-o",
                raw,
                "https://www.youtube.com/watch?v=" + id,
            ]);
        run("ffmpeg", [
            "-v",
            "error",
            "-y",
            "-threads",
            "1",
            "-i",
            raw,
            "-t",
            "6",
            "-an",
            "-vf",
            "scale=640:-2,fps=24",
            "-pix_fmt",
            "yuv420p",
            "-c:v",
            "libx264",
            "-threads",
            "1",
            "-crf",
            "24",
            "-preset",
            "veryfast",
            "-movflags",
            "+faststart",
            tmp,
        ]);
        const duration = Number(
            run("ffprobe", [
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "csv=p=0",
                tmp,
            ])
        );
        if (!(duration >= 3 && duration <= 6.2 && statSync(tmp).size < 2500000))
            throw Error("Invalid output");
        renameSync(tmp, out);
        console.log(id, duration, statSync(out).size);
    } catch (e) {
        console.error(
            id,
            "Clip failed",
            e.code || e.status,
            e.stderr
                ?.toString()
                .split("\n")
                .filter((s) => s.includes("ERROR"))
                .map((s) => s.replace(/https?:\S+/g, "URL").slice(0, 120))
        );
        process.exitCode = 1;
        if (/429|too many requests|rate.limit/i.test(String(e.stderr))) break;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
}
