// =====================================================================
//  3D BÖLÜM — 2D karo haritasından küp bloklar, dikenler, lav, merdiven
//  ve arka plan dekoru üretir. Dokular bölümün 2D karo setinden alınır,
//  yani karo PNG'sini değiştirirsen 3D bloklar da değişir.
// =====================================================================
import {
    MeshBuilder, StandardMaterial, DynamicTexture, Texture, Color3, Matrix, Mesh, TransformNode
} from '@babylonjs/core';
import { T } from '../levels/legend.js';
import { VIEW3D } from '../config/models3d.js';

function hexColor(h) { return Color3.FromHexString('#' + (h >>> 0).toString(16).padStart(6, '0')); }

/** Karo setinden tek bir 32x32 kareyi doku yapar. */
function tileTexture(scene, img, index, name) {
    const t = new DynamicTexture(name, { width: 32, height: 32 }, scene, false, Texture.NEAREST_SAMPLINGMODE);
    const ctx = t.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 32, 32);
    ctx.drawImage(img, index * 32, 0, 32, 32, 0, 0, 32, 32);
    t.update(true);
    t.hasAlpha = true;
    t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
    return t;
}

function material(scene, name, tex, opts = {}) {
    const m = new StandardMaterial(name, scene);
    m.diffuseTexture = tex;
    m.specularColor = new Color3(0.05, 0.05, 0.05);
    if (opts.glow) { m.emissiveTexture = tex; m.emissiveColor = new Color3(1, 1, 1); m.disableLighting = true; }
    if (opts.alpha) { m.useAlphaFromDiffuseTexture = true; m.backFaceCulling = false; }
    if (opts.dim) m.diffuseColor = new Color3(opts.dim, opts.dim, opts.dim);
    return m;
}

/**
 * gs: GameScene. Döndürür: { root, update(dt), dispose() }
 */
export function buildLevel(scene, gs) {
    const root = new TransformNode('level', scene);
    const lv = gs.lv;
    const theme = gs.def.theme;
    const rows = lv.tiles.length, cols = lv.tiles[0].length;
    const depth = VIEW3D.tileDepth;
    const zc = depth / 2;                      // blokların ön yüzü z=0
    const imgKey = gs.layer?.tileset?.[0]?.image?.key;
    const img = gs.textures.get(imgKey).getSourceImage();
    const id = gs.stageId;
    const tex = {};
    const disposables = [];
    const getTex = (i) => (tex[i] ??= tileTexture(scene, img, i, `t_${id}_${i}`));

    // her karo tipi için tek bir taban mesh + "thin instance" (çok hızlı)
    const bases = {};
    const cells = {};
    const makeBase = (type) => {
        let m;
        switch (type) {
            case T.ONEWAY:
                m = MeshBuilder.CreateBox('oneway', { width: 1, height: 10 / 32, depth }, scene);
                m.material = material(scene, 'm_ow', getTex(type));
                m.bakeTransformIntoVertices(Matrix.Translation(0, 0.5 - 5 / 32, 0));
                break;
            case T.LADDER:
                m = MeshBuilder.CreatePlane('ladder', { size: 1 }, scene);
                m.material = material(scene, 'm_ld', getTex(type), { alpha: true });
                m.bakeTransformIntoVertices(Matrix.Translation(0, 0, depth * 0.35));
                break;
            case T.SPIKE: {
                const parts = [];
                for (let k = 0; k < 4; k++) {
                    const c = MeshBuilder.CreateCylinder('sp', { height: 0.6, diameterTop: 0, diameterBottom: 0.24, tessellation: 4 }, scene);
                    c.position.set(-0.375 + k * 0.25, -0.2, 0);
                    parts.push(c);
                    for (const zz of [-0.3, 0.3]) {
                        const c2 = c.clone('sp2'); c2.position.z = zz * depth; parts.push(c2);
                    }
                }
                const base = MeshBuilder.CreateBox('spb', { width: 1, height: 0.12, depth }, scene);
                base.position.y = -0.44;
                parts.push(base);
                m = Mesh.MergeMeshes(parts, true);
                const sm = new StandardMaterial('m_sp', scene);
                sm.diffuseColor = new Color3(0.85, 0.85, 0.9);
                sm.specularColor = new Color3(0.7, 0.7, 0.7);
                m.material = sm;
                m.convertToFlatShadedMesh();
                break;
            }
            case T.LAVA:
                m = MeshBuilder.CreateBox('lava', { width: 1, height: 1, depth }, scene);
                m.material = material(scene, 'm_lava', getTex(type), { glow: true });
                break;
            case T.ICE: {
                m = MeshBuilder.CreateBox('ice', { width: 1, height: 1, depth }, scene);
                const im = material(scene, 'm_ice', getTex(type));
                im.specularColor = new Color3(0.9, 0.95, 1); im.specularPower = 48;
                m.material = im;
                break;
            }
            default:
                m = MeshBuilder.CreateBox('solid' + type, { width: 1, height: 1, depth }, scene);
                m.material = material(scene, 'm_' + type, getTex(type));
        }
        m.parent = root;
        m.isPickable = false;
        m.alwaysSelectAsActiveMesh = true;   // birkaç taban mesh var, kırpmaya gerek yok
        return m;
    };

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const t = lv.tiles[r][c];
            if (t === undefined || t < 0) continue;
            (bases[t] ??= makeBase(t));
            (cells[t] ??= []).push(c + 0.5, -(r + 0.5), zc);
        }
    }
    // tüm örnekleri tek seferde GPU'ya gönder (tek tek eklemek bazı örnekleri kaçırıyordu)
    for (const [type, pts] of Object.entries(cells)) {
        const n = pts.length / 3, buf = new Float32Array(n * 16);
        for (let i = 0; i < n; i++) {
            Matrix.Translation(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]).copyToArray(buf, i * 16);
        }
        bases[type].thinInstanceSetBuffer('matrix', buf, 16, true);
        bases[type].thinInstanceRefreshBoundingInfo(false);
    }

    // ---------------- arka plan: koyu duvar + dekor sütunları ----------------
    if (VIEW3D.backdrop) {
        const wallTex = tileTexture(scene, img, T.SOLID, 'wall_' + id);
        wallTex.uScale = cols + 40; wallTex.vScale = rows + 24;
        const wall = MeshBuilder.CreatePlane('wall', { width: cols + 40, height: rows + 24 }, scene);
        const wm = material(scene, 'm_wall', wallTex, { dim: 0.28 });
        wm.emissiveColor = hexColor(theme.bg).scale(0.6);
        wall.material = wm;
        wall.position.set(cols / 2, -rows / 2, depth + 5);
        wall.parent = root;
        disposables.push(wallTex);

        const colTex = tileTexture(scene, img, T.SOLID, 'col_' + id);
        const pillar = MeshBuilder.CreateBox('pillar', { width: 1, height: 1, depth: 1 }, scene);
        pillar.material = material(scene, 'm_pillar', colTex, { dim: 0.45 });
        pillar.parent = root;
        pillar.alwaysSelectAsActiveMesh = true;
        let seed = 7 + id.length * 13;
        const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
        const pm = [];
        for (let c = 2; c < cols; c += 3 + Math.floor(rnd() * 4)) {
            const h = 2 + Math.floor(rnd() * (rows - 2));
            const z = depth + 1.5 + rnd() * 2.5;
            const w = 1 + Math.floor(rnd() * 2);
            const m = Matrix.Scaling(w, h, 1).multiply(Matrix.Translation(c + w / 2, -rows + h / 2, z));
            pm.push(m);
        }
        const pbuf = new Float32Array(pm.length * 16);
        pm.forEach((m, i) => m.copyToArray(pbuf, i * 16));
        pillar.thinInstanceSetBuffer('matrix', pbuf, 16, true);
        pillar.thinInstanceRefreshBoundingInfo(false);
    }

    // ---------------- hareketli dokular ----------------
    let t = 0;
    const update = (dt) => {
        t += dt;
        if (tex[T.LAVA]) tex[T.LAVA].uOffset = (t * 0.25) % 1;
        if (tex[T.CONV_L]) tex[T.CONV_L].uOffset = (t * 0.8) % 1;
        if (tex[T.CONV_R]) tex[T.CONV_R].uOffset = (-t * 0.8) % 1;
    };

    const dispose = () => {
        root.dispose(false, true);
        for (const x of Object.values(tex)) x.dispose();
        for (const x of disposables) x.dispose();
    };
    return { root, update, dispose, cols, rows };
}
