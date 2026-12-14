// One draw per surface color. Expand each instance once on entry, keeping the
// original Three.js geometry untouched so revisiting an engine is lossless.
export function bake(T, group) {
    group.updateWorldMatrix(true, true);
    const batches = new Map();
    group.traverseVisible((mesh) => {
        if (!mesh.isMesh) return;
        const { geometry, material } = mesh;
        if (!material.visible) return;
        const { position, color } = geometry.attributes;
        const vertexColors = material.vertexColors && color;
        const count = mesh.isInstancedMesh ? mesh.count : 1;
        for (let i = 0; i < count; i++) {
            const world = mesh.matrixWorld.clone();
            const tint = material.color.clone();
            if (mesh.isInstancedMesh) {
                const local = new T.Matrix4();
                mesh.getMatrixAt(i, local);
                world.multiply(local);
                if (mesh.instanceColor) {
                    const instance = new T.Color();
                    mesh.getColorAt(i, instance);
                    tint.multiply(instance);
                }
            }
            const key = [
                material.id,
                tint.r,
                tint.g,
                tint.b,
                !!vertexColors,
            ].join(",");
            if (!batches.has(key)) {
                const emission = material.emissive
                    ?.clone()
                    .multiplyScalar(material.emissiveIntensity);
                batches.set(key, {
                    color: material.isMeshBasicMaterial
                        ? [0, 0, 0]
                        : tint.toArray(),
                    emissive: material.isMeshBasicMaterial
                        ? tint.toArray()
                        : emission?.toArray() ?? [0, 0, 0],
                    vertexColors,
                    vertices: 0,
                    elements: 0,
                    parts: [],
                });
            }
            const batch = batches.get(key);
            batch.vertices += position.count;
            batch.elements += geometry.index?.count ?? position.count;
            batch.parts.push({ geometry, world });
        }
    });

    const point = new T.Vector3();
    const normalMatrix = new T.Matrix3();
    return Array.from(batches.values(), (batch) => {
        const positions = new Float32Array(batch.vertices * 3);
        const normals = new Float32Array(batch.vertices * 3);
        const indices = new Uint32Array(batch.elements);
        const colors = batch.vertexColors
            ? new Float32Array(batch.vertices * 4)
            : null;
        let vertex = 0,
            element = 0;
        for (const { geometry, world } of batch.parts) {
            const { position, normal, color } = geometry.attributes;
            const { index } = geometry;
            normalMatrix.getNormalMatrix(world);
            const count = index?.count ?? position.count;
            for (let i = 0; i < count; i++)
                indices[element++] = vertex + (index ? index.getX(i) : i);
            for (let i = 0; i < position.count; i++, vertex++) {
                point
                    .fromBufferAttribute(position, i)
                    .applyMatrix4(world)
                    .toArray(positions, vertex * 3);
                point
                    .fromBufferAttribute(normal, i)
                    .applyNormalMatrix(normalMatrix)
                    .toArray(normals, vertex * 3);
                if (colors) {
                    point
                        .fromBufferAttribute(color, i)
                        .toArray(colors, vertex * 4);
                    colors[vertex * 4 + 3] = 1;
                }
            }
        }
        return {
            positions,
            normals,
            indices,
            colors,
            color: batch.color,
            emissive: batch.emissive,
        };
    });
}
