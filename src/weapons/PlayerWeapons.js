// =====================================================================
//  OYUNCU SİLAHLARI — her silahın nasıl ateşlendiği burada.
//  Yeni silah: config/weapons.js'e ekle + burada FIRE[id] fonksiyonu yaz.
// =====================================================================
import { WEAPONS, WEAPON_ORDER, ENEMY_DAMAGE } from '../config/weapons.js';
import { PLAYER, TILE, PHYS } from '../config/game.js';
import { GameState } from '../systems/GameState.js';
import { spawnShot } from '../entities/Projectile.js';
import { Sfx } from '../systems/Sfx.js';
import { Controls } from '../systems/Controls.js';
import { CHARGE, GRAB, ICE_PATH, SPECIAL } from '../config/abilities.js';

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
        this.chargeReadyAt = 0;   // forma özel şarjlı vuruşun yeniden hazır olacağı an (SPECIAL.cooldown)
        this.breath = null;       // ATEŞ şarjı: alev kusma { until, next }
        this.ring = null;         // TAŞ şarjı: düşeceği yeri gösteren halka
        ringTexture(scene);
    }

    /** Bu formun kendine özel şarjlı vuruşu var mı (yoksa TEMEL REİS'in şarjlı mermisi). */
    get specialCharge() { return !!CHARGED[this.current.id]; }

    /** Şarjlı vuruş bekleme durumu: null = gösterme, 0..1 = dolum (1 hazır). */
    chargeCool() {
        if (!GameState.has('charge') || !this.specialCharge) return null;
        const left = this.chargeReadyAt - this.scene.time.now;
        return left <= 0 ? 1 : 1 - left / SPECIAL.cooldown;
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
        return this.scene.playerShots.getChildren().filter((s) => s.active && s.weapon === weapon && !s.fragment && !s.special).length;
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
        // forma özel şarj beklemedeyse sayılmaz (TEMEL REİS'in şarjı beklemesizdir)
        this.charging = GameState.has('charge') && (!this.specialCharge || this.scene.time.now >= this.chargeReadyAt);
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
        this.updateBreath();
    }

    updateCharge(delta) {
        const p = this.player;
        if (!this.charging) return;
        if (p.dead || !GameState.has('charge')) { this.charging = false; this.charge = 0; p.updateTint(); this.hideRing(); return; }
        if (Controls.down.shoot) {
            const before = this.charge;
            if (!p.locked) this.charge += delta;
            if (this.charge >= CHARGE.show) {
                const full = this.charge >= CHARGE.time;
                if (full && before < CHARGE.time) Sfx.play('bossFill');
                const blink = Math.floor(this.charge / (full ? 60 : 110)) % 2;
                if (blink) p.setTint(full ? 0xfff07a : 0x9ff3ff); else p.updateTint();
                if (this.current.id === 'tas') this.showRing(full);
            }
            return;
        }
        const ready = this.charge >= CHARGE.time;
        this.charging = false;
        this.charge = 0;
        p.updateTint();
        const spot = this.ring && this.ring.visible ? { x: this.ring.x, y: this.ring.y } : null;
        this.hideRing();
        if (ready && !p.locked) this.fireCharge(spot);
    }

    // ------------------------------------------------------------ TAŞ şarjı: halka
    /** Zıplayıp ineceği yer: önde en çok SPECIAL.tas.reach px, duvarda durur, altındaki zemin. */
    slamSpot() {
        const p = this.player, s = this.scene, dir = p.facing, C = SPECIAL.tas;
        const arcY = p.body.top - TILE * 1.5;
        let far = 0;
        for (let d = 8; d <= C.reach; d += 8) {
            const x = p.x + dir * d;
            if (s.isSolidAt(x + dir * 10, arcY) || s.isSolidAt(x + dir * 10, p.body.top + 4)) break;
            far = d;
        }
        const groundBelow = (x) => {
            for (let y = p.body.top + 2; y < p.body.bottom + TILE * 5; y += 4) {
                if (s.isSolidAt(x, y) || s.isFloorAt(x, y)) return Math.floor(y / TILE) * TILE;
            }
            return null;
        };
        for (let d = far; d >= 0; d -= 8) {
            const x = p.x + dir * d, y = groundBelow(x);
            if (y !== null) return { x, y };
        }
        return { x: p.x, y: p.body.bottom };
    }

    showRing(full) {
        const spot = this.slamSpot();
        if (!this.ring || !this.ring.active) this.ring = this.scene.add.image(spot.x, spot.y, 'slam_ring').setDepth(9);
        const r = this.ring.setVisible(true).setPosition(spot.x, spot.y - 2);
        const k = full ? 1 + 0.08 * Math.sin(this.scene.time.now / 70) : 0.75;
        r.setDisplaySize(SPECIAL.tas.radius * 1.5 * k, 14 * k).setAlpha(full ? 1 : 0.55);
        r.setTint(full ? 0xffd27a : 0xc8a070);
    }

    hideRing() { if (this.ring && this.ring.active) this.ring.setVisible(false); }

    /**
     * ŞARJLI VURUŞ (ELEKTRİK kapısından): her formda çalışır. TEMEL REİS'te delici mermi;
     * diğer formlarda forma özel vuruş (CHARGED), sonra SPECIAL.cooldown bekler.
     */
    fireCharge(spot) {
        const p = this.player;
        const own = CHARGED[this.current.id];
        if (own) {
            if (this.scene.time.now < this.chargeReadyAt) return;
            own.call(this, p, spot);
            this.chargeReadyAt = this.scene.time.now + SPECIAL.cooldown;
            this.scene.events.emit('player-shoot', this.current.id);
            return;
        }
        this.shot('charge_shot', {
            weapon: 'buster', damage: CHARGE.enemy, bossDamage: CHARGE.boss, pierce: true, charged: true,
            vx: p.facing * CHARGE.speed, life: 1800, body: [20, 18]
        });
        this.scene.fx.pop(p.x + p.facing * 18, p.y - 2, 0xfff07a);
        p.shootPoseUntil = this.scene.time.now + 300;
        Sfx.play('special');
    }

    /** ATEŞ şarjı: süre boyunca kol ileride, önüne alev dilleri saçar. */
    updateBreath() {
        const b = this.breath, p = this.player, s = this.scene;
        if (!b) return;
        const now = s.time.now, C = SPECIAL.ates;
        if (now > b.until || p.dead || p.locked || this.current.id !== 'ates') {
            this.breath = null;
            p.breathing = false;
            return;
        }
        p.breathing = true;                  // 3D: iki kol ileri
        p.shootPoseUntil = now + 90;
        if (now < b.next) return;
        b.next = now + C.every;
        const dir = p.facing;
        const f = this.shot('flame', {
            weapon: 'ates', special: true, charged: true, damage: C.enemy, bossDamage: C.boss, pierce: true,
            wall: 'destroy', life: C.life, dx: dir * 6, dy: -2, body: [16, 16],
            vx: dir * C.speed, vy: (Math.random() - 0.5) * 70,
            behavior: (shot, time) => {
                const k = Math.min(1, (time - shot.born) / C.life);
                shot.setDisplaySize(18 + 46 * k, 26 + 34 * k);
                shot.setAlpha(1 - k * k);
            }
        });
        f.setRotation(dir * Math.PI / 2);    // 3D alev dili yatar, ucu ileri bakar
        if (Math.floor(now / C.every) % 3 === 0) Sfx.play('special');
    }

    /** TAŞ şarjı indi: deprem vuruşu, sarsıntı, yanına alınabilir bir taş düşer. */
    slamLand() {
        const p = this.player, s = this.scene, C = SPECIAL.tas;
        if (p.dead || !p.active) return;
        const x = p.x, y = p.body.bottom;
        s.attacks.explode(x, y - 12, C.radius, {
            owner: 'player', weapon: 'tas', damage: C.enemy, bossDamage: C.boss, breakBlocks: false, color: 0xc89060
        });
        s.fx.shake(340, 0.015);
        for (const dx of [-C.radius * 0.6, -C.radius * 0.25, C.radius * 0.25, C.radius * 0.6]) s.fx.pop(x + dx, y - 4, 0x9a6b3c);
        this.dropRock(p.facing, y);
    }

    /** Yere (alınabilir) taş bloğu düşür: önce önüne, olmazsa arkasına. */
    dropRock(dir, groundY) {
        const p = this.player, s = this.scene;
        const cy = Math.floor((groundY - 1) / TILE);
        const pc = Math.floor(p.x / TILE);
        const onFloor = (cx) => s.isSolidAt(cx * TILE + 16, (cy + 1) * TILE + 4) || s.isFloorAt(cx * TILE + 16, (cy + 1) * TILE + 4);
        const cx = [pc + dir, pc + dir * 2, pc - dir, pc - dir * 2].find((c) => this.freeCell(c, cy) && onFloor(c));
        if (cx === undefined) return;
        const tx = cx * TILE + 16, ty = cy * TILE + 16;
        const img = s.add.image(tx, ty - 200, 'rock').setDepth(11).setDisplaySize(28, 28);
        s.tweens.add({
            targets: img, y: ty, duration: 300, ease: 'Quad.easeIn', onComplete: () => {
                img.destroy();
                if (!this.freeCell(cx, cy)) return;
                s.addBlock(cx, cy, 'rock');
                s.fx.pop(tx, ty + 12, 0x9a6b3c);
                Sfx.play('land');
            }
        });
    }

    /** Bu karo boş mu (karo, blok, kapı ve oyuncu yok). */
    freeCell(cx, cy) {
        const p = this.player, scene = this.scene;
        if (cy < 0 || cx < 0 || cx >= scene.lv.cols || cy >= scene.lv.rows) return false;
        if (scene.tileIndexAt(cx * TILE + 16, cy * TILE + 16) !== -1) return false;
        if (scene.blockAt(cx * TILE + 16, cy * TILE + 16)) return false;
        const d = scene.door;
        if (d && cx === d.x) return false;
        const L = cx * TILE, R = L + TILE, T = cy * TILE, Bm = T + TILE, pb = p.body;
        return !(pb.right > L && pb.left < R && pb.bottom > T && pb.top < Bm);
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

    /** BUZ YOLU: önüne (havadaysa ayağının altına) buz blok koyar. 11.'si gelince ilki erir. Mana (TEMEL REİS'te can) harcar. */
    buildIce() {
        const p = this.player, scene = this.scene;
        const col = (x) => Math.floor(x / TILE);
        const free = (cx, cy) => this.freeCell(cx, cy);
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
        // v1.4.5: her blok formun manasından ICE_PATH.mana yer; TEMEL REİS'te candan ICE_PATH.hp
        if (this.current.id === 'buster') {
            if (p.hp <= ICE_PATH.hp) { Sfx.play('error'); return true; }
            p.hp -= ICE_PATH.hp;
            p.setTint(0xff6060);
            scene.time.delayedCall(90, () => p.active && p.updateTint());
            scene.hud?.refresh();
        } else if (!this.useEnergy(ICE_PATH.mana)) return true;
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
        this.shot('cutter', {
            weapon: 'kesici', pierce: true, wall: 'pass', life: 3000, spin: 900, offscreenKill: false,
            vx: p.facing * 360, vy: Controls.down.up ? -160 : 0,
            behavior: boomerang(p, this.scene.time.now, 330, 400)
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
        // şarjlı vuruş varsa taşsız basış sessiz: basılı tutunca deprem zıplaması (CHARGED.tas)
        if (!rock) { if (!GameState.has('charge')) Sfx.play('error'); return false; }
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


/** Bumerang bıçak: `out` ms gider, sonra oyuncuya döner (dönerken `returning`: kalkanlıya arkadan vurur). */
function boomerang(p, t0, out, speed) {
    return (s, time) => {
        if (time - t0 < out) return;
        s.returning = true;
        const dx = p.x - s.x, dy = p.y - s.y;
        const d = Math.hypot(dx, dy) || 1;
        s.body.setVelocity(dx / d * speed, dy / d * speed);
        if (d < 18 || p.dead) s.destroy();
    };
}

/** TAŞ şarjı halkası dokusu (bir kez üretilir). */
function ringTexture(scene) {
    if (scene.textures.exists('slam_ring')) return;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.lineStyle(6, 0xffffff, 1).strokeEllipse(64, 16, 120, 26);
    g.lineStyle(2, 0xffffff, 0.6).strokeEllipse(64, 16, 84, 16);
    g.generateTexture('slam_ring', 128, 32);
    g.destroy();
}

/** ŞİMŞEK şarjı: gökten (ekranın üstünden) bir noktaya şimşek iner. */
function strike(scene, x, top, y) {
    const x0 = x + (Math.random() - 0.5) * 80, y0 = top - 24;
    const b = scene.add.image((x0 + x) / 2, (y0 + y) / 2, 'bolt').setDepth(21);
    b.boltLen = Math.hypot(x - x0, y - y0);           // 3D: View3D bu uzunlukta şimşek çizer
    b.boltAngle = Math.atan2(-(y - y0), x - x0);
    scene.fx.pop(x, y, 0xfff07a);
    scene.time.delayedCall(140, () => b.active && b.setVisible(false));
    scene.time.delayedCall(200, () => b.active && b.setVisible(true));
    scene.time.delayedCall(420, () => b.destroy());
}

// ---------------------------------------------------------------------
//  v1.4.5: forma özel ŞARJLI VURUŞLAR (config/abilities.js > SPECIAL). "this" = PlayerWeapons
//  Bırakınca bir kez çalışır, sonra SPECIAL.cooldown bekler. Burada olmayan form (TEMEL REİS)
//  eski delici şarj mermisini atar.
// ---------------------------------------------------------------------
const CHARGED = {
    // Saat yönlerinin hepsine bıçak: aynı mesafe gider, geri döner.
    kesici(p) {
        const C = SPECIAL.kesici, t0 = this.scene.time.now, out = C.range / C.speed * 1000;
        for (let i = 0; i < C.knives; i++) {
            const a = i * Math.PI * 2 / C.knives;
            this.shot('cutter', {
                from: 'body', weapon: 'kesici', special: true, charged: true, damage: C.enemy, bossDamage: C.boss,
                pierce: true, wall: 'pass', life: 4000, spin: 900, offscreenKill: false,
                vx: Math.cos(a) * C.speed, vy: Math.sin(a) * C.speed,
                behavior: boomerang(p, t0, out, C.speed * 1.05)
            });
        }
        this.scene.fx.pop(p.x, p.y, WEAPONS.kesici.color);
        Sfx.play('special');
    },

    // Halkanın gösterdiği yere zıplar, inince deprem gibi vurur, oraya taş düşer.
    tas(p, spot) {
        const C = SPECIAL.tas, g = PHYS.gravity;
        spot = spot || this.slamSpot();
        const dy = spot.y - p.body.bottom, disc = C.jump * C.jump + 2 * g * dy;
        const T = disc > 0 ? (-C.jump + Math.sqrt(disc)) / g : 0.6;
        const vx = Math.max(-420, Math.min(420, (spot.x - p.x) / Math.max(0.25, T)));
        p.startSlam(vx, C.jump, () => this.slamLand());
        this.scene.fx.pop(p.x, p.body.bottom, 0x9a6b3c);
        Sfx.play('jump');
    },

    // Ekrandaki her düşmana gökten şimşek: her birine bu formun bir vuruşu kadar.
    elektrik() {
        const s = this.scene, v = s.cameras.main.worldView;
        const inView = (o) => o.active && o.visible && o.x > v.left && o.x < v.right && o.y > v.top && o.y < v.bottom;
        for (const e of s.enemies.getChildren().filter(inView)) {
            strike(s, e.x, v.top, e.y);
            s.damageEnemy(e, { weapon: 'elektrik', x: e.x, y: e.y, charged: true });
        }
        if (s.boss && !s.boss.dead && inView(s.boss)) {
            strike(s, s.boss.x, v.top, s.boss.y);
            s.boss.takeHit({ weapon: 'elektrik', x: s.boss.x });
        }
        for (let i = 0; i < 4; i++) strike(s, v.left + v.width * (i + Math.random()) / 4, v.top, v.bottom - Math.random() * v.height * 0.35);
        s.fx.flash(140);
        s.fx.shake(260, 0.01);
        Sfx.play('special');
    },

    // Ekrandaki herkes (boss dahil) SPECIAL.buz.ms boyunca mavi buzla donar; hasar vermez.
    buz() {
        const s = this.scene, v = s.cameras.main.worldView, C = SPECIAL.buz;
        const inView = (o) => o.active && o.visible && o.x > v.left && o.x < v.right && o.y > v.top && o.y < v.bottom;
        const ice = (x, y) => {
            s.fx.pop(x, y, 0x90efff);
            for (let i = 0; i < C.shards; i++) {
                const a = i * Math.PI * 2 / C.shards + Math.random() * 0.5;
                const sh = s.add.image(x, y, 'ice_shard').setRotation(a).setDepth(20);
                s.tweens.add({ targets: sh, x: x + Math.cos(a) * 34, y: y + Math.sin(a) * 34, alpha: 0, duration: 420, onComplete: () => sh.destroy() });
            }
        };
        for (const e of s.enemies.getChildren().filter(inView)) { e.freeze?.(C.ms); ice(e.x, e.y); }
        const b = s.boss;
        if (b && !b.dead && inView(b)) {
            b.frozenUntil = b.now + C.ms;
            b.setTint(0x9fe6ff);
            b.frozenTint = true;
            ice(b.x, b.y);
        }
        s.cameras.main.flash(260, 150, 225, 255);
        s.fx.shake(160, 0.006);
        Sfx.play('freeze');
        Sfx.play('special');
    },

    // Kolunu ileri uzatıp alev kusar (SPECIAL.ates.ms boyunca).
    ates() {
        const now = this.scene.time.now;
        this.breath = { until: now + SPECIAL.ates.ms, next: now };
    },

    // Büyük bomba: patlayınca küçük bombalara ayrılır, onlar da patlar.
    bomba(p) {
        const C = SPECIAL.bomba;
        this.scene.attacks.lobBomb(p, p.x + p.facing * 170, {
            owner: 'player', weapon: 'bomba', damage: C.enemy, bossDamage: C.boss, radius: C.radius, flight: 0.7,
            fuse: 450, breakBlocks: true, charged: true, special: true, scale: C.scale,
            cluster: { n: C.mini, radius: C.miniRadius, damage: C.miniEnemy }
        });
        Sfx.play('special');
    }
};
