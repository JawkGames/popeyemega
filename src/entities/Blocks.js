// =====================================================================
//  YANIP SÖNEN BLOKLAR ('Y') ve DÜŞEN PLATFORM ('K') — ROADMAP 17 ve 10.
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';
import { applyDisplay, setBodyWorldSize } from '../systems/Textures.js';
import { Sfx } from '../systems/Sfx.js';

/** Ayarlar (ms). */
export const BLINK = { step: 900, on: 1800, gap: 700, warn: 300 };
export const DROP = { wait: 450, fall: 2400, back: 600 };

/**
 * Birbirine 4 karodan yakın 'Y' blokları bir zincir olur. Zincirdeki bloklar sırayla
 * belirir, her biri BLINK.on kadar durur, sönmeden önce titrer. Oyuncu zamanlayıp atlar.
 * Saat, zincir ilk kez ekrana girince başlar.
 */
export class BlinkChain {
    constructor(scene, cells) {
        this.scene = scene;
        this.blocks = cells.map((c) => {
            const b = scene.addBlock(c.x, c.y, 'blink');
            b.cell = c;
            return b;
        });
        this.period = this.blocks.length * BLINK.step + BLINK.gap + BLINK.on - BLINK.step;
        this.t0 = -1;
        for (const b of this.blocks) this.set(b, false);
    }

    /** Hücreleri x'e göre sırala, yakın olanları zincirle. */
    static group(cells) {
        const sorted = [...cells].sort((a, b) => a.x - b.x || a.y - b.y);
        const chains = [];
        for (const c of sorted) {
            const last = chains[chains.length - 1];
            const prev = last && last[last.length - 1];
            if (prev && Math.abs(c.x - prev.x) <= 4 && Math.abs(c.y - prev.y) <= 4) last.push(c);
            else chains.push([c]);
        }
        return chains;
    }

    set(b, on, alpha = 1) {
        if (b.body.enable !== on) b.body.enable = on;
        b.setVisible(on);
        b.setAlpha(alpha);
    }

    update(time) {
        const v = this.scene.cameras.main.worldView;
        const b0 = this.blocks[0];
        if (this.t0 < 0) {
            if (b0.x < v.left - TILE || b0.x > v.right + TILE) return;
            this.t0 = time;
        }
        const t = (time - this.t0) % this.period;
        this.blocks.forEach((b, i) => {
            const a = t - i * BLINK.step;
            const on = a >= 0 && a < BLINK.on;
            if (on && !b.body.enable && b.x > v.left && b.x < v.right) Sfx.play('move');
            const warn = on && a > BLINK.on - BLINK.warn;
            this.set(b, on, warn ? (Math.floor(time / 50) % 2 ? 0.35 : 1) : 1);
        });
    }
}

/** Boşluk üstünde 2 karoluk platform: üstüne basılınca kısa süre titrer, sonra düşer, sonra geri gelir. */
export class DropPlatform extends Phaser.Physics.Arcade.Image {
    constructor(scene, cell) {
        super(scene, cell.x * TILE + TILE, cell.y * TILE + 8, 'drop_platform');
        scene.add.existing(this);
        this.home = { x: this.x, y: this.y };
    }

    setup() {
        applyDisplay(this, 'drop_platform');
        setBodyWorldSize(this, 64, 16);
        this.body.setAllowGravity(false);
        this.body.setImmovable(true);
        this.body.checkCollision.down = false;
        this.body.checkCollision.left = false;
        this.body.checkCollision.right = false;
        this.state = 'idle';
        this.wobble = 0;
        this.setDepth(6);
        return this;
    }

    ridden() {
        const pl = this.scene.player, pb = pl?.body, b = this.body;
        if (!pb || pl.dead || pl.climbing) return false;
        return pb.velocity.y >= 0 && pb.bottom >= b.top - 2 && pb.bottom <= b.top + 5 && pb.right > b.left + 2 && pb.left < b.right - 2;
    }

    update(time) {
        const b = this.body;
        if (this.state === 'idle') {
            b.setVelocity(0, 0);
            if (this.ridden()) { this.state = 'shake'; this.until = time + DROP.wait; Sfx.play('move'); }
        } else if (this.state === 'shake') {
            // titreme: sadece 3D görüntü sallanır (model eklemi drv_wobble), gövde yerinde
            this.wobble = Math.floor(time / 45) % 2 ? 1 : -1;
            if (time > this.until) { this.wobble = 0; this.state = 'fall'; this.until = time + DROP.fall; }
        } else if (this.state === 'fall') {
            b.setVelocity(0, Math.min(520, b.velocity.y + 18));
            if (time > this.until) {
                this.state = 'back'; this.until = time + DROP.back;
                b.setVelocity(0, 0); b.enable = false;
                this.setPosition(this.home.x, this.home.y).setAlpha(0);
            }
        } else if (this.state === 'back') {
            this.setAlpha(1 - (this.until - time) / DROP.back);
            if (time > this.until) { this.setAlpha(1); b.enable = true; b.reset(this.home.x, this.home.y); this.state = 'idle'; }
        }
    }
}
