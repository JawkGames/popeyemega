import { fireVolume } from './combustion.js';
// =====================================================================
//  TEHLİKE EFEKTLERİ (3D) — ateş sütunu, elektrik ışını ve lav.
//  Oyun kuralları entities/Hazards.js'de kalır; burası sadece görüntü:
//  yumuşak, saydam, toplamalı (additive) parçacıklar ve parıltı kartları.
//  Phaser'ın düz 2D çizimi 3D görünümde gizlenir.
// =====================================================================
import {
    ParticleSystem, DynamicTexture, Texture, Vector3, Color4, MeshBuilder, StandardMaterial,
    Color3, Constants, TransformNode
} from './babylon.js';
import { TILE } from '../config/game.js';
import { T } from '../levels/legend.js';

const U = 1 / TILE;
const FRONT = 0.28;     // parçacıklar blokların önünde, karakterlerle aynı hizada

// ------------------------------------------------------------------ dokular
function canvasTex(scene, name, w, h, draw, wrap = false) {
    const t = new DynamicTexture(name, { width: w, height: h }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
    const ctx = t.getContext();
    draw(ctx, w, h);
    t.hasAlpha = true;
    if (wrap) { t.wrapU = Texture.WRAP_ADDRESSMODE; t.wrapV = Texture.WRAP_ADDRESSMODE; }
    else { t.wrapU = Texture.CLAMP_ADDRESSMODE; t.wrapV = Texture.CLAMP_ADDRESSMODE; }
    t.update(true);
    return t;
}

/** Ortası beyaz, kenarı tamamen saydam yumuşak nokta. */
function softDot(scene) {
    return canvasTex(scene, 'fx_soft', 64, 64, (c) => {
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.22, 'rgba(255,255,255,.85)');
        g.addColorStop(0.55, 'rgba(255,255,255,.28)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    });
}

/** Alttan yukarı sönen sıcak parıltı (lav ve ateş sütununun arkası). */
function heatGlow(scene) {
    return canvasTex(scene, 'fx_heat', 64, 128, (c, w, h) => {
        const v = c.createLinearGradient(0, h, 0, 0);
        v.addColorStop(0, 'rgba(255,255,255,.9)');
        v.addColorStop(0.25, 'rgba(255,255,255,.4)');
        v.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = v; c.fillRect(0, 0, w, h);
        // yanlara doğru sön
        c.globalCompositeOperation = 'destination-in';
        const s = c.createLinearGradient(0, 0, w, 0);
        s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.3, 'rgba(0,0,0,1)');
        s.addColorStop(0.7, 'rgba(0,0,0,1)'); s.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = s; c.fillRect(0, 0, w, h);
    });
}

/** Lav şeridi için: sadece yukarı sönen, yatayda kesintisiz parıltı. */
function lavaGlow(scene) {
    return canvasTex(scene, 'fx_lavaglow', 64, 128, (c, w, h) => {
        const v = c.createLinearGradient(0, h, 0, 0);
        v.addColorStop(0, 'rgba(255,255,255,.75)');
        v.addColorStop(0.3, 'rgba(255,255,255,.25)');
        v.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = v; c.fillRect(0, 0, w, h);
        fadeEnds(c, w, h, true, 0.1);
    });
}

/** Şeridin iki ucunu yumuşakça söndürür (köşeli kesik görünmesin). */
function fadeEnds(c, w, h, across, k) {
    c.globalCompositeOperation = 'destination-in';
    const g = across ? c.createLinearGradient(0, 0, w, 0) : c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(k, 'rgba(0,0,0,1)');
    g.addColorStop(1 - k, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
}

/** Ortası parlak, iki yana sönen; boyuna kesintisiz şerit (ışın halesi). */
function stripeGlow(scene) {
    return canvasTex(scene, 'fx_stripe', 64, 64, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.32, 'rgba(255,255,255,.35)');
        g.addColorStop(0.5, 'rgba(255,255,255,1)');
        g.addColorStop(0.68, 'rgba(255,255,255,.35)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        fadeEnds(c, w, h, false, 0.12);
    });
}

/** 4 karelik şimşek şeridi; dikeyde kesintisiz tekrar eder. */
function boltStrip(scene) {
    return canvasTex(scene, 'fx_bolt', 256, 128, (c) => {
        let seed = 7;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let f = 0; f < 4; f++) {
            const cx = f * 64 + 32;
            const pts = [[cx, 0]];
            for (let i = 1; i < 8; i++) pts.push([cx + (rnd() - 0.5) * 30, i * 16]);
            pts.push([cx, 128]);
            const path = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
            c.lineCap = 'round'; c.lineJoin = 'round';
            for (const [w, a] of [[16, 0.12], [9, 0.25], [5, 0.55], [2.2, 1]]) {
                path(); c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = w; c.stroke();
            }
            // ince yan çatallar
            for (let k = 0; k < 2; k++) {
                const [x, y] = pts[2 + k * 3];
                c.beginPath(); c.moveTo(x, y);
                c.lineTo(x + (rnd() - 0.5) * 40, y + 10 + rnd() * 10);
                c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.4; c.stroke();
            }
        }
    }, true);
}

function addMat(scene, name, tex, color) {
    const m = new StandardMaterial(name, scene);
    m.diffuseTexture = tex;
    m.emissiveTexture = tex;
    m.opacityTexture = tex;
    m.emissiveColor = color;
    m.diffuseColor = Color3.Black();
    m.disableLighting = true;
    m.backFaceCulling = false;
    m.alphaMode = Constants.ALPHA_ADD;
    m.disableDepthWrite = true;
    m.fogEnabled = false;
    return m;
}

function particles(scene, name, cap, tex, emitter) {
    const ps = new ParticleSystem(name, cap, scene);
    ps.particleTexture = tex;
    ps.emitter = emitter;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.emitRate = 0;
    ps.isLocal = false;
    ps.start();
    return ps;
}

const c4 = (r, g, b, a) => new Color4(r, g, b, a);

// ------------------------------------------------------------------ ATEŞ SÜTUNU
function pillarFx(scene, root, h, tx) {
    const x = (h.cell.x * TILE + 16) * U;
    const y = -((h.cell.y + 1) * TILE) * U;
    const fire = fireVolume(scene);
    let iced = false;
    fire.mesh.parent = root;
    const ps = particles(scene, 'flame', 96, tx.soft, new Vector3(x, y + 0.08, FRONT));
    ps.minEmitBox = new Vector3(-0.26, 0, -0.08);
    ps.maxEmitBox = new Vector3(0.26, 0, 0.08);
    ps.direction1 = new Vector3(-0.12, 1, 0);
    ps.direction2 = new Vector3(0.12, 1, 0);
    ps.minLifeTime = 0.38; ps.maxLifeTime = 0.6;
    ps.minAngularSpeed = -2; ps.maxAngularSpeed = 2;
    ps.addColorGradient(0, c4(1, 0.95, 0.7, 0.55));
    ps.addColorGradient(0.18, c4(1, 0.72, 0.25, 0.75));
    ps.addColorGradient(0.5, c4(1, 0.38, 0.08, 0.6));
    ps.addColorGradient(0.8, c4(0.7, 0.12, 0.03, 0.25));
    ps.addColorGradient(1, c4(0.2, 0.03, 0.01, 0));
    ps.addSizeGradient(0, 0.42);
    ps.addSizeGradient(0.35, 0.7);
    ps.addSizeGradient(1, 0.18);
    ps.gravity = new Vector3(0, 1.4, 0);

    // kıvılcımlar
    const sp = particles(scene, 'flameSparks', 60, tx.soft, ps.emitter);
    sp.minEmitBox = ps.minEmitBox; sp.maxEmitBox = ps.maxEmitBox;
    sp.direction1 = new Vector3(-0.6, 1, -0.1); sp.direction2 = new Vector3(0.6, 1, 0.1);
    sp.minSize = 0.05; sp.maxSize = 0.11;
    sp.minLifeTime = 0.5; sp.maxLifeTime = 1;
    sp.color1 = c4(1, 0.9, 0.5, 1); sp.color2 = c4(1, 0.55, 0.15, 1); sp.colorDead = c4(0.6, 0.1, 0, 0);
    sp.minEmitPower = 2; sp.maxEmitPower = 4;
    sp.gravity = new Vector3(0, -2, 0);

    // arkadaki sıcak parıltı
    const glow = MeshBuilder.CreatePlane('pillarGlow', { size: 1 }, scene);
    glow.material = tx.heatMat;
    glow.parent = root;
    glow.isPickable = false;
    glow.position.set(x, y, FRONT + 0.25);

    return {
        inView: (v) => h.cell.x * TILE > v.left - 2 * TILE && h.cell.x * TILE < v.right + 2 * TILE,
        update(t, vis) {
            const on = vis && h.phase === 'active' && !h.frozen;
            const height = Math.max(0.2, h.flameH * U);
            const warn = vis && h.phase === 'warn' && !h.frozen;
            fire.mesh.isVisible = on || warn || (vis && h.frozen);
            if (iced !== h.frozen) {
                iced = h.frozen;
                if (iced) {
                    ps.reset();
                    sp.reset();
                    fire.update(t, true);
                }
            }
            if (on || warn) {
                const length=on ? height*1.04 : .37;
                fire.mesh.position.set(x,y+length/2,FRONT);
                fire.mesh.scaling.set(on ? 1.1 : .72, length, on ? .86 : .58);
                fire.update(t);
            }
            ps.emitRate = on ? 38 : warn ? 13 : 0;
            const pow = on ? height / 0.5 * 1.15 : 0.9;
            ps.minEmitPower = pow * 0.8; ps.maxEmitPower = pow * 1.1;
            sp.emitRate = on ? 18 : warn ? 6 : 0;
            const k = on ? 1 : warn ? 0.25 + 0.15 * Math.sin(t * 40) : 0;
            glow.isVisible = k > 0.01;
            glow.visibility = k;
            glow.scaling.set(1.5, (on ? height : 0.6) + 0.8, 1);
            glow.position.y = y + glow.scaling.y / 2 - 0.15;
        },
        dispose() { fire.mesh.dispose(); ps.dispose(); sp.dispose(); }
    };
}

// ------------------------------------------------------------------ ELEKTRİK IŞINI
function beamFx(scene, root, h, tx) {
    const xs = h.cells.map((c) => c.x), ys = h.cells.map((c) => c.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1;
    const vertical = (y1 - y0) >= (x1 - x0);
    const len = vertical ? y1 - y0 : x1 - x0;
    const cx = (x0 + x1) / 2, cy = -(y0 + y1) / 2;

    const node = new TransformNode('beam', scene);
    node.parent = root;
    node.position.set(cx, cy, FRONT);
    if (!vertical) node.rotation.z = Math.PI / 2;

    const coreTex = tx.bolt.clone();
    coreTex.uScale = 0.25; coreTex.vScale = len;
    coreTex.wrapU = Texture.WRAP_ADDRESSMODE; coreTex.wrapV = Texture.WRAP_ADDRESSMODE;
    const core = MeshBuilder.CreatePlane('beamCore', { width: 0.7, height: len }, scene);
    core.material = addMat(scene, 'beamCoreMat', coreTex, new Color3(1, 0.93, 0.45));
    core.parent = node;
    core.isPickable = false;

    const halo = MeshBuilder.CreatePlane('beamHalo', { width: 1.5, height: len + 0.3 }, scene);
    halo.material = tx.haloMat;
    halo.parent = node;
    halo.position.z = 0.05;
    halo.isPickable = false;

    // uç noktalar: koyu metal elektrotlar
    const caps = [];
    for (const s of [-1, 1]) {
        const cap = MeshBuilder.CreateCylinder('beamCap', { diameter: 0.34, height: 0.16, tessellation: 12 }, scene);
        cap.material = tx.capMat;
        cap.parent = node;
        cap.position.y = s * len / 2;
        cap.isPickable = false;
        caps.push(cap);
    }

    const sp = particles(scene, 'beamSparks', 90, tx.soft, new Vector3(cx, cy, FRONT));
    const ex = vertical ? 0.08 : len / 2, ey = vertical ? len / 2 : 0.08;
    sp.minEmitBox = new Vector3(-ex, -ey, -0.05); sp.maxEmitBox = new Vector3(ex, ey, 0.05);
    sp.direction1 = new Vector3(-1, -1, -0.2); sp.direction2 = new Vector3(1, 1, 0.2);
    sp.minSize = 0.04; sp.maxSize = 0.1;
    sp.minLifeTime = 0.12; sp.maxLifeTime = 0.3;
    sp.minEmitPower = 1.5; sp.maxEmitPower = 3.5;
    sp.color1 = c4(1, 1, 0.8, 1); sp.color2 = c4(1, 0.85, 0.25, 1); sp.colorDead = c4(0.5, 0.4, 0, 0);

    let frame = 0, next = 0, sputter = 0;
    return {
        inView: (v) => x1 * TILE > v.left - TILE && x0 * TILE < v.right + TILE && y1 * TILE > v.top - TILE && y0 * TILE < v.bottom + TILE,
        update(t, vis) {
            node.setEnabled(vis);
            if (!vis) { sp.emitRate = 0; return; }
            if (t > next) { next = t + 0.045; frame = (frame + 1 + Math.floor(Math.random() * 3)) % 4; coreTex.uOffset = frame * 0.25; coreTex.vOffset = Math.random(); }
            const flick = 0.85 + 0.15 * Math.sin(t * 90);
            const k = h.on ? flick : h.warn ? 0.18 + 0.12 * Math.sin(t * 60) : 0;
            core.isVisible = halo.isVisible = k > 0.01;
            core.visibility = k;
            halo.visibility = h.on ? 0.55 + 0.2 * Math.sin(t * 37) : k * 0.6;
            sp.emitRate = h.on ? 45 * len : 0;
            // kesilen kablo ara sıra kıvılcım saçar
            if (h.cut && t > sputter) { sputter = t + 0.6 + Math.random() * 1.4; sp.manualEmitCount = 6; }
            for (const c of caps) c.material = h.cut ? tx.capDead : tx.capMat;
        },
        dispose() { sp.dispose(); coreTex.dispose(); core.material.dispose(); }
    };
}

// ------------------------------------------------------------------ LAV
function lavaFx(scene, root, gs, tx) {
    const tiles = gs.lv.tiles;
    const runs = [];
    for (let r = 0; r < tiles.length; r++) {
        let start = -1;
        for (let c = 0; c <= tiles[r].length; c++) {
            const surface = tiles[r][c] === T.LAVA && tiles[r - 1]?.[c] !== T.LAVA;
            if (surface && start < 0) start = c;
            if (!surface && start >= 0) { runs.push({ r, c0: start, c1: c }); start = -1; }
        }
    }
    const items = runs.map(({ r, c0, c1 }) => {
        const w = c1 - c0, x = (c0 + c1) / 2, top = -r;
        const glow = MeshBuilder.CreatePlane('lavaGlow', { width: w, height: 1.6 }, scene);
        glow.material = tx.lavaGlowMat;
        glow.parent = root;
        glow.position.set(x, top + 0.6, 0.12);
        glow.isPickable = false;

        const ps = particles(scene, 'embers', 30 + w * 6, tx.soft, new Vector3(x, top - 0.05, FRONT - 0.1));
        ps.minEmitBox = new Vector3(-w / 2, 0, -0.3); ps.maxEmitBox = new Vector3(w / 2, 0, 0.3);
        ps.direction1 = new Vector3(-0.25, 1, 0); ps.direction2 = new Vector3(0.25, 1, 0);
        ps.minEmitPower = 0.5; ps.maxEmitPower = 1.3;
        ps.minLifeTime = 0.9; ps.maxLifeTime = 2;
        ps.minSize = 0.05; ps.maxSize = 0.14;
        ps.addColorGradient(0, c4(1, 0.95, 0.6, 0));
        ps.addColorGradient(0.1, c4(1, 0.75, 0.3, 1));
        ps.addColorGradient(0.6, c4(1, 0.35, 0.08, 0.7));
        ps.addColorGradient(1, c4(0.4, 0.05, 0.02, 0));
        ps.gravity = new Vector3(0, 0.25, 0);

        // kabarcık patlaması: büyük, kısa ömürlü sıcak parlamalar
        const bub = particles(scene, 'lavaPops', 12 + w, tx.soft, ps.emitter);
        bub.minEmitBox = ps.minEmitBox; bub.maxEmitBox = ps.maxEmitBox;
        bub.direction1 = new Vector3(0, 1, 0); bub.direction2 = new Vector3(0, 1, 0);
        bub.minEmitPower = 0.1; bub.maxEmitPower = 0.3;
        bub.minLifeTime = 0.3; bub.maxLifeTime = 0.55;
        bub.addSizeGradient(0, 0.15); bub.addSizeGradient(1, 0.7);
        bub.addColorGradient(0, c4(1, 0.85, 0.4, 0.8));
        bub.addColorGradient(1, c4(1, 0.3, 0.05, 0));
        return { ps, bub, glow, w, x0: c0, x1: c1, r };
    });
    return {
        update(t, view) {
            for (const it of items) {
                const near = it.x1 >= view.left / TILE - 2 && it.x0 <= view.right / TILE + 2;
                // donmuş (üstünde buz bloğu olan) lav kızarmaz
                let open = 0;
                if (near) for (let c = it.x0; c < it.x1; c++) if (!gs.blockAt(c * TILE + 16, it.r * TILE + 16)) open++;
                const k = open / it.w;
                it.ps.emitRate = near ? 3.2 * open : 0;
                it.bub.emitRate = near ? 0.9 * open : 0;
                it.glow.isVisible = near && k > 0;
                it.glow.visibility = (0.55 + 0.12 * Math.sin(t * 2.3 + it.x0)) * k;
            }
        },
        dispose() { for (const it of items) { it.ps.dispose(); it.bub.dispose(); } }
    };
}

// ------------------------------------------------------------------ hepsi
export function hazardEffects(scene, gs) {
    const root = new TransformNode('hazardFx', scene);
    const soft = softDot(scene);
    const heat = heatGlow(scene);
    const bolt = boltStrip(scene);
    const lg = lavaGlow(scene);
    const stripe = stripeGlow(scene);
    const tx = {
        soft, bolt,
        heatMat: addMat(scene, 'heatMat', heat, new Color3(1, 0.42, 0.1)),
        haloMat: addMat(scene, 'haloMat', stripe, new Color3(0.9, 0.75, 0.2)),
        lavaGlowMat: addMat(scene, 'lavaGlowMat', lg, new Color3(1, 0.36, 0.08)),
        capMat: new StandardMaterial('capMat', scene),
        capDead: new StandardMaterial('capDead', scene)
    };
    tx.capMat.diffuseColor = new Color3(0.35, 0.37, 0.45);
    tx.capMat.emissiveColor = new Color3(0.35, 0.3, 0.08);
    tx.capDead.diffuseColor = new Color3(0.2, 0.2, 0.24);

    const parts = [];
    for (const h of gs.hazards) {
        h.gfx.cameraFilter |= gs.cameras.main.id;     // 2D çizimi gizle
        if (h.cells) parts.push(beamFx(scene, root, h, tx));        // ElectricBeam
        else if (h.cell) parts.push(pillarFx(scene, root, h, tx));  // FirePillar
    }
    const lava = lavaFx(scene, root, gs, tx);
    let t = 0;
    return {
        update(dt) {
            t += dt;
            const view = gs.cameras.main.worldView;
            for (const p of parts) p.update(t, p.inView(view));
            lava.update(t, view);
        },
        dispose() {
            for (const p of parts) p.dispose();
            lava.dispose();
            root.dispose(false, true);
            for (const x of [soft, heat, bolt, lg, stripe]) x.dispose();
            // v1.3.8: kullanılmayan malzemeler de silinsin (her ölümde 5 malzeme birikiyordu).
            for (const m of [tx.heatMat, tx.haloMat, tx.lavaGlowMat, tx.capMat, tx.capDead]) {
                if (scene.materials.includes(m)) m.dispose();
            }
        }
    };
}
