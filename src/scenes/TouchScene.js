// =====================================================================
//  DOKUNMATİK TUŞLAR — her zaman en üstte çalışan küçük bir sahne.
//  Sol yarı: KAYAN JOYSTICK (PUBG tarzı) — ekranın sol yarısında nereye
//  dokunulursa taban oraya gelir, parmak bırakılınca köşedeki yerine döner.
//  Sağ alt: ATEŞ, ZIPLA, ÖZEL (tut-at / buz yolu alınınca), ATIL (atılma alınınca).
//  Sağ üst: SİLAH (dokun: sıradaki karakter, basılı tut: ekranın ortasında karakter listesi).
//  Üst orta: duraklat (II). Konumları aşağıdaki LAYOUT'tan değiştir.
//  Simgeler: public/assets/ui/touch/*.webp (config/game.js > TOUCH.icons; yoksa yazı çizilir).
//  Çoklu dokunma desteklenir (koşarken zıpla + ateş et).
// =====================================================================
import Phaser from 'phaser';
import { TOUCH, GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { WEAPONS } from '../config/weapons.js';
import { Controls } from '../systems/Controls.js';
import { text } from './ui-helpers.js';
import { GameState } from '../systems/GameState.js';
import { TEXT } from '../config/texts.js';
import { toast } from '../systems/Mobile.js';

/** Silah tuşu bu kadar ms basılı tutulursa karakter listesi açılır. */
const HOLD_MS = 420;

export const LAYOUT = {
    // joystick: bırakılınca durduğu yer (home), yarıçap, dokunma alanı (sol yarı, üst şerit hariç)
    stick:  { x: 88,  y: 280, r: 48, area: { x0: 0, y0: 70, x1: GAME_WIDTH * 0.45, y1: GAME_HEIGHT } },
    shoot:  { x: 552, y: 300, r: 40, label: 'ATEŞ',  color: 0x942712, line: 0xffd278 },
    jump:   { x: 600, y: 216, r: 34, label: 'ZIPLA', color: 0x0b3d6e, line: 0xa8ebff },
    grab:   { x: 466, y: 322, r: 28, label: 'ÖZEL',  color: 0x3c2a70, line: 0xd8b8ff },
    dash:   { x: 508, y: 222, r: 28, label: 'ATIL',  color: 0x0e5a4a, line: 0x9dffe0 },
    // dokun: sıradaki karakter/silah · basılı tut: karakter listesi (ui/FormPicker.js)
    weapon: { x: 604, y: 140, r: 26, label: 'SİLAH', color: 0x042243, line: 0xffffff, action: 'weaponBtn' },
    pause:  { x: 320, y: 22,  r: 17, label: 'II',    color: 0x042243, line: 0xa8ebff }
};

const BUTTONS = ['shoot', 'jump', 'grab', 'dash', 'weapon', 'pause'];
/** Tuş yetenekle açılıyorsa görünür mü? */
const VISIBLE = {
    grab: () => GameState.has('grab') || GameState.has('icepath'),
    dash: () => GameState.has('dash'),
    weapon: () => GameState.unlockedWeapons().length > 1
};
const shown = (k) => !VISIBLE[k] || VISIBLE[k]();
const zonesFor = () => [
    { type: 'stick', ...LAYOUT.stick, maxY: GAME_HEIGHT },
    ...BUTTONS.filter(shown).map((k) => ({ ...LAYOUT[k], action: LAYOUT[k].action || k }))
];

export class TouchScene extends Phaser.Scene {
    constructor() { super('Touch'); }

    preload() {
        for (const [k, url] of Object.entries(TOUCH.icons || {})) if (url) this.load.image('tb_' + k, url);
    }

    create() {
        const touchDevice = this.sys.game.device.input.touch || navigator.maxTouchPoints > 0;
        this.enabled = TOUCH.show === true || (TOUCH.show === 'auto' && touchDevice);
        this.input.on('pointerdown', p => {
            if (p.wasTouch && TOUCH.show === 'auto') this.enabled = true;
            Controls.pointerDown(p);
        });

        const a = TOUCH.alpha;
        const icon = (k, size) => this.textures.exists('tb_' + k) ? this.add.image(0, 0, 'tb_' + k).setDisplaySize(size, size) : null;

        // ---- joystick: taban + topuz ----
        const s = LAYOUT.stick;
        this.stickBase = icon('stickBase', s.r * 2.2) ||
            this.add.circle(0, 0, s.r, 0x061735, a * 1.2).setStrokeStyle(2, 0xffffff, a * 1.4);
        this.stickKnob = icon('stickKnob', s.r * 1.05) ||
            this.add.circle(0, 0, s.r * 0.46, 0xffffff, a * 1.5).setStrokeStyle(2, 0xa8ebff, a * 2);

        // ---- tuşlar ----
        this.parts = {};
        for (const key of BUTTONS) {
            const z = LAYOUT[key];
            const c = this.add.container(z.x, z.y);
            const img = icon(key, z.r * 2.15);
            if (img) {
                c.add(img);
                c.img = img;
                if (key === 'grab' && this.textures.exists('tb_icepath')) c.alt = 'tb_icepath';
            } else {
                c.bg = this.add.circle(0, 0, z.r, z.color, a * 1.52).setStrokeStyle(2, z.line, a * 2.1);
                c.add(c.bg);
                c.label = text(this, 0, 0, z.label, key === 'pause' ? 12 : 11,
                    { strokeThickness: 2, fontFamily: 'Barlow, sans-serif', fontStyle: 'bold', resolution: 2 }).setAlpha(0.9);
                c.add(c.label);
            }
            this.parts[key] = c;
        }
        this.zoneKey = '';
        this.zonesOn = false;
    }

    update() {
        const game = this.scene.get('Game');
        const show = this.enabled && game && this.scene.isActive('Game');
        for (const k of BUTTONS) this.parts[k].setVisible(show && shown(k));
        this.stickBase.setVisible(show);
        this.stickKnob.setVisible(show);
        // Menülerde dokunma bölgeleri kapalı (menü butonlarına basınca ateş/zıplama tetiklenmesin)
        const key = show ? BUTTONS.filter(shown).join() : '';
        if (key !== this.zoneKey) {
            Controls.setZones(show ? zonesFor() : []);
            this.zoneKey = key;
        }
        if (!show) { this.wAt = 0; this.wOpened = false; return; }

        // joystick: tutulurken parmağın yerinde, bırakılınca köşede soluk
        const st = Controls.stick, s = LAYOUT.stick;
        const held = st.id !== null;
        this.stickBase.setPosition(held ? st.bx : s.x, held ? st.by : s.y).setAlpha(held ? 0.75 : 0.4);
        this.stickKnob.setPosition(held ? st.kx : s.x, held ? st.ky : s.y).setAlpha(held ? 1 : 0.55);

        // ÖZEL: sadece buz yolu açıksa buz simgesi, tut-at açıksa yumruk
        const g = this.parts.grab;
        if (g.alt) g.img.setTexture(GameState.has('grab') ? 'tb_grab' : g.alt);

        // silah tuşu: kısa dokunuş = sıradaki karakter, basılı tutma = karakter listesi
        this.weaponButton(game, Controls.touch.weaponBtn);

        const t = Controls.touch;
        for (const k of BUTTONS) this.parts[k].setScale(t[LAYOUT[k].action || k] ? 0.88 : 1).setAlpha(0.88);
        this.scene.bringToTop();
    }

    weaponButton(game, down) {
        const now = performance.now();
        if (down && !this.wAt) this.wAt = now;
        if (down && !this.wOpened && now - this.wAt >= HOLD_MS) {
            this.wOpened = true;
            game.openForms();
        }
        if (!down && this.wAt) {
            const p = game.player;
            if (!this.wOpened && p && !p.dead && !p.locked) {
                game.weapons.cycle(1);
                // ilk birkaç dokunuşta: basılı tutunca liste açıldığını söyle
                const n = +(localStorage.getItem('pm_formHint') || 0);
                if (n < 3) { toast(TEXT.formsHint); localStorage.setItem('pm_formHint', n + 1); }
            }
            this.wAt = 0;
            this.wOpened = false;
        }
    }
}
