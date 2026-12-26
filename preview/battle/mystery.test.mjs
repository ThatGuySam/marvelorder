import assert from "node:assert/strict";
import test from "node:test";
import { renderMystery, story } from "./mystery.js";

// Just enough DOM to render a step without a browser.
class FakeNode {
    constructor(tag) {
        this.tag = tag;
        this.children = [];
    }
    append(...children) {
        this.children.push(...children);
    }
    replaceChildren(...children) {
        this.children = children;
    }
    all(tag) {
        return this.children.flatMap((child) =>
            typeof child === "string"
                ? []
                : [...(child.tag === tag ? [child] : []), ...child.all(tag)]
        );
    }
    querySelector(tag) {
        return this.all(tag)[0] ?? null;
    }
    focus() {
        document.activeElement = this;
    }
    get textContent() {
        return this.children
            .map((child) =>
                typeof child === "string" ? child : child.textContent
            )
            .join("");
    }
}
globalThis.document = {
    activeElement: null,
    createElement: (tag) => new FakeNode(tag),
};

function mount(step) {
    const root = new FakeNode("section");
    const steps = [];
    const shown = [];
    const options = {
        advance(next) {
            steps.push(next);
            renderMystery(root, next, options);
        },
        show: (...args) => shown.push(args),
    };
    renderMystery(root, step, options);
    const press = (label) => {
        const button = root
            .all("button")
            .find((b) => b.textContent === label);
        assert.ok(button, "No button named " + label);
        button.onclick();
    };
    return { root, steps, shown, press };
}

// Every step a reader can reach from the start, with some steps removed.
function reachable(...removed) {
    const seen = new Set();
    const queue = ["start"];
    while (queue.length) {
        const step = queue.pop();
        if (seen.has(step) || removed.includes(step)) continue;
        seen.add(step);
        queue.push(...story[step].actions.map(([, next]) => next));
    }
    return seen;
}

const twists = ["twist-a", "twist-b", "twist-c"];

test("Every step is reachable and every action leads somewhere", () => {
    for (const [step, node] of Object.entries(story)) {
        assert.ok(node.actions.length >= 2 && node.actions.length <= 3, step);
        for (const [, next] of node.actions)
            assert.ok(Object.hasOwn(story, next), step + " to " + next);
    }
    assert.deepEqual([...reachable()].sort(), Object.keys(story).sort());
});

test("Readers see both clues and make a choice before the twist", () => {
    // Each second clue needs the opposite first clue.
    assert.ok(!reachable("clue-a").has("clue-b-next"));
    assert.ok(!reachable("clue-b").has("clue-a-next"));
    assert.ok(!reachable("clue-a-next", "clue-b-next").has("compare"));
    const undecided = reachable("compare");
    for (const step of [...twists, "blend", "open"])
        assert.ok(!undecided.has(step), step);
    assert.ok(!reachable(...twists).has("blend"));
    assert.ok(!reachable("blend").has("open"));
});

test("Devil Dinosaur stays hidden until the twist", () => {
    for (const step of Object.keys(story)) {
        const { root } = mount(step);
        assert.equal(
            /Devil Dinosaur/.test(root.textContent),
            twists.includes(step),
            step
        );
    }
});

test("Shared slugs do not give away the film", () => {
    for (const step of Object.keys(story))
        assert.doesNotMatch(step, /savage|greenland|hulk|dino|reed|doom/i);
});

test("A full playthrough renders each step and moves focus to it", () => {
    const { root, steps, shown, press } = mount(null);
    for (const label of [
        "Follow the Hulks",
        "Hear the other side",
        "Compare them",
        "The dinosaur",
        "Could it be both?",
        "What did the director say?",
    ]) {
        press(label);
        assert.equal(document.activeElement, root.querySelector("h3"));
        assert.equal(root.all("h3").length, 1);
    }
    assert.deepEqual(steps, [
        "clue-b",
        "clue-a-next",
        "compare",
        "twist-a",
        "blend",
        "open",
    ]);
    assert.deepEqual(shown, [
        ["both", false],
        ["greenland", true],
        ["savage-land", true],
        ["both", true],
        ["greenland", true],
        ["both", true],
        ["both", true],
    ]);
    assert.match(root.textContent, /wouldn’t confirm/);
});

test("Missing and unknown steps open the start", () => {
    for (const step of [null, undefined, "", "nope", "constructor"]) {
        const { root, steps, shown } = mount(step);
        assert.equal(root.querySelector("h3").textContent, story.start.title);
        assert.deepEqual(steps, []);
        assert.deepEqual(shown, [["both", false]]);
    }
});

test("The comparison puts both places in one table", () => {
    const { root } = mount("compare");
    const headings = root
        .all("th")
        .filter((th) => th.scope === "col")
        .map((th) => th.textContent);
    assert.deepEqual(headings, ["Greenland", "Savage Land"]);
    assert.equal(root.all("a").length, 2);
});

test("Links open safely and every step after the start has a source", () => {
    for (const step of Object.keys(story)) {
        const links = mount(step).root.all("a");
        assert.equal(links.length > 0, step !== "start", step);
        for (const a of links) {
            assert.match(a.href, /^https:\/\//);
            assert.equal(a.target, "_blank");
            assert.equal(a.rel, "noopener");
        }
    }
    assert.match(mount("open").root.querySelector("a").href, /^https:\/\/ew\.com\//);
});
