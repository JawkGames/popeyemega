// =====================================================================
//  DOKUNMATİK TUŞLAR — her zaman en üstte çalışan küçük bir sahne.
//  Sol alt: yön tuşu (d-pad). Sağ alt: ATEŞ ve ZIPLA (TUT-AT ya da BUZ YOLU
//  alınınca ATEŞ'in solunda ÖZEL tuşu çıkar). Üstte: silah
//  değiştir (◀ ▶) ve duraklat (II). Konumları aşağıdaki LAYOUT'tan değiştir.
//  Çoklu dokunma desteklenir (koşarken zıpla + ateş et).
// =====================================================================
import Phaser from 'phaser';
import { TOUCH } from '../config/game.js';
import { Controls } from '../systems/Controls.js';
import { text } from './ui-helpers.js';
import { GameState } from '../systems/GameState.js';

export const LAYOUT = {
    dpad:  { x: 45,  y: 309, r: 39 },
    shoot: { x: 555, y: 316, r: 30, label: 'ATEŞ' },
    jump:  { x: 600, y: 248, r: 30, label: 'ZIPLA' },
    grab:  { x: 486, y: 323, r: 22, label: 'ÖZEL' },
    prev:  { x: 474, y: 232, r: 17, label: '‹' },
    next:  { x: 526, y: 232, r: 17, label: '›' },
    pause: { x: 320, y: 20,  r: 15, label: 'II' }
};

// Sadece oyun sırasında gösterilen tuşlar
const GAME_ONLY = ['dpad', 'shoot', 'jump', 'grab', 'prev', 'next', 'pause'];
const BUTTONS = ['shoot', 'jump', 'grab', 'prev', 'next', 'pause'];
/** ÖZEL tuşu sadece onu kullanan yetenek alınınca görünür. */
const hasSpecial = () => GameState.has('grab') || GameState.has('icepath');
const zonesFor = (special) => [
    { type: 'dpad', ...LAYOUT.dpad },
    ...BUTTONS.filter((k) => k !== 'grab' || special).map((k) => ({ action: k, ...LAYOUT[k] }))
];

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

        for (const key of BUTTONS) {
            const z = LAYOUT[key];
            const c = this.add.container(z.x, z.y);
            const bg = this.add.circle(0, 0, z.r, key === 'shoot' ? 0x942712 : key === 'grab' ? 0x3c2a70 : 0x042243, a * 1.52).setStrokeStyle(2, key === 'shoot' ? 0xffd278 : key === 'grab' ? 0xd8b8ff : 0xa8ebff, a * 2.1);
            c.add(bg);
            c.add(text(this, 0, 0, z.label, z.r > 20 ? 11 : key === 'pause' ? 12 : 22, { strokeThickness: 2, fontFamily: 'Barlow, sans-serif', fontStyle: 'bold', resolution: 2 }).setAlpha(0.85));
            c.bg = bg;
            this.parts[key] = c;
        }

        this.special = hasSpecial();
        Controls.setZones(zonesFor(this.special));
        this.zonesOn = true;
    }

    update() {
        const game = this.scene.get('Game');
        const inGame = game && this.scene.isActive('Game');
        const show = this.enabled && inGame;
        const special = hasSpecial();
        for (const k of GAME_ONLY) this.parts[k].setVisible(show && (k !== 'grab' || special));
        // Menülerde dokunma bölgeleri kapalı (menü butonlarına basınca ateş/zıplama tetiklenmesin)
        if (show !== this.zonesOn || special !== this.special) {
            Controls.setZones(show ? zonesFor(special) : []);
            this.zonesOn = show;
            this.special = special;
        }
        if (!show) return;
        const t = Controls.touch;
        for (const dir of ['left', 'right', 'up', 'down']) this.dirs[dir].setScale(t[dir] ? 1.35 : 1);
        for (const k of BUTTONS) this.parts[k].setScale(t[k] ? 0.88 : 1);
        this.scene.bringToTop();
    }
}
