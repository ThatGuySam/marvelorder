import test from "node:test";
import assert from "node:assert/strict";
import { motion, storyboard } from "../motion.js";
import { videoId } from "../video-id.js";
const id = "dzxFdtWmjto";
const src = "https://youtu.be/" + id;
const request = new URL("https://local/motion?url=" + encodeURIComponent(src));
const html = JSON.stringify({
    playerStoryboardSpecRenderer: {
        spec:
            "https://i.ytimg.com/sb/" +
            id +
            "/storyboard3_L$L/$N.jpg?x=1|160#90#111#5#5#1000#M$M#sig",
    },
});
test("only canonical YouTube IDs and matching storyboard sheets", () => {
    assert.equal(videoId(src), id);
    assert.equal(videoId("https://www.youtube.com/watch?v=" + id), id);
    assert.equal(videoId("https://example.org/watch?v=" + id), undefined);
    assert.equal(
        storyboard(html.replace("i.ytimg.com", "example.org"), id),
        undefined
    );
    assert.equal(storyboard(html, "aaaaaaaaaaa"), undefined);
    assert.deepEqual(storyboard(html, id).frames, [5, 5, 2, 6]);
});
test("one upstream resolution for concurrent calls and no further upstream requests for cache hits", async (t) => {
    const kv = new Map();
    const env = {
        ASSETS: {
            fetch: async (r) =>
                r.url.endsWith("/data.json")
                    ? Response.json([{ trailer: { id } }])
                    : new Response(null, { status: 404 }),
        },
        CATALOG: {
            getWithMetadata: async (k) => kv.get(k) || {},
            get: async (k) => kv.get(k),
            put: async (k, value, { metadata, expirationTtl }) => {
                assert.equal(expirationTtl, undefined);
                kv.set(k, { value, metadata });
            },
        },
    };
    const bytes = new Uint8Array(3000);
    bytes.set([255, 216]);
    const f = t.mock.method(globalThis, "fetch", async (u) =>
        String(u).includes("youtube.com")
            ? new Response(html)
            : new Response(bytes, { headers: { "Content-Type": "image/jpeg" } })
    );
    for (const res of await Promise.all([
        motion(request, env),
        motion(request, env),
    ]))
        assert.equal(res.headers.get("X-Frames"), "5,5,2,6");
    assert.equal((await motion(request, env)).status, 200);
    assert.equal(
        (await motion(new URL(request.href.replace(id, "aaaaaaaaaaa")), env))
            .status,
        404
    );
    assert.equal(f.mock.callCount(), 2);
});

test("WASM crops and assembles a looping six-frame thumbnail", async () => {
    const { animate } = await import("../webp.js");
    const photon = await import("@cf-wasm/photon");
    const { default: sharp } = await import("sharp");
    const data = await sharp({
        create: { width: 480, height: 180, channels: 3, background: "#abc" },
    })
        .jpeg()
        .toBuffer();
    const animated = animate(photon, data, [3, 2, 0, 6]);
    const info = await sharp(animated, { animated: true }).metadata();
    assert.deepEqual(
        [info.width, info.pageHeight, info.pages, info.loop],
        [160, 90, 6, 0]
    );
});

import { page } from "../document.js";
import { trailerURL } from "../site/routes.js";
test("a title has a crawlable YouTube link only for a valid trailer", () => {
    const row = { title: "Test", slug: "test", phase: 1, trailer: { id } };
    const html = () => page([row], "/title/test/").content;
    assert.ok(html().includes('href="' + trailerURL(row) + '"'));
    for (const bad of ["bad&extra", undefined, "12345678901/"]) {
        row.trailer.id = bad;
        assert.equal(trailerURL(row), null);
        assert.ok(!html().includes("youtube.com"));
    }
});
