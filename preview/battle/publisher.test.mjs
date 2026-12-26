import test from "node:test";
import assert from "node:assert/strict";
import { describe } from "./publisher.js";

const color = { finish: "color" };

test("the comparison describes the visible side or sides", () => {
    const compare = (reveal) =>
        describe(color, null, { comparison: true, reveal });
    assert.match(compare(100).caption, /metal.*earlier model/);
    assert.doesNotMatch(compare(0).alt, /left|earlier/i);
    assert.match(compare(0).caption, /front/);
    assert.match(compare(50).alt, /left.*full color.*right/);
});

test("a study attributes thickness and reports the hollow, not a volume", () => {
    const shot = describe(color, null, { name: "cutaway", wall: 31.5 });
    assert.match(shot.alt, /37% of the diameter/);
    assert.match(shot.caption, /hypothetical.*31.5%.*37%/);
    assert.doesNotMatch(shot.alt, /Dots/);
    assert.match(
        describe(color, null, { name: "cutaway", cut: 98 }).alt,
        /section/
    );
    assert.doesNotMatch(
        describe(color, null, { name: "cutaway", cut: 0 }).alt,
        /section/
    );
});

test("names and spoilers stay separate from unlabeled descriptions", () => {
    const name = "Hidden place",
        selected = { name, placement: "Estimate" };
    assert.match(
        describe(color, selected).caption,
        /^Film spoilers.*Hidden place/
    );
    assert.doesNotMatch(describe(color, selected).alt, /Hidden place/);
    assert.match(describe(color, selected, null, 3).alt, /Hidden place/);
    for (const guide of [
        { name: "mystery" },
        { name: "evidence", step: "names" },
    ])
        assert.match(describe(color, null, guide).caption, /^Film spoilers/);
    const marks = [
        { el: { ariaLabel: "Visible" } },
        { el: { ariaLabel: name, hidden: true } },
    ];
    const landmark = describe(color, null, {
        marks,
        name: "evidence",
        step: "ledge",
        hatch: true,
    });
    assert.match(landmark.alt, /Visible/);
    assert.doesNotMatch(landmark.alt, /Hidden place/);
    assert.doesNotMatch(landmark.caption, /spoilers/);
    assert.match(describe(color, null, null, 7).alt, /Dots/);
    assert.doesNotMatch(describe(color).alt, /Dots/);
});

test("the reader can distinguish the far side, rim and a close view", () => {
    const back = { name: "evidence", step: "back", hatch: true };
    assert.match(
        describe({ ...color, camera: { yaw: Math.PI } }, null, back).alt,
        /imagined far side/
    );
    assert.doesNotMatch(
        describe({ ...color, camera: { yaw: 0 } }, null, back).alt,
        /imagined far side/
    );
    assert.match(describe({ ...color, view: "core" }).alt, /Ribs/);
    assert.match(describe({ ...color, camera: { zoom: 2 } }).alt, /Close view/);
});
