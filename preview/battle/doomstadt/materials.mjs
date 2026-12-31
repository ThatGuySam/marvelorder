// The site's lighting is evaluated in GLSL. For interchange, use core
// glTF metallic/roughness materials with a few self-contained image maps.
import * as T from "three";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

// sRGB, roughness, metalness, emissive strength and optional map
const finishes = {
    stone: [0xbab2a1],
    house: [0xffffff, 0.72, 0, 0, "bay"],
    palace: [0xf3efe9, 0.35, 0.06, 0, "marble"],
    brass: [0xbd8236, 0.38, 0.64],
    bronze: [0x96734c, 0.34, 0.63],
    recess: [0x232724],
    roof: [0xa9a394],
    slate: [0x474f58],
    grass: [0x697348],
    water: [0x357075, 0.18, 0.29],
    walk: [0x988e7f],
    fabric: [0x215340],
    gold: [0xf6ae44, 0.23, 0.73, 0.043],
    leaf: [0x495629],
    iron: [0x343837, 0.44, 0.32],
    lamp: [0xffdf9f, 0.25, 0.11, 0.83],
    stair: [0xe3d9c7],
    bark: [0x60402e],
    bloom: [0xb2764d],
    seal: [0xffecb1, 0.15, 0.23, 0.94],
    marble: [0xebe5db, 0.31, 0.01, 0, "marble"],
    amber: [0xffefa9, 0.23, 0.05, 0.62, "amber"],
    jamb: [0x9f9b91],
    emerald: [0x1d6646, 0.21, 0.14, 0.27, "amber"],
    sand: [0xc5a572],
    tile: [0x5e554d],
    copper: [0x4a7e76, 0.38, 0.41],
    glass: [0x343b44, 0.21, 0.21],
    awning: [0x9f4a38],
    shingle: [0x56565c],
    ribbed: [0xffffff, 0.41, 0.39, 0, "ribs"],
    clerestory: [0x8db7bf, 0.22, 0.26, 0.041, "amber"],
    alabaster: [0xfffcf3, 0.37, 0.02, 0, "marble"],
    velvet: [0xc7bcb4],
    linen: [0xfffcf5],
    mosaic: [0xffbd54, 0.27, 0.03, 0.57, "amber"],
    reveal: [0x6a4932, 0.47, 0.37],
    screen: [0xffe2ac, 0.29, 0.06, 0.62, "amber"],
    light: [0xfff1e0, 0.38, 0, 0.79],
    floor: [0xfffcf3, 0.23, 0.08, 0, "marble"],
    cypress: [0x354324],
    oak: [0x65733a],
    ash: [0x868039],
};
export const mapName = (name) => finishes[name]?.[4];
export function palette() {
    return Object.fromEntries(
        Object.entries(finishes).map(
            ([
                name,
                [color, roughness = 0.73, metalness = 0, strength = 0],
            ]) => [
                name,
                new T.MeshStandardMaterial({
                    name,
                    color,
                    roughness,
                    metalness,
                    side: T.DoubleSide,
                    emissive: color,
                    emissiveIntensity: strength,
                }),
            ]
        )
    );
}

async function image(name) {
    if (name === "marble")
        return sharp(
            fileURLToPath(new URL("./assets/calacatta.webp", import.meta.url))
        )
            .resize(1024)
            .jpeg({ quality: 91 })
            .toBuffer();
    const patterns = {
        bay: `
    <rect fill="#e4dcc9" width="128" height="128"/>
    <path fill="#b1a99b" d="M0 4H128V9H0Z M29 20H99V105H29Z"/>
    <path fill="#f9efda" d="M31 20H97V103H31Z"/>
    <path fill="#343435" d="M36 25H92V100H36Z"/>
    <path fill="#536268" d="M41 31H92V100H41Z"/>
    <path fill="#cdbaa1" d="M62 25H66V100H62Z M36 45H92V49H36Z"/>
    <path fill="#9b8e7c" d="M27 103H101V111H27Z"/>
    <path fill="#faf0dc" d="M26 100H102V106H26Z"/>`,
        ribs: `
    <rect fill="#d5cebc" width="128" height="128"/>
    <path fill="#8f7a5c" d="M0 0H12V128H0Z M116 0H128V128H116Z"/>
    <path fill="#deaf5b" d="M0 0H8V128H0Z M120 0H128V128H120Z"/>
    <path stroke="#776a5a" stroke-width="2" d="M0 0H128 M0 128H128"/>`,
        amber: `
    <rect fill="#fff0cf" width="128" height="128"/>
    <path fill="#edca80" d="M0 64L64 0L128 64L64 128Z"/>
    <g fill="none" stroke="#865229" stroke-width="3">
      <path d="M0 0L128 128M128 0L0 128M0 64L64 0L128 64L64 128Z"/>
      <path d="M31 64L64 31L97 64L64 97ZM0 0H128V128H0Z"/>
      <circle cx="64" cy="64" r="23"/>
    </g>`,
    };
    const pattern = patterns[name];
    if (!pattern) throw Error("Missing portable texture " + name);
    return sharp(
        Buffer.from(
            `<svg width="128" height="128" xmlns="http://www.w3.org/2000/svg">${pattern}</svg>`
        )
    )
        .jpeg({ quality: 95, chromaSubsampling: "4:4:4" })
        .toBuffer();
}

// Give the exporter encoded JPEG bytes instead of a browser canvas.
// Each map is stored only once, even when the marble tint changes.
export function embeddedMaps(writer) {
    const json = writer.json;
    const textures = new Map();
    return {
        // Match the camera name and its transform node. Some DCCs show only
        // the former, which Three otherwise labels "PerspectiveCamera".
        writeNode(object, out) {
            if (object.isCamera && out.camera !== undefined)
                json.cameras[out.camera].name = object.name;
        },
        async writeMaterialAsync(material, out) {
            const name = mapName(material.name);
            if (!name) return;
            if (!textures.has(name)) {
                const bufferView = await writer.processBufferViewImage(
                    new Blob([await image(name)])
                );
                const source =
                    (json.images ??= []).push({
                        name,
                        mimeType: "image/jpeg",
                        bufferView,
                    }) - 1;
                const wrap = name === "marble" ? 33648 : 10497;
                const sampler =
                    (json.samplers ??= []).push({ wrapS: wrap, wrapT: wrap }) -
                    1;
                textures.set(
                    name,
                    (json.textures ??= []).push({ source, sampler }) - 1
                );
            }
            const index = textures.get(name);
            out.pbrMetallicRoughness.baseColorTexture = { index };
            if (material.emissiveIntensity) out.emissiveTexture = { index };
        },
    };
}
