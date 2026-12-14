// =====================================================================
//  DOKUNMATİK TUŞLAR — her zaman en üstte çalışan küçük bir sahne.
//  Sol yarı: KAYAN JOYSTICK (PUBG tarzı) — ekranın sol yarısında nereye
//  dokunulursa taban oraya gelir, parmak bırakılınca köşedeki yerine döner.
//  Sağ alt: ATEŞ, ZIPLA, ÖZEL (tut-at / buz yolu alınınca), ATIL (atılma alınınca).
//  Sağ üst: SİLAH (dokun: sıradaki karakter, basılı tut: ekranın ortasında karakter listesi).
//  Üst orta: duraklat (II). Konumları aşağıdaki LAYOUT'tan değiştir.
//  Simgeler: public/assets/ui/touch/*.webp (config/game.js > TOUCH.icons).
//  v1.4.3: simgeler oyun tuvaline değil HTML katmanına (#touch) çizilir: telefonun kendi
//  çözünürlüğünde net görünür, ekranla büyüyüp küçülür. Yerleri ekran kenarlarına göre
//  (her telefon boyunda tam ekran). Dokunma yine Phaser'dan okunur (katman dokunmayı geçirir).
//  Çoklu dokunma desteklenir (koşarken zıpla + ateş et).
// =====================================================================
import Phaser from 'phaser';
import { TOUCH, VIEW } from '../config/game.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { TEXT } from '../config/texts.js';
import { toast } from '../systems/Mobile.js';

/** Silah tuşu bu kadar ms basılı tutulursa karakter listesi açılır. */
const HOLD_MS = 420;

/** Tuş yerleri: ekranın sağ/alt kenarından uzaklık (oyun birimi; ekran 360 birim yüksek). */
const EDGE = {
    stick:  { l: 88,  b: 80, r: 48 },
    shoot:  { rt: 88,  b: 60,  r: 40 },
    jump:   { rt: 40,  b: 144, r: 34 },
    grab:   { rt: 174, b: 38,  r: 28 },
    dash:   { rt: 132, b: 138, r: 28 },
    weapon: { rt: 36,  t: 140, r: 26, action: 'weaponBtn' },   // dokun: sıradaki karakter · basılı tut: liste
    pause:  { cx: 0,   t: 22,  r: 17 }
};
export const LAYOUT = {};
function layout() {
    const W = VIEW.w, H = VIEW.h;
    for (const [k, e] of Object.entries(EDGE)) {
        const x = e.l != null ? e.l : e.rt != null ? W - e.rt : W / 2 + e.cx;
        const y = e.b != null ? H - e.b : e.t;
        LAYOUT[k] = { x, y, r: e.r, action: e.action };
    }
    // joystick dokunma alanı: sol taraf, üst şerit hariç
    LAYOUT.stick.area = { x0: 0, y0: 70, x1: W * 0.45, y1: H };
}
layout();

const BUTTONS = ['shoot', 'jump', 'grab', 'dash', 'weapon', 'pause'];
/** Tuş yetenekle açılıyorsa görünür mü? */
const VISIBLE = {
    grab: () => GameState.has('grab') || GameState.has('icepath'),
    dash: () => GameState.has('dash'),
    weapon: () => GameState.unlockedWeapons().length > 1
};
const shown = (k) => !VISIBLE[k] || VISIBLE[k]();
const zonesFor = () => [
    { type: 'stick', ...LAYOUT.stick, maxY: VIEW.h },
    ...BUTTONS.filter(shown).map((k) => ({ ...LAYOUT[k], action: LAYOUT[k].action || k }))
];

/** Tuş simgesinin boyu (çap katı). */
const SIZE = { stickBase: 2.2, stickKnob: 1.05 };
const BTN = 2.15;

export class TouchScene extends Phaser.Scene {
    constructor() { super('Touch'); }

    create() {
        const touchDevice = this.sys.game.device.input.touch || navigator.maxTouchPoints > 0;
        this.enabled = TOUCH.show === true || (TOUCH.show === 'auto' && touchDevice);
        this.input.on('pointerdown', p => {
            if (p.wasTouch && TOUCH.show === 'auto') this.enabled = true;
            Controls.pointerDown(p);
        });

        // ---- HTML katmanı: net simgeler ----
        const root = document.getElementById('touch') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'touch' }));
        root.innerHTML = '';
        const img = (k, cls) => {
            const el = document.createElement('img');
            el.src = TOUCH.icons[k];
            el.alt = '';
            el.className = 'tb ' + cls;
            el.draggable = false;
            root.appendChild(el);
            return el;
        };
        this.root = root;
        this.stickBase = img('stickBase', 'stick');
        this.stickKnob = img('stickKnob', 'knob');
        this.parts = {};
        for (const key of BUTTONS) this.parts[key] = img(key, key);
        this.cache = new Map();
        this.zoneKey = '';
        this.k = 1;
        this.resize = () => {
            layout();
            const r = this.game.canvas.getBoundingClientRect();
            this.k = r.height / VIEW.h || 1;
            this.ox = r.left; this.oy = r.top;
            this.zoneKey = '';   // bölgeleri yeni yerlerle yeniden kaydet
            this.cache.clear();
        };
        this.scale.on(Phaser.Scale.Events.RESIZE, () => requestAnimationFrame(this.resize));
        window.addEventListener('resize', () => requestAnimationFrame(this.resize));
        this.resize();
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { root.innerHTML = ''; });
    }

    /** Simgeyi (oyun biriminde) x,y merkezine, d çapında koy; sadece değişince DOM'a yaz. */
    place(el, x, y, d, scale, alpha, visible) {
        const k = this.k;
        const css = visible
            ? `translate3d(${(this.ox + (x - d / 2) * k).toFixed(1)}px,${(this.oy + (y - d / 2) * k).toFixed(1)}px,0) scale(${scale})|${(d * k).toFixed(1)}|${alpha}`
            : 'none';
        if (this.cache.get(el) === css) return;
        this.cache.set(el, css);
        if (!visible) { el.style.display = 'none'; return; }
        const [tr, size, a] = css.split('|');
        el.style.display = 'block';
        el.style.transform = tr;
        el.style.width = el.style.height = size + 'px';
        el.style.opacity = a;
    }

    update() {
        const game = this.scene.get('Game');
        const show = this.enabled && game && this.scene.isActive('Game');
        // Menülerde dokunma bölgeleri kapalı (menü butonlarına basınca ateş/zıplama tetiklenmesin)
        const key = show ? BUTTONS.filter(shown).join() : '';
        if (key !== this.zoneKey) {
            Controls.setZones(show ? zonesFor() : []);
            this.zoneKey = key;
        }
        const s = LAYOUT.stick;
        if (!show) {
            this.wAt = 0; this.wOpened = false;
            for (const k of BUTTONS) this.place(this.parts[k], 0, 0, 0, 1, 0, false);
            this.place(this.stickBase, 0, 0, 0, 1, 0, false);
            this.place(this.stickKnob, 0, 0, 0, 1, 0, false);
            return;
        }

        // joystick: tutulurken parmağın yerinde, bırakılınca köşede soluk
        const st = Controls.stick;
        const held = st.id !== null;
        this.place(this.stickBase, held ? st.bx : s.x, held ? st.by : s.y, s.r * SIZE.stickBase, 1, held ? 0.75 : 0.4, true);
        this.place(this.stickKnob, held ? st.kx : s.x, held ? st.ky : s.y, s.r * SIZE.stickKnob, 1, held ? 1 : 0.55, true);

        // ÖZEL: sadece buz yolu açıksa buz simgesi, tut-at açıksa yumruk
        const g = this.parts.grab, want = TOUCH.icons[GameState.has('grab') ? 'grab' : 'icepath'];
        if (g.dataset.src !== want) { g.dataset.src = want; g.src = want; }

        // silah tuşu: kısa dokunuş = sıradaki karakter, basılı tutma = karakter listesi
        this.weaponButton(game, Controls.touch.weaponBtn);

        const t = Controls.touch;
        for (const k of BUTTONS) {
            const z = LAYOUT[k];
            this.place(this.parts[k], z.x, z.y, z.r * BTN, t[z.action || k] ? 0.88 : 1, 0.88, shown(k));
        }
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
