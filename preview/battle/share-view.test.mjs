import assert from "node:assert/strict";
import test from "node:test";
import {
    decodeCamera,
    embedMarkup,
    encodeCamera,
    projectURL,
    readSlug,
} from "./share-view.js";

const SITE = "https://marvelorder.com/battleworld/";
const front = { yaw: 0, pitch: 0, roll: 0, zoom: 1, focus: { x: 0, y: 0 } };
const shot = {
    yaw: -0.2094395,
    pitch: -0.0872665,
    roll: 0.1,
    zoom: 2.72,
    focus: { x: -0.338, y: 0.2401234 },
};
const shotText = encodeCamera(shot);

test("round trips a camera", () => {
    assert.equal(encodeCamera(front), "0,0,0,1,0,0.000000");
    assert.deepEqual(decodeCamera(encodeCamera(front)), front);
    assert.equal(shotText.split(",").length, 6);
    const result = decodeCamera(shotText);
    assert.equal(encodeCamera(result), shotText);
    // 10,000 pixels is a larger globe radius than a 4K display at 12x.
    for (const key of ["yaw", "pitch", "roll", "zoom"])
        assert.ok(Math.abs(result[key] - shot[key]) * 10000 < 0.1, key);
    for (const axis of ["x", "y"])
        assert.ok(
            Math.abs(result.focus[axis] - shot.focus[axis]) * 10000 < 0.1,
            axis
        );
});

test("wraps repeated spins", () => {
    for (const turns of [-20, -1, 1, 20]) {
        const spin = turns * 2 * Math.PI;
        const result = decodeCamera(
            encodeCamera({ ...front, yaw: 1 + spin, roll: -2 + spin })
        );
        assert.equal(result.yaw, 1);
        assert.equal(result.roll, -2);
    }
    for (const yaw of [-Math.PI, Math.PI]) {
        const text = encodeCamera({ ...front, yaw });
        assert.equal(encodeCamera(decodeCamera(text)), text);
    }
});

test("clamps pitch and zoom to the app limits", () => {
    const read = (change) =>
        decodeCamera(encodeCamera({ ...front, ...change }));
    assert.equal(read({ pitch: Math.PI / 2 }).pitch, 1.570796);
    assert.equal(read({ pitch: -9 }).pitch, -1.570796);
    assert.equal(read({ zoom: 0.1 }).zoom, 0.73);
    assert.equal(read({ zoom: 99 }).zoom, 12);
});

test("keeps rounded focus values inside the pan limit", () => {
    for (const zoom of [0.73, 1, 1.0000004, 1.18, 1.5, 2.72, 7.4, 10, 12]) {
        const limit = Math.min(0.9, Math.max(0, 1 - 1 / zoom));
        for (let i = 0; i < 360; i++) {
            const angle = (i * Math.PI) / 180;
            const focus = {
                x: limit * Math.cos(angle),
                y: limit * Math.sin(angle),
            };
            const text = encodeCamera({ ...front, zoom, focus });
            const result = decodeCamera(text);
            assert.ok(result, text);
            assert.equal(encodeCamera(result), text);
            assert.ok(Math.abs(result.focus.x - focus.x) < 2e-6, text);
            assert.ok(Math.abs(result.focus.y - focus.y) < 2e-6, text);
        }
    }
    const far = encodeCamera({ ...front, zoom: 2, focus: { x: 8, y: 0 } });
    assert.deepEqual(decodeCamera(far).focus, { x: 0.5, y: 0 });
});

test("does not encode incomplete or nonfinite cameras", () => {
    for (const camera of [
        undefined,
        null,
        {},
        { ...front, yaw: NaN },
        { ...front, roll: Infinity },
        { ...front, zoom: "2" },
        { ...front, focus: null },
        { ...front, focus: { x: 0 } },
    ])
        assert.equal(encodeCamera(camera), null);
});

test("rejects every cut-off or extended pose", () => {
    for (let i = 0; i < shotText.length; i++)
        assert.equal(decodeCamera(shotText.slice(0, i)), null);
    for (const extra of ["0", ",", ",0", " ", "\n", "&x=1"])
        assert.equal(decodeCamera(shotText + extra), null);
});

test("accepts exact limits and rejects values beyond them", () => {
    for (const text of [
        "3.141593,1.570796,-3.141593,12,0.9,0.000000",
        "0,-1.570796,0,0.73,0,0.000000",
        "0,0,0,2,0.5,0.000000",
    ])
        assert.ok(decodeCamera(text), text);
    for (const text of [
        "3.141594,0,0,1,0,0.000000",
        "0,1.570797,0,1,0,0.000000",
        "0,0,-3.141594,1,0,0.000000",
        "0,0,0,0.729999,0,0.000000",
        "0,0,0,12.000001,0,0.000000",
        "0,0,0,-1,0,0.000000",
        "0,0,0,1,0.000001,0.000000",
        "0,0,0,2,0.500001,0.000000",
        "0,0,0,12,0.9,0.100000",
    ])
        assert.equal(decodeCamera(text), null, text);
});

test("rejects malformed pose input", () => {
    for (const text of [
        null,
        undefined,
        7,
        {},
        [shotText],
        "",
        "NaN,0,0,1,0,0.000000",
        "Infinity,0,0,1,0,0.000000",
        "1e1,0,0,1,0,0.000000",
        "0x1,0,0,1,0,0.000000",
        "+1,0,0,1,0,0.000000",
        " 0,0,0,1,0,0.000000",
        ",0,0,1,0,0.000000",
        "0%2C0%2C0%2C1%2C0%2C0.000000",
        "<script>,0,0,1,0,0.000000",
        "9".repeat(100000),
    ])
        assert.equal(decodeCamera(text), null);
});

test("keeps the existing named link order", () => {
    assert.equal(
        projectURL({
            view: "core",
            finish: "color",
            pins: false,
            camera: shot,
            embed: true,
        }),
        SITE + "?view=core&finish=color&pins=0&embed=1"
    );
    assert.equal(
        projectURL({ view: "phoenix", finish: "metal", pins: true }),
        SITE + "?view=phoenix&finish=metal&pins=1"
    );
    assert.equal(
        projectURL({ finish: "color", location: "helios", embed: true }),
        SITE + "?finish=color&embed=1#film-3"
    );
});

test("shares a free camera with the explorer state", () => {
    const link = projectURL({
        finish: "metal",
        pins: false,
        camera: shot,
        location: "savage-land",
        explore: "cutaway",
        step: "under-plate",
        cut: 40,
        embed: true,
    });
    assert.equal(
        link,
        SITE +
            "?finish=metal&pins=0&pose=" +
            shotText +
            "&explore=cutaway&step=under-plate&cut=40&embed=1#film-2"
    );
    const url = new URL(link);
    assert.deepEqual(
        decodeCamera(url.searchParams.get("pose")),
        decodeCamera(shotText)
    );
    assert.equal(url.hash, "#film-2");
});

test("accepts each explorer mode, step and cut limit", () => {
    for (const explore of ["reconstruction", "evidence", "mystery", "cutaway"])
        assert.equal(
            projectURL({ finish: "gold", explore }),
            SITE + "?finish=gold&explore=" + explore
        );
    for (const step of ["0", "9", "shelf", "plate-2"])
        assert.equal(
            projectURL({ finish: "gold", step }),
            SITE + "?finish=gold&step=" + step
        );
    for (const cut of [0, 100])
        assert.equal(
            projectURL({ finish: "gold", cut }),
            SITE + "?finish=gold&cut=" + cut
        );
});

test("drops invalid and unknown state", () => {
    const plain = SITE + "?finish=gold";
    assert.equal(projectURL(), plain);
    assert.equal(projectURL({ finish: "gold&x=1" }), plain);
    for (const state of [
        { view: "unknown" },
        { view: "core&embed=1" },
        { camera: { ...front, yaw: NaN } },
        { location: "" },
        { location: "Helios" },
        { location: "a--b" },
        { location: '"><script>' },
        { location: "a".repeat(65) },
        { explore: "spoilers" },
        { step: "10" },
        { step: "Two" },
        { step: "a&b" },
        { step: 3 },
        { cut: -1 },
        { cut: 101 },
        { cut: 1.5 },
        { cut: "50" },
        { spoilers: true },
        { consent: "1" },
    ])
        assert.equal(projectURL({ finish: "gold", ...state }), plain);
});

test("builds a lazy responsive iframe that keeps the shot", () => {
    const url = projectURL({
        finish: "color",
        pins: false,
        camera: shot,
        location: "helios",
        embed: true,
    });
    const html = embedMarkup(url);
    assert.match(
        html,
        /^<iframe title="Battleworld" src="[^"]+" [^<>]+><\/iframe>$/
    );
    assert.match(html, /min-height:460px/);
    assert.match(html, / loading="lazy" /);
    assert.match(html, /width:100%;height:auto;aspect-ratio:16\/9/);
    assert.match(html, /finish=color&amp;pins=0&amp;pose=/);
    const src = html.match(/ src="([^"]+)"/)[1];
    assert.equal(src.replaceAll("&amp;", "&"), url);
});

test("escapes text that could leave the iframe attribute", () => {
    const html = embedMarkup("https://example.com/?a=1&b=\"'><script>");
    assert.ok(
        html.includes(
            'src="https://example.com/?a=1&amp;b=&quot;&#39;&gt;&lt;script&gt;"'
        )
    );
    assert.doesNotMatch(html, /<script>/);
});

test("Public film links conceal names, including evidence steps", () => {
    for (const slug of ["avalon-film", "savage-land", "helios"]) {
        const url = projectURL({
            explore: "evidence",
            step: slug,
            location: slug,
        });
        assert.ok(!url.includes(slug));
        assert.equal(readSlug(new URL(url).searchParams.get("step")), slug);
        assert.equal(readSlug(new URL(url).hash.slice(1)), slug);
        assert.equal(readSlug(slug), slug);
        assert.match(embedMarkup(url), /height="650".*min-height:650px/);
    }
    assert.equal(readSlug("avalon"), "avalon");
});
