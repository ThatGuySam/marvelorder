import sharp from "sharp";
// Pack the overview into one small download. The full-size logo is only
// needed once its release moves onto the near rail.
export async function atlas(root: string, rows) {
    const tiles = [],
        positions = new Map();
    for (const row of rows) {
        if (!row.logo || !row.box) continue;
        if (!positions.has(row.logo)) {
            const [left, top, width, height, brightness] = row.box;
            const tile = await sharp(root + row.logo)
                .extract({ left, top, width, height })
                .resize(128, 76, { fit: "inside" })
                .modulate({ brightness: Number(brightness) })
                .png()
                .toBuffer({ resolveWithObject: true });
            const x = (tiles.length % 14) * 130,
                y = Math.floor(tiles.length / 14) * 78;
            tiles.push({ input: tile.data, left: x, top: y });
            positions.set(row.logo, [x, y, tile.info.width, tile.info.height]);
        }
        row.tile = positions.get(row.logo);
    }
    if (tiles.length)
        await sharp({
            create: {
                width: 14 * 130,
                height: Math.ceil(tiles.length / 14) * 78,
                channels: 4,
                background: "#00000000",
            },
        })
            .composite(tiles)
            .webp({ quality: 92 })
            .toFile(root + "overview.webp");
    return rows;
}
