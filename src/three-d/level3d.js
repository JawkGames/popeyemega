// 3D platforms share meshes by tile type, including exposed metal edges.
import { piers } from './backdrop.js';
import { surface, iceSurface, magma } from './surfaces.js';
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
    // Draw a continuous ice ledge as one box. The collision grid remains per tile.
    const iceMaterials = new Map();
    function iceRun(c, r, length, inner) {
        if (!iceMaterials.has(inner)) {
            const map = iceSurface(scene, inner, gs.textures.get('glacier').getSourceImage(), true);
            const mat = material(scene, inner ? 'm_ice_in' : 'm_ice', map);
            mat.specularColor = new Color3(.45,.5,.55);
            mat.specularPower = 32;
            iceMaterials.set(inner,mat);
        }
        const u0 = (c % 4) / 4, u1 = u0 + length / 4;
        const side = new Vector4(u0,inner ? 0 : .508,u1,1);
        const cap = new Vector4(u0,side.y,u0+.25,1);
        const top = inner ? side : new Vector4(u0,0,u1,.492);
        const mesh = MeshBuilder.CreateBox(inner?'iceInner':'ice', {
            width:length,height:1,depth,wrap:true,faceUV:[side,side,cap,cap,top,side]
        },scene);
        mesh.parent=root;
        mesh.isPickable=false;
        mesh.material=iceMaterials.get(inner);
        mesh.position.set(c+length/2,-r-.5,zc);
    }
    // One UV field over the whole pool. The lower row is continuous with
    // the upper row, and only the actual free surface has a hot rim.
    let lava;
    function pool(c,r,length,height) {
        if(!lava) {
            tex[T.LAVA]=magma(scene);
            lava=material(scene,'m_lava',tex[T.LAVA],{glow:true});
        }
        const side=new Vector4(0,0,length/5,1);
        const top=new Vector4(0,.78,length/5,.98);
        const cap=new Vector4(0,0,.2,1);
        const mesh=MeshBuilder.CreateBox('lava',{width:length,height,depth,wrap:true,
            faceUV:[side,side,cap,cap,top,side]},scene);
        mesh.parent=root;
        mesh.material=lava;
        mesh.position.set(c+length/2,-r-height/2,zc);
    }
    const consumed=new Set();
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
            case 'spikeDown':
                // v1.3.5: tavandaki diken (üstü dolu, altı boş) ters çizilir: uçlar AŞAĞI bakar.
                m = makeBase(T.SPIKE);
                m.bakeTransformIntoVertices(Matrix.RotationZ(Math.PI));
                break;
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
            if (t === undefined || t < 0 || consumed.has(r*cols+c)) continue;
            if (t===T.LAVA) {
                const start=c;
                let height=1;
                while(lv.tiles[r+height]?.[c]===t) height++;
                while(lv.tiles[r][c+1]===t && !consumed.has(r*cols+c+1)) {
                    let h=1;
                    while(lv.tiles[r+h]?.[c+1]===t) h++;
                    if(h!==height) break;
                    c++;
                }
                for(let j=1;j<height;j++) for(let x=start;x<=c;x++) consumed.add((r+j)*cols+x);
                pool(start,r,c-start+1,height);
                continue;
            }
            if (VIEW3D.detailTiles && t === T.SOLID && (lv.tiles[r-1]?.[c] ?? -1) < 0) {
                add('edge', c, r);
            }
            if (VIEW3D.detailTiles && t === T.ICE) {
                const start = c;
                const covered = x => SOLID_TILES.includes(lv.tiles[r-1]?.[x]);
                const inner = covered(c);
                while (lv.tiles[r][c+1] === T.ICE && covered(c+1) === inner) c++;
                iceRun(start,r,c-start+1,inner);
                continue;
            }
            if (t === T.SPIKE && SOLID_TILES.includes(lv.tiles[r-1]?.[c]) && !SOLID_TILES.includes(lv.tiles[r+1]?.[c])) {
                add('spikeDown', c, r);
                continue;
            }
            add(t, c, r);
        }
    }
    const bases = new Map();
    for (const {type, points: pts} of chunks.values()) {
        // Clone pristine geometry. A previously populated chunk carries
        // instance buffers and aggregate bounds that belong to that chunk.
        let template = bases.get(type);
        if (!template) {
            template = makeBase(type);
            bases.set(type, template);
        }
        const mesh = template.clone(template.name, root, true);
        mesh.makeGeometryUnique();
        const n = pts.length / 3, buf = new Float32Array(n * 16);
        for (let i = 0; i < n; i++) {
            Matrix.Translation(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]).copyToArray(buf, i * 16);
        }
        mesh.thinInstanceSetBuffer('matrix', buf, 16, true);
        mesh.thinInstanceRefreshBoundingInfo(false);
    }

    for (const template of bases.values()) template.dispose();

    const columns = VIEW3D.backdrop && !['doktor','bomba','tas'].includes(gs.stageId) ? piers(cols, rows, gs.stageId, theme) : null;
    if (columns) columns.parent = root;

    // ---------------- hareketli dokular ----------------

    let t = 0;
    const update = (dt) => {
        t += dt;
        if (lava) {
            const heat=.5+.32*Math.sin(t*3.8)+.18*Math.sin(t*8.7);
            lava.emissiveColor.set(1,.86+.14*heat,.74+.26*heat);
        }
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
