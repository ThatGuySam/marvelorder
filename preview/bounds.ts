import sharp from "sharp";
// Ignore transparent poster margins and faint compression specks when fitting marks.
export async function bounds(file: string) {
    const {
        data,
        info: { width, height },
    } = await sharp(file)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
    let left = width,
        top = height,
        right = 0,
        bottom = 0,
        total = 0,
        count = 0;
    for (let j = 0; j < data.length; j += 4) {
        if (data[j + 3] < 100) continue;
        const x = (j / 4) % width,
            y = Math.floor(j / 4 / width);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
        total += Math.max(data[j], data[j + 1], data[j + 2]);
        count++;
    }
    if (!count) return;
    return [
        left,
        top,
        right - left + 1,
        bottom - top + 1,
        Math.min(3, Math.max(1, 138 / (total / count))).toFixed(2),
    ];
}
