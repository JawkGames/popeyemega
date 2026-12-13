import { MeshBuilder, StandardMaterial, Texture, Color3, VertexBuffer } from '@babylonjs/core';

// One atlas per scene. Vary the frame per emitter without cloning the material.
const materials = new WeakMap();
export function fireSheet(scene, mesh = null) {
    let material = materials.get(scene);
    if (!material) {
        material = new StandardMaterial('combustion', scene);
        const atlas = new Texture('assets/materials/combustion.webp', scene, true, true, Texture.BILINEAR_SAMPLINGMODE);
        atlas.hasAlpha = true;
        material.diffuseTexture = atlas;
        material.useAlphaFromDiffuseTexture = true;
        material.disableLighting = true;
        material.emissiveColor = Color3.White();
        material.backFaceCulling = false;
        material.disableDepthWrite = true;
        materials.set(scene, material);
    }
    const plane = mesh || MeshBuilder.CreatePlane('fire', { size: 1, updatable: true }, scene);
    plane.isPickable = false;
    plane.material = material;
    const uv = new Float32Array(8);
    let previous = -1;
    return { plane, update(time) {
        const frame = (Math.floor(time*28) + plane.uniqueId*7) & 31;
        if (previous === frame) return;
        previous = frame;
        const u = (frame%8)/8, v = .75 - (frame>>3)/4;
        const l=u+.001, r=u+.124, b=v+.001, t=v+.249;
        uv.set([l,b,r,b,r,t,l,t]);
        plane.updateVerticesData(VertexBuffer.UVKind, uv);
    }};
}
