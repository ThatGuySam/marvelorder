import { strict as assert } from "node:assert";
import test from "node:test";
import { encode, exterior, interior } from "./doomstadt/portable.mjs";
import worker from "./worker.js";

// Exercise the same bytes offered to download. These files must open
// entirely offline, including their textures and the named viewpoints.
test("Portable models carry the city, tower and court without sidecar files", async () => {
    const before = globalThis.FileReader;
    for (const [build, shots, minFaces] of [
        [
            exterior,
            ["skyline", "gate", "crown", "garden", "arena", "market", "map"],
            900000,
        ],
        [() => exterior(true), ["gate", "crown"], 29000],
        [interior, ["court"], 54000],
    ]) {
        const data = await encode(build());
        assert.equal(globalThis.FileReader, before);
        assert.equal(data.toString("ascii", 0, 4), "glTF");
        assert.equal(data.readUInt32LE(4), 2);
        assert.equal(data.readUInt32LE(8), data.length);
        assert.equal(data.toString("ascii", 16, 20), "JSON");
        const end = 20 + data.readUInt32LE(12);
        const glb = JSON.parse(data.toString("utf8", 20, end));
        assert.equal(data.readUInt32LE(end), data.length - end - 8);
        assert.deepEqual(glb.buffers, [{ byteLength: data.length - end - 8 }]);
        assert.deepEqual(
            glb.cameras.map((c) => c.name),
            shots
        );
        for (const image of glb.images) {
            assert.equal(image.uri, undefined);
            const block = glb.bufferViews[image.bufferView];
            assert.equal(image.mimeType, "image/jpeg");
            assert.equal(data.readUInt16BE(end + 8 + block.byteOffset), 0xffd8);
        }
        const finishes = glb.materials.map((m) => m.name);
        for (const name of ["marble", "gold", "brass", "amber"])
            assert.ok(finishes.includes(name));
        assert.ok(glb.images.length >= 2);
        const city = shots.includes("map");
        if (city) {
            for (const name of ["clerestory", "ribbed"]) {
                assert.ok(finishes.includes(name));
            }
        }
        let instances = 0;
        let count = 0;
        for (const node of glb.nodes) {
            if (node.mesh === undefined) continue;
            const attributes =
                node.extensions?.EXT_mesh_gpu_instancing?.attributes;
            const n = attributes
                ? glb.accessors[attributes.TRANSLATION].count
                : 1;
            if (attributes) {
                assert.equal(glb.accessors[attributes.SCALE].count, n);
                assert.equal(glb.accessors[attributes.ROTATION].count, n);
                instances += n;
            }
            for (const face of glb.meshes[node.mesh].primitives) {
                const mat = glb.materials[face.material];
                assert.ok(mat);
                const pos = glb.accessors[face.attributes.POSITION];
                if (
                    mat.pbrMetallicRoughness?.baseColorTexture ||
                    mat.emissiveTexture
                )
                    assert.equal(
                        glb.accessors[face.attributes.TEXCOORD_0]?.count,
                        pos.count,
                        mat.name + " needs one texture coordinate per vertex"
                    );
                assert.ok([...pos.min, ...pos.max].every(Number.isFinite));
                assert.equal(
                    glb.accessors[face.attributes.NORMAL].count,
                    pos.count
                );
                count +=
                    ((face.indices === undefined
                        ? pos
                        : glb.accessors[face.indices]
                    ).count *
                        n) /
                    3;
            }
        }
        assert.ok(count >= minFaces);
        assert.ok(city ? instances > 35000 : instances === 0);
    }
});
test("Only existing local GLB assets are served as model downloads", async () => {
    const env = {
        ASSETS: {
            async fetch(req) {
                const path = new URL(req.url).pathname;
                return path === "/doomstadt.glb"
                    ? new Response("glTF", { headers: { etag: "1234" } })
                    : path === "/index.html"
                      ? new Response("index")
                      : new Response(null, { status: 404 });
            },
        },
    };
    const request = (path) =>
        worker.fetch(
            new Request("https://example.org/battleworld/" + path),
            env
        );
    const glb = await request("doomstadt.glb?x=1");
    assert.equal(glb.headers.get("content-type"), "model/gltf-binary");
    assert.equal(
        glb.headers.get("content-disposition"),
        'attachment; filename="doomstadt.glb"'
    );
    assert.equal(glb.headers.get("etag"), "1234");
    assert.equal(await glb.text(), "glTF");
    assert.equal((await request("missing.glb")).status, 404);
    assert.equal((await request("foo/doomstadt.glb")).status, 404);
    assert.equal((await request("")).headers.get("content-disposition"), null);
});
