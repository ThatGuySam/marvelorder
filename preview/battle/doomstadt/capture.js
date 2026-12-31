// Browser half of render-city.cjs. Use the same lens, worker, geometry,
// photo textures and height limits as the interactive experience.
import { WebGLRenderer, Vector3 } from "three";
import { generate, makeCity, prepareTextures } from "./view.js";
import { decodeVisit, applyView } from "./camera.js";
import { plates } from "./references.js";
import { SLIT, HEIGHT, FRONT, DECK } from "./dimensions.js";

const renderer = new WebGLRenderer({ alpha: true, antialias: false });
document.body.style.margin = "0";
document.body.append(renderer.domElement);
const textures = prepareTextures(false);
const data = await generate(false);
const city = makeCity(renderer, data, textures, false, () => {});
await Promise.all([city.prepare(), city.ready]);
const c = city.camera;

function matchFront() {
    // Solve focal length and shift from two known points. The supplied
    // 640 × 797 crop has a 26 px sky margin and 590 px to the podium.
    const top = new Vector3(SLIT, HEIGHT, FRONT);
    const foot = new Vector3(0, DECK, 152);
    const span = ((top.clone().project(c).y - foot.project(c).y) * 797) / 2;
    c.fov =
        (2 *
            Math.atan((Math.tan((c.fov * Math.PI) / 360) * span) / 590) *
            180) /
        Math.PI;
    c.updateProjectionMatrix();
    const shift = (1 - top.project(c).y) * 0.5 - 26 / 797;
    c.setViewOffset(
        innerWidth,
        innerHeight,
        0,
        innerHeight * shift,
        innerWidth,
        innerHeight
    );
}

window.drawPlate = (name) => {
    const { angle = name, portrait, dusk = false } = plates[name];
    const view = decodeVisit(angle);
    if (!view) throw Error("Bad camera for " + name);
    renderer.setSize(innerWidth, innerHeight);
    c.clearViewOffset();
    applyView(c, view, innerWidth / innerHeight, data.heights);
    if (portrait) matchFront();
    const project = (x, y, z) => new Vector3(x, y, z).project(c).y;
    const check = () => [project(SLIT, HEIGHT, FRONT), project(0, DECK, 152)];
    const previous = check();
    for (let i = 0; i < 4; i++) city.render(i, !!view.inside, dusk);
    if (portrait) {
        const now = check();
        for (const [i, target] of [26, 616].entries()) {
            if (
                Math.abs(((1 - now[i]) * 797) / 2 - target) > 0.01 ||
                Math.abs(previous[i] - now[i]) > 1e-6
            )
                throw Error("Portrait crop changed during sampling");
        }
    }
};
