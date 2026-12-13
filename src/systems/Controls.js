// =====================================================================
//  KONTROLLER — klavye + dokunmatik + gamepad tek yerde birleşir.
//  Oyunun geri kalanı sadece Controls.down.X / Controls.pressed.X okur.
//
//  Klavye:
//    Yön: Ok tuşları veya WASD
//    Zıpla: Space / Z / K
//    Ateş: X / J / Shift
//    Özel (tut-at, buz yolu): C / L
//    Silah değiştir: Q / E  (veya PageUp / PageDown)
//    Duraklat / Silah menüsü: Enter / Esc / P
//    Hile (sadece PC): P-O-P-O yaz → bütün yetenekler ve formlar açılır
// =====================================================================

import { GameState } from './GameState.js';
import { Sfx } from './Sfx.js';

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'shoot', 'grab', 'prev', 'next', 'pause'];

/** Klavyeyle sırayla yazılınca çalışan hileler: harfler → çağrılacak iş. */
const CHEATS = { popo: () => { GameState.unlockAll(); Sfx.play('victory'); } };
const CHEAT_LEN = Math.max(...Object.keys(CHEATS).map((w) => w.length));

const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
    KeyX: 'shoot', KeyJ: 'shoot', ShiftLeft: 'shoot', ShiftRight: 'shoot',
    KeyC: 'grab', KeyL: 'grab',
    KeyQ: 'prev', PageUp: 'prev',
    KeyE: 'next', PageDown: 'next',
    Enter: 'pause', Escape: 'pause', KeyP: 'pause'
};

function blank() {
    const o = {};
    for (const a of ACTIONS) o[a] = false;
    return o;
}

class ControlsImpl {
    constructor() {
        this.down = blank();       // şu an basılı mı
        this.pressed = blank();    // bu karede yeni mi basıldı
        this.released = blank();   // bu karede mi bırakıldı
        this.keys = blank();
        this.keyPresses = blank();
        this.touch = blank();
        this.pendingTouch = blank();
        this.pad = blank();
        this.zones = [];           // dokunmatik bölgeler (TouchScene kaydeder)
        this.game = null;
        this.lastInputWasTouch = false;
    }

    /** main.js tarafından bir kez çağrılır. */
    attach(game) {
        this.game = game;
        let typed = '';
        window.addEventListener('keydown', (e) => {
            if (!e.repeat && /^[a-z]$/i.test(e.key)) {
                typed = (typed + e.key.toLowerCase()).slice(-CHEAT_LEN);
                for (const [word, run] of Object.entries(CHEATS)) if (typed.endsWith(word)) { typed = ''; run(); }
            }
            const a = KEYMAP[e.code];
            if (a) {
                // Tuş bırakılıp tekrar basıldığında arada bir kare çizilmemiş olabilir.
                if (!e.repeat && !this.keys[a]) this.keyPresses[a] = true;
                this.keys[a] = true;
                this.lastInputWasTouch = false;
                e.preventDefault();
            }
        });
        window.addEventListener('keyup', (e) => {
            const a = KEYMAP[e.code];
            if (a) { this.keys[a] = false; e.preventDefault(); }
        });
        window.addEventListener('blur', () => { this.keys = blank(); this.keyPresses = blank(); });
    }

    /** Dokunmatik bölgeleri ayarla. zone: {action, x, y, r} veya {type:'dpad', x, y, r} */
    setZones(zones) {
        this.zones = zones;
        this.pendingTouch = blank();
    }

    // İki kare arasında başlayıp biten kısa dokunuşları da bir kere uygula.
    pointerDown(pointer) {
        this._readTouch([pointer], this.pendingTouch);
    }

    _readTouch(pointers, t) {
        if (!this.zones.length) return t;
        for (const p of pointers) {
            if (!p || !p.isDown) continue;
            for (const z of this.zones) {
                const dx = p.x - z.x;
                const dy = p.y - z.y;
                const dist = Math.hypot(dx, dy);
                if (z.type === 'dpad') {
                    // d-pad: merkezden açıya göre 8 yön. Biraz geniş alan = parmak kayınca kopmasın.
                    if (dist > z.r * 1.7 || dist < z.r * 0.18) continue;
                    const ang = Math.atan2(dy, dx); // sağ = 0
                    const deg = (ang * 180 / Math.PI + 360) % 360;
                    if (deg > 292.5 || deg < 67.5) t.right = true;
                    if (deg > 112.5 && deg < 247.5) t.left = true;
                    if (deg > 22.5 && deg < 157.5) t.down = true;
                    if (deg > 202.5 && deg < 337.5) t.up = true;
                    this.lastInputWasTouch = true;
                } else if (dist <= z.r * 1.25) {
                    t[z.action] = true;
                    this.lastInputWasTouch = true;
                }
            }
        }
        return t;
    }

    _readPad() {
        const t = blank();
        if (!navigator.getGamepads) return t;
        const pads = navigator.getGamepads();
        for (const gp of pads) {
            if (!gp) continue;
            const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
            const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
            t.left ||= b(14) || ax < -0.5;
            t.right ||= b(15) || ax > 0.5;
            t.up ||= b(12) || ay < -0.5;
            t.down ||= b(13) || ay > 0.5;
            t.jump ||= b(0);
            t.shoot ||= b(2);
            t.grab ||= b(1) || b(3);
            t.prev ||= b(4);
            t.next ||= b(5);
            t.pause ||= b(9);
        }
        return t;
    }

    /** Her karede oyun döngüsünün başında bir kez çağrılır (main.js). */
    update() {
        this.touch = this._readTouch(this.game?.input.pointers || [], this.pendingTouch);
        this.pendingTouch = blank();
        this.pad = this._readPad();
        for (const a of ACTIONS) {
            const now = this.keyPresses[a] || this.keys[a] || this.touch[a] || this.pad[a];
            const was = this.down[a];
            this.pressed[a] = this.keyPresses[a] || (now && !was);
            this.keyPresses[a] = false;
            this.released[a] = !now && was;
            this.down[a] = now;
        }
    }

    /** Menülerde "onay" (zıpla, ateş veya enter). */
    confirmPressed() {
        return this.pressed.jump || this.pressed.shoot || this.pressed.pause;
    }

    /** Test / otomasyon için tuşu programla bas-bırak. */
    setVirtual(action, value) { this.keys[action] = value; }
}

export const Controls = new ControlsImpl();
