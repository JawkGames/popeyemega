import { armourFX, projectileFX, discharge } from './energy.js';
import { fireVolume } from './combustion.js';
import { serviceDeck } from './serviceDeck.js';
import { brickWall, piers } from './backdrop.js';
import { vista, horizon } from './vista.js';
import { surface, iceSurface } from './surfaces.js';
import { hazardEffects } from './hazards3d.js';
import { shadows, effects, atmosphere, lightHalos } from './effects.js';
// =====================================================================
//  3D GÖRÜNÜM (Babylon.js)
//
//  Oyunun tüm kuralları (fizik, bosslar, silahlar, bölümler, kayıt) 2D
//  sürümle AYNI koddan çalışır. Bu dosya her karede oyundaki nesneleri
//  okuyup Babylon.js sahnesinde 3D modellerini çizer:
//    - karo haritası  -> 3D bloklar (level3d.js)
//    - oyuncu, bosslar, düşmanlar, mermiler, toplanabilirler -> 3D modeller (models.js)
//    - şimşek / alev -> canlı geometri, patlama / kıvılcım -> parlayan kartlar
//    - arayüz, yazılar, dokunmatik tuşlar -> üstteki şeffaf Phaser katmanında kalır
//  Kamera, 2D kameranın tam karşılığıdır; böylece dokunmatik tuşlar ve
//  arayüz 3D sahneyle hizalı kalır.
// =====================================================================
import { studio } from './workshop.js';
import { podium } from './showcase.js';
import Phaser from 'phaser';
import {
    Matrix, Engine, Scene, FreeCamera, Vector3, Color3, Color4, Plane,
    MeshBuilder, StandardMaterial, DynamicTexture, Texture, TransformNode, VertexBuffer, Constants
} from './babylon.js';
import { ASSETS } from '../config/assets.js';

// Forearm-local point between the raised knuckles.
const HAND_TOP = new Vector3(0, -10.45, 0);
const SIDE_ON = new Set(['enemy_hatch','enemy_popper','enemy_turret','enemy_clam',
    'blink_block','drop_platform','gun_platform','power_door','checkpoint',
    'boss_doktor1','boss_doktor2','boss_doktor3','pickup_hp_s','pickup_hp_l','pickup_en_s','pickup_en_l']);

/** Eldivenin ucunun dünya konumu; kökten ele matrisler bu karenin değerleriyle yeniden hesaplanır. */
function handTop(arm) {
    const chain = [];
    for (let q = arm; q; q = q.parent) chain.push(q);
    for (let i = chain.length - 1; i >= 0; i--) chain[i].computeWorldMatrix(true);
    return Vector3.TransformCoordinates(HAND_TOP, arm.getWorldMatrix());
}
import { MODELS3D, VIEW3D } from '../config/models3d.js';
import { VIEW } from '../config/game.js';
import { BUILDERS, TEXTURED_BOXES, GLOW_CARDS, setModelScene } from './models.js';
import { buildLevel } from './level3d.js';
import { STAGE_LOOK } from '../entities/Enemy.js';

const U = 1 / 32;          // piksel -> Babylon birimi (1 karo = 1)
const PLANE_Z = 0.5;       // karakterlerin durduğu derinlik (blokların ortası)
const MENU_SCENES = ['Title', 'Ending', 'WeaponGet'];

function hexColor(h) { return Color3.FromHexString('#' + (h >>> 0).toString(16).padStart(6, '0')); }

export class View3D {
    constructor(game) {
        this.game = game;
        this.canvas = document.getElementById('view3d');
        this.engine = new Engine(this.canvas, true, { alpha: true, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }, false);
        this.engine.setHardwareScalingLevel(1 / Math.min(VIEW3D.maxPixelRatio, window.devicePixelRatio || 1));
        const scene = this.scene = new Scene(this.engine);
        scene.skipPointerMovePicking = true;
        scene.autoClear = true;
        setModelScene(scene);

        this.cam = new FreeCamera('cam', new Vector3(0, 0, -20), scene);
        this.cam.fov = VIEW3D.fov;
        this.cam.minZ = 0.3;
        this.cam.maxZ = 300;
        this.dist = (VIEW.h * U) / 2 / Math.tan(VIEW3D.fov / 2);   // v1.4.3: ekran boyu telefona göre (EXPAND)

        this.lights = studio(scene);
        this.shadow = shadows(scene);
        this.addHalo = lightHalos(scene);
        scene.clearColor = new Color4(0,0,0,0);
        this.scenery = document.getElementById('scenery');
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
        // kullanıcının kendi .glb modelleri (config/models3d.js)
        for (const [key, cfg] of Object.entries(MODELS3D)) {
            if (!cfg.url) continue;
            // .glb yükleyici sadece kendi modelin varsa indirilir (oyunu büyütmesin).
            Promise.all([
                import('@babylonjs/core/Loading/sceneLoader.js'),
                import('@babylonjs/loaders/glTF/2.0/index.js')
            ]).then(([{ SceneLoader }]) => SceneLoader.ImportMeshAsync(null, '', cfg.url, this.scene)).then((res) => {
                const node = new TransformNode(key + '_glb', this.scene);
                for (const m of res.meshes) if (!m.parent) m.parent = node;
                // modeli kutusunun ortasına göre ortala (2D görseldeki gibi merkezden konumlanır)
                node.computeWorldMatrix(true);
                const { min, max } = node.getHierarchyBoundingVectors(true);
                const c = min.add(max).scale(0.5);
                for (const ch of node.getChildren()) ch.position.subtractInPlace(c);
                node.setEnabled(false);
                const a = ASSETS[key];
                this.templates[key]?.node.dispose();
                if (this.showcase?.key === key) this.showcase.key = null;
                this.templates[key] = { node, scale: cfg.scale ?? 1, yaw: cfg.yaw ?? 0, glb: true, h: a?.h };
                // eski örnekleri yenile
                for (const [o, e] of this.objects) if (e.key === key) { e.node.dispose(); this.objects.delete(o); }
            }).catch((err) => console.warn('3D model yüklenemedi, koddaki model kullanılacak:', cfg.url, err?.message));
        }
    }

    instantiate(key) {
        if (!this.templates[key]) {
            const node = BUILDERS[key]();
            node.setEnabled(false);
            this.templates[key] = { node, scale: 1, yaw: 0 };
        }
        const t = this.templates[key];
        const node = t.node.instantiateHierarchy(null, { doNotInstantiate: true }, (src, clone) => { clone.name = src.name; });
        node.setEnabled(true);
        const parts = { legL: null, legR: null, armF: null, armB: null, spins: [], wheels: [], wings: [], flicker: [], turns: [], tints: [], meshes: [], bounce: null, spring: null, drives: [], stage: [] };
        const all = [node, ...node.getDescendants(false)];
        for (const n of all) {
            const nm = n.name;
            if (nm === 'legL') parts.legL = n;
            else if (nm === 'legR') parts.legR = n;
            else if (nm === 'armF') parts.armF = n;
            else if (nm === 'fore' && n.parent.name==='armF') parts.fore=n;
            else if (nm === 'armB') parts.armB = n;
            else if (nm === 'chest' || nm === 'head') parts[nm] = n;
            else if (nm === 'turn') parts.turns.push(n);
            else if (nm === 'spin_y') parts.bounce = n;
            else if (nm === 'spring') parts.spring = n;
            else if (nm === 'pop' || nm === 'lidL' || nm === 'lidR' || nm === 'visor') parts[nm] = n;
            else if (nm === 'spin') parts.spins.push(n);
            else if (nm === 'wheel') parts.wheels.push(n);
            else if (nm === 'wing') parts.wings.push(n);
            else if (nm.startsWith('drv_')) {
                // drv_<özellik>_<kanal>_<miktar>: düşmanın 0..1 özelliği bu parçayı sürer (ROADMAP §3).
                const [, prop, ch, amt] = nm.split('_');
                parts.drives.push({ n, prop, ch, amt: Number(amt), rz: n.rotation.z, ry: n.rotation.y, px: n.position.x, py: n.position.y });
            }
            if (nm === 'flame' || nm === 'lights') parts.flicker.push(n);
            if (n.getClassName && (n.getClassName() === 'Mesh')) {
                n.isPickable = false;
                parts.meshes.push(n);
                if (n.parent?.name === 'stage') parts.stage.push(n);
                if (nm === 'tint') {
                    n.material = n.material.clone(nm + '_m');
                    parts.tints.push({ m: n, base: n.material.diffuseColor.clone() });
                }
            }
        }
        if (parts.pop) {
            // Taret: zemin çizgisinin altında kalan kısmı çizme (ince platformda alttan sarkmasın).
            const plane = parts.clip = new Plane(0, -1, 0, 0);
            const scene = this.scene;
            for (const m of parts.pop.getChildMeshes(false)) {
                m.onBeforeRenderObservable.add(() => { scene.clipPlane = plane; });
                m.onAfterRenderObservable.add(() => { scene.clipPlane = null; });
            }
        }
        if (parts.head) parts.effects=armourFX(node);
        // v1.3.8: kopyalanan boya malzemeleri model silinince silinsin (yoksa birikiyordu).
        if (parts.tints.length) node.onDisposeObservable.addOnce(() => { for (const x of parts.tints) x.m.material?.dispose(); });
        return { node, parts, tpl: t };
    }

    // ------------------------------------------------------------ kart (parlayan piksel efekt)
    cardTexture(o) {
        const src = o.frame.source;
        const key = o.texture.key;
        let t = this.cardTex.get(key);
        if (!t) {
            const hd = GLOW_CARDS.has(key) ? 4 : 1;
            t = new DynamicTexture('ct_' + key, { width: src.width * hd, height: src.height * hd }, this.scene, false, Texture.BILINEAR_SAMPLINGMODE);
            const ctx = t.getContext();
            ctx.imageSmoothingEnabled = false;
            if (hd > 1) effects(ctx, key, ASSETS[key]);
            else ctx.drawImage(src.image, 0, 0);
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
        const id = key + o.scene.stageId;
        let m = this.boxMat.get(id);
        if (!m) {
            m = new StandardMaterial('bm_' + key, this.scene);
            if (key === 'ice_block') {
                // Buz kütlesi / donmuş lav: buz karolarıyla aynı doku, hafif saydam ve parlak.
                m.diffuseTexture = iceSurface(this.scene, true, o.scene.textures.get('glacier').getSourceImage());
                m.emissiveColor = new Color3(0.16, 0.26, 0.34);
                m.specularColor = new Color3(0.6, 0.7, 0.8);
                m.specularPower = 40;
                m.alpha = 0.88;
            } else {
                m.diffuseTexture = VIEW3D.detailTiles ? surface(this.scene, null, key, o.scene.def.theme) : this.cardTexture(o);
                m.specularColor = new Color3(0.28, 0.28, 0.28);
            }
            this.boxMat.set(id, m);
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
        Object.assign(this.scenery.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
        this.engine.resize();
        // v1.4.3: tam ekran. Oyun alanının boyu değişirse kamera uzaklığı da değişir (piksel = piksel).
        const dist = (VIEW.h * U) / 2 / Math.tan(VIEW3D.fov / 2);
        if (Math.abs(dist - this.dist) > 1e-6) { this.dist = dist; this.fogZoom = null; this.scenery.classList.remove('menu'); }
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
            if (this.menuSet) this.menuSet.root.setEnabled(false);
            if (this.levelLayer !== gs.layer) this.loadLevel(gs);
            this.level?.update(st === Phaser.Scenes.PAUSED ? 0 : dt);
            this.hazardFx?.update(st === Phaser.Scenes.PAUSED ? 0 : dt);
            this.syncCamera(gs, st === Phaser.Scenes.PAUSED ? 0 : dt);
            if (st === Phaser.Scenes.RUNNING) this.syncObjects(gs, dt, now / 1000);
        } else {
            this.clearObjects();
            if (this.level && st !== Phaser.Scenes.RUNNING) { this.level.dispose(); this.level = null; this.levelLayer = null; this.hazardFx?.dispose(); this.hazardFx = null; }
            if (!this.scenery.classList.contains('menu')) {
                this.cam.getProjectionMatrix(true); // Menüde merkezli projeksiyona dön.
                this.scrollWall = null;
                this.menuBackdrop();
            }
            const menu = MENU_SCENES.find((k) => this.game.scene.isActive(k));
            if (menu) this.updateShowcase(dt, now / 1000, this.game.scene.getScene(menu));
            else if (this.showcase) this.showcase.root.setEnabled(false);
            this.updateMenuSet(dt, now / 1000, !!menu || this.game.scene.isActive('StageSelect'));
        }
        this.scene.render();
    }

    loadLevel(gs) {
        if (this.level) this.level.dispose();
        this.hazardFx?.dispose();
        this.clearObjects();
        this.level = buildLevel(this.scene, gs);
        this.hazardFx = hazardEffects(this.scene, gs);
        this.levelLayer = gs.layer;
        gs.layer.cameraFilter |= gs.cameras.main.id;   // 2D karoları gizle
        const bg = hexColor(gs.def.theme.bg);
        if (VIEW3D.backdrop) {
            atmosphere(this.scenery, gs.stageId);
            // Dışarıya açılan geçitler sert kenarlı. Manzara duvardan görünmez.
            const near = document.createElement('div');
            near.className = 'wall';
            this.scenery.prepend(near);
            const wall = brickWall(near, gs.def.theme);
            const deck = serviceDeck(near, gs.stageId);
            const outside = !['doktor','bomba'].includes(gs.stageId);
            const view = outside ? vista(this.scenery, gs.stageId) : null;
            const start = {buz:2.1, kesici:2.4, tas:0, ates:.4, elektrik:1.1}[gs.stageId] || 0;
            const span = gs.stageId==='buz' ? 3.4 : 2.05;
            const jamb = document.createElement('div');
            jamb.className='bulkhead';
            near.append(jamb);
            this.scrollWall = (x, y, px) => {
                if (view) {
                    // One moving boundary at most per viewport. Close the wall
                    // for the arena so the skyline never crosses a boss fight.
                    const distanceToArena=((gs.lv.cols-20)*32-x)/640*.72;
                    const u=(Math.max(0,x)/640*.72+start)%6;
                    const open=u>=2 && u<2+span;
                    const edge=open ? Math.min(1,Math.max(0,distanceToArena),2+span-u)
                        : distanceToArena<2-u ? 1 : Math.min(1,2-u+(u>=2+span?6:0));
                    const sealed=x>=(gs.lv.cols-20)*32;
                    near.style.clipPath=sealed ? 'none' : open
                        ? 'inset(0 0 0 '+edge*100+'%)' : 'inset(0 '+(1-edge)*100+'% 0 0)';
                    jamb.hidden=sealed || edge>=1;
                    jamb.style.left=(edge*100-(open?0:4))+'%';
                    if(!sealed && (open || edge<1)) view(x,y);
                } else jamb.hidden=true;
                wall(x, y, px);
                deck(x,px);
            };
        }
        // Kenar ışığı bölümün vurgu rengini alır (her bölüm kendi ışığıyla parlar).
        const rim = this.lights?.[2];
        if (rim) rim.diffuse = Color3.Lerp(new Color3(.47, .78, 1), Color3.FromHexString('#' + gs.def.theme.accent.toString(16).padStart(6, '0')), .45);
        this.scenery.className = VIEW3D.backdrop ? 'panorama ' + gs.stageId : '';
        this.scenery.style.setProperty('--sky', '#' + gs.def.theme.solid.toString(16).padStart(6, '0'));
        this.scenery.style.backgroundColor = '#' + gs.def.theme.bg.toString(16).padStart(6, '0');
        this.scene.fogMode = Scene.FOGMODE_LINEAR;
        this.scene.fogColor = VIEW3D.backdrop ? Color3.FromHexString(horizon(gs.stageId)) : bg;
        this.scene.fogStart = this.dist + 2;
        this.scene.fogEnd = this.dist + 16;
        this.fogZoom = 1;
        this.prewarm(gs);
    }

    /**
     * v1.3.5: bölüm açılırken düşman ve mermi modellerini bir kez kurar, bölüm rengine boyar ve
     * malzemelerini derletir. Böylece bir düşman (ör. pervaneli uçan) ekrana İLK girdiğinde
     * model kurma + gölgelendirici derleme oyunu bir an dondurmaz.
     */
    prewarm(gs) {
        const tint = (STAGE_LOOK[gs.stageId] ?? STAGE_LOOK.doktor).tint;
        const keys = Object.keys(BUILDERS).filter((k) => k.startsWith('enemy_') || ['bomb', 'bullet', 'enemy_bullet', 'rock', 'rock_frag', 'ice_shard', 'fireball', 'pickaxe', 'cutter', 'saw'].includes(k));
        for (const key of keys) {
            let e;
            try { e = this.instantiate(key); } catch { continue; }
            if (e.parts.stage.length) this.paintStage(e.parts, e, tint);
            for (const m of e.parts.meshes) m.material?.forceCompilation?.(m);
            e.node.dispose();
        }
    }

    syncCamera(gs, dt) {
        const c = gs.cameras.main;
        let x = c.scrollX + c.width / 2, y = c.scrollY + c.height / 2;
        const sh = c.shakeEffect;
        if (sh?.isRunning) { x -= sh._offsetX || 0; y -= sh._offsetY || 0; }
        this.scrollWall?.(x - c.width / 2, y - c.height / 2, gs.player.x);
        // Kamera hep aynı yükseklikten, aynı açıyla bakar ve Temel Reis'i
        // sadece kaydırarak takip eder (oyuncunun yüksekliğine göre değişmez).
        // Asimetrik projeksiyon, fizik düzlemindeki noktaları aynı piksellere taşır;
        // böylece platformların üstü hep aynı miktarda görünür.
        const distance = this.dist / (c.zoom || 1);
        if (this.scene.fogMode === Scene.FOGMODE_LINEAR && c.zoom !== this.fogZoom) {
            // v1.3.5: uzak kamerada (M) sis de uzaklaşır, sahne görünür kalır.
            this.fogZoom = c.zoom;
            this.scene.fogStart = distance + 2;
            this.scene.fogEnd = distance + 16;
        }
        const lift = VIEW3D.cameraLift;
        this.cam.position.set(x * U, -y * U + lift, PLANE_Z - distance);
        const projection = this.cam.getProjectionMatrix();
        projection.setRowFromFloats(2, 0, lift * projection.m[5] / distance, projection.m[10], 1);
        this.cam.rotation.set(0, 0, 0);
    }

    clearObjects() {
        for (const e of this.objects.values()) e.node.dispose();
        this.objects.clear();
    }

    syncObjects(gs, dt, t) {
        const camId = gs.cameras.main.id;
        const seen = new Set();
        const v = gs.cameras.main.worldView;
        for (const o of gs.children.list) {
            if (!(o instanceof Phaser.GameObjects.Sprite || o instanceof Phaser.GameObjects.Image)) continue;
            if (o.scrollFactorX === 0) continue;      // arayüz
            o.cameraFilter |= camId;                  // 2D halini gizle, 3D çiz
            if (o.x < v.left - 140 || o.x > v.right + 140 || o.y < v.top - 140 || o.y > v.bottom + 140) continue;
            seen.add(o);
            let e = this.objects.get(o);
            let key = o.texture.key;
            if (o === gs.player && gs.weapons.current.id !== 'buster') key = 'player_' + gs.weapons.current.id;
            if (e && e.key !== key) { e.node.dispose(); e = null; }
            if (!e) {
                if (key==='bolt') {
                    const node=new TransformNode('discharge',this.scene);
                    e={node,arc:discharge(node,1)};
                } else if (BUILDERS[key] || this.templates[key]) e = this.instantiate(key);
                else if (TEXTURED_BOXES[key]) e = this.makeBox(o);
                else if (key === 'flame') {
                    const fire = fireVolume(this.scene, true);
                    e = { node:fire.mesh, fire };
                } else e = this.makeCard(o);
                if (e.parts && !e.tpl.glb && (e.parts.chest || key.startsWith('enemy_') && !o.owner)) {
                    e.shadow = this.shadow(e.node,o.displayWidth * 1.62,24,-o.displayHeight/2+.51);
                }
                if (key === 'fireball' || key === 'enemy_lava') {
                    e.fire = fireVolume(this.scene, true);
                    const plume = e.fire.mesh;
                    plume.parent = e.node;
                    if (key === 'fireball') {
                        plume.scaling.set(17,28,14);
                        plume.position.set(-10,0,-2);
                        plume.rotation.z = Math.PI/2;
                    } else {
                        plume.scaling.set(22,23,16);
                        plume.position.set(-2,10,1);
                    }
                }
                e.stream=projectileFX(e.node,key);
                e.halo = this.addHalo(e.node, key);
                e.key = key;
                this.objects.set(o, e);
            }
            this.updateObject(o, e, dt, t);
        }
        // v1.3.5: ekran kenarında girip çıkan nesnenin modeli her seferinde silinip yeniden
        // kurulmasın (takılma yapıyordu): görünmez yap, 3 sn görünmezse ya da nesne yok olduysa sil.
        for (const [o, e] of this.objects) {
            if (seen.has(o)) { e.away = 0; continue; }
            e.away = (e.away || 0) + dt;
            if (!o.active || !o.scene || e.away > 3) { e.node.dispose(); this.objects.delete(o); }
            else e.node.setEnabled(false);
        }
    }

    updateObject(o, e, dt, t) {
        const n = e.node;
        const vis = o.visible && o.alpha > 0.02;
        n.setEnabled(vis);
        if (!vis) return;
        if (e.halo) {
            const k = e.key==='explosion' ? 1.6 : .82+.12*Math.sin(t*18);
            e.halo.visibility = k*o.alpha*.56;
        }
        const cx = o.x + (0.5 - o.originX) * o.displayWidth;
        const cy = o.y + (0.5 - o.originY) * o.displayHeight;
        const climb = o.climbing && o.scene.time.now >= o.shootPoseUntil;
        const dir = o.flipX && !climb ? -1 : 1;
        n.position.set(cx * U, -cy * U, PLANE_Z);

        if (e.arc) {
            if (o.boltLen) {
                // ŞİMŞEK şarjı: gökten inen uzun şimşek (PlayerWeapons strike)
                n.rotation.z = o.boltAngle;
                n.scaling.set(o.boltLen*U, 110*U, 110*U);
            } else {
                const v=o.body.velocity;
                n.rotation.z=Math.atan2(-v.y,v.x);
                n.scaling.setAll(31*U);
            }
            e.arc(t);
            return;
        }
        e.stream?.(t);
        if (e.fire) {
            e.fire.update(t);
            e.fire.mesh.visibility = o.alpha;
            if (n === e.fire.mesh) {
                n.scaling.set(o.displayWidth*U, o.displayHeight*U, o.displayWidth*U);
                n.rotation.z = -o.rotation;          // ATEŞ şarjı: alev dili yatık, ucu ileri
                return;
            }
        }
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
            const grow = e.key === 'ice_block' ? 1.04 : 1;   // donmuş lavın üstünü örtsün
            n.scaling.set(o.displayWidth / e.a.w * grow, o.displayHeight / e.a.h * grow, grow);
            if (e.key !== 'platform') n.position.z = TEXTURED_BOXES[e.key].d * U / 2;
            n.visibility = o.alpha;
            return;
        }

        // ---- 3D model
        const a = ASSETS[o.texture.key];
        const f = a ? o.displayWidth / a.w : 1;
        const tpl = e.tpl;
        const s = (tpl.glb ? tpl.scale : U) * f;
        n.scaling.set(s * dir, s, s);
        const angle = o === o.scene.player ? VIEW3D.playerAngle
            : e.parts.chest ? VIEW3D.crewAngle : o.owner ? .12 : VIEW3D.faceCamera;
        n.rotation.y = o.fixedYaw ?? ((climb ? -Math.PI / 2 : dir * angle) + (tpl.yaw || 0));
        if (SIDE_ON.has(e.key)) {
            n.rotation.y=0;
            // Cancel lateral perspective at the object's centre. Camera lift
            // still exposes the deck, without twisting the hinge or platform.
            const slope=(n.position.x-this.cam.position.x)/(PLANE_Z-this.cam.position.z);
            e.align ??= Matrix.Identity();
            e.align.setRowFromFloats(2,slope*dir,0,1,0);
            n.setPreTransformMatrix(e.align);
        }
        if (o.backZ != null) n.position.z = o.backZ;   // zeminin arka tarafında duran nesneler (güç kapısı)
        n.rotation.z = -o.rotation * dir;
        // TAŞ KALDIR: taş, kaldıran elin üst yüzeyine oturur (el o.liftHand'i her kare yazar).
        const hand = o.heldBy?.liftHand;
        if (hand) n.position.set(hand.x, hand.y + o.displayHeight * U * .397, hand.z);
        // The disc lives in the XY plane. Rotating its mirrored root and the
        // hub together used to cancel on return and tilt the whole silhouette.
        if (e.key === 'saw' || e.key === 'cutter') {
            n.rotation.set(0,0,0);
            n.scaling.x = s;
        }
        if (e.stream && o.body) {
            // Orbiting shield orbs use body.reset, so infer their tangent from the radius.
            const { x, y } = o.shield
                ? { x: o.scene.player.y-o.y, y: o.x-o.scene.player.x }
                : o.body.velocity;
            if (x*x + y*y > 1) {
                n.scaling.x = s;
                n.rotation.set(0,0,Math.atan2(-y,x));
            }
        }
        for (const m of e.parts.meshes) m.visibility = o.alpha;
        if (e.shadow) e.shadow.setEnabled(!!(o.body?.blocked.down || o.body?.touching.down));
        this.applyTint(o, e);
        this.animate(o, e, dt, t, climb);
        if (o === o.scene.player) this.updateJets(o, e, dt, t);
    }

    /**
     * v1.4.5 JETPACK roketleri: yetenek alınınca iki ayağın altında delikli roket ağzı.
     * Yerdeyken tabanın içine girer (görünmez), zıplayınca / uçunca çıkar ve alev atar.
     */
    updateJets(o, e, dt, t) {
        const P = e.parts;
        if (!P || !P.legL || !P.legR) return;
        if (!o.jetGear) { if (e.jets) for (const j of e.jets) j.root.setEnabled(false); return; }
        e.jets ??= [P.legL, P.legR].map((leg) => this.makeJet(leg));
        const goal = o.jetOut ? 1 : 0;
        e.jetK = (e.jetK ?? 0) + (goal - (e.jetK ?? 0)) * (1 - Math.exp(-dt * 14));
        const k = e.jetK, power = o.jetPower || 0;
        for (const j of e.jets) {
            j.root.setEnabled(k > 0.03 && o.alpha > 0.2);
            j.root.scaling.set(1, Math.max(0.03, k), 1);
            const lit = k > 0.55 && power > 0;
            j.fire.mesh.setEnabled(lit);
            if (!lit) continue;
            const h = 4 + 9 * power + Math.sin(t * 40 + j.root.uniqueId) * 0.8;
            j.fire.mesh.scaling.set(2.6 + power, h / k, 2.6 + power);
            j.fire.mesh.position.y = -3.3 - h / k / 2;
            j.fire.update(t);
        }
    }

    makeJet(leg) {
        const sc = this.scene;
        const root = new TransformNode('jet', sc);
        root.parent = leg;
        root.position.set(1.1, -9.4, 0);
        if (!this.jetMats) {
            const metal = new StandardMaterial('jetMetal', sc);
            metal.diffuseColor = new Color3(.36, .39, .45);
            metal.specularColor = new Color3(.7, .7, .7);
            metal.specularPower = 48;
            const dark = new StandardMaterial('jetDark', sc);
            dark.diffuseColor = new Color3(.06, .06, .08);
            dark.specularColor = Color3.Black();
            const glow = new StandardMaterial('jetGlow', sc);
            glow.disableLighting = true;
            glow.emissiveColor = new Color3(1, .55, .16);
            this.jetMats = { metal, dark, glow };
        }
        const M = this.jetMats;
        const part = (mesh, mat, y) => { mesh.parent = root; mesh.position.y = y; mesh.material = mat; mesh.isPickable = false; return mesh; };
        part(MeshBuilder.CreateCylinder('jetBell', { height: 3, diameterTop: 3, diameterBottom: 4.4, tessellation: 14 }, sc), M.metal, -1.6);
        part(MeshBuilder.CreateTorus('jetLip', { diameter: 4.3, thickness: .45, tessellation: 16 }, sc), M.metal, -3.1);
        part(MeshBuilder.CreateCylinder('jetMouth', { height: .25, diameter: 3.5, tessellation: 14 }, sc), M.glow, -3.15);
        // delikli yaka: bileziğin çevresinde soğutma delikleri
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4;
            const hole = part(MeshBuilder.CreateCylinder('jetHole', { height: .3, diameter: .7, tessellation: 6 }, sc), M.dark, -1.2);
            hole.position.x = Math.cos(a) * 1.75;
            hole.position.z = Math.sin(a) * 1.75;
            hole.rotation.z = Math.PI / 2;
            hole.rotation.y = -a;
        }
        const fire = fireVolume(sc, true);
        fire.mesh.parent = root;
        fire.mesh.rotation.z = Math.PI;      // alev aşağı
        fire.mesh.setEnabled(false);
        return { root, fire };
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

    animate(o, e, dt, t, climb) {
        const P = e.parts;
        const anim = o.anims?.currentAnim?.key || '';
        const pose = anim.slice(anim.lastIndexOf('_') + 1);
        const vx = o.body?.velocity?.x ?? 0;
        if (o.frozen) return;
        const moving = pose === 'run' || pose === 'move' || (!P.chest && Math.abs(vx) > 5);
        const stride = Math.abs(vx) * dt / Math.max(3, o.displayHeight*.21);
        e.phase = ((e.phase ?? 0) + stride) % (2*Math.PI);
        const sw = moving ? Math.sin(e.phase) * .58 : 0;
        const hero = o.texture.key === 'player';
        // Basamak aralığı 8 piksel. Konuma bağlı adım durunca sabit kalır, inerken tersine döner.
        const step = climb ? Math.sin(o.y * Math.PI / 8) : 0;
        if (P.legL) P.legL.rotation.z = climb ? .33 - step * .58 : pose === 'jump' ? .68 : sw;
        if (P.legR) P.legR.rotation.z = climb ? .33 + step * .58 : pose === 'jump' ? -0.41 : -sw;
        const lifting = hero && P.fore && o.liftRock && !o.holding;
        if (P.armF && !lifting) {
            let r = moving ? -sw * .7 : P.chest ? -.12 : 0;
            if (pose === 'attack') r = 1.5;
            else if (pose === 'jump' && !hero) r = 2.7;
            else if (climb) r = 2.12 + step * .47;
            if(e.key === 'enemy_bomber') {
                const until=(o.nextThrow ?? Infinity)-o.scene.time.now;
                r=until<450 ? -.68*Math.sin(Math.PI*until/450) : .05*Math.sin(t*4);
            }
            P.armF.rotation.z += (r-P.armF.rotation.z)*(1-Math.exp(-dt*24));
        }
        if (P.armB) {
            let r = moving ? sw * 0.5 : 0;
            if (pose === 'jump' && !hero) r = -2.7;
            else if (climb) r = 2.12 - step * .47;
            if (hero && !climb) {
                const recoil = Math.max(0, (o.shootPoseUntil - o.scene.time.now) / 260);
                r = recoil > 0 ? 1.57 + .19 * recoil ** 3 : 1.19 + sw*.23;
            }
            P.armB.rotation.z += (r-P.armB.rotation.z)*(1-Math.exp(-dt*29));
        }
        // ATEŞ şarjı: alev kusarken iki kol dümdüz ileri.
        if (hero && !climb && o.breathing) {
            if (P.armF) P.armF.rotation.z = 1.55;
            if (P.armB) P.armB.rotation.z = 1.6;
        }
        // TUT-AT: uzanırken kollar ileri, düşman elde iken iki kol başın üstünde.
        if (hero && !climb && (o.holding || o.scene.time.now < o.reachUntil)) {
            const r = o.holding ? 2.75 : 1.45;
            if (P.armF) P.armF.rotation.z = r;
            if (P.armB) P.armB.rotation.z = r;
        }
        // Keep the shoulder attached. Rotate the bent forearm toward the
        // crown, then sample its knuckles after applying the running pose.
        if(hero && P.fore) {
            if(lifting) P.armF.rotation.z=3.43;
            P.fore.rotation.z=lifting ? -.19 : .48;
        }
        if (P.chest) {
            P.chest.position.y = moving ? Math.abs(sw)*1.89 : Math.sin(t*3)*.25;
            const lean = pose==='attack' ? -.23 : moving ? -.14 : .015*Math.sin(t*3);
            P.chest.rotation.z += (lean-P.chest.rotation.z)*(1-Math.exp(-dt*13));
            if (P.head) P.head.rotation.z = -P.chest.rotation.z*.8;
        }
        o.liftHand = lifting ? handTop(P.fore) : null;
        this.motors(P, dt, t, o);
        if (e.key === 'enemy_flyer') {
            e.beat=(e.beat ?? 0)+dt*(o.state==='dive'?34:22);
            for(const wing of P.wings) {
                wing.rotation.x=Math.sign(wing.position.z)*(.48*Math.sin(e.beat)+.13);
                wing.rotation.z=.22*Math.sin(e.beat+.4)+(o.state==='dive'?.42:0);
            }
        }
        for (const wheel of P.wheels) wheel.rotation.z -= Math.abs(vx)*dt/4;
        if (P.stage.length && e.stageTint !== o.stageTint) this.paintStage(P, e, o.stageTint);
        for (const d of P.drives) {
            const v = o[d.prop] ?? 1;
            if (d.prop === 'open' && e.key === 'enemy_popper') d.n.setEnabled(v > .015);
            if (d.ch === 'rz') d.n.rotation.z = d.rz + v * d.amt;
            else if (d.ch === 'ry') d.n.rotation.y = d.ry + v * d.amt;
            else if (d.ch === 'px') d.n.position.x = d.px + v * d.amt;
            else if (d.ch === 'py') d.n.position.y = d.py + v * d.amt;
            else if (d.ch === 'sy') d.n.scaling.y = d.amt + (1 - d.amt) * v;
            else if (d.ch === 'sa') d.n.scaling.setAll(d.amt + (1 - d.amt) * v);
        }
        if (P.pop) {
            // Taret: önce kapak açılır, sonra yerden yükselir; namlu oyuncuya eğilir.
            const rise = o.rise ?? 1;
            const k = Math.min(1, rise / .3), up = Math.max(0, (rise - .3) / .7);
            P.pop.position.y = (up - 1) * 26;
            if (P.lidL) P.lidL.position.z = -14 - 10*k;
            if (P.lidR) P.lidR.position.z = 14 + 10*k;
            if (P.clip && P.lidL) P.clip.d = P.lidL.getAbsolutePosition().y;
            const pl = o.scene?.player;
            if (P.armF && pl) P.armF.rotation.z = Math.max(-.6, Math.min(.6, Math.atan2(o.y - pl.y, Math.abs(pl.x - o.x) + 1)));
        }
        if (P.visor) {
            // Yürüyen: saklanınca kep büyüyüp gövdeyi örter.
            const h = o.hide ?? 0, k = h * h * (3 - 2 * h);
            P.visor.position.y = 7.2 - k * 10.2;
            P.visor.scaling.set(1 + k * .7, 1 + k * 1.2, 1 + k * .7);
            if (P.legL) P.legL.rotation.z *= 1 - k;
            if (P.legR) P.legR.rotation.z *= 1 - k;
        }
        if (P.bounce || P.spring) {
            const up = o.guardRaised ?? (Number(o.frame?.name) === 1 || (o.body && !o.body.blocked?.down));
            const target = up ? 1 : 0;
            e.lift = (e.lift ?? target) + (target-(e.lift ?? target))*(1-Math.exp(-dt*32));
            if (P.spring) P.spring.scaling.y = .6 + .8*e.lift;
            if (P.bounce) P.bounce.position.y = -1.5 + 4.5*e.lift;
        }
        if (climb) e.node.rotation.y += step * .11;
    }

    /** 'stage' parçalarını bölüm rengine boya (ROADMAP kural 3). Malzeme renk başına bir kez kopyalanır. */
    paintStage(P, e, tint) {
        e.stageTint = tint;
        if (tint == null) return;
        this.stageMats ??= new Map();
        for (const m of P.stage) {
            const base = m.metadata?.baseMat ?? m.material;
            m.metadata = { ...(m.metadata || {}), baseMat: base };
            const k = base.name + '|' + tint;
            let mat = this.stageMats.get(k);
            if (!mat) { mat = base.clone(k); mat.diffuseColor = hexColor(tint); this.stageMats.set(k, mat); }
            m.material = mat;
        }
    }

    motors(P, dt, t, o=null) {
        if (P.effects) for(const update of P.effects) update(t);
        for (const sp of P.spins) {
            if (o?.texture.key === 'saw' || o?.texture.key === 'cutter') sp.rotation.z = -o.rotation;
            else sp.rotation.z -= dt*5;
        }
        for (const tn of P.turns) tn.rotation.y += dt * 2.2;
        for (const f of P.flicker) {
            const phase=t*12+f.uniqueId;
            f.scaling.y = 1 + .11*Math.sin(phase) + .06*Math.sin(phase*1.77);
            f.rotation.z = .09*Math.sin(phase*.73);
        }
    }

    /**
     * v1.4.3: menü arka planı fotoğraf değil: oyunun kendi 3D modelleriyle kurulan derin bir sahne.
     * Arkada bölümün boyanmış uzak manzarası (vista) yavaşça kayar, toz zerreleri uçar; önünde
     * 3D sütunlar ve farklı derinliklerde süzülen düşman / testere / bomba modelleri, en uzakta
     * sise gömülü iki Bluto. Sis, uzaktakileri ufuk rengine karıştırır (derinlik).
     */
    menuBackdrop() {
        const stage = 'kesici', sc = this.scenery;
        sc.replaceChildren();
        sc.className = 'panorama menu ' + stage;
        sc.style.setProperty('--sky', '#6d7f91');
        sc.style.backgroundColor = '#14202c';
        atmosphere(sc, stage);
        this.menuView = vista(sc, stage);
        this.menuFog = Color3.FromHexString(horizon(stage));
    }

    buildMenuSet() {
        const root = new TransformNode('menuSet', this.scene);
        const theme = { bg: 0x14202c, solid: 0x6d7f91, accent: 0xc0a050 };
        try { const cols = piers(40, 14, 'kesici', theme); cols.parent = root; cols.position.set(-20, 7, 2); } catch { /* sütunsuz da olur */ }
        const tint = (STAGE_LOOK.kesici ?? STAGE_LOOK.doktor).tint;
        // [model, x, y, z, boy, salınım, hız, dönüş]
        const spots = [
            ['enemy_propeller', -2.6, 4.3, 5, 2.6, .35, 1.1],
            ['enemy_flyer', 1.8, 3.6, 9, 3, .45, .9],
            ['enemy_plane', -8.5, 6.4, 12, 3.2, .3, .7],
            ['saw', 9.6, 4.9, 7, 2.5, .25, .8, 2.4],
            ['pickup_1up', -1.4, -2.7, 3, 1.7, .2, 1.6],
            ['enemy_eye', 12.8, -.8, 14, 3.4, .4, .6],
            ['bomb', 6.6, 6.3, 11, 2.4, .3, 1.2],
            ['enemy_bomber', -12.5, 2.4, 16, 3.5, .5, .5],
            ['boss_buz', -15, -7.2, 22, .2, .12, .5],
            ['boss_ates', 17, -6.8, 24, .2, .12, .45]
        ];
        const props = [];
        spots.forEach(([key, x, y, z, k, amp, w, spin], i) => {
            if (!BUILDERS[key]) return;
            let e;
            try { e = this.instantiate(key); } catch { return; }
            e.node.parent = root;
            const crew = key.startsWith('boss_');
            if (!crew && e.parts.stage.length) this.paintStage(e.parts, e, tint);
            const s = crew ? (e.tpl.glb ? k * 32 * e.tpl.scale : k) : (e.tpl.glb ? e.tpl.scale : U) * k;
            const face = x < 0 ? 1 : -1;   // sahnenin ortasına baksın
            e.node.scaling.set(s * face, s, s);
            props.push({ node: e.node, P: e.parts, x, y, z, amp, w, spin, ph: i * 1.7, drift: crew ? 0 : .6,
                yaw: crew ? face * .5 : 0, crew });
        });
        return { root, props };
    }

    updateMenuSet(dt, t, on) {
        if (!on) { this.menuSet?.root.setEnabled(false); return; }
        if (!this.menuSet) this.menuSet = this.buildMenuSet();
        const m = this.menuSet;
        m.root.setEnabled(true);
        this.scene.fogMode = Scene.FOGMODE_LINEAR;
        this.scene.fogColor = this.menuFog || Color3.FromHexString(horizon('kesici'));
        this.scene.fogStart = this.dist + 4;
        this.scene.fogEnd = this.dist + 30;
        this.menuView?.(t * 26, 0);
        for (const p of m.props) {
            const n = p.node;
            n.position.set(p.x + Math.sin(t * p.w * .4 + p.ph) * p.drift, p.y + Math.sin(t * p.w + p.ph) * p.amp, p.z);
            n.rotation.y = p.yaw + (p.crew ? .12 : .35) * Math.sin(t * .3 + p.ph);
            n.rotation.z = p.spin ? -t * p.spin : (p.crew ? 0 : .08 * Math.sin(t * p.w * .7 + p.ph));
            if (p.P) this.motors(p.P, dt, t);
        }
    }

    updateShowcase(dt,t,menu) {
        const key = menu.form || 'player';
        if (!this.showcase) {
            const root = new TransformNode('showcase', this.scene);
            const deck = podium();
            deck.parent = root;
            this.shadow(root, 5.9, 3.8, .03);
            this.showcase = { root, deck };
        }
        const sc = this.showcase;
        sc.root.setEnabled(true);
        if (sc.key !== key) {
            sc.figure?.node.dispose();
            sc.key = key;
            sc.figure = this.instantiate(key);
            sc.figure.node.parent = sc.root;
            sc.age = 0;
        }
        sc.age += dt;
        const { node, parts:P, tpl } = sc.figure;
        const turn = Math.max(0,1-sc.age*2.8);
        const k = key === 'player' ? .229 : .202;
        // v1.4.3: arka plandaki 3D modeller sisle derinleşir; vitrin sağ kenara göre durur (geniş telefonda da).
        this.cam.position.set(0,0,-this.dist);
        this.cam.rotation.set(0,0,0);
        sc.root.position.set(VIEW.w*U/2 - 5.7, -VIEW.h*U/2 + 1.715, 0);
        node.position.y = 13.78*k;
        node.scaling.set(-1,1,1).scaleInPlace(tpl.glb ? k*32*tpl.scale : k);
        node.rotation.y = -.8 + tpl.yaw + .15*Math.sin(t*.84) - turn*turn*1.9;
        if (P.chest && P.armF && P.armB && P.head && P.legL && P.legR) {
            P.chest.position.y = Math.sin(t*2.55)*.29;
            P.armF.rotation.z = -.27 + .12*Math.sin(t*2.55);
            P.armB.rotation.z = 1.15 + .08*Math.cos(t*2.55);
            P.head.rotation.y = .15 + .14*Math.cos(t*1.3);
            P.head.rotation.z = .06*Math.cos(t*2.55);
            P.legL.rotation.z = -.23;
            P.legR.rotation.z = .23;
        }
        this.motors(P,dt,t);
    }
}
