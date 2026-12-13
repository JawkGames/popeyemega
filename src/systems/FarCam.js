// =====================================================================
//  UZAK KAMERA — sadece PC / tarayıcı testi (Popeye Tales'teki harita modu).
//  Android uygulamasında (Capacitor) hiç kurulmaz.
//
//    M            : kamera çok uzaklaşır, oyun durur
//    Ok / WASD    : uzaktayken kamerayı kaydırır
//    Fare tekeri  : yakınlaş / uzaklaş
//    Sol tık      : Temel Reis tıklanan yere ışınlanır, kamera normale döner
//    M tekrar     : ışınlanmadan normale dön
// =====================================================================

import { Controls } from './Controls.js';

export const FAR_CAM_ENABLED = !(window.Capacitor?.isNativePlatform?.());

const START_ZOOM = 0.3;
const MIN_ZOOM = 0.15;
const MAX_ZOOM = 0.8;
const PAN_SPEED = 1400;   // px/sn (dünya), uzaklığa göre ölçeklenir

export class FarCam {
    constructor(scene) {
        this.scene = scene;
        this.on = false;
        if (!FAR_CAM_ENABLED) return;
        const onKey = (e) => {
            if (e.code !== 'KeyM' || e.repeat || !scene.sys.isActive()) return;
            if (this.on) this.exit(); else this.enter();
        };
        window.addEventListener('keydown', onKey);
        scene.input.on('pointerdown', (p) => { if (this.on && p.leftButtonDown()) this.teleport(p); });
        scene.input.on('wheel', (p, objs, dx, dy) => { if (this.on) this.zoomTo(this.scene.cameras.main.zoom * (dy > 0 ? 0.85 : 1 / 0.85)); });
        scene.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    }

    canEnter() {
        const s = this.scene, p = s.player;
        return p && !p.dead && !p.locked && !s.intro && !s.ending;
    }

    enter() {
        if (this.on || !this.canEnter()) return;
        const s = this.scene, cam = s.cameras.main;
        this.on = true;
        this.prevBounds = cam.getBounds();
        cam.stopFollow();
        cam.removeBounds();
        cam.setZoom(START_ZOOM);
        cam.centerOn(s.player.x, s.player.y);
        s.physics.pause();
        s.time.paused = true;
        s.tweens.pauseAll();
    }

    exit() {
        if (!this.on) return;
        const s = this.scene, cam = s.cameras.main, b = this.prevBounds;
        this.on = false;
        cam.setZoom(1);
        cam.setBounds(b.x, b.y, b.width, b.height);
        cam.startFollow(s.player, true, 0.18, 0.18);
        cam.centerOn(s.player.x, s.player.y);
        s.physics.resume();
        s.time.paused = false;
        s.tweens.resumeAll();
    }

    teleport(pointer) {
        const s = this.scene, cam = s.cameras.main;
        const w = cam.getWorldPoint(pointer.x, pointer.y);
        const x = Math.max(16, Math.min(s.mapW - 16, w.x));
        const y = Math.max(16, Math.min(s.mapH - 16, w.y));
        // Boss odasının sınırı dışına ışınlanınca kamera normal sınıra döner.
        const b = this.prevBounds;
        if (x < b.x || x > b.x + b.width || y < b.y || y > b.y + b.height) this.prevBounds = { x: 0, y: 0, width: s.mapW, height: s.mapH };
        s.player.body.reset(x, y);
        s.player.body.setVelocity(0, 0);
        this.exit();
    }

    zoomTo(z) {
        this.scene.cameras.main.setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z)));
    }

    /** GameScene.update başında çağrılır; uzaktayken true döner (oyun o karede durur). */
    update(delta) {
        if (!this.on) return false;
        const cam = this.scene.cameras.main, d = Controls.down;
        const step = PAN_SPEED * (delta / 1000) / cam.zoom * START_ZOOM;
        const mx = (d.right ? 1 : 0) - (d.left ? 1 : 0);
        const my = (d.down ? 1 : 0) - (d.up ? 1 : 0);
        if (mx || my) cam.centerOn(cam.midPoint.x + mx * step, cam.midPoint.y + my * step);
        return true;
    }
}
