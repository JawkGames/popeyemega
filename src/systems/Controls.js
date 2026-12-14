// =====================================================================
//  KONTROLLER — klavye + dokunmatik + gamepad tek yerde birleşir.
//  Oyunun geri kalanı sadece Controls.down.X / Controls.pressed.X okur.
//
//  Klavye:
//    Yön: Ok tuşları veya WASD
//    Zıpla: Space / Z / K
//    Ateş: X / J / Shift
//    Özel (tut-at, buz yolu): C / L
//    Atıl (dash): V / U
//    Silah değiştir: Q / E  (veya PageUp / PageDown)
//    Karakter listesi: F / Tab
//    Duraklat / Silah menüsü: Enter / Esc / P
//    Hile (sadece PC): P-O-P-O yaz → bütün yetenekler ve formlar açılır
// =====================================================================

import { GameState } from './GameState.js';
import { Sfx } from './Sfx.js';

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'shoot', 'grab', 'dash', 'prev', 'next', 'forms', 'pause'];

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
    KeyV: 'dash', KeyU: 'dash',
    KeyQ: 'prev', PageUp: 'prev',
    KeyE: 'next', PageDown: 'next',
    KeyF: 'forms', Tab: 'forms',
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
        // Kayan joystick (PUBG tarzı): sol yarıda nereye dokunulursa taban oraya gelir.
        // id = tutan parmak, (bx,by) taban, (kx,ky) topuz; dx,dy = -1..1 yön.
        this.stick = { id: null, bx: 0, by: 0, kx: 0, ky: 0, dx: 0, dy: 0 };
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

    /** Dokunmatik bölgeleri ayarla. zone: {action, x, y, r} veya {type:'stick', r, area:{x0,y0,x1,y1}} */
    setZones(zones) {
        this.zones = zones;
        this.pendingTouch = blank();
        if (!zones.some((z) => z.type === 'stick')) this._releaseStick();
    }

    _releaseStick() {
        Object.assign(this.stick, { id: null, dx: 0, dy: 0 });
    }

    // İki kare arasında başlayıp biten kısa dokunuşları da bir kere uygula.
    pointerDown(pointer) {
        this._readTouch([pointer], this.pendingTouch);
    }

    /** Joystick: topuzu tabandan en çok r uzağa koyar, yönleri t'ye yazar. */
    _moveStick(p, z, t) {
        const st = this.stick;
        let dx = p.x - st.bx, dy = p.y - st.by;
        const dist = Math.hypot(dx, dy);
        if (dist > z.r) { dx *= z.r / dist; dy *= z.r / dist; }
        st.kx = st.bx + dx; st.ky = st.by + dy;
        st.dx = dx / z.r; st.dy = dy / z.r;
        const dead = 0.28;
        if (Math.hypot(st.dx, st.dy) < dead) return;
        if (st.dx > 0.32) t.right = true;
        if (st.dx < -0.32) t.left = true;
        // yukarı/aşağı (merdiven, kapı) daha belirgin itince: koşarken yanlışlıkla tırmanmasın
        if (st.dy < -0.55 && -st.dy > Math.abs(st.dx) * 0.7) t.up = true;
        if (st.dy > 0.55 && st.dy > Math.abs(st.dx) * 0.7) t.down = true;
    }

    _readTouch(pointers, t) {
        if (!this.zones.length) return t;
        const stickZone = this.zones.find((z) => z.type === 'stick');
        for (const p of pointers) {
            if (!p || !p.isDown) continue;
            if (stickZone && this.stick.id === p.id) { this._moveStick(p, stickZone, t); this.lastInputWasTouch = true; continue; }
            let onButton = false;
            for (const z of this.zones) {
                if (z.type === 'stick') continue;
                if (Math.hypot(p.x - z.x, p.y - z.y) <= z.r * 1.25) {
                    t[z.action] = true;
                    onButton = true;
                    this.lastInputWasTouch = true;
                }
            }
            const a = stickZone && stickZone.area;
            if (!onButton && a && this.stick.id === null && p.x >= a.x0 && p.x <= a.x1 && p.y >= a.y0 && p.y <= a.y1) {
                // yeni parmak: taban dokunulan yere gelir (ekran kenarından taşmasın)
                const r = stickZone.r;
                Object.assign(this.stick, {
                    id: p.id,
                    bx: Math.max(r + 4, Math.min(p.x, a.x1)),
                    by: Math.max(a.y0 + r, Math.min(p.y, stickZone.maxY - r - 4))
                });
                this._moveStick(p, stickZone, t);
                this.lastInputWasTouch = true;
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
            t.dash ||= b(6) || b(7);
            t.prev ||= b(4);
            t.next ||= b(5);
            t.pause ||= b(9);
        }
        return t;
    }

    /** Her karede oyun döngüsünün başında bir kez çağrılır (main.js). */
    update() {
        const pointers = this.game?.input.pointers || [];
        if (this.stick.id !== null && !pointers.some((p) => p && p.id === this.stick.id && p.isDown)) this._releaseStick();
        this.touch = this._readTouch(pointers, this.pendingTouch);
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
