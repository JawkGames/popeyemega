// =====================================================================
//  DOKUNMATİK TUŞLAR — her zaman en üstte çalışan küçük bir sahne.
//  Sol alt: yön tuşu (d-pad). Sağ alt: ATEŞ ve ZIPLA. Üstte: silah
//  değiştir (◀ ▶) ve duraklat (II). Konumları aşağıdaki LAYOUT'tan değiştir.
//  Çoklu dokunma desteklenir (koşarken zıpla + ateş et).
// =====================================================================
import Phaser from 'phaser';
import { TOUCH } from '../config/game.js';
import { Controls } from '../systems/Controls.js';
import { text } from './ui-helpers.js';

export const LAYOUT = {
    dpad:  { x: 45,  y: 309, r: 39 },
    shoot: { x: 555, y: 316, r: 30, label: 'ATEŞ' },
    jump:  { x: 600, y: 248, r: 30, label: 'ZIPLA' },
    prev:  { x: 474, y: 232, r: 17, label: '‹' },
    next:  { x: 526, y: 232, r: 17, label: '›' },
    pause: { x: 320, y: 20,  r: 15, label: 'II' }
};

// Sadece oyun sırasında gösterilen tuşlar
const GAME_ONLY = ['dpad', 'shoot', 'jump', 'prev', 'next', 'pause'];

export class TouchScene extends Phaser.Scene {
    constructor() { super('Touch'); }

    create() {
        const touchDevice = this.sys.game.device.input.touch || navigator.maxTouchPoints > 0;
        this.enabled = TOUCH.show === true || (TOUCH.show === 'auto' && touchDevice);
        this.input.on('pointerdown', p => {
            if (p.wasTouch && TOUCH.show === 'auto') this.enabled = true;
            Controls.pointerDown(p);
        });

        this.parts = {};
        const a = TOUCH.alpha;
        const d = LAYOUT.dpad;
        const dpad = this.add.container(d.x, d.y);
        dpad.add(this.add.circle(0, 0, d.r, 0x061735, a * 1.38).setStrokeStyle(2, 0xffffff, a));
        this.dirs = {};
        for (const [dir, ang] of [['right', 0], ['down', 90], ['left', 180], ['up', 270]]) {
            const rad = Phaser.Math.DegToRad(ang);
            const tri = this.add.triangle(Math.cos(rad) * d.r * 0.6, Math.sin(rad) * d.r * 0.6,
                0, -9, 0, 9, 14, 0, 0xffffff, a * 1.6).setAngle(ang);
            dpad.add(tri);
            this.dirs[dir] = tri;
        }
        this.parts.dpad = dpad;

        for (const key of ['shoot', 'jump', 'prev', 'next', 'pause']) {
            const z = LAYOUT[key];
            const c = this.add.container(z.x, z.y);
            const bg = this.add.circle(0, 0, z.r, key === 'shoot' ? 0x942712 : 0x042243, a * 1.52).setStrokeStyle(2, key === 'shoot' ? 0xffd278 : 0xa8ebff, a * 2.1);
            c.add(bg);
            c.add(text(this, 0, 0, z.label, z.r > 20 ? 11 : key === 'pause' ? 12 : 22, { strokeThickness: 2, fontFamily: 'Barlow, sans-serif', fontStyle: 'bold', resolution: 2 }).setAlpha(0.85));
            c.bg = bg;
            this.parts[key] = c;
        }

        Controls.setZones([
            { type: 'dpad', ...LAYOUT.dpad },
            ...['shoot', 'jump', 'prev', 'next', 'pause'].map((k) => ({ action: k, ...LAYOUT[k] }))
        ]);
        this.zonesOn = true;
    }

    update() {
        const game = this.scene.get('Game');
        const inGame = game && this.scene.isActive('Game');
        const show = this.enabled && inGame;
        for (const k of GAME_ONLY) this.parts[k].setVisible(show);
        // Menülerde dokunma bölgeleri kapalı (menü butonlarına basınca ateş/zıplama tetiklenmesin)
        if (show !== this.zonesOn) {
            Controls.setZones(show ? [
                { type: 'dpad', ...LAYOUT.dpad },
                ...['shoot', 'jump', 'prev', 'next', 'pause'].map((k) => ({ action: k, ...LAYOUT[k] }))
            ] : []);
            this.zonesOn = show;
        }
        if (!show) return;
        const t = Controls.touch;
        for (const dir of ['left', 'right', 'up', 'down']) this.dirs[dir].setScale(t[dir] ? 1.35 : 1);
        for (const k of ['shoot', 'jump', 'prev', 'next', 'pause']) this.parts[k].setScale(t[k] ? 0.88 : 1);
        this.scene.bringToTop();
    }
}
