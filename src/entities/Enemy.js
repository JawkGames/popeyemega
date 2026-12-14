// =====================================================================
//  DÜŞMANLAR — ortak taban sınıf + türler (yeni türler: ROADMAP.md).
//  Yeni düşman eklemek: Enemy'den türet, think() yaz, ENEMY_TYPES'a ekle,
//  levels/legend.js'de bir harf ver.
//  Davranışlar 1987 klasiğinin bölüm içi düşman kalıplarından uyarlandı (tasarımlar bizim):
//   yürüyen = kaskına saklanan, açılıp 3'lü ateş eden; uçan = süzülüp dalış yapan;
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

/** Düşman ayarları (hız px/s, süre ms). Canlar ENEMY_DAMAGE ölçeğinde (mermi 2 vurur). */
export const B = {
    walker:  { hp: 2, see: 7 * TILE, rise: 220, aim: 330, open: 950, walk: 60, hidden: 1100, shot: 200, spread: 0.42 },
    flyer:   { hp: 2, cruise: 85, dive: 210, diveRange: 76, diveTime: 950, climb: 95, rest: 650 },
    turret:  { hp: 8, see: 8 * TILE, hidden: 1300, up: 300, open: 1000, down: 300, volleys: [140, 560], shot: 170 },
    jumper:  { hp: 2, wait: 260, vx: 105, low: -300, high: -500 },
    guard:   { wait: 720, vx: 95, low: -360, high: -560 },
    bomber:  { hp: 6, range: 10 * TILE, first: 900, every: 2100, shards: 4 },
    saw:     { slow: 55, fast: 175, row: 22 },
    // ROADMAP 6: kapağını açıp 8 yöne saçan
    hatch:   { hp: 8, see: 7 * TILE, closed: 1500, opening: 220, open: 900, closing: 220, shot: 150 },
    // ROADMAP 16 (dikey) ve 15 (yatay geçen): kapaklı uçanlar
    clamV:   { hp: 5, see: 7 * TILE, amp: 2.5 * TILE, period: 2600, closed: 1300, opening: 200, open: 750, closing: 200, shot: 170 },
    // v1.3.4: yatay olan sağa sola devriye uçar, uzun süre açık kalır (o an vurulur).
    // Açıkken 6 MERMİ (12 can) ya da 2 özel silah vuruşu (specialHits) ile ölür.
    clamH:   { hp: 12, specialHits: 2, speed: 80, patrol: 5 * TILE, see: 10 * TILE, closed: 700, opening: 200, open: 3200, closing: 200, shot: 170 },
    // ROADMAP 8/12/13: kalkanlı adam (bölüme göre bıçak, kazma, buz, ateş...)
    shielder:{ hp: 10, see: 8 * TILE, guard: 1500, windup: 260, attack: 1100, throws: 2, gap: 420, shot: 190 },
    // ROADMAP 14: göz açıkken yürür
    eye:     { hp: 8, closed: 1400, opening: 200, open: 1900, closing: 200, walk: 70 },
    // ROADMAP 4: lavdan fırlayan ateş (silahla ölmez, BUZ tek vuruşta söndürür)
    lava:    { wait: 1700, jump: 520, gravity: 900, sink: 26 },
    // ROADMAP 5: yerden (ya da tavandan) çıkan
    popper:  { hp: 5, see: 5 * TILE, closed: 900, opening: 260, open: 1100, closing: 260, shot: 180 },
    // ROADMAP 3: sürünen, oyuncu aynı zemine inince hızlanan
    crawler: { hp: 5, slow: 28, fast: 190, see: 7 * TILE, row: 20 },
    // ROADMAP 2: düz uçarak geçen uçak
    plane:   { hp: 4, speed: 130, every: 1100, drop: 1.2 * TILE, shot: 230 }
};

/**
 * Bölüme özgü görünüm (ROADMAP kural 3): aynı mantık, bölüme göre renk ve atılan şey.
 * tint: modeldeki 'paint' parçalarının rengi. shot: atılan mermi. arc: kavisli atılır.
 */
export const STAGE_LOOK = {
    kesici:   { tint: 0xd6dee8, shot: 'cutter',      spin: 900 },
    tas:      { tint: 0xc0844c, shot: 'pickaxe',     spin: 720, arc: true },
    elektrik: { tint: 0xffd23a, shot: 'bolt' },
    buz:      { tint: 0x9fe6ff, shot: 'ice_shard' },
    ates:     { tint: 0xff6a2a, shot: 'fireball' },
    bomba:    { tint: 0x8a8a9c, shot: 'bomb',        spin: 360, arc: true },
    doktor:   { tint: 0xb070ff, shot: 'enemy_bullet' }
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
        this.look = STAGE_LOOK[this.scene.stageId] || STAGE_LOOK.doktor;
        this.stageTint = this.look.tint;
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
        // specialHits: özel silahların kaç vuruşta öldüreceği (MERMİ kendi hasarıyla vurur).
        if (this.cfg.specialHits && shot?.weapon && shot.weapon !== 'buster')
            dmg = Math.max(dmg, Math.ceil(this.cfg.hp / this.cfg.specialHits));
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

    /** Bölüme özgü şeyi oyuncuya at (STAGE_LOOK). Kavisli olanlar oyuncunun yerine düşer. */
    throwStage(speed = 190, ox = 12, oy = -6) {
        const L = this.look, sx = this.x + this.facing * ox, sy = this.y + oy;
        const pl = this.player;
        if (L.shot === 'bomb') {
            return this.scene.attacks.lobBomb(this, pl.x, { damage: 3, radius: 34, flight: 0.8, shards: 0 });
        }
        if (L.arc) {
            const t = 0.8, g = 700;
            const vx = Phaser.Math.Clamp((pl.x - sx) / t, -230, 230);
            const vy = Phaser.Math.Clamp((pl.y - sy) / t - g * t / 2, -420, 60);
            return spawnShot(this.scene, this.scene.enemyShots, sx, sy, L.shot, {
                owner: 'enemy', damage: 3, vx, vy, gravity: g, spin: (L.spin || 0) * this.facing
            });
        }
        const a = Math.atan2(pl.y - sy, pl.x - sx);
        return spawnShot(this.scene, this.scene.enemyShots, sx, sy, L.shot, {
            owner: 'enemy', damage: 3, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, spin: (L.spin || 0) * this.facing
        });
    }

    /** Düz giden bölüm mermisi (kavisli olanların yerine düz mermi). */
    straightShot(angle, speed, x = this.x, y = this.y) {
        const key = this.look.arc ? 'enemy_bullet' : this.look.shot;
        return spawnShot(this.scene, this.scene.enemyShots, x, y, key, {
            owner: 'enemy', damage: 2, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin: this.look.spin || 0
        });
    }

    /**
     * Kapalı → açılıyor → açık → kapanıyor döngüsü. this.open 0..1 (3D kapaklar bunu izler).
     * Açık evreye girildiği an onOpen() çağrılır. Döngü bitince false döner.
     */
    hatchCycle(time, C, start = 0) {
        const t = time - this.cycle0 + start;
        const a = C.closed, b = a + C.opening, c = b + C.open, d = c + C.closing;
        if (t < a) this.open = 0;
        else if (t < b) this.open = (t - a) / C.opening;
        else if (t < c) { this.open = 1; if (!this.opened) { this.opened = true; this.onOpen?.(time); } }
        else if (t < d) this.open = 1 - (t - c) / C.closing;
        else { this.open = 0; this.opened = false; return false; }
        return true;
    }
}

// ---------------------------------------------------------------------
class Walker extends Enemy {
    // Kaskını gözüne indirip saklanır (vurulamaz). Yaklaşınca açılır, 3'lü ateş eder,
    // oyuncuya doğru birkaç adım atar, sonra tekrar saklanır.
    // Taş bölümünde kaya baretli (ROADMAP 9): aynı davranış, ayrı model.
    constructor(s, x, y) { super(s, x, y, s.stageId === 'tas' ? 'enemy_walker_rock' : 'enemy_walker', { hp: B.walker.hp, contact: 3 }); }
    onSetup() { this.hide = 1; this.state = 'hidden'; this.until = 0; }
    get retracted() { return this.isShielded(); }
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
    constructor(s, x, y, key = 'enemy_flyer') { super(s, x, y, key, { hp: B.flyer.hp, contact: 3, gravity: false }); }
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
    get retracted() { return this.isShielded(); }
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
        this.hp = 14;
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

// ---------------------------------------------------------------------
//  YENİ DÜŞMANLAR (ROADMAP.md maddeleri)
// ---------------------------------------------------------------------

class Hatch extends Enemy {
    // ROADMAP 6: yerde duran kapaklı robot. Kapalıyken zırhlı; oyuncu yaklaşınca kapağını
    // açar, 8 yöne mermi saçar, açıkken vurulur, sonra kapanır.
    constructor(s, x, y) { super(s, x, y, 'enemy_hatch', { hp: B.hatch.hp, contact: 3 }); }
    onSetup() { this.open = 0; this.cycle0 = -1; this.body.setImmovable(true); }
    get retracted() { return this.isShielded(); }
    isShielded() { return this.open < 0.8; }
    onOpen() {
        for (let i = 0; i < 8; i++) this.straightShot(i * Math.PI / 4, B.hatch.shot, this.x, this.y - 4);
       
    }
    think(time) {
        this.body.setVelocityX(0);
        const near = Math.abs(this.player.x - this.x) < B.hatch.see && Math.abs(this.player.y - this.y) < 5 * TILE;
        if (this.cycle0 < 0) { if (!near) return; this.cycle0 = time - B.hatch.closed * 0.6; }
        if (!this.hatchCycle(time, B.hatch)) this.cycle0 = near ? time : -1;
    }
}

class Clam extends Enemy {
    // ROADMAP 16 (mode 'v'): yukarı aşağı uçar; açılıp oyuncuya atar, kapanıp saklanır.
    // ROADMAP 15 (mode 'h', v1.3.4): doğduğu yerin iki yanında sağa sola devriye uçar, hiç
    // durmaz. Oyuncu yakındayken kısa kapalı kalır, uzun süre açık kalır (o an vurulur),
    // açılınca 3'lü atar. Kapalıyken vurulmaz.
    constructor(s, x, y, mode) {
        super(s, x, y, 'enemy_clam', mode === 'v' ? { hp: B.clamV.hp, contact: 3, gravity: false }
            : { hp: B.clamH.hp, specialHits: B.clamH.specialHits, contact: 3, gravity: false });
        this.mode = mode;
    }
    onSetup() {
        this.open = 0; this.cycle0 = -1; this.baseY = this.y; this.born = this.scene.time.now;
        if (this.mode === 'h') { this.facePlayer(); this.baseX = this.x; }
    }
    isShielded() { return this.open < 0.8; }
    onOpen() {
        const a = Math.atan2(this.player.y - this.y, this.player.x - this.x);
        this.straightShot(a, this.mode === 'v' ? B.clamV.shot : B.clamH.shot);
        if (this.mode === 'h') { this.straightShot(a - 0.35, B.clamH.shot); this.straightShot(a + 0.35, B.clamH.shot); }
    }
    think(time) {
        const pl = this.player, dx = pl.x - this.x;
        if (this.mode === 'v') {
            const C = B.clamV;
            const ty = this.baseY + Math.sin((time - this.born) * Math.PI * 2 / C.period) * C.amp;
            this.body.setVelocity(0, (ty - this.y) * 6);
            this.facePlayer();
            const near = Math.abs(dx) < C.see;
            if (this.cycle0 < 0) { if (!near) return; this.cycle0 = time; }
            if (!this.hatchCycle(time, C)) this.cycle0 = near ? time : -1;
            return;
        }
        const C = B.clamH;
        const vy = (this.baseY + Math.sin(time / 300) * 6 - this.y) * 4;
        const off = this.x - this.baseX;
        if ((off > C.patrol && this.facing > 0) || (off < -C.patrol && this.facing < 0)
            || (this.body.blocked.right && this.facing > 0) || (this.body.blocked.left && this.facing < 0)) this.face(-this.facing);
        this.body.setVelocity(this.facing * C.speed, vy);
        const near = Math.abs(dx) < C.see && Math.abs(pl.y - this.y) < 6 * TILE;
        if (this.cycle0 < 0) { if (!near) return; this.cycle0 = time; }
        if (!this.hatchCycle(time, C)) this.cycle0 = near ? time : -1;
    }
}

class Shielder extends Enemy {
    // ROADMAP 8, 12, 13: kalkanlı adam. Kalkan önündeyken önden gelen mermi seker.
    // Saldırmak için kalkanı kaldırır (o an vurulur) ve bölüme özgü şeyi atar:
    // Kesici'de bıçak, Taş'ta kavisli kazma, Buz'da buz parçası, Ateş'te ateş topu...
    constructor(s, x, y) { super(s, x, y, 'enemy_shielder', { hp: B.shielder.hp, contact: 3 }); }
    onSetup() { this.open = 0; this.state = 'guard'; this.until = 0; }
    hurt(dmg, shot) {
        if (shot && this.open < 0.5 && !(this.cfg.weak && shot.weapon === this.cfg.weak)) {
            // v1.4.5: bıçak (KESİCİ) gidiş yönüne bakar: geri dönerken arkadan gelip kalkanlıya
            // değerse vurmuş sayılır, kalkana önden gelirse sayılmaz.
            const vx = shot.weapon === 'kesici' ? shot.body?.velocity.x ?? 0 : 0;
            const sx = shot.body?.center.x ?? shot.x;
            const front = Math.abs(vx) > 20 ? vx * this.facing < 0 : (sx - this.x) * this.facing > 0;
            if (front) { Sfx.play('deflect'); return 'deflect'; }
        }
        return super.hurt(dmg, shot);
    }
    think(time, delta) {
        const C = B.shielder, dt = delta / 1000;
        this.body.setVelocityX(0);
        const pl = this.player;
        const near = Math.abs(pl.x - this.x) < C.see && Math.abs(pl.y - this.y) < 5 * TILE;
        if (this.state === 'guard') {
            this.facePlayer();
            this.open = Math.max(0, this.open - dt * 6);
            if (near && time > this.until) {
                this.state = 'attack'; this.until = time + C.attack;
                this.throwAt = time + C.windup; this.throws = C.throws;
            }
            return;
        }
        this.open = Math.min(1, this.open + dt * 7);
        if (this.throws > 0 && time > this.throwAt) { this.throwStage(C.shot, 14, -10); this.throws--; this.throwAt = time + C.gap; }
        if (time > this.until) { this.state = 'guard'; this.until = time + C.guard; }
    }
}

class EyeBot extends Enemy {
    // ROADMAP 14: gözü açıkken sağa sola yürür ve vurulur; gözünü kapatınca durur, zırhlıdır.
    constructor(s, x, y) { super(s, x, y, 'enemy_eye', { hp: B.eye.hp, contact: 3 }); }
    onSetup() { this.open = 0; this.cycle0 = -1; }
    isShielded() { return this.open < 0.6; }
    onOpen() { this.facePlayer(); }
    think(time) {
        const C = B.eye;
        if (this.cycle0 < 0) this.cycle0 = time - C.closed * 0.5;
        if (!this.hatchCycle(time, C)) this.cycle0 = time;
        const walking = this.open >= 1;
        if (walking && this.onGround && this.blockedAhead()) this.face(-this.facing);
        this.body.setVelocityX(walking ? this.facing * C.walk : 0);
    }
}

class LavaJumper extends Enemy {
    // ROADMAP 4: lavın içinde saklanır, belli aralıkla yukarı fırlayıp geri düşer.
    // Silahlar işlemez; BUZ tek vuruşta söndürür (zayıflık zinciri: buz > ateş).
    constructor(s, x, y) { super(s, x, y, 'enemy_lava', { hp: 2, contact: 4, gravity: false, weak: 'buz' }); }
    onSetup() {
        // Doğduğu hücrenin altındaki lavın içine gir
        this.baseY = Math.floor(this.y / TILE) * TILE + TILE + B.lava.sink;
        this.y = this.baseY; this.vy = 0; this.state = 'hide'; this.until = this.scene.time.now + Math.random() * B.lava.wait;
    }
    get retracted() { return this.state === 'hide'; }
    isShielded() { return true; }
    get harmful() { return this.state === 'jump' && !this.frozen && this.active; }
    think(time, delta) {
        const C = B.lava, dt = delta / 1000;
        this.body.setVelocity(0, 0);
        if (this.state === 'hide') {
            this.setVisible(false);
            if (time > this.until) { this.state = 'jump'; this.vy = -C.jump; this.setVisible(true); }
            return;
        }
        this.vy += C.gravity * dt;
        this.y += this.vy * dt;
        this.setFlipY(this.vy > 0);
        if (this.y >= this.baseY && this.vy > 0) { this.y = this.baseY; this.state = 'hide'; this.until = time + C.wait; }
    }
}

class Popper extends Enemy {
    // ROADMAP 5: yerin içinde bekler; oyuncu yaklaşınca çıkar, iki kez nişanlı atar, geri girer.
    // Hücrenin üstü dolu, altı boşsa tavandan baş aşağı çıkar. Sadece dışarıdayken vurulur.
    constructor(s, x, y) { super(s, x, y, 'enemy_popper', { hp: B.popper.hp, contact: 3, gravity: false }); }
    onSetup() {
        const cx = this.x, cy = Math.floor(this.y / TILE) * TILE + 16, h = this.displayHeight;
        const s = this.scene;
        this.ceiling = s.isSolidAt(cx, cy - TILE) && !s.isSolidAt(cx, cy + TILE);
        this.y = this.ceiling ? cy - 16 + h / 2 : cy + 16 - h / 2;
        if (this.ceiling) this.setRotation(Math.PI);
        this.open = 0; this.cycle0 = -1;
    }
    get retracted() { return this.isShielded(); }
    isShielded() { return this.open < 0.8; }
    get harmful() { return this.open > 0.3 && !this.frozen && this.active; }
    onOpen(time) { this.shots = 2; this.nextShot = time + 150; }
    think(time) {
        this.body.setVelocity(0, 0);
        this.facePlayer();
        if (this.ceiling) this.setFlipX(!this.flipX);
        const C = B.popper;
        if (this.opened && this.shots > 0 && time > this.nextShot) {
            const a = Math.atan2(this.player.y - this.y, this.player.x - this.x);
            this.straightShot(a, C.shot, this.x, this.y + (this.ceiling ? 6 : -6));
            this.shots--; this.nextShot = time + 450;
        }
        const near = Math.abs(this.player.x - this.x) < C.see;
        if (this.cycle0 < 0) { if (!near) return; this.cycle0 = time - C.closed; }
        if (!this.hatchCycle(time, C)) this.cycle0 = near ? time : -1;
    }
}

class Crawler extends Enemy {
    // ROADMAP 3: yerde yavaş sürünür; oyuncu aynı zemine inip yakına gelince hızlanıp üstüne koşar.
    constructor(s, x, y) { super(s, x, y, 'enemy_crawler', { hp: B.crawler.hp, contact: 3 }); }
    onSetup() { this.rush = 0; }
    think(time, delta) {
        const C = B.crawler, pl = this.player;
        const sameRow = Math.abs(pl.body.bottom - this.body.bottom) < C.row && pl.body.blocked.down;
        const near = Math.abs(pl.x - this.x) < C.see;
        if (sameRow && near && this.onGround) { if (this.rush === 0) this.facePlayer(); this.rush = Math.min(1, this.rush + delta / 300); }
        else this.rush = Math.max(0, this.rush - delta / 600);
        if (this.onGround && this.blockedAhead()) { this.face(-this.facing); this.rush = 0; }
        this.body.setVelocityX(this.facing * (C.slow + (C.fast - C.slow) * this.rush));
    }
}

class Propeller extends Flyer {
    // ROADMAP 11: tepesinde dönen pervaneli uçan. Uçan (f) gibi süzülüp oyuncunun üstüne dalar.
    constructor(s, x, y) { super(s, x, y, 'enemy_propeller'); }
}

class Plane extends Enemy {
    // ROADMAP 2: oyuncuya doğru düz uçarak geçen uçak. Önüne bölüm mermisi atar,
    // oyuncunun üstünden geçerken bir bomba (Bomba bölümünde gerçek bomba) bırakır, sonra uçup gider.
    constructor(s, x, y) { super(s, x, y, 'enemy_plane', { hp: B.plane.hp, contact: 3, gravity: false }); }
    onSetup() { this.facePlayer(); this.baseY = this.y; this.next = this.scene.time.now + 500; this.dropped = false; }
    think(time) {
        const C = B.plane, pl = this.player;
        this.body.setVelocity(this.facing * C.speed, (this.baseY + Math.sin(time / 260) * 5 - this.y) * 4);
        const ahead = (pl.x - this.x) * this.facing > 0;
        if (ahead && time > this.next) {
            this.straightShot(this.facing > 0 ? 0 : Math.PI, C.shot, this.x + this.facing * 14, this.y);
            this.next = time + C.every;
        }
        if (!this.dropped && Math.abs(pl.x - this.x) < C.drop && pl.y > this.y) {
            this.dropped = true;
            if (this.look.shot === 'bomb') this.scene.attacks.lobBomb(this, pl.x, { damage: 3, radius: 34, flight: 0.6, shards: 0 });
            else spawnShot(this.scene, this.scene.enemyShots, this.x, this.y + 8, 'bomb', { owner: 'enemy', damage: 3, vx: this.facing * 40, vy: 40, gravity: 600 });
        }
    }
}

/** Ekrandan çıkınca yeniden doğmayan düşmanlar. */
export const NO_RESPAWN = new Set(['guard']);

export const ENEMY_TYPES = {
    walker: Walker, flyer: Flyer, turret: Turret, jumper: Jumper, guard: GateGuard, bomber: Bomber, saw: Saw,
    hatch: Hatch, clamV: class extends Clam { constructor(s, x, y) { super(s, x, y, 'v'); } },
    clamH: class extends Clam { constructor(s, x, y) { super(s, x, y, 'h'); } },
    shielder: Shielder, eye: EyeBot, lava: LavaJumper, popper: Popper, crawler: Crawler,
    propeller: Propeller, plane: Plane
};
