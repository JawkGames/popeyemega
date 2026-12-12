// =====================================================================
//  3D GÖRÜNÜM (Babylon.js)
//
//  Oyunun tüm kuralları (fizik, bosslar, silahlar, bölümler, kayıt) 2D
//  sürümle AYNI koddan çalışır. Bu dosya her karede oyundaki nesneleri
//  okuyup Babylon.js sahnesinde 3D modellerini çizer:
//    - karo haritası  -> 3D bloklar (level3d.js)
//    - oyuncu, bosslar, düşmanlar, mermiler, toplanabilirler -> 3D modeller (models.js)
//    - patlama / kıvılcım / şimşek / alev -> parlayan piksel kartlar
//    - arayüz, yazılar, dokunmatik tuşlar -> üstteki şeffaf Phaser katmanında kalır
//  Kamera, 2D kameranın tam karşılığıdır; böylece dokunmatik tuşlar ve
//  arayüz 3D sahneyle hizalı kalır.
// =====================================================================
import Phaser from 'phaser';
import {
    Engine, Scene, FreeCamera, Vector3, HemisphericLight, DirectionalLight, Color3, Color4,
    MeshBuilder, StandardMaterial, DynamicTexture, Texture, TransformNode, VertexBuffer, Constants,
    SceneLoader
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { ASSETS } from '../config/assets.js';
import { MODELS3D, VIEW3D } from '../config/models3d.js';
import { GAME_HEIGHT } from '../config/game.js';
import { BUILDERS, TEXTURED_BOXES, GLOW_CARDS, setModelScene } from './models.js';
import { buildLevel } from './level3d.js';

const U = 1 / 32;          // piksel -> Babylon birimi (1 karo = 1)
const PLANE_Z = 0.5;       // karakterlerin durduğu derinlik (blokların ortası)
const MENU_SCENES = ['Title', 'Ending'];

function hexColor(h) { return Color3.FromHexString('#' + (h >>> 0).toString(16).padStart(6, '0')); }

export class View3D {
    constructor(game) {
        this.game = game;
        this.canvas = document.getElementById('view3d');
        this.engine = new Engine(this.canvas, true, { stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }, false);
        this.engine.setHardwareScalingLevel(1 / Math.min(VIEW3D.maxPixelRatio, window.devicePixelRatio || 1));
        const scene = this.scene = new Scene(this.engine);
        scene.clearColor = new Color4(0.02, 0.02, 0.05, 1);
        scene.skipPointerMovePicking = true;
        scene.autoClear = true;
        setModelScene(scene);

        this.cam = new FreeCamera('cam', new Vector3(0, 0, -20), scene);
        this.cam.fov = VIEW3D.fov;
        this.cam.minZ = 0.3;
        this.cam.maxZ = 300;
        this.dist = (GAME_HEIGHT * U) / 2 / Math.tan(VIEW3D.fov / 2);

        const hemi = new HemisphericLight('hemi', new Vector3(0.25, 1, -0.7), scene);
        hemi.intensity = 0.78;
        hemi.groundColor = new Color3(0.25, 0.22, 0.3);
        const sun = new DirectionalLight('sun', new Vector3(-0.45, -0.8, 0.55), scene);
        sun.intensity = 0.62;

        this.templates = {};
        this.objects = new Map();
        this.cardTex = new Map();
        this.cardMat = new Map();
        this.boxMat = new Map();
        this.level = null;
        this.levelLayer = null;
        this.showcase = null;
        this.lastTime = performance.now();
        this.rect = '';

        this.buildTemplates();
        game.events.on(Phaser.Core.Events.POST_RENDER, () => this.frame());
        window.addEventListener('resize', () => this.syncCanvas(true));
    }

    // ------------------------------------------------------------ modeller
    buildTemplates() {
        for (const [key, build] of Object.entries(BUILDERS)) {
            const node = build();
            node.setEnabled(false);
            this.templates[key] = { node, scale: 1, yaw: 0 };
        }
        // kullanıcının kendi .glb modelleri (config/models3d.js)
        for (const [key, cfg] of Object.entries(MODELS3D)) {
            if (!cfg.url) continue;
            SceneLoader.ImportMeshAsync(null, '', cfg.url, this.scene).then((res) => {
                const node = new TransformNode(key + '_glb', this.scene);
                for (const m of res.meshes) if (!m.parent) m.parent = node;
                // modeli kutusunun ortasına göre ortala (2D görseldeki gibi merkezden konumlanır)
                node.computeWorldMatrix(true);
                const { min, max } = node.getHierarchyBoundingVectors(true);
                const c = min.add(max).scale(0.5);
                for (const ch of node.getChildren()) ch.position.subtractInPlace(c);
                node.setEnabled(false);
                const a = ASSETS[key];
                this.templates[key] = { node, scale: cfg.scale ?? 1, yaw: cfg.yaw ?? 0, glb: true, h: a?.h };
                // eski örnekleri yenile
                for (const [o, e] of this.objects) if (e.key === key) { e.node.dispose(); this.objects.delete(o); }
            }).catch((err) => console.warn('3D model yüklenemedi, koddaki model kullanılacak:', cfg.url, err?.message));
        }
    }

    instantiate(key) {
        const t = this.templates[key];
        const node = t.node.instantiateHierarchy(null, { doNotInstantiate: true }, (src, clone) => { clone.name = src.name; });
        node.setEnabled(true);
        const parts = { legL: null, legR: null, armF: null, armB: null, spins: [], flaps: [], flicker: [], turns: [], tints: [], meshes: [], bounce: null, spring: null };
        const all = [node, ...node.getDescendants(false)];
        for (const n of all) {
            const nm = n.name;
            if (nm === 'legL') parts.legL = n;
            else if (nm === 'legR') parts.legR = n;
            else if (nm === 'armF') parts.armF = n;
            else if (nm === 'armB') parts.armB = n;
            else if (nm === 'turn') parts.turns.push(n);
            else if (nm === 'spin_y') parts.bounce = n;
            else if (nm === 'spring') parts.spring = n;
            else if (nm.startsWith('spin')) parts.spins.push({ n, speed: nm === 'spin' ? 9 : 12 });
            else if (nm === 'flap') parts.flaps.push({ n, sgn: n.position.x < 0 ? -1 : 1 });
            if (nm.startsWith('flame') || nm === 'lights') parts.flicker.push(n);
            if (n.getClassName && (n.getClassName() === 'Mesh')) {
                n.isPickable = false;
                parts.meshes.push(n);
                if (nm === 'tint') {
                    n.material = n.material.clone(nm + '_m');
                    parts.tints.push({ m: n, base: n.material.diffuseColor.clone() });
                }
            }
        }
        return { node, parts, tpl: t };
    }

    // ------------------------------------------------------------ kart (parlayan piksel efekt)
    cardTexture(o) {
        const src = o.frame.source;
        const key = o.texture.key;
        let t = this.cardTex.get(key);
        if (!t) {
            const img = src.image;
            t = new DynamicTexture('ct_' + key, { width: src.width, height: src.height }, this.scene, false, Texture.NEAREST_SAMPLINGMODE);
            const ctx = t.getContext();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, 0, 0);
            t.update(true);
            t.hasAlpha = true;
            this.cardTex.set(key, t);
        }
        return t;
    }

    cardMaterial(o, glow) {
        const tint = o.isTinted ? (o.tintTopLeft ?? o.tint ?? 0xffffff) : 0xffffff;
        const k = o.texture.key + '|' + tint + '|' + glow;
        let m = this.cardMat.get(k);
        if (!m) {
            m = new StandardMaterial('cm_' + k, this.scene);
            m.diffuseTexture = this.cardTexture(o);
            m.useAlphaFromDiffuseTexture = true;
            m.disableLighting = true;
            m.emissiveColor = hexColor(tint);
            m.diffuseColor = hexColor(tint);
            m.backFaceCulling = false;
            if (glow) { m.alphaMode = Constants.ALPHA_ADD; m.transparencyMode = 2; }
            this.cardMat.set(k, m);
        }
        return m;
    }

    makeCard(o) {
        const p = MeshBuilder.CreatePlane('card', { size: 1, updatable: true }, this.scene);
        p.isPickable = false;
        return { node: p, parts: null, card: true, glow: GLOW_CARDS.has(o.texture.key) };
    }

    updateCardUV(e, o) {
        const f = o.frame, s = f.source;
        const id = f.name + '|' + o.texture.key;
        if (e.uvId === id) return;
        e.uvId = id;
        const u0 = f.cutX / s.width, u1 = (f.cutX + f.cutWidth) / s.width;
        const v0 = 1 - (f.cutY + f.cutHeight) / s.height, v1 = 1 - f.cutY / s.height;
        e.node.updateVerticesData(VertexBuffer.UVKind, [u0, v0, u1, v0, u1, v1, u0, v1]);
    }

    // ------------------------------------------------------------ dokulu kutu (platform, kapı, blok)
    makeBox(o) {
        const key = o.texture.key;
        const a = ASSETS[key] || { w: o.width, h: o.height };
        const d = TEXTURED_BOXES[key].d;
        const b = MeshBuilder.CreateBox('box_' + key, { width: a.w * U, height: a.h * U, depth: d * U }, this.scene);
        let m = this.boxMat.get(key);
        if (!m) {
            m = new StandardMaterial('bm_' + key, this.scene);
            m.diffuseTexture = this.cardTexture(o);
            m.specularColor = new Color3(0.08, 0.08, 0.08);
            this.boxMat.set(key, m);
        }
        b.material = m;
        b.isPickable = false;
        return { node: b, parts: null, box: true, a };
    }

    // ------------------------------------------------------------ ana döngü
    syncCanvas(force) {
        const pc = this.game.canvas;
        if (!pc) return;
        const r = pc.getBoundingClientRect();
        const key = `${r.left}|${r.top}|${r.width}|${r.height}`;
        if (!force && key === this.rect) return;
        this.rect = key;
        Object.assign(this.canvas.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
        this.engine.resize();
    }

    frame() {
        const now = performance.now();
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.syncCanvas(false);

        const gs = this.game.scene.getScene('Game');
        const st = gs?.sys.settings.status;
        const inGame = gs && gs.layer && (st === Phaser.Scenes.RUNNING || st === Phaser.Scenes.PAUSED);
        if (inGame) {
            if (this.showcase) this.showcase.root.setEnabled(false);
            if (this.levelLayer !== gs.layer) this.loadLevel(gs);
            this.level?.update(dt);
            this.syncCamera(gs);
            this.syncObjects(gs, dt, now / 1000);
        } else {
            this.clearObjects();
            if (this.level && st !== Phaser.Scenes.RUNNING) { this.level.dispose(); this.level = null; this.levelLayer = null; }
            const menu = MENU_SCENES.some((k) => this.game.scene.isActive(k));
            if (menu) this.updateShowcase(dt, now / 1000);
            else if (this.showcase) this.showcase.root.setEnabled(false);
        }
        this.scene.render();
    }

    loadLevel(gs) {
        if (this.level) this.level.dispose();
        this.clearObjects();
        this.level = buildLevel(this.scene, gs);
        this.levelLayer = gs.layer;
        gs.layer.cameraFilter |= gs.cameras.main.id;   // 2D karoları gizle
        const bg = hexColor(gs.def.theme.bg);
        this.scene.clearColor = new Color4(bg.r, bg.g, bg.b, 1);
        this.scene.fogMode = Scene.FOGMODE_LINEAR;
        this.scene.fogColor = bg;
        this.scene.fogStart = this.dist + 2;
        this.scene.fogEnd = this.dist + 16;
    }

    syncCamera(gs) {
        const c = gs.cameras.main;
        let x = c.scrollX + c.width / 2, y = c.scrollY + c.height / 2;
        const sh = c.shakeEffect;
        if (sh?.isRunning) { x -= sh._offsetX || 0; y -= sh._offsetY || 0; }
        this.cam.position.set(x * U, -y * U, PLANE_Z - this.dist / (c.zoom || 1));
        this.cam.rotation.set(0, 0, 0);
    }

    clearObjects() {
        for (const e of this.objects.values()) e.node.dispose();
        this.objects.clear();
    }

    syncObjects(gs, dt, t) {
        const camId = gs.cameras.main.id;
        const seen = new Set();
        for (const o of gs.children.list) {
            if (o.type !== 'Sprite' && o.type !== 'Image') continue;
            if (o.scrollFactorX === 0) continue;      // arayüz
            o.cameraFilter |= camId;                  // 2D halini gizle, 3D çiz
            seen.add(o);
            let e = this.objects.get(o);
            const key = o.texture.key;
            if (e && e.key !== key) { e.node.dispose(); e = null; }
            if (!e) {
                if (this.templates[key]) e = this.instantiate(key);
                else if (TEXTURED_BOXES[key]) e = this.makeBox(o);
                else e = this.makeCard(o);
                e.key = key;
                this.objects.set(o, e);
            }
            this.updateObject(o, e, dt, t);
        }
        for (const [o, e] of this.objects) {
            if (!seen.has(o)) { e.node.dispose(); this.objects.delete(o); }
        }
    }

    updateObject(o, e, dt, t) {
        const n = e.node;
        const vis = o.visible && o.alpha > 0.02;
        n.setEnabled(vis);
        if (!vis) return;
        const cx = o.x + (0.5 - o.originX) * o.displayWidth;
        const cy = o.y + (0.5 - o.originY) * o.displayHeight;
        const dir = o.flipX ? -1 : 1;
        n.position.set(cx * U, -cy * U, PLANE_Z);

        if (e.card) {
            this.updateCardUV(e, o);
            n.material = this.cardMaterial(o, e.glow);
            n.scaling.set(o.displayWidth * U * dir, o.displayHeight * U, 1);
            n.rotation.z = -o.rotation;
            n.position.z = PLANE_Z - 0.6;            // kartlar modellerin önünde
            n.visibility = o.alpha;
            return;
        }
        if (e.box) {
            n.scaling.set(o.displayWidth / e.a.w, o.displayHeight / e.a.h, 1);
            if (e.key !== 'platform') n.position.z = TEXTURED_BOXES[e.key].d * U / 2;
            n.visibility = o.alpha;
            return;
        }

        // ---- 3D model
        const a = ASSETS[e.key];
        const f = a ? o.displayWidth / a.w : 1;
        const tpl = e.tpl;
        const s = (tpl.glb ? tpl.scale : U) * f;
        n.scaling.set(s * dir, s, s);
        n.rotation.y = dir * VIEW3D.faceCamera + (tpl.yaw || 0);
        n.rotation.z = -o.rotation * dir;
        for (const m of e.parts.meshes) m.visibility = o.alpha;
        this.applyTint(o, e);
        this.animate(o, e, dt, t);
    }

    applyTint(o, e) {
        const P = e.parts;
        const tinted = o.isTinted;
        const col = tinted ? (o.tintTopLeft ?? o.tint ?? 0xffffff) : 0xffffff;
        const fill = tinted && (o.tintMode === Phaser.TintModes?.FILL || o.tintFill === true);
        if (P.tints.length && !fill) {
            const c = hexColor(col);
            for (const tp of P.tints) tp.m.material.diffuseColor = tp.base.multiply(c);
            for (const m of P.meshes) m.renderOverlay = false;
            return;
        }
        // hasar parlaması / donma: modelin üstüne renk
        const over = tinted && col !== 0xffffff ? hexColor(col) : (fill ? new Color3(1, 1, 1) : null);
        for (const m of P.meshes) {
            m.renderOverlay = !!over;
            if (over) { m.overlayColor = over; m.overlayAlpha = fill ? 0.85 : 0.5; }
        }
    }

    animate(o, e, dt, t) {
        const P = e.parts;
        const anim = o.anims?.currentAnim?.key || '';
        const pose = anim.slice(anim.lastIndexOf('_') + 1);
        const vx = o.body?.velocity?.x ?? 0;
        const moving = pose === 'run' || pose === 'move' || (pose === 'loop' && Math.abs(vx) > 5);
        const sw = moving ? Math.sin(t * 13) * 0.6 : 0;
        if (P.legL) P.legL.rotation.z = pose === 'jump' ? 0.5 : sw;
        if (P.legR) P.legR.rotation.z = pose === 'jump' ? -0.35 : -sw;
        if (P.armF) {
            let r = moving ? -sw * 0.5 : 0;
            if (pose === 'attack') r = 1.5;
            else if (pose === 'jump' && e.key !== 'player') r = 2.7;
            else if (pose === 'climb') r = 2.6 + Math.sin(t * 10) * 0.3;
            P.armF.rotation.z = r;
        }
        if (P.armB) {
            let r = moving ? sw * 0.5 : 0;
            if (pose === 'jump' && e.key !== 'player') r = -2.7;
            else if (pose === 'climb') r = -2.6 - Math.sin(t * 10) * 0.3;
            P.armB.rotation.z = r;
        }
        for (const sp of P.spins) sp.n.rotation.z -= dt * sp.speed;
        for (const tn of P.turns) tn.rotation.y += dt * 2.2;
        for (const fl of P.flaps) fl.n.rotation.z = fl.sgn * Math.sin(t * 22) * 0.7;
        for (const fl of P.flicker) fl.scaling.setAll(0.8 + Math.random() * 0.4);
        if (P.bounce || P.spring) {
            const up = Number(o.frame?.name) === 1 || (o.body && !o.body.blocked?.down);
            if (P.spring) P.spring.scaling.y = up ? 1.4 : 0.6;
            if (P.bounce) P.bounce.position.y = up ? 3 : -1.5;
        }
        if (pose === 'climb') e.node.rotation.y = Math.PI / 2 + Math.sin(t * 8) * 0.15;
    }

    // ------------------------------------------------------------ menü vitrini
    updateShowcase(dt, t) {
        if (!this.showcase) {
            const root = new TransformNode('showcase', this.scene);
            const ring = ['boss_kesici', 'boss_tas', 'boss_elektrik', 'boss_buz', 'boss_ates', 'boss_bomba'];
            const items = [];
            ring.forEach((k, i) => {
                const e = this.instantiate(k);
                const a = (i / ring.length) * Math.PI * 2;
                e.node.parent = root;
                e.node.position.set(Math.cos(a) * 4.2, 0, Math.sin(a) * 4.2);
                e.node.rotation.y = -a + Math.PI;
                e.node.scaling.scaleInPlace(1.6);
                items.push(e);
            });
            const pl = this.instantiate('player');
            pl.node.parent = root; pl.node.scaling.scaleInPlace(2); pl.node.position.y = -0.2;
            const doc = this.instantiate('boss_doktor1');
            doc.node.parent = root; doc.node.position.set(0, 1.6, 8); doc.node.scaling.scaleInPlace(1.4);
            const floor = MeshBuilder.CreateCylinder('floor', { height: 0.4, diameter: 13, tessellation: 24 }, this.scene);
            const fm = new StandardMaterial('floorm', this.scene);
            fm.diffuseColor = new Color3(0.18, 0.16, 0.26);
            floor.material = fm; floor.parent = root; floor.position.y = -1.0;
            this.showcase = { root, items, pl, doc, angle: 0 };
        }
        const sc = this.showcase;
        sc.root.setEnabled(true);
        sc.angle += dt * 0.25;
        this.scene.clearColor = new Color4(0.02, 0.025, 0.05, 1);
        this.scene.fogMode = Scene.FOGMODE_NONE;
        this.cam.position.set(Math.sin(sc.angle) * 17, 4.5, -Math.cos(sc.angle) * 17);
        this.cam.setTarget(new Vector3(0, -1.2, 0));
        for (const it of sc.items) {
            if (it.parts.armF) it.parts.armF.rotation.z = Math.max(0, Math.sin(t * 2 + it.node.position.x)) * 1.5;
            for (const sp of it.parts.spins) sp.n.rotation.z -= dt * 8;
            for (const fl of it.parts.flicker) fl.scaling.setAll(0.8 + Math.random() * 0.4);
        }
        sc.pl.node.position.y = -0.2 + Math.abs(Math.sin(t * 3)) * 0.4;
        sc.pl.node.rotation.y = -sc.angle + Math.PI / 2 + 0.6;
    }
}
