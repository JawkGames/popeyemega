// =====================================================================
//  DÜŞMANLAR — ortak taban sınıf + 6 tür.
//  Yeni düşman eklemek: Enemy'den türet, think() yaz, ENEMY_TYPES'a ekle,
//  levels/legend.js'de bir harf ver.
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';
import { applyDisplay, setBodyWorldSize } from '../systems/Textures.js';
import { spawnShot } from './Projectile.js';
import { rollDrop } from './Pickup.js';
import { Sfx } from '../systems/Sfx.js';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, key, cfg = {}) {
        super(scene, x, y, key);
        scene.add.existing(this);
        this.texKey = key;
        this.cfg = cfg;
        this.hp = cfg.hp ?? 2;
        this.contactDamage = cfg.contact ?? 3;
        this.invulnerable = !!cfg.invulnerable;
        this.frozenUntil = 0;
        this.facing = -1;
        this.t0 = 0;
    }

    setup() {
        applyDisplay(this, this.texKey);
        setBodyWorldSize(this, this.displayWidth * 0.9, this.displayHeight * 0.92);
        this.body.setAllowGravity(this.cfg.gravity !== false);
        if (this.cfg.gravity !== false) this.body.setMaxVelocityY(640);
        this.setDepth(9);
        this.onSetup?.();
        return this;
    }

    get player() { return this.scene.player; }
    get frozen() { return this.scene.time.now < this.frozenUntil; }
    get harmful() { return !this.frozen && this.active; }
    get onGround() { return this.body.blocked.down || this.body.touching.down; }

    /** Sadece kameraya yakınken düşünür (performans + adil oyun). */
    nearCamera(margin = 96) {
        const v = this.scene.cameras.main.worldView;
        return this.x > v.x - margin && this.x < v.right + margin && this.y > v.y - margin && this.y < v.bottom + margin;
    }

    update(time, delta) {
        if (!this.active) return;
        if (this.y > this.scene.mapH + 64) { this.destroy(); return; }
        if (this.frozen) {
            this.body.setVelocityX(0);
            if (!this.body.allowGravity) this.body.setVelocityY(0);
            return;
        }
        if (this.iceTinted) { this.iceTinted = false; this.clearTint(); }
        if (this.scene.intro || !this.nearCamera()) {
            if (this.body.allowGravity) this.body.setVelocityX(0);
            else this.body.setVelocity(0, 0);
            return;
        }
        this.think(time, delta);
    }

    think() {}

    face(dir) { this.facing = dir; this.setFlipX(dir < 0); }
    facePlayer() { this.face(this.player.x < this.x ? -1 : 1); }

    freeze(ms) {
        this.frozenUntil = this.scene.time.now + ms;
        this.setTint(0x9fe6ff);
        this.iceTinted = true;
    }

    /** Hasar al. Dönüş: 'hit' | 'deflect' */
    hurt(dmg, shot) {
        // Bölüm üstünlüğü: cfg.weak silahı bu düşmanı tek vuruşta yok eder.
        if (shot && this.cfg.weak && shot.weapon === this.cfg.weak) { this.die(); return 'hit'; }
        if (this.invulnerable || this.isShielded?.()) { Sfx.play('deflect'); return 'deflect'; }
        if (shot && shot.weapon === 'buz') this.freeze(2600);
        this.hp -= dmg;
        Sfx.play('enemyHit');
        if (this.hp <= 0) { this.die(); return 'hit'; }
        if (!this.frozen) {
            this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.scene.time.delayedCall(70, () => this.active && !this.frozen && this.clearTint());
        }
        return 'hit';
    }

    die() {
        if (!this.active) return;
        this.scene.fx.explosion(this.x, this.y, 22);
        Sfx.play('explode');
        const drop = this.cfg.noDrop ? null : rollDrop();
        if (drop) this.scene.spawnPickup(this.x, this.y - 6, drop, true);
        this.destroy();
    }

    /** Önümde uçurum ya da duvar var mı? */
    blockedAhead() {
        const b = this.body;
        const fx = this.facing > 0 ? b.right + 2 : b.left - 2;
        const wall = this.scene.isSolidAt(fx, b.center.y);
        const floor = this.scene.isSolidAt(fx, b.bottom + 6) || this.scene.isFloorAt(fx, b.bottom + 6);
        return wall || !floor;
    }

    shootAt(key, speed, opts = {}) {
        const dx = this.player.x - this.x, dy = this.player.y - this.y;
        const a = Math.atan2(dy, dx) + (opts.angleOffset || 0);
        return spawnShot(this.scene, this.scene.enemyShots, this.x, this.y, key, {
            owner: 'enemy', damage: opts.damage ?? 2, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, ...opts
        });
    }
}

// ---------------------------------------------------------------------
class Walker extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_walker', { hp: 3, contact: 3 }); }
    think() {
        if (this.onGround && this.blockedAhead()) this.face(-this.facing);
        this.body.setVelocityX(this.facing * 55);
    }
}

class Flyer extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_flyer', { hp: 1, contact: 3, gravity: false }); }
    onSetup() { this.baseY = this.y; }
    think(time) {
        const dx = this.player.x - this.x;
        this.face(dx < 0 ? -1 : 1);
        const vx = Phaser.Math.Clamp(dx, -85, 85);
        const targetY = Phaser.Math.Linear(this.baseY, this.player.y, 0.5);
        const vy = Math.sin(time / 260) * 70 + Phaser.Math.Clamp(targetY - this.y, -40, 40);
        this.body.setVelocity(vx, vy);
    }
}

class Turret extends Enemy {
    // Kubbeli taret: yerdeki kapağın altında saklanır (vurulamaz, üstünden geçilir),
    // kapak açılınca yükselir, namlusunu oyuncuya çevirip ateş eder, sonra geri iner.
    constructor(s, x, y) { super(s, x, y, 'enemy_turret', { hp: 4, contact: 2 }); }
    onSetup() {
        this.body.setImmovable(true);
        this.rise = 0;              // 0 = kapak kapalı, yerin altında; 1 = tamamen dışarıda
        this.fired = false;
        this.full = { w: this.body.width, h: this.body.height };
        this.setRise(0);
    }
    isShielded() { return this.rise < 1; }
    get harmful() { return this.rise > 0.3 && !this.frozen && this.active; }

    /** Gövde kutusu görünen kısım kadar: saklıyken mermiler üstünden geçer. */
    setRise(k) {
        this.rise = k;
        const sx = Math.abs(this.scaleX) || 1, sy = Math.abs(this.scaleY) || 1;
        const h = 4 + (this.full.h - 4) * k;
        this.body.setSize(this.full.w / sx, h / sy, false);
        const top = this.y + this.full.h / 2 - h;   // alt kenar yerde sabit
        this.body.setOffset((this.frame.realWidth - this.full.w / sx) / 2,
            (top - (this.y - this.displayOriginY * sy)) / sy);
    }

    think(time) {
        this.body.setVelocity(0, 0);
        const T = { hidden: 1400, up: 300, open: 900, down: 300 };
        const cycle = T.hidden + T.up + T.open + T.down;
        const t = (time + this.x * 3) % cycle;
        let k;
        if (t < T.hidden) k = 0;
        else if (t < T.hidden + T.up) k = (t - T.hidden) / T.up;
        else if (t < T.hidden + T.up + T.open) k = 1;
        else k = 1 - (t - T.hidden - T.up - T.open) / T.down;
        if (k > 0) this.facePlayer();          // namlu her zaman ateş ettiği yöne bakar
        this.setRise(k);
        if (k < 1) { this.fired = false; return; }
        if (!this.fired && t > T.hidden + T.up + 120) {
            this.fired = true;
            if (Math.abs(this.player.x - this.x) < 300) {
                const mx = this.x + this.facing * 15, my = this.y - 1;   // namlunun ucu
                const a = Math.atan2(this.player.y - my, this.player.x - mx);
                for (const off of [-0.25, 0, 0.25]) {
                    spawnShot(this.scene, this.scene.enemyShots, mx, my, 'enemy_bullet', {
                        owner: 'enemy', damage: 2, vx: Math.cos(a + off) * 170, vy: Math.sin(a + off) * 170
                    });
                }
            }
        }
    }
}

class Jumper extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_jumper', { hp: 2, contact: 3 }); }
    onSetup() { this.landedAt = 0; }
    think(time) {
        if (this.onGround) {
            this.body.setVelocityX(0);
            if (!this.landedAt) this.landedAt = time;
            if (time - this.landedAt > 750) {
                this.facePlayer();
                this.body.setVelocity(this.facing * 115, -470);
                this.landedAt = 0;
            }
        }
    }
}

// Normal zıplayanlar dar geçitlerde eski boylarını korur.
class GateGuard extends Jumper {
    onSetup() {
        super.onSetup();
        this.setDisplaySize(48, 48);
        setBodyWorldSize(this, 43, 44);
        this.hp = 6;
        this.contactDamage = 7;
        this.pauseUntil = 0;
        this.resumeAt = 0;
    }

    get guardRaised() {
        return this.body.moves ? !this.onGround : this.raisedAtHit;
    }

    update(time, delta) {
        if (!this.body.moves) {
            if (time < this.pauseUntil) return;
            this.body.moves = true;
            this.clearTint();
            this.landedAt = time;
        }
        super.update(time, delta);
    }

    hurt(dmg, shot) {
        // Lens ve dış bileziği, yayın sıkışmasına göre başlıkla birlikte hareket eder.
        const x = this.x + this.facing * 18;
        const y = this.y - (this.guardRaised ? 15.2 : 6.2);
        const sx = shot.body?.center.x ?? shot.x;
        const sy = shot.body?.center.y ?? shot.y;
        const radius = shot.radius ?? Math.min(6, (shot.body?.height ?? 0) / 2);
        if (Math.hypot(sx - x, sy - y) <= 7.5 + radius) {
            return super.hurt(dmg, shot);
        }
        const now = this.scene.time.now;
        if (now >= this.resumeAt && !this.frozen) {
            this.raisedAtHit = this.guardRaised;
            this.body.moves = false;
            this.pauseUntil = now + 650;
            this.resumeAt = this.pauseUntil + 950;
            this.setTint(0x77cfff);
        }
        Sfx.play('deflect');
        return 'deflect';
    }
}

class Bomber extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_bomber', { hp: 3, contact: 3, weak: 'ates' }); }
    onSetup() { this.nextThrow = 0; }
    think(time) {
        this.body.setVelocityX(0);
        this.facePlayer();
        if (!this.nextThrow) this.nextThrow = time + 1200;
        if (time > this.nextThrow && Math.abs(this.player.x - this.x) < 330) {
            this.nextThrow = time + 2400;
            this.scene.attacks.lobBomb(this, this.player.x, { damage: 4, radius: 40, flight: 0.85 });
        }
    }
}

class Saw extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'saw', { hp: 999, contact: 6, gravity: false, invulnerable: true, noDrop: true, weak: 'tas' }); }
    onSetup() { this.minX = this.x - 3 * TILE; this.maxX = this.x + 3 * TILE; this.dir = 1; }
    nearCamera() { return true; }
    think(time, delta) {
        if (this.x >= this.maxX) this.dir = -1;
        if (this.x <= this.minX) this.dir = 1;
        this.body.setVelocity(this.dir * 90, 0);
        this.angle += this.dir * 540 * delta / 1000;
    }
    freeze() { /* testere donmaz */ }
}

export const ENEMY_TYPES = { walker: Walker, flyer: Flyer, turret: Turret, jumper: Jumper, guard: GateGuard, bomber: Bomber, saw: Saw };
