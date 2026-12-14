// =====================================================================
//  SES EFEKTLERİ — dosya gerektirmeyen minik 8-bit "bip" sentezi.
//  Kendi seslerini eklemek istersen burada Phaser'ın this.sound.play()
//  çağrısıyla değiştirebilirsin.
// =====================================================================
import { SOUND } from '../config/game.js';

let ctx = null;
let held = false;   // reklam açıkken ses susturulur (Sfx.hold)

function ac() {
    if (!SOUND.enabled || held) return null;
    if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        try { ctx = new C(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
}

function tone({ type = 'square', from = 440, to = from, dur = 0.08, vol = 1, delay = 0 }) {
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    g.gain.setValueAtTime(SOUND.volume * vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
}

// Gürültü tamponları süreye göre bir kez üretilir (her patlamada yeniden ayırma yapılmasın).
const noiseBufs = new Map();
function noise(dur = 0.25, vol = 1) {
    const c = ac();
    if (!c) return;
    let buf = noiseBufs.get(dur);
    if (!buf) {
        const len = Math.floor(c.sampleRate * dur);
        buf = c.createBuffer(1, len, c.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        noiseBufs.set(dur, buf);
    }
    const s = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = SOUND.volume * vol;
    s.buffer = buf;
    s.connect(g).connect(c.destination);
    s.start();
}

const SOUNDS = {
    shoot: () => tone({ from: 880, to: 440, dur: 0.06, vol: 0.6 }),
    special: () => tone({ type: 'sawtooth', from: 300, to: 900, dur: 0.12, vol: 0.5 }),
    jump: () => tone({ from: 300, to: 600, dur: 0.07, vol: 0.3 }),
    land: () => tone({ type: 'triangle', from: 160, to: 90, dur: 0.05, vol: 0.5 }),
    hurt: () => { tone({ from: 600, to: 120, dur: 0.18 }); },
    enemyHit: () => tone({ type: 'triangle', from: 500, to: 250, dur: 0.05, vol: 0.6 }),
    deflect: () => tone({ from: 1200, to: 1500, dur: 0.05, vol: 0.4 }),
    explode: () => noise(0.3, 0.9),
    bigExplode: () => { noise(0.8, 1.2); tone({ type: 'sawtooth', from: 200, to: 40, dur: 0.8 }); },
    pickup: () => { tone({ from: 700, dur: 0.05 }); tone({ from: 1100, dur: 0.06, delay: 0.05 }); },
    oneUp: () => [523, 659, 784, 1046].forEach((f, i) => tone({ from: f, dur: 0.08, delay: i * 0.08 })),
    select: () => tone({ from: 660, to: 990, dur: 0.06, vol: 0.5 }),
    move: () => tone({ from: 440, dur: 0.03, vol: 0.4 }),
    door: () => tone({ type: 'triangle', from: 120, to: 240, dur: 0.4 }),
    error: () => tone({ from: 160, to: 140, dur: 0.1, vol: 0.5 }),
    death: () => [600, 450, 300, 150].forEach((f, i) => tone({ from: f, to: f * 0.7, dur: 0.12, delay: i * 0.1 })),
    bossFill: () => tone({ from: 300, to: 320, dur: 0.03, vol: 0.4 }),
    victory: () => [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tone({ from: f, dur: 0.14, delay: i * 0.13 })),
    freeze: () => { tone({ type: 'triangle', from: 1400, to: 2200, dur: 0.09, vol: 0.4 }); tone({ type: 'triangle', from: 1800, to: 2600, dur: 0.08, delay: 0.06, vol: 0.3 }); },
    shatter: () => { noise(0.18, 0.7); tone({ type: 'triangle', from: 2400, to: 900, dur: 0.12, vol: 0.35 }); },
    stomp: () => { noise(0.25, 1); tone({ type: 'triangle', from: 90, to: 40, dur: 0.3 }); }
};

export const Sfx = {
    play(name) { try { SOUNDS[name] && SOUNDS[name](); } catch (e) { /* ses yoksa sorun değil */ } },
    unlock() { ac(); },
    /** Reklam açılınca true (ses kesilir), kapanınca false. */
    hold(on) {
        held = on;
        if (!ctx) return;
        if (on && ctx.state === 'running') ctx.suspend();
        else if (!on && ctx.state === 'suspended' && SOUND.enabled) ctx.resume();
    }
};
