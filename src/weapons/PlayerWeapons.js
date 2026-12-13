// =====================================================================
//  OYUNCU SİLAHLARI — her silahın nasıl ateşlendiği burada.
//  Yeni silah: config/weapons.js'e ekle + burada FIRE[id] fonksiyonu yaz.
// =====================================================================
import { WEAPONS, WEAPON_ORDER, ENEMY_DAMAGE } from '../config/weapons.js';
import { PLAYER, TILE } from '../config/game.js';
import { GameState } from '../systems/GameState.js';
import { spawnShot } from '../entities/Projectile.js';
import { Sfx } from '../systems/Sfx.js';
import { Controls } from '../systems/Controls.js';
import { CHARGE, GRAB, ICE_PATH } from '../config/abilities.js';

export class PlayerWeapons {
    constructor(scene, player) {
        this.scene = scene;
        this.player = player;
        // Son seçilen form: ölünce, boss odasında ve sonraki bölümde aynı kalır.
        this.index = Math.max(0, this.list.indexOf(GameState.form));
        GameState.form = this.list[this.index] || 'buster';
        this.heldRock = null;     // TAŞ KALDIR: elde tutulan taş
        this.shieldOrbs = [];     // ATEŞ KALKANI: dönen ateş topları
        this.held = null;         // TUT-AT yeteneği: elde tutulan düşman
        this.thrown = [];         // fırlatılmış düşmanlar (taşıyıcı mermiyi izler)
        this.charge = 0;          // ŞARJLI VURUŞ: ateşin basılı tutulduğu süre (ms)
        this.charging = false;
        this.icePath = [];        // BUZ YOLU blokları (en eskisi önde)
    }

    get list() { return GameState.unlockedWeapons(); }
    get current() { return WEAPONS[this.list[this.index] || 'buster']; }
    get energy() { return GameState.energy[this.current.id]; }

    select(id) {
        const i = this.list.indexOf(id);
        if (i < 0) return;
        if (i !== this.index) {
            this.scene.fx.pop(this.player.x, this.player.y, WEAPONS[id].color);
        }
        this.dropHeld(false);
        this.index = i;
        GameState.form = id;
        this.player.updateTint();
        this.scene.hud?.refresh();
        Sfx.play('select');
    }

    cycle(dir) {
        const n = this.list.length;
        if (n <= 1) return;
        this.select(this.list[(this.index + dir + n) % n]);
    }

    useEnergy(cost) {
        const id = this.current.id;
        if (id === 'buster') return true;
        if (GameState.energy[id] < cost) { Sfx.play('error'); return false; }
        GameState.energy[id] -= cost;
        this.scene.hud?.refresh();
        return true;
    }

    count(weapon) {
        return this.scene.playerShots.getChildren().filter((s) => s.active && s.weapon === weapon && !s.fragment).length;
    }

    /** Ateş tuşuna basıldı. */
    fire() {
        const p = this.player;
        if (p.dead || p.locked) return;
        const fn = FIRE[this.current.id];
        if (!fn) return;
        const ok = fn.call(this, p);
        if (ok) {
            p.shootPoseUntil = this.scene.time.now + 260;
            this.scene.events.emit('player-shoot', this.current.id);
        }
    }

    /** Ateş tuşu: elde düşman varsa fırlat, yoksa silahı ateşle; şarj sayımı başlar. */
    shootPressed() {
        if (this.held) { this.throwHeld(); this.charging = false; return; }
        this.fire();
        this.charging = GameState.has('charge');
        this.charge = 0;
    }

    /** Her kare: eldekileri başın üstünde tut, şarjı say, fırlatılanları taşı. */
    update(delta = 16) {
        const p = this.player;
        if (this.heldRock && this.heldRock.active) {
            this.heldRock.setPosition(p.x, p.y - 28);
            if (p.dead) this.dropHeld();
        }
        if (this.held) {
            const e = this.held;
            if (!e.active || p.dead) this.dropHeld();
            else e.setPosition(p.x, p.body.top - e.displayHeight / 2 + 4);
        }
        this.thrown = this.thrown.filter((t) => {
            if (!t.carrier.active) { if (t.e.active) this.smash(t.e); return false; }
            t.e.setPosition(t.carrier.x, t.carrier.y);
            t.e.angle += t.spin * delta / 1000;
            return true;
        });
        this.shieldOrbs = this.shieldOrbs.filter((o) => o.active);
        this.updateCharge(delta);
    }

    updateCharge(delta) {
        const p = this.player;
        if (!this.charging) return;
        if (p.dead || !GameState.has('charge')) { this.charging = false; this.charge = 0; p.updateTint(); return; }
        if (Controls.down.shoot) {
            const before = this.charge;
            if (!p.locked) this.charge += delta;
            if (this.charge >= CHARGE.show) {
                const full = this.charge >= CHARGE.time;
                if (full && before < CHARGE.time) Sfx.play('bossFill');
                const blink = Math.floor(this.charge / (full ? 60 : 110)) % 2;
                if (blink) p.setTint(full ? 0xfff07a : 0x9ff3ff); else p.updateTint();
            }
            return;
        }
        const ready = this.charge >= CHARGE.time;
        this.charging = false;
        this.charge = 0;
        p.updateTint();
        if (ready && !p.locked) this.fireCharge();
    }

    /** ŞARJLI VURUŞ (ELEKTRİK kapısından): her formda çalışır, delip geçer. */
    fireCharge() {
        const p = this.player;
        this.shot('charge_shot', {
            weapon: 'buster', damage: CHARGE.enemy, bossDamage: CHARGE.boss, pierce: true, charged: true,
            vx: p.facing * CHARGE.speed, life: 1800, body: [20, 18]
        });
        this.scene.fx.pop(p.x + p.facing * 18, p.y - 2, 0xfff07a);
        p.shootPoseUntil = this.scene.time.now + 300;
        Sfx.play('special');
    }

    /** ÖZEL tuşu: TUT-AT (yakın düşmanı yakala) ya da BUZ YOLU. */
    special() {
        const p = this.player;
        if (p.dead || p.locked) return;
        if (this.held) { this.throwHeld(); return; }
        if (GameState.has('grab') && this.grab()) return;
        if (GameState.has('icepath') && this.buildIce()) return;
        Sfx.play('error');
    }

    /** Önümdeki en yakın düşmanı (boss hariç) tut. Değmeden, en çok bir karo arada olmalı. */
    grab() {
        const p = this.player, pb = p.body, reach = GRAB.reach * TILE;
        let best = null, bestD = Infinity;
        for (const e of this.scene.enemies.getChildren()) {
            if (!e.active || !e.visible || e.alpha < 0.3 || !e.body?.enable) continue;
            const b = e.body;
            const gapX = Math.max(0, b.left - pb.right, pb.left - b.right);
            const gapY = Math.max(0, b.top - pb.bottom, pb.top - b.bottom);
            if (gapX > reach || gapY > TILE * 0.6) continue;
            const ahead = (e.x - p.x) * p.facing >= -4;
            const d = Math.hypot(e.x - p.x, e.y - p.y) + (ahead ? 0 : TILE);
            if (d < bestD) { best = e; bestD = d; }
        }
        if (!best) return false;
        const e = best;
        this.scene.enemies.remove(e);
        e.body.enable = false;
        e.setVelocity?.(0, 0);
        e.angle = 0;
        this.held = e;
        p.reachUntil = this.scene.time.now + 220;
        p.holding = true;
        this.scene.fx.pop(e.x, e.y, 0xffe07a);
        Sfx.play('select');
        return true;
    }

    /** Eldeki düşmanı fırlat: şarjlı vuruş kadar vurur, değdiği yerde ölür. Dev olan 2 kat vurur. */
    throwHeld() {
        const e = this.held, p = this.player, scene = this.scene;
        if (!e || !e.active) { this.dropHeld(); return; }
        this.held = null;
        p.holding = false;
        const k = e.giant ? 2 : 1;
        const w = Math.max(14, e.displayWidth * 0.85), h = Math.max(14, e.displayHeight * 0.85);
        const carrier = spawnShot(scene, scene.playerShots, e.x, e.y, 'bullet', {
            owner: 'player', weapon: 'throw', damage: CHARGE.enemy * k, bossDamage: CHARGE.boss * k,
            vx: p.facing * GRAB.throwVx, vy: GRAB.throwVy, gravity: GRAB.gravity, life: 2600, body: [w, h],
            wall: (s) => s.destroy(), onHit: (s) => s.destroy()
        });
        carrier.setVisible(false);
        this.thrown.push({ e, carrier, spin: p.facing * 540 });
        p.shootPoseUntil = scene.time.now + 300;
        Sfx.play('special');
    }

    /** Fırlatılan düşman çarptı: patlar (düşmanın kendi ölümü, eşya düşürebilir). */
    smash(e) {
        e.body.enable = true;
        e.die();
        if (e.active) { this.scene.fx.explosion(e.x, e.y, 22); e.destroy(); }
    }

    /** BUZ YOLU: önüne (havadaysa ayağının altına) buz blok koyar. 11.'si gelince ilki erir. */
    buildIce() {
        const p = this.player, scene = this.scene;
        const col = (x) => Math.floor(x / TILE);
        const free = (cx, cy) => {
            if (cy < 0 || cx < 0 || cx >= scene.lv.cols || cy >= scene.lv.rows) return false;
            if (scene.tileIndexAt(cx * TILE + 16, cy * TILE + 16) !== -1) return false;
            if (scene.blockAt(cx * TILE + 16, cy * TILE + 16)) return false;
            const d = scene.door;
            if (d && cx === d.x) return false;
            const L = cx * TILE, R = L + TILE, T = cy * TILE, Bm = T + TILE, pb = p.body;
            return !(pb.right > L && pb.left < R && pb.bottom > T && pb.top < Bm);
        };
        let cx, cy;
        const feet = Math.floor((p.body.bottom + 2) / TILE);
        if (p.onGround) {
            cx = col(p.x + p.facing * TILE);
            cy = feet;                               // önündeki boşluğa köprü
            if (!free(cx, cy)) cy = feet - 1;        // yer doluysa önüne basamak
        } else {
            cx = col(p.x);
            cy = Math.ceil(p.body.bottom / TILE);    // havada: ayağının altına
        }
        if (!free(cx, cy)) return false;
        if (this.icePath.length >= ICE_PATH.max) {
            const old = this.icePath.shift();
            if (old.active) scene.breakBlock(old);
        }
        const b = scene.addBlock(cx, cy, 'icepath');
        this.icePath.push(b);
        scene.fx.pop(cx * TILE + 16, cy * TILE + 16, 0x9ff3ff);
        Sfx.play('freeze');
        return true;
    }

    /** Eldekileri bırak (ölüm, form değişimi). Düşman boss kapısından geçerken elde kalır. */
    dropHeld(enemyToo = true) {
        if (this.heldRock) { this.heldRock.destroy(); this.heldRock = null; this.player.liftRock = false; }
        if (enemyToo && this.held) {
            if (this.held.active) this.smash(this.held);
            this.held = null;
            this.player.holding = false;
        }
    }

    front(offset = 18) {
        const p = this.player;
        return { x: p.x + p.facing * offset, y: p.y - 2 };
    }

    /** Oyuncu mermisi. dx/dy: çıkış noktasından kayma; from: 'body' ise silahtan değil gövdeden çıkar. */
    shot(key, { dx = 0, dy = 0, from, ...opts }) {
        const f = from === 'body' ? { x: this.player.x, y: this.player.y } : this.front();
        return spawnShot(this.scene, this.scene.playerShots, f.x + dx, f.y + dy, key, { owner: 'player', ...opts });
    }
}

// ---------------------------------------------------------------------
//  Her silahın ateşleme fonksiyonu. "this" = PlayerWeapons
// ---------------------------------------------------------------------
const FIRE = {
    buster(p) {
        if (this.count('buster') >= PLAYER.maxShots) return false;
        this.shot('bullet', { weapon: 'buster', vx: p.facing * 380, life: 2000, body: [8, 8] });
        Sfx.play('shoot');
        return true;
    },

    // Bumerang bıçak: ileri gider, geri döner, düşmanları deler.
    kesici(p) {
        if (this.count('kesici') >= 1 || !this.useEnergy(WEAPONS.kesici.cost)) return false;
        const t0 = this.scene.time.now;
        this.shot('cutter', {
            weapon: 'kesici', pierce: true, wall: 'pass', life: 3000, spin: 900, offscreenKill: false,
            vx: p.facing * 360, vy: Controls.down.up ? -160 : 0,
            behavior: (s, time) => {
                if (time - t0 < 330) return;
                const dx = p.x - s.x, dy = p.y - s.y;
                const d = Math.hypot(dx, dy) || 1;
                s.body.setVelocity(dx / d * 400, dy / d * 400);
                if (d < 18 || p.dead) s.destroy();
            }
        });
        Sfx.play('special');
        return true;
    },

    // Taş: yakında taş varsa kaldır; elde taş varsa fırlat.
    tas(p) {
        const scene = this.scene;
        if (this.heldRock) {
            if (!this.useEnergy(WEAPONS.tas.cost)) return false;
            this.dropHeld();
            spawnShot(scene, scene.playerShots, p.x, p.y - 28, 'rock', {
                owner: 'player', weapon: 'tas', vx: p.facing * 300, vy: -160, gravity: 900, life: 3000,
                body: [26, 26], pierce: false,
                wall: (s) => { scene.attacks.shatterRock(s.x, s.y, 'player', 'tas'); s.destroy(); },
                onHit: (s) => { scene.attacks.shatterRock(s.x, s.y, 'player', 'tas'); s.destroy(); }
            });
            Sfx.play('special');
            return true;
        }
        // yakındaki taşı bul (yanında ya da ayağının altında)
        const rock = scene.blocks.getChildren().find((b) => b.kind === 'rock' && b.active &&
            Math.abs(b.x - p.x) < TILE * 1.2 && Math.abs(b.y - p.y) < TILE * 1.2);
        if (!rock) { Sfx.play('error'); return false; }
        rock.destroy();
        this.heldRock = scene.add.image(p.x, p.y - 28, 'rock').setDepth(11);
        this.heldRock.setDisplaySize(28, 28);
        this.heldRock.heldBy = p;     // 3D: taş sağ elin üstünde çizilir (View3D liftHand)
        p.liftRock = true;            // 3D: sağ kol dik yukarı
        Sfx.play('select');
        return false; // kaldırmak "atış" sayılmaz
    },

    // Şimşek: iki paralel ışın ileri, biri tam yukarı, biri tam aşağı (hepsi delici, sarı).
    elektrik(p) {
        if (this.count('elektrik') > 0 || !this.useEnergy(WEAPONS.elektrik.cost)) return false;
        const speed = 440, color = WEAPONS.elektrik.color;
        const bolts = [
            { dx: 0, dy: -7, vx: p.facing * speed, vy: 0, rot: 0, body: [22, 10] },
            { dx: 0, dy: 7, vx: p.facing * speed, vy: 0, rot: 0, body: [22, 10] },
            { dx: 0, dy: -20, vx: 0, vy: -speed, rot: -Math.PI / 2, body: [10, 22], from: 'body' },
            { dx: 0, dy: 14, vx: 0, vy: speed, rot: Math.PI / 2, body: [10, 22], from: 'body' }
        ];
        for (const b of bolts) {
            const s = this.shot('bolt', {
                weapon: 'elektrik', pierce: true, life: 1500, body: b.body,
                vx: b.vx, vy: b.vy, dx: b.dx, dy: b.dy, from: b.from
            });
            s.setRotation(b.vx < 0 ? Math.PI : b.rot).setFlipX(false).setTint(color);
        }
        Sfx.play('special');
        return true;
    },

    // Buz: tek mermi, vurduğunu dondurur.
    buz(p) {
        if (this.count('buz') >= 2 || !this.useEnergy(WEAPONS.buz.cost)) return false;
        this.shot('ice_shard', { weapon: 'buz', vx: p.facing * 400, life: 1800, body: [18, 10] });
        Sfx.play('special');
        return true;
    },

    // Ateş kalkanı: 4 ateş topu etrafında döner; tekrar basınca ileri fırlar.
    ates(p) {
        const scene = this.scene;
        if (this.shieldOrbs.length) {
            const dir = p.facing;
            const muzzle = this.front();
            for (const [i, o] of this.shieldOrbs.entries()) {
                o.behavior = null;
                o.shield = false;
                o.wall = 'destroy';
                o.body.reset(muzzle.x - dir * i * 10, muzzle.y);
                o.body.setVelocity(dir * 400, 0);
                o.born = scene.time.now;
                o.life = 1600;
                o.offscreenKill = true;
            }
            this.shieldOrbs = [];
            Sfx.play('special');
            return true;
        }
        if (!this.useEnergy(WEAPONS.ates.cost)) return false;
        const t0 = scene.time.now;
        for (let i = 0; i < 4; i++) {
            const orb = spawnShot(scene, scene.playerShots, p.x, p.y, 'fireball', {
                owner: 'player', weapon: 'ates', pierce: true, wall: 'pass', shield: true, life: 6000, offscreenKill: false,
                behavior: (s, time) => {
                    const a = (time - t0) / 1000 * Math.PI * 2 * 0.8 + i * Math.PI / 2;
                    s.body.reset(p.x + Math.cos(a) * 36, p.y + Math.sin(a) * 36);
                    if (p.dead) s.destroy();
                }
            });
            this.shieldOrbs.push(orb);
        }
        Sfx.play('special');
        return true;
    },

    // Bomba: kavisli atış, yerde fitil, alan hasarı, B blokları ve taşları kırar.
    bomba(p) {
        if (this.count('bomba') >= 1 || !this.useEnergy(WEAPONS.bomba.cost)) return false;
        this.scene.attacks.lobBomb(p, p.x + p.facing * 150, {
            owner: 'player', weapon: 'bomba', damage: ENEMY_DAMAGE.bomba, radius: 56, flight: 0.6, fuse: 450, breakBlocks: true
        });
        Sfx.play('special');
        return true;
    }
};

