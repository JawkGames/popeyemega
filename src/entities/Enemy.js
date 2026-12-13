// =====================================================================
//  DÜŞMANLAR — ortak taban sınıf + 6 tür.
//  Yeni düşman eklemek: Enemy'den türet, think() yaz, ENEMY_TYPES'a ekle,
//  levels/legend.js'de bir harf ver.
//  Davranışlar 1987 klasiğinin bölüm içi düşman kalıplarından uyarlandı (tasarımlar bizim):
//   yürüyen = kepine saklanan, açılıp 3'lü ateş eden; uçan = süzülüp dalış yapan;
//   taret = yaklaşınca açılıp iki yaylım; zıplayan = kısa sık sıçrama, her 3.'sü yüksek;
//   muhafız = iki alçak + bir yüksek sıçrama; testere = aynı hizadaysan hızlanır;
//   bombacı = bombası patlayınca dört parçaya ayrılır.
//  Hepsi ekrandan çıkıp tekrar girince yeniden doğar (GameScene.updateSpawns).
//  Ayarlar: B tablosu.
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';
import { applyDisplay, setBodyWorldSize } from '../systems/Textures.js';
import { spawnShot } from './Projectile.js';
import { rollDrop } from './Pickup.js';
import { Sfx } from '../systems/Sfx.js';

/** Düşman ayarları (hız px/s, süre ms). */
export const B = {
    walker:  { hp: 1, see: 7 * TILE, rise: 220, aim: 330, open: 950, walk: 60, hidden: 1100, shot: 200, spread: 0.42 },
    flyer:   { hp: 1, cruise: 85, dive: 210, diveRange: 76, diveTime: 950, climb: 95, rest: 650 },
    turret:  { hp: 3, see: 8 * TILE, hidden: 1300, up: 300, open: 1000, down: 300, volleys: [140, 560], shot: 170 },
    jumper:  { hp: 1, wait: 260, vx: 105, low: -300, high: -500 },
    guard:   { wait: 720, vx: 95, low: -360, high: -560 },
    bomber:  { hp: 3, range: 10 * TILE, first: 900, every: 2100, shards: 4 },
    saw:     { slow: 55, fast: 175, row: 22 }
};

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
    // Kepini gözüne indirip saklanır (vurulamaz). Yaklaşınca açılır, 3'lü ateş eder,
    // oyuncuya doğru birkaç adım atar, sonra tekrar saklanır.
    constructor(s, x, y) { super(s, x, y, 'enemy_walker', { hp: B.walker.hp, contact: 3 }); }
    onSetup() { this.hide = 1; this.state = 'hidden'; this.until = 0; }
    isShielded() { return this.hide > 0.5; }
    think(time, delta) {
        const C = B.walker, dt = delta / 1000;
        const pl = this.player, dx = pl.x - this.x;
        const near = Math.abs(dx) < C.see && Math.abs(pl.y - this.y) < 4 * TILE;
        if (this.state === 'hidden') {
            this.body.setVelocityX(0);
            this.hide = Math.min(1, this.hide + dt * 6);
            if (near && time > this.until) { this.facePlayer(); this.state = 'open'; this.until = time + C.open; this.fireAt = time + C.aim; }
            return;
        }
        this.hide = Math.max(0, this.hide - dt * 1000 / C.rise);
        if (this.fireAt && time > this.fireAt) {
            this.fireAt = 0;
            const a = this.facing > 0 ? 0 : Math.PI;
            for (const off of [-C.spread, 0, C.spread]) {
                spawnShot(this.scene, this.scene.enemyShots, this.x + this.facing * 10, this.y - 2, 'enemy_bullet', {
                    owner: 'enemy', damage: 2, vx: Math.cos(a + off) * C.shot, vy: Math.sin(a + off) * C.shot
                });
            }
        }
        const walking = !this.fireAt && time < this.until;
        if (walking && this.onGround && this.blockedAhead()) this.face(-this.facing);
        this.body.setVelocityX(walking ? this.facing * C.walk : 0);
        if (time > this.until) { this.state = 'hidden'; this.until = time + C.hidden; }
    }
}

class Flyer extends Enemy {
    // Kendi yüksekliğinde oyuncuya doğru süzülür; üstüne gelince oyuncunun o anki
    // yerine dalar, sonra aynı yönde yükselip yeniden süzülür.
    constructor(s, x, y) { super(s, x, y, 'enemy_flyer', { hp: B.flyer.hp, contact: 3, gravity: false }); }
    onSetup() { this.baseY = this.y; this.state = 'cruise'; this.until = 0; }
    think(time) {
        const C = B.flyer, pl = this.player, dx = pl.x - this.x;
        if (this.state === 'cruise') {
            this.rotation *= 0.85;
            this.face(dx < 0 ? -1 : 1);
            const vy = Phaser.Math.Clamp(this.baseY - this.y, -60, 60) + Math.sin(time / 180) * 25;
            this.body.setVelocity(this.facing * C.cruise, vy);
            if (time > this.until && Math.abs(dx) < C.diveRange && pl.y > this.y + 8) {
                this.state = 'dive'; this.until = time + C.diveTime;
                const a = Math.atan2(pl.y - this.y, dx);
                this.diveV = { x: Math.cos(a) * C.dive, y: Math.sin(a) * C.dive };
                this.diveY = pl.y;
            }
        } else if (this.state === 'dive') {
            this.body.setVelocity(this.diveV.x, this.diveV.y);
            this.rotation = Phaser.Math.Linear(this.rotation, Math.atan2(this.diveV.y, Math.abs(this.diveV.x)) * this.facing * 0.6, 0.2);
            if (this.y >= this.diveY || time > this.until || this.body.blocked.down) this.state = 'climb';
        } else {
            this.rotation = Phaser.Math.Linear(this.rotation, -0.35 * this.facing, 0.15);
            this.body.setVelocity(this.facing * C.climb * 0.6, -C.climb);
            if (this.y <= this.baseY) { this.state = 'cruise'; this.until = time + C.rest; }
        }
    }
}

class Turret extends Enemy {
    // Kubbeli taret: yerdeki kapağın altında saklanır (vurulamaz, üstünden geçilir),
    // kapak açılınca yükselir, namlusunu oyuncuya çevirip ateş eder, sonra geri iner.
    constructor(s, x, y) { super(s, x, y, 'enemy_turret', { hp: B.turret.hp, contact: 2 }); }
    onSetup() {
        this.body.setImmovable(true);
        this.rise = 0;              // 0 = kapak kapalı, yerin altında; 1 = tamamen dışarıda
        this.shots = 0;
        this.cycle0 = -1;           // açılma döngüsünün başladığı an (-1 = saklı bekliyor)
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
        const T = B.turret;
        // Oyuncu yaklaşınca açılır (saklı bekleme bittiyse), iki yaylım atıp geri iner.
        if (this.cycle0 < 0) {
            const near = Math.abs(this.player.x - this.x) < T.see && Math.abs(this.player.y - this.y) < 5 * TILE;
            if (near && time > (this.restUntil || 0)) { this.cycle0 = time; this.shots = 0; }
            else { this.setRise(0); return; }
        }
        const t = time - this.cycle0;
        let k;
        if (t < T.up) k = t / T.up;
        else if (t < T.up + T.open) k = 1;
        else if (t < T.up + T.open + T.down) k = 1 - (t - T.up - T.open) / T.down;
        else { k = 0; this.cycle0 = -1; this.restUntil = time + T.hidden; }
        if (k > 0) this.facePlayer();          // namlu her zaman ateş ettiği yöne bakar
        this.setRise(k);
        if (k < 1) return;
        const due = T.volleys[this.shots];
        if (due !== undefined && t > T.up + due) {
            this.shots++;
            const mx = this.x + this.facing * 15, my = this.y - 1;   // namlunun ucu
            const a = Math.atan2(this.player.y - my, this.player.x - mx);
            for (const off of [-0.25, 0, 0.25]) {
                spawnShot(this.scene, this.scene.enemyShots, mx, my, 'enemy_bullet', {
                    owner: 'enemy', damage: 2, vx: Math.cos(a + off) * T.shot, vy: Math.sin(a + off) * T.shot
                });
            }
        }
    }
}

class Jumper extends Enemy {
    // Kısa ve sık sıçrar, her üçüncü sıçrayış yüksek.
    constructor(s, x, y) { super(s, x, y, 'enemy_jumper', { hp: B.jumper.hp, contact: 3 }); }
    onSetup() { this.landedAt = 0; this.hops = 0; }
    get jumpCfg() { return B.jumper; }
    think(time) {
        if (!this.onGround) return;
        const C = this.jumpCfg;
        this.body.setVelocityX(0);
        if (!this.landedAt) this.landedAt = time;
        if (time - this.landedAt > C.wait) {
            this.facePlayer();
            this.hops = (this.hops + 1) % 3;
            this.body.setVelocity(this.facing * C.vx, this.hops === 0 ? C.high : C.low);
            this.landedAt = 0;
        }
    }
}

// Normal zıplayanlar dar geçitlerde eski boylarını korur.
class GateGuard extends Jumper {
    // İki alçak, bir yüksek sıçrama.
    get jumpCfg() { return B.guard; }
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
    // Bombayı oyuncunun durduğu yere atar; bomba patlayınca dört parçaya ayrılır.
    constructor(s, x, y) { super(s, x, y, 'enemy_bomber', { hp: B.bomber.hp, contact: 3, weak: 'ates' }); }
    onSetup() { this.nextThrow = 0; }
    think(time) {
        const C = B.bomber;
        this.body.setVelocityX(0);
        this.facePlayer();
        if (!this.nextThrow) this.nextThrow = time + C.first;
        if (time > this.nextThrow && Math.abs(this.player.x - this.x) < C.range) {
            this.nextThrow = time + C.every;
            this.scene.attacks.lobBomb(this, this.player.x, { damage: 4, radius: 40, flight: 0.85, shards: C.shards });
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
        // Oyuncu aynı hizadaysa hızlanır.
        const C = B.saw, same = Math.abs(this.player.y - this.y) < C.row;
        this.speed = Phaser.Math.Linear(this.speed ?? C.slow, same ? C.fast : C.slow, 0.12);
        this.body.setVelocity(this.dir * this.speed, 0);
        this.angle += this.dir * 540 * delta / 1000;
    }
    freeze() { /* testere donmaz */ }
}

/** Ekrandan çıkınca yeniden doğmayan düşmanlar. */
export const NO_RESPAWN = new Set(['guard']);

export const ENEMY_TYPES = { walker: Walker, flyer: Flyer, turret: Turret, jumper: Jumper, guard: GateGuard, bomber: Bomber, saw: Saw };
