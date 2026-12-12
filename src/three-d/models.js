// =====================================================================
//  3D MODELLER (Babylon.js) — hepsi koddan üretilen low-poly modeller.
//  Ölçü birimi piksel (2D görseldeki gibi); kök düğüm 1/32 ile küçültülür,
//  yani 1 karo = 1 Babylon birimi. Modeller +x yönüne (sağa) bakar.
//
//  Her model fonksiyonu bir "kök" TransformNode döndürür. İsimli parçalar
//  (legL, legR, armF, armB, spin, flap, flame, tint) animasyon ve boyama için.
//  Kendi .glb modelini koymak istersen config/models3d.js dosyasına bak.
// =====================================================================
import {
    MeshBuilder, StandardMaterial, Color3, TransformNode, Mesh, Vector3
} from '@babylonjs/core';

const matCache = new Map();
let SCENE = null;

export function setModelScene(scene) { SCENE = scene; matCache.clear(); }

export function mat(hex, opts = {}) {
    const k = hex + JSON.stringify(opts);
    if (matCache.has(k)) return matCache.get(k);
    const m = new StandardMaterial('m' + k, SCENE);
    const c = Color3.FromHexString('#' + hex.toString(16).padStart(6, '0'));
    m.diffuseColor = c;
    m.specularColor = new Color3(0.08, 0.08, 0.08);
    if (opts.glow) m.emissiveColor = c.scale(opts.glow);
    if (opts.alpha !== undefined) { m.alpha = opts.alpha; m.backFaceCulling = false; }
    if (opts.shiny) { m.specularColor = new Color3(0.6, 0.6, 0.6); m.specularPower = 32; }
    matCache.set(k, m);
    return m;
}

// --- küçük yardımcılar (px birimi, y yukarı, model merkezi 0,0,0) -------
function finish(m, color, parent, opts) {
    m.material = mat(color, opts);
    m.parent = parent;
    if (!opts?.smooth) m.convertToFlatShadedMesh();
    return m;
}
function box(name, w, h, d, x, y, z, color, parent, opts) {
    const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, SCENE);
    m.position.set(x, y, z);
    return finish(m, color, parent, opts);
}
function sph(name, w, h, d, x, y, z, color, parent, opts = {}) {
    const m = MeshBuilder.CreateSphere(name, { diameterX: w, diameterY: h, diameterZ: d, segments: opts.seg ?? 4 }, SCENE);
    m.position.set(x, y, z);
    return finish(m, color, parent, opts);
}
function cyl(name, h, dt, db, x, y, z, color, parent, opts = {}) {
    const m = MeshBuilder.CreateCylinder(name, { height: h, diameterTop: dt, diameterBottom: db, tessellation: opts.tess ?? 8 }, SCENE);
    m.position.set(x, y, z);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.rz) m.rotation.z = opts.rz;
    return finish(m, color, parent, opts);
}
function node(name, x, y, z, parent) {
    const n = new TransformNode(name, SCENE);
    n.position.set(x, y, z);
    n.parent = parent;
    return n;
}
function root(name) {
    const r = new TransformNode(name, SCENE);
    r.scaling.setAll(1 / 32);
    return r;
}

function gear(name, d, thick, x, y, z, color, parent, teeth = 8) {
    const g = node(name, x, y, z, parent);
    cyl(name + '_d', thick, d * 0.8, d * 0.8, 0, 0, 0, color, g, { rx: Math.PI / 2, tess: 12 });
    for (let i = 0; i < teeth; i++) {
        const a = (Math.PI * 2 * i) / teeth;
        const t = box(name + '_t' + i, d * 0.2, d * 0.2, thick, Math.cos(a) * d * 0.42, Math.sin(a) * d * 0.42, 0, color, g);
        t.rotation.z = a + Math.PI / 4;
    }
    cyl(name + '_h', thick + 0.6, d * 0.25, d * 0.25, 0, 0, 0, 0x404050, g, { rx: Math.PI / 2 });
    return g;
}

// =====================================================================
//  OYUNCU — yuvarlak beyaz kahraman (tint: silah rengine boyanır)
// =====================================================================
function player(r = root('player')) {
    const body = sph('tint', 22, 21, 20, 0, 1, 0, 0xf4f4f4, r, { seg: 6 });
    body.metadata = { tint: true };
    box('eye1', 2.2, 4.5, 1, 3, 4, -9.4, 0x101018, r);
    box('eye2', 2.2, 4.5, 1, 7.5, 4, -7.6, 0x101018, r);
    const legL = node('legL', -4, -8, 0, r), legR = node('legR', 4, -8, 0, r);
    sph('footL', 7, 5, 8, 0, -3.5, 0, 0x5a6070, legL);
    sph('footR', 7, 5, 8, 0, -3.5, 0, 0x5a6070, legR);
    const armF = node('armF', 9, -1, -2, r);
    cyl('cannon', 9, 6, 7, 3, 0, 0, 0xb4bac4, armF, { rz: Math.PI / 2 });
    cyl('muzzle', 2, 4, 4, 8, 0, 0, 0x404050, armF, { rz: Math.PI / 2 });
    const armB = node('armB', -9, -1, 2, r);
    sph('handB', 6, 6, 6, 0, 0, 0, 0xb4bac4, armB);
    return r;
}

// =====================================================================
//  KABASAKAL — iri, sakallı kabadayı şablonu
// =====================================================================
const SKIN = 0xf0b088;

function brute(name, o) {
    const r = root(name);
    const s = node('scale', 0, 0, 0, r);
    s.scaling.set(o.W / 40, o.H / 44, (o.W / 40 + o.H / 44) / 2);
    const legL = node('legL', -5, -11, 0, s), legR = node('legR', 5, -11, 0, s);
    for (const lg of [legL, legR]) {
        box('leg', 7, 9, 8, 0, -4.5, 0, o.pants, lg);
        box('boot', 9, 3.5, 10, 0.8, -9.5, -0.5, 0x181820, lg);
    }
    box('torso', 26, 13, 15, 0, 1, 0, o.shirt, s);
    sph('belly', 25, 17, 17, 1, -4, -1.5, o.shirt, s);
    box('belt', 23, 2.5, 16, 0, -9.5, 0, 0x2a2a30, s);
    box('buckle', 4, 2.5, 1, 1, -9.5, -8.2, 0xe8c040, s);
    // kafa
    sph('head', 16, 16, 15, 1, 13, 0, o.skin ?? SKIN, s, { seg: 5 });
    sph('nose', 6, 5, 5, 8, 12, -5, 0xf09080, s);
    box('beard', 15, 9, 9, 3, 6.5, -3.5, o.beard, s);
    sph('beardTip', 13, 9, 9, 3, 2.5 - (o.beardLen ?? 0), -4, o.beard, s);
    box('burn', 3, 7, 10, -5, 12, -1, o.beard, s);
    box('eye', 2, 3, 1, 5, 15, -7.4, 0x101018, s);
    const brow = box('brow', 6, 1.6, 1.2, 4.5, 17.3, -7.4, o.beard, s);
    brow.rotation.z = -0.35;
    box('mouth', 5, 1, 1, 6, 8, -8.1, 0x401010, s);
    // kollar (omuzdan döner)
    const armF = node('armF', 14, 6, -1, s), armB = node('armB', -14, 6, 1, s);
    for (const a of [armF, armB]) {
        box('sleeve', 7.5, 4, 8, 0, -1, 0, o.shirt, a);
        box('arm', 6.5, 11, 7, 0, -7, 0, o.skin ?? SKIN, a);
        sph('fist', 9, 8, 9, 0, -14, 0, o.skin ?? SKIN, a);
    }
    o.hat?.(s, armF);
    return r;
}

const BRUTES = {
    boss_kesici: {
        W: 40, H: 44, shirt: 0xb8c0cc, beard: 0x2a2a2a, pants: 0x3a4a6a,
        hat(s, armF) {
            box('helm', 18, 4, 16, 1, 20, 0, 0x8a929e, s);
            const g = gear('spin', 12, 2, 1, 26, 0, 0xe4e8f0, s, 8);
            g.metadata = { spin: 6 };
            const h = gear('spin2', 7, 1.5, 0, -18, -4, 0xe4e8f0, armF, 6);
            h.metadata = { spin: 9 };
        }
    },
    boss_tas: {
        W: 52, H: 52, shirt: 0x8b5a2b, beard: 0x3a2410, pants: 0x4a3a2a, beardLen: 2,
        hat(s) {
            sph('helm', 19, 9, 17, 1, 19, 0, 0x9a8a78, s);
            sph('padL', 11, 7, 11, -13, 8, 0, 0x8a7a68, s);
            sph('padR', 11, 7, 11, 13, 8, 0, 0x8a7a68, s);
        }
    },
    boss_elektrik: {
        W: 40, H: 44, shirt: 0xffe12e, beard: 0x2a1a10, pants: 0x30304a,
        hat(s) {
            box('band', 17, 3, 16, 1, 18.5, 0, 0x303040, s);
            cyl('ant', 6, 1, 1, 1, 22, 0, 0x9090a0, s);
            const b = sph('flame', 5, 5, 5, 1, 25.5, 0, 0xfff080, s, { glow: 0.9 });
            b.metadata = { flicker: true };
            const z = box('zap', 3, 9, 1, 2, -1, -8.6, 0x202028, s);
            z.rotation.z = 0.45;
        }
    },
    boss_buz: {
        W: 40, H: 44, shirt: 0x9fe6ff, beard: 0xe8f6ff, pants: 0x2a5a8a, skin: 0xf4c4a8,
        hat(s) {
            sph('hood', 21, 20, 18, 0, 14, 2.5, 0x5ab0e0, s, { seg: 5 });
            const fur = MeshBuilder.CreateTorus('fur', { diameter: 15, thickness: 3.2, tessellation: 10 }, SCENE);
            fur.rotation.x = Math.PI / 2; fur.position.set(2, 13, -5.5);
            finish(fur, 0xf4fbff, s);
            for (let i = 0; i < 4; i++) {
                const c = cyl('ice' + i, 5 + (i % 2) * 2, 0, 2.2, -1 + i * 3, -2 - (i % 2), -7.5, 0xd8f6ff, s, { tess: 4 });
                c.rotation.x = Math.PI;
            }
        }
    },
    boss_ates: {
        W: 42, H: 46, shirt: 0xff5a1e, beard: 0x8a1a08, pants: 0x3a1a10,
        hat(s) {
            const f = node('flames', 0, 20, 0, s);
            [[-5, 7], [-1.5, 10], [2, 8], [5.5, 10], [8, 6]].forEach(([x, h], i) => {
                const c = cyl('flame' + i, h, 0, 4.5, x, h / 2, (i % 2) * 2 - 1, i % 2 ? 0xff8a10 : 0xff3010, f, { tess: 5, glow: 0.7 });
                c.metadata = { flicker: true };
            });
        }
    },
    boss_bomba: {
        W: 44, H: 46, shirt: 0x50505c, beard: 0x141414, pants: 0x2a2a30, beardLen: 2,
        hat(s) {
            sph('dome', 20, 13, 18, 1, 18.5, 0, 0x2a2a34, s, { shiny: true });
            const fz = cyl('fuse', 7, 1.2, 1.2, 7, 25, 0, 0xc09050, s, { rz: -0.8 });
            const sp = sph('flame', 4, 4, 4, 10, 28, 0, 0xffe060, s, { glow: 1 });
            sp.metadata = { flicker: true };
            for (const x of [-8, -2, 9]) sph('belt_bomb', 5, 5, 5, x, -9.5, -8.5, 0x202028, s);
        }
    }
};

// =====================================================================
//  DOKTOR
// =====================================================================
function doktorHead(p, x, y, z, k = 1) {
    const h = node('doc', x, y, z, p);
    h.scaling.setAll(k);
    sph('dhead', 10, 11, 10, 0, 0, 0, SKIN, h);
    for (let i = 0; i < 6; i++) {
        const a = Math.PI * (0.15 + i * 0.14);
        sph('hair', 5, 5, 5, -Math.cos(a) * 6 - 1, Math.sin(a) * 5 + 1, 1, 0xe8e8f0, h);
    }
    box('goggle', 8, 2.5, 2, 2, 1, -4.6, 0x303040, h);
    box('lens', 2, 1.5, 0.6, 1, 1, -5.7, 0x9fefff, h, { glow: 0.6 });
    box('lens2', 2, 1.5, 0.6, 4, 1, -5.7, 0x9fefff, h, { glow: 0.6 });
    box('stache', 6, 1.2, 1, 2.5, -2.5, -4.9, 0xe8e8f0, h);
    return h;
}

function doktor1() {
    const r = root('boss_doktor1');
    const legL = node('legL', -27, -12, 0, r), legR = node('legR', 27, -12, 0, r);
    for (const lg of [legL, legR]) {
        box('leg', 12, 18, 14, 0, -9, 0, 0x4a1a8a, lg);
        box('knee', 7, 4, 15, 0, -6, 0, 0xc08aff, lg);
        box('foot', 24, 7, 26, 2, -21.5, 0, 0x2a2a3a, lg);
    }
    box('hull', 92, 26, 40, 0, 2, 0, 0x7a2fd0, r);
    box('hullTop', 66, 8, 34, 0, 19, 0, 0x7a2fd0, r);
    box('plate', 16, 14, 2, 0, 4, -20.5, 0x2a1050, r);
    box('plateD', 8, 9, 1, 0, 4, -21.6, 0xc08aff, r, { glow: 0.3 });
    const lights = node('lights', 0, 0, 0, r);
    for (let i = 0; i < 7; i++) {
        const l = box('flame', 5, 3, 1, -30 + i * 10, -6, -20.5, 0xff4060, lights, { glow: 0.9 });
        l.metadata = { flicker: true };
    }
    const armF = node('armF', 46, 0, -6, r);
    cyl('barrel', 22, 9, 10, 8, 0, 0, 0x404050, armF, { rz: Math.PI / 2 });
    cyl('muzzle', 4, 12, 12, 18, 0, 0, 0x2a2a36, armF, { rz: Math.PI / 2 });
    box('coat', 16, 8, 10, 0, 26, 0, 0xf0f0f4, r);
    doktorHead(r, 1, 34, 0, 1.25);
    sph('glass', 32, 26, 30, 0, 30, 0, 0xb4e6ff, r, { alpha: 0.28, smooth: true, seg: 10 });
    return r;
}

function doktor2() {
    const r = root('boss_doktor2');
    sph('pod', 44, 28, 40, 0, -4, 0, 0xb05cff, r, { seg: 6 });
    cyl('ring', 6, 40, 36, 0, -12, 0, 0x6a2aa0, r, { tess: 12 });
    box('coat', 14, 8, 10, 0, 4, 0, 0xf0f0f4, r);
    box('tie', 2, 8, 1, 0, 4, -5.2, 0xb02040, r);
    doktorHead(r, 0, 13, 0, 1.2);
    sph('glass', 30, 24, 28, 0, 8, 0, 0xbeebff, r, { alpha: 0.28, smooth: true, seg: 10 });
    const f = cyl('flame', 10, 7, 0, 0, -21, 0, 0xffa030, r, { tess: 6, glow: 1 });
    f.metadata = { flicker: true };
    return r;
}

// =====================================================================
//  DÜŞMANLAR
// =====================================================================
function walker() {
    const r = root('enemy_walker');
    sph('helm', 21, 15, 18, 0, 2, 0, 0xe04848, r, { seg: 5 });
    box('rim', 22, 3, 19, 0, -3, 0, 0xb83030, r);
    box('visor', 10, 4, 2, 4, 1, -8, 0x2a2a3a, r);
    box('eyeL', 2, 2, 1, 6, 1, -9.2, 0xffe060, r, { glow: 0.9 });
    const legL = node('legL', -4, -5, 0, r), legR = node('legR', 4, -5, 0, r);
    for (const lg of [legL, legR]) box('foot', 5, 6, 6, 0, -3, 0, 0x5a6070, lg);
    return r;
}

function flyer() {
    const r = root('enemy_flyer');
    sph('body', 12, 12, 12, 0, 0, 0, 0xff8ad8, r, { seg: 5 });
    box('eye1', 1.5, 2.5, 1, 2, 1, -5.8, 0x101018, r);
    box('eye2', 1.5, 2.5, 1, 4.5, 1, -5.2, 0x101018, r);
    for (const sgn of [-1, 1]) {
        const w = node('flap', sgn * 5, 1, 0, r);
        w.metadata = { flap: sgn };
        const m = box('wing', 11, 1.2, 8, sgn * 5.5, 0, 0, 0xd060b0, w);
        m.rotation.z = sgn * 0.2;
    }
    return r;
}

function turret() {
    const r = root('enemy_turret');
    box('base', 24, 5, 20, 0, -8, 0, 0x3a4a3a, r);
    sph('dome', 20, 16, 18, 0, -2, 0, 0x2fa84f, r, { seg: 5 });
    const armF = node('armF', 6, 1, -2, r);
    cyl('barrel', 10, 4, 5, 5, 0, 0, 0x404850, armF, { rz: Math.PI / 2 });
    box('eye', 3, 3, 1, 1, 2, -8.6, 0xff4040, r, { glow: 0.9 });
    return r;
}

function jumper() {
    const r = root('enemy_jumper');
    const top = node('spin_y', 0, 0, 0, r);
    top.metadata = { bounce: true };
    sph('body', 18, 12, 16, 0, 5, 0, 0xffa23a, top, { seg: 5 });
    box('eye1', 1.5, 2.5, 1, 2, 7, -7.6, 0x101018, top);
    box('eye2', 1.5, 2.5, 1, 5, 7, -7, 0x101018, top);
    const sp = cyl('spring', 8, 6, 6, 0, -4, 0, 0xc0c0c8, r, { tess: 6 });
    sp.metadata = { spring: true };
    box('pad', 12, 2, 10, 0, -10, 0, 0x5a6070, r);
    return r;
}

function bomber() {
    const r = root('enemy_bomber');
    sph('body', 16, 18, 14, 0, 0, 0, 0x707088, r, { seg: 5 });
    box('visor', 10, 4, 2, 3, 4, -6.6, 0x2a2a3a, r);
    box('eye', 2, 2, 1, 5, 4, -7.8, 0x60ff80, r, { glow: 0.8 });
    const legL = node('legL', -3, -8, 0, r), legR = node('legR', 3, -8, 0, r);
    for (const lg of [legL, legR]) box('leg', 4, 6, 5, 0, -3, 0, 0x5a6070, lg);
    const armF = node('armF', 7, 2, -2, r);
    box('arm', 3, 9, 3, 0, 4, 0, 0x707088, armF);
    sph('bomb', 7, 7, 7, 0, 10, 0, 0x202028, armF, { shiny: true });
    return r;
}

function saw() {
    const r = root('saw');
    const g = gear('spin', 30, 4, 0, 0, 0, 0xd0d0d8, r, 10);
    g.metadata = { spin: 10 };
    return r;
}

// =====================================================================
//  MERMİLER / NESNELER / TOPLANABİLİRLER
// =====================================================================
function simpleSphere(name, d, color, glow) {
    const r = root(name);
    sph('b', d, d, d, 0, 0, 0, color, r, { glow, seg: 4 });
    return r;
}

function rock(name, d) {
    const r = root(name);
    const m = MeshBuilder.CreateIcoSphere('rock', { radius: d / 2, subdivisions: 1 }, SCENE);
    finish(m, 0x9a6b3c, r);
    m.scaling.set(1, 0.85, 0.95);
    return r;
}

function iceShard() {
    const r = root('ice_shard');
    const m = MeshBuilder.CreatePolyhedron('ice', { type: 1, size: 5 }, SCENE);
    m.scaling.set(2, 1, 1);
    finish(m, 0xc8f4ff, r, { glow: 0.5, alpha: 0.85 });
    return r;
}

function fireball() {
    const r = root('fireball');
    sph('o', 14, 14, 14, 0, 0, 0, 0xff3010, r, { glow: 0.8 });
    sph('i', 9, 9, 9, 1.5, 0, -3, 0xffd060, r, { glow: 1 });
    return r;
}

function bomb() {
    const r = root('bomb');
    sph('b', 13, 13, 13, 0, -1, 0, 0x222228, r, { shiny: true, seg: 5 });
    cyl('cap', 3, 4, 4, 2, 5.5, 0, 0x505060, r, { rz: -0.4 });
    const s = sph('flame', 3, 3, 3, 4, 8, 0, 0xffe060, r, { glow: 1 });
    s.metadata = { flicker: true };
    return r;
}

function missile() {
    const r = root('missile');
    cyl('body', 11, 5, 5, -1, 0, 0, 0xff3060, r, { rz: Math.PI / 2 });
    cyl('nose', 5, 0, 5, 7, 0, 0, 0xe8e8f0, r, { rz: -Math.PI / 2 });
    box('fin1', 4, 9, 1, -5, 0, 0, 0xa02040, r);
    box('fin2', 4, 1, 9, -5, 0, 0, 0xa02040, r);
    const f = cyl('flame', 5, 4, 0, -9, 0, 0, 0xffc040, r, { rz: Math.PI / 2, glow: 1 });
    f.metadata = { flicker: true };
    return r;
}

function cutter() {
    const r = root('cutter');
    const g = node('spin', 0, 0, 0, r);
    g.metadata = { spin: 14 };
    const m = cyl('blade', 2.5, 18, 18, 0, 0, 0, 0xe8eef8, g, { tess: 3, rx: Math.PI / 2, shiny: true });
    m.rotation.y = Math.PI / 2;
    return r;
}

function pickupCapsule(name, d) {
    const r = root(name);
    const g = node('turn', 0, 0, 0, r);
    g.metadata = { turn: 2 };
    const c = MeshBuilder.CreateCapsule('cap', { radius: d * 0.3, height: d * 1.0, tessellation: 8 }, SCENE);
    c.rotation.z = Math.PI / 2;
    finish(c, 0xff4a6a, g, { glow: 0.25, shiny: true });
    return r;
}

function pickupEnergy(name, d) {
    const r = root(name);
    const g = node('turn', 0, 0, 0, r);
    g.metadata = { turn: 2 };
    const m = MeshBuilder.CreatePolyhedron('gem', { type: 1, size: d * 0.42 }, SCENE);
    m.scaling.y = 1.3;
    finish(m, 0x4ad0ff, g, { glow: 0.35, shiny: true });
    return r;
}

function oneUp() {
    const r = root('pickup_1up');
    const g = node('turn', 0, 0, 0, r);
    g.metadata = { turn: 2 };
    const p = player(node('mini', 0, 0, 0, g));
    p.scaling.setAll(0.8);
    box('band', 22, 3, 21, 0, -1, 0, 0x6aff6a, p, { glow: 0.4 });
    return r;
}

function checkpoint() {
    const r = root('checkpoint');
    cyl('pole', 26, 3, 4, 0, -3, 0, 0x707080, r);
    const s = sph('flame', 7, 7, 7, 0, 12, 0, 0x40ff90, r, { glow: 0.9 });
    s.metadata = { flicker: true };
    return r;
}

/** Proje içinde kullanılan tüm prosedürel modeller. */
export const BUILDERS = {
    player: () => player(),
    boss_doktor1: doktor1,
    boss_doktor2: doktor2,
    enemy_walker: walker,
    enemy_flyer: flyer,
    enemy_turret: turret,
    enemy_jumper: jumper,
    enemy_bomber: bomber,
    saw,
    bullet: () => simpleSphere('bullet', 7, 0xffffaa, 0.9),
    enemy_bullet: () => simpleSphere('enemy_bullet', 7, 0xff6060, 0.9),
    rock: () => rock('rock', 30),
    rock_frag: () => rock('rock_frag', 11),
    ice_shard: iceShard,
    fireball,
    bomb,
    missile,
    cutter,
    pickup_hp_s: () => pickupCapsule('pickup_hp_s', 12),
    pickup_hp_l: () => pickupCapsule('pickup_hp_l', 20),
    pickup_en_s: () => pickupEnergy('pickup_en_s', 12),
    pickup_en_l: () => pickupEnergy('pickup_en_l', 20),
    pickup_1up: oneUp,
    checkpoint
};
for (const [k, o] of Object.entries(BRUTES)) BUILDERS[k] = () => brute(k, o);

/** Kutu biçimli nesneler: 2D görseli dokusu olarak kullanan küp/plaka. */
export const TEXTURED_BOXES = {
    platform: { d: 28 },
    door: { d: 32 },
    breakable: { d: 32 }
};

/** Parlayan düz kartlar (2D piksel efekt, 3D sahnede ışık gibi). */
export const GLOW_CARDS = new Set(['explosion', 'spark', 'bolt', 'flame']);

export { Vector3, Mesh };
