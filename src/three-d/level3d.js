// 3D platforms share meshes by tile type, including exposed metal edges.
import { piers } from './backdrop.js';
import { surface, iceSurface } from './surfaces.js';
import {
    MeshBuilder, StandardMaterial, Color3, Matrix, Mesh, TransformNode, Vector4
} from '@babylonjs/core';
import { TILE, SCREEN_COLS, CONVEYOR_SPEED } from '../config/game.js';
import { T, SOLID_TILES } from '../levels/legend.js';
import { VIEW3D } from '../config/models3d.js';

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
    const tex = {};
    const getTex = (i) => (tex[i] ??= surface(scene, img, i, theme));

    // Uzun rotalarda görüş dışında kalan blokları GPU'ya göndermemek için
    // iki ekranlık parçalara ayır. Tüm parçalar aynı dokuları paylaşır.
    const chunks = new Map();
    const add = (type, c, r) => {
        const key = type + '/' + Math.floor(c / (SCREEN_COLS * 2));
        if (!chunks.has(key)) chunks.set(key, { type, points: [] });
        chunks.get(key).points.push(c + .5, -(r + .5), zc);
    };
    const makeBase = (type) => {
        let m;
        switch (type) {
            case 'edge': {
                m = MeshBuilder.CreateBox('edge', {width:1,height:.09,depth:depth+.045},scene);
                const edge = material(scene,'edge',getTex(type));
                edge.emissiveColor = new Color3(.17,.17,.18);
                edge.specularColor = new Color3(.21,.23,.25);
                m.material = edge;
                m.bakeTransformIntoVertices(Matrix.Translation(0,.458,0));
                break;
            }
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
                    const c = MeshBuilder.CreateCylinder('sp', { height: 0.82, diameterTop: 0, diameterBottom: 0.24, tessellation: 9 }, scene);
                    c.position.set(-0.375 + k * 0.25, -0.09, 0);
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
            case T.ICE:
            case 'iceInner': {
                // Üstü açık buz: yan yüzler dokunun üst yarısını, üst yüz alt yarısını kullanır.
                if (!VIEW3D.detailTiles) {
                    m = MeshBuilder.CreateBox('ice', { width: 1, height: 1, depth }, scene);
                    m.material = material(scene, 'm_ice', getTex(type));
                    break;
                }
                const inner = type === 'iceInner';
                const pad = 2 / 256;
                const side = inner ? new Vector4(0, 0, 1, 1) : new Vector4(0, .5 + pad, 1, 1);
                const top = inner ? side : new Vector4(0, 0, 1, .5 - pad);
                m = MeshBuilder.CreateBox(inner ? 'iceInner' : 'ice', {
                    width: 1, height: 1, depth, wrap: true,
                    faceUV: [side, side, side, side, top, side]
                }, scene);
                const im = material(scene, inner ? 'm_ice_in' : 'm_ice', inner ? iceSurface(scene, true) : iceSurface(scene, false));
                im.specularColor = new Color3(0.45, 0.5, 0.55); im.specularPower = 32;
                m.material = im;
                break;
            }
            default: {
                // Bantta üst yüzün U eksenini ön yüzle aynı yönde (+X) tut.
                const belt = type === T.CONV_L || type === T.CONV_R;
                m = MeshBuilder.CreateBox('solid' + type, { width: 1, height: 1, depth, wrap: belt }, scene);
                m.material = material(scene, 'm_' + type, getTex(type));
            }
        }
        m.parent = root;
        m.isPickable = false;
        return m;
    };

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const t = lv.tiles[r][c];
            if (t === undefined || t < 0) continue;
            if (VIEW3D.detailTiles && t === T.SOLID && (lv.tiles[r-1]?.[c] ?? -1) < 0) {
                add('edge', c, r);
            }
            if (VIEW3D.detailTiles && t === T.ICE && SOLID_TILES.includes(lv.tiles[r-1]?.[c])) { add('iceInner', c, r); continue; }
            add(t, c, r);
        }
    }
    const bases = new Map();
    for (const {type, points: pts} of chunks.values()) {
        let mesh = bases.get(type);
        if (mesh) {
            mesh = mesh.clone(mesh.name, root, true);
            mesh.makeGeometryUnique();
        } else {
            mesh = makeBase(type);
            bases.set(type, mesh);
        }
        const n = pts.length / 3, buf = new Float32Array(n * 16);
        for (let i = 0; i < n; i++) {
            Matrix.Translation(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]).copyToArray(buf, i * 16);
        }
        mesh.thinInstanceSetBuffer('matrix', buf, 16, true);
        mesh.thinInstanceRefreshBoundingInfo(false);
    }

    const columns = VIEW3D.backdrop ? piers(cols, rows, gs.stageId, theme) : null;
    if (columns) columns.parent = root;

    // ---------------- hareketli dokular ----------------
    let t = 0;
    const update = (dt) => {
        t += dt;
        if (tex[T.LAVA]) tex[T.LAVA].uOffset = (t * 0.25) % 1;
        const phase = t * CONVEYOR_SPEED / TILE % 1;
        if (tex[T.CONV_L]) tex[T.CONV_L].uOffset = phase;
        if (tex[T.CONV_R]) tex[T.CONV_R].uOffset = -phase;
    };

    const dispose = () => {
        columns?.dispose();  // Sütunlar karakterlerle aynı malzemeyi kullanır.
        root.dispose(false, true);
        for (const x of Object.values(tex)) x.dispose();
    };
    return { root, update, dispose, cols, rows };
}
