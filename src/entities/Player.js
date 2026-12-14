// =====================================================================
//  OYUNCU — yürüme, değişken zıplama, merdiven, buz, bant, hasar, ölüm.
// =====================================================================
import Phaser from 'phaser';
import { PLAYER, PHYS, TILE, CONVEYOR_SPEED } from '../config/game.js';
import { T } from '../levels/legend.js';
import { Controls } from '../systems/Controls.js';
import { Sfx } from '../systems/Sfx.js';
import { applyDisplay, setBodyWorldSize } from '../systems/Textures.js';
import { playPose } from '../systems/Anim.js';
import { GameState } from '../systems/GameState.js';
import { DASH, JET } from '../config/abilities.js';
import { WEAPONS } from '../config/weapons.js';

const COYOTE_MS = 90;       // kenardan düştükten hemen sonra hâlâ zıplayabilme süresi
const JUMP_BUFFER_MS = 110; // yere değmeden az önce basılan zıplamayı hatırla

export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'player');
        scene.add.existing(this);
        scene.physics.add.existing(this);
        applyDisplay(this, 'player');
        setBodyWorldSize(this, PLAYER.bodyW, PLAYER.bodyH);
        this.body.setMaxVelocityY(PHYS.maxFall);
        this.setCollideWorldBounds(true);
        this.setDepth(10);

        this.hp = PLAYER.maxHp;
        this.facing = 1;
        this.climbing = false;
        this.dead = false;
        this.locked = false;          // kapı geçişi / giriş animasyonu sırasında kontrol kapalı
        this.autoWalk = 0;            // kilitliyken otomatik yürüme yönü
        this.invulnUntil = 0;
        this.knockUntil = 0;
        this.frozenUntil = 0;
        this.moveVx = 0;
        this.moveInput = 0;           // basılı yön tuşu (-1, 0, 1)
        this.lastGroundTime = 0;
        this.jumpPressedAt = -9999;
        this.ridePlatform = null;
        this.wasOnGround = false;
        this.shootPoseUntil = 0;
        // Güç kapısı yetenekleri (config/abilities.js)
        this.airJumps = 0;            // ÇİFT ZIPLAMA hakkı
        this.fuel = JET.fuel;         // JETPACK yakıtı (sn)
        this.airDash = true;          // havada bir atılma hakkı
        this.dashUntil = 0;
        this.dashReadyAt = 0;         // v1.4.5: atılma DASH.cooldown ms bekler
        this.dashDir = 1;
        this.slam = null;             // TAŞ şarjı: deprem zıplaması { vx, at, land }
        this.jetGear = false;         // 3D: jetpack ayak roketleri (yetenek alınınca)
        this.jetOut = false;          // 3D: havada roketler dışarı çıkar, yerde içeri girer
        this.jetPower = 0;            // 3D: roket alevi gücü 0..1
        this.tapDir = 0;              // atılma: son yön basışı ve zamanı (çift basış)
        this.tapAt = -9999;
        this.trailAt = 0;
        this.holding = false;         // TUT-AT: elde düşman var (kollar yukarıda)
        this.reachUntil = 0;
    }

    preUpdate(time, delta) {
        super.preUpdate(time, delta);
        this.updatePose(time);
    }

    /** Görsel poz: dur / koş / zıpla / tırman / ateş (config/assets.js > player.poses). */
    updatePose(time) {
        if (this.dead || !this.body) return;
        let pose;
        if (this.climbing) pose = 'climb';
        else if (!this.onGround) pose = 'jump';
        // Yürüme adımı sadece yön tuşuna basılırken. Buzda tuş bırakılınca Temel Reis
        // adım atmadan kaymaya devam eder (ayaklar durur, gövde süzülür).
        else if (this.locked ? Math.abs(this.body.velocity.x) > 10 : this.moveInput !== 0 && Math.abs(this.moveVx) > 10) pose = 'run';
        else pose = time < this.shootPoseUntil ? 'shoot' : 'idle';
        playPose(this, 'player', pose);
    }

    get onGround() {
        return this.body.blocked.down || this.body.touching.down;
    }

    /** Tile tipi: (dünya x,y) → T.* ya da -1 */
    tileAt(x, y) { return this.scene.tileIndexAt(x, y); }

    update(time, delta) {
        if (this.dead) return;
        const dt = delta / 1000;
        const c = Controls;
        const body = this.body;

        // Çukura düştü
        if (this.y > this.scene.mapH + 40) { this.die(true); return; }

        // Öldürücü karo (diken / lav). Hasar sonrası dokunulmazken diken öldürmez (klasik kural).
        if (time > this.invulnUntil && this.touchingDeadlyTile()) { this.die(); return; }

        // Yanıp sönme (dokunulmazlık)
        this.setAlpha(time < this.invulnUntil ? (Math.floor(time / 60) % 2 ? 0.25 : 1) : 1);

        // Platformla taşınma
        if (this.ridePlatform && this.ridePlatform.body) {
            const p = this.ridePlatform.body;
            this.x += p.deltaX();
            if (p.deltaY() > 0) this.y += p.deltaY();
        }
        this.ridePlatform = null;

        const ground = this.onGround;
        if (ground) {
            this.airJumps = GameState.has('double') ? 1 : 0;
            this.fuel = JET.fuel;
            this.airDash = true;
            this.lastGroundTime = time;
            if (!this.wasOnGround && body.velocity.y >= 0) Sfx.play('land');
        }
        this.wasOnGround = ground;
        this.jetGear = GameState.has('jetpack');
        this.jetOut = !ground && !this.climbing;
        this.jetPower = this.jetOut ? 0.35 : 0;

        // Donmuş / sersemlemiş
        if (time < this.frozenUntil) {
            body.setVelocityX(0);
            this.moveVx = 0;
            return;
        }
        // Geri itilme
        if (time < this.knockUntil) {
            body.setVelocityX(-this.facing * PLAYER.knockback);
            return;
        }

        // Kilitli (kapı geçişi vs.)
        if (this.locked) {
            if (this.climbing) this.stopClimb();
            body.setVelocityX(this.autoWalk * PLAYER.speed * 0.6);
            if (this.autoWalk) this.setFacing(this.autoWalk);
            return;
        }

        if (c.pressed.jump) this.jumpPressedAt = time;

        // ---------------- TAŞ şarjı: halkanın gösterdiği yere zıpla, inince deprem ----------------
        if (this.slam) {
            const sl = this.slam;
            if ((ground && time > sl.at + 150) || time > sl.at + 2500) {
                this.slam = null;
                sl.land();
            } else {
                this.moveInput = 0;
                this.moveVx = 0;
                const blocked = (sl.vx > 0 && body.blocked.right) || (sl.vx < 0 && body.blocked.left);
                body.setVelocityX(blocked ? 0 : sl.vx);
                if (body.blocked.up && body.velocity.y < 0) body.setVelocityY(0);
                return;
            }
        }

        // ---------------- MERDİVEN ----------------
        if (!this.climbing) {
            const center = this.tileAt(body.center.x, body.center.y);
            const below = this.tileAt(body.center.x, body.bottom + 4);
            if (c.down.up && center === T.LADDER) {
                this.startClimb();
            } else if (c.down.down && ground && below === T.LADDER && center !== T.LADDER) {
                this.startClimb(true);
            }
        }

        if (this.climbing) {
            this.updateClimb(time);
            return;
        }

        // ---------------- ATILMA (KESİCİ kapısı): ATIL tuşu ya da aynı yöne iki kez seri bas ----------------
        const canDash = () => GameState.has('dash') && time >= this.dashUntil && time >= this.dashReadyAt && (ground || this.airDash);
        const startDash = (dir) => {
            this.dashUntil = time + DASH.ms;
            this.dashReadyAt = time + DASH.cooldown;
            this.dashDir = dir;
            this.setFacing(dir);
            if (!ground) this.airDash = false;
            Sfx.play('jump');
        };
        const tap = c.pressed.right ? 1 : c.pressed.left ? -1 : 0;
        if (tap) {
            const double = tap === this.tapDir && time - this.tapAt <= DASH.doubleTap;
            this.tapDir = tap;
            this.tapAt = double ? -9999 : time;          // üçüncü basış yeni bir çift başlatır
            if (double && canDash()) startDash(tap);
        }
        if (c.pressed.dash && canDash()) {
            // basılı yön varsa o yöne, yoksa baktığı yöne
            startDash(c.down.right ? 1 : c.down.left ? -1 : this.facing);
        }
        if (time < this.dashUntil) {
            const dir = this.dashDir;
            if ((dir > 0 && body.blocked.right) || (dir < 0 && body.blocked.left)) this.dashUntil = 0;
            else {
                this.moveInput = 0;
                this.moveVx = dir * PLAYER.speed;
                body.setVelocityX(dir * DASH.speed);
                if (!ground) body.setVelocityY(-PHYS.gravity * dt);  // havada dümdüz gider
                this.trail(time, 40);
                if (body.blocked.up && body.velocity.y < 0) body.setVelocityY(0);
                return;
            }
        }

        // ---------------- YATAY HAREKET ----------------
        const input = (c.down.right ? 1 : 0) - (c.down.left ? 1 : 0);
        this.moveInput = input;
        if (input !== 0) this.setFacing(input);
        const target = input * PLAYER.speed;

        const surface = ground ? this.tileAt(this.x, body.bottom + 2) : -1;
        if (surface === T.ICE) {
            const rate = input !== 0 ? PLAYER.iceAccel : PLAYER.iceDecel;
            this.moveVx = approach(this.moveVx, target, rate * dt);
        } else {
            this.moveVx = target;
        }
        let extra = 0;
        if (surface === T.CONV_L) extra = -CONVEYOR_SPEED;
        if (surface === T.CONV_R) extra = CONVEYOR_SPEED;
        body.setVelocityX(this.moveVx + extra);
        // duvara çarpınca buz momentumunu sıfırla
        if ((body.blocked.left && this.moveVx < 0) || (body.blocked.right && this.moveVx > 0)) this.moveVx = 0;

        // ---------------- ZIPLAMA ----------------
        const canJump = time - this.lastGroundTime < COYOTE_MS;
        if (time - this.jumpPressedAt < JUMP_BUFFER_MS && canJump && body.velocity.y >= -10) {
            body.setVelocityY(PLAYER.jump);
            this.jumpPressedAt = -9999;
            this.lastGroundTime = -9999;
        } else if (c.pressed.jump && !canJump && this.airJumps > 0) {
            // ÇİFT ZIPLAMA (BOMBA kapısı)
            this.airJumps--;
            body.setVelocityY(PLAYER.jump * 0.9);
            this.jumpPressedAt = -9999;
            this.scene.fx.pop(this.x, body.bottom, 0xd8e4ff);
            Sfx.play('jump');
        } else if (c.down.jump && !ground && GameState.has('jetpack') && body.velocity.y > -60) {
            // JETPACK (ATEŞ kapısı): yakıt bitene kadar hafif yükselir, sonra yavaş süzülür.
            const g = PHYS.gravity * dt;
            if (this.fuel > 0) {
                this.fuel = Math.max(0, this.fuel - dt);
                body.setVelocityY(approach(body.velocity.y, JET.lift, JET.accel * dt) - g);
                this.trail(time, 70, 0xff8a24);
                this.jetPower = 1;
            } else if (body.velocity.y > JET.glide) {
                body.setVelocityY(JET.glide - g);
                this.trail(time, 140, 0xffc060);
                this.jetPower = 0.6;
            }
        }
        // değişken yükseklik: tuş bırakılınca kes
        if (!c.down.jump && body.velocity.y < PLAYER.jumpCut) body.setVelocityY(PLAYER.jumpCut);

        // tavana çarpınca hemen düş
        if (body.blocked.up && body.velocity.y < 0) body.setVelocityY(0);
    }

    /** TAŞ şarjı: (vx, vy) ile zıpla; yere inince land() çağrılır. */
    startSlam(vx, vy, land) {
        if (this.climbing) this.stopClimb();
        this.dashUntil = 0;
        this.slam = { vx, at: this.scene.time.now, land };
        this.body.setVelocity(vx, vy);
        if (vx) this.setFacing(Math.sign(vx));
    }

    /** Atılma / jetpack izi: aralıklı küçük parlamalar. */
    trail(time, every, color) {
        if (time < this.trailAt) return;
        this.trailAt = time + every;
        const c = color ?? WEAPONS[GameState.form]?.color ?? 0x9ff3ff;
        this.scene.fx.pop(this.x - this.facing * 8, color ? this.body.bottom : this.y, c);
    }

    setFacing(dir) {
        this.facing = dir;
        this.setFlipX(dir < 0);
    }

    startClimb(fromTop = false) {
        const col = Math.floor(this.body.center.x / TILE);
        // Önceki zemin temasını temizle ve inişte ayakları ilk basamağın içine al.
        this.body.reset(col * TILE + TILE / 2, this.body.center.y + (fromTop ? 2 : 0));
        this.climbing = true;
        this.body.setAllowGravity(false);
        this.moveVx = 0;
        this.moveInput = 0;           // basılı yön tuşu (-1, 0, 1)
    }

    stopClimb() {
        this.climbing = false;
        this.body.setAllowGravity(true);
    }

    updateClimb(time) {
        const c = Controls;
        const body = this.body;
        body.setVelocityX(0);
        const input = (c.down.right ? 1 : 0) - (c.down.left ? 1 : 0);
        this.moveInput = input;
        if (input !== 0) this.setFacing(input);

        // ateş ederken merdivende durur
        const shooting = time < this.shootPoseUntil;
        const v = shooting ? 0 : ((c.down.down ? 1 : 0) - (c.down.up ? 1 : 0)) * PLAYER.climbSpeed;
        body.setVelocityY(v);

        if (c.pressed.jump) { this.stopClimb(); return; }

        const feet = this.tileAt(this.x, body.bottom - 1);
        const center = this.tileAt(this.x, this.y);
        // tepeye çıktı: ayaklar artık merdiven karosunda değil → tepenin üstüne otur
        if (v < 0 && feet !== T.LADDER) {
            const row = Math.floor((body.bottom - 1) / TILE);
            this.stopClimb();
            this.y -= body.bottom - (row + 1) * TILE;
            body.setVelocityY(0);
            return;
        }
        // aşağıda yere değdi
        if (v > 0 && body.blocked.down) { this.stopClimb(); return; }
        // merdiven bitti (havada)
        if (center !== T.LADDER && feet !== T.LADDER) this.stopClimb();
    }

    touchingDeadlyTile() {
        const b = this.body;
        const pts = [
            [b.left + 4, b.top + 4], [b.right - 4, b.top + 4],
            [b.left + 4, b.bottom - 3], [b.right - 4, b.bottom - 3], [b.center.x, b.center.y]
        ];
        for (const [x, y] of pts) {
            const t = this.tileAt(x, y);
            if (t === T.SPIKE || t === T.LAVA) return true;
        }
        return false;
    }

    /** Hasar al. fromX: saldırının geldiği yön (geri itilme için). */
    hurt(amount, fromX = null, opts = {}) {
        const time = this.scene.time.now;
        if (this.dead || amount <= 0) return false;
        if (time < this.dashUntil + DASH.safe) return false;   // v1.3.6: atılırken vurulmaz
        // v1.4.7: taramalı mermi (chip) dokunulmazlığa bakmaz, her mermi 1 can götürür, geri itmez.
        if (opts.chip) {
            if (time < (this.chipUntil || 0)) return false;
            this.chipUntil = time + 60;
            this.hp = Math.max(0, this.hp - amount);
            this.scene.hud?.refresh();
            if (this.hp <= 0) { this.die(); return true; }
            Sfx.play('chip');
            this.setTint(0xff7070);
            this.scene.time.delayedCall(70, () => this.scene && this.updateTint());
            return true;
        }
        if (time < this.invulnUntil) return false;
        this.hp = Math.max(0, this.hp - amount);
        this.scene.hud?.refresh();
        if (this.hp <= 0) { this.die(); return true; }
        Sfx.play('hurt');
        this.invulnUntil = time + PLAYER.iframes;
        if (this.climbing) this.stopClimb();
        if (fromX !== null) this.setFacing(fromX > this.x ? 1 : -1);
        this.knockUntil = time + PLAYER.knockbackTime;
        this.body.setVelocityY(Math.min(this.body.velocity.y, -120));
        if (opts.freeze) {
            this.frozenUntil = time + PLAYER.freezeTime;
            this.setTint(0x9fe6ff);
            this.scene.time.delayedCall(PLAYER.freezeTime, () => this.scene && this.updateTint());
        }
        return true;
    }

    /** Hasarsız sersemletme (ör. Koca Kabasakal yere vurunca). */
    stun(ms) {
        if (this.dead || !this.onGround) return;
        this.frozenUntil = this.scene.time.now + ms;
        this.body.setVelocityX(0);
    }

    heal(n) { this.hp = Math.min(PLAYER.maxHp, this.hp + n); this.scene.hud?.refresh(); }

    // Zırhı View3D seçer. Renk kaplaması geçici donma efekti için ayrıldı.
    updateTint() {
        if (this.scene.time.now >= this.frozenUntil) this.clearTint();
    }

    die(fell = false) {
        this.slam = null;
        if (this.dead) return;
        this.dead = true;
        this.hp = 0;
        this.scene.hud?.refresh();
        this.body.setVelocity(0, 0);
        this.body.enable = false;
        this.setVisible(false);
        Sfx.play('death');
        if (!fell) this.scene.fx.deathBurst(this.x, this.y, 0xffffff);
        this.scene.onPlayerDeath();
    }
}

function approach(v, target, step) {
    if (v < target) return Math.min(target, v + step);
    if (v > target) return Math.max(target, v - step);
    return v;
}
