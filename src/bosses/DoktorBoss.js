// DOKTOR — iki aşama.
//  1) DOKTOR MAKİNESİ: dev makine, güdümlü füze + zıplayan toplar ve seyrek sıçramalar.
//  2) DOKTOR (kapsül): uçar, ışınlanır, 8 yöne patlama ve nişanlı atış.
import Phaser from 'phaser';
import { Boss } from './Boss.js';
import { Sfx } from '../systems/Sfx.js';

export class DoktorMachine extends Boss {
    missile() {
        const t0 = this.now;
        this.shoot('missile', this.facing * 160, -160, {
            damage: 5, life: 3100, y: this.y - 30, body: [16, 10],
            behavior: (s, time) => {
                if (time - t0 < 350 || time - t0 > 1650) return;
                const p = this.player;
                const cur = Math.atan2(s.body.velocity.y, s.body.velocity.x);
                const want = Math.atan2(p.y - s.y, p.x - s.x);
                const a = Phaser.Math.Angle.RotateTo(cur, want, 0.035);
                s.body.setVelocity(Math.cos(a) * 155, Math.sin(a) * 155);
                s.setRotation(a).setFlipX(false);
            }
        });
    }

    *pattern() {
        this.face();
        this.body.setVelocityX(Math.abs(this.player.x - this.x) > 260 ? this.facing * 35 : 0);
        yield 900;
        this.stop();
        this.missile();
        yield 700;
        yield 900;
        this.face();
        for (let i = 0; i < 2; i++) {
            this.shoot('enemy_bullet', this.facing * (120 + i * 60), -320, {
                damage: 4, gravity: 900, bounce: 0.75, wall: 'bounce', life: 3200, y: this.y - 20
            }).setScale(1.8);
            yield 450;
        }
        yield 700;
        yield* this.reposition(70);
    }
}

export class DoktorCapsule extends Boss {
    constructor(scene, x, y, cfg) {
        super(scene, x, y, { ...cfg, gravity: false });
        this.setCollideWorldBounds(true);
    }

    // v1.4.7: canı yarıya inince ölmez, uçup kaçar (gizli bölümde dev robotuyla geri gelir).
    onHurt() {
        if (this.fled || this.hp > this.maxHp / 2) return;
        this.fled = true;
        this.dead = true;          // defeat() bir daha çalışmaz
        this.fighting = false;
        this.script = null;
        this.hidden = false;
        this.body.setVelocity(0, 0);
        this.body.enable = false;
        this.setAlpha(1);
        this.scene.enemyShots.clear(true, true);
        this.face(this.player.x < this.x ? 1 : -1);   // oyuncudan uzağa bak
        Sfx.play('servo');
        const s = this.scene;
        s.tweens.add({ targets: this, y: this.y + 18, duration: 260, yoyo: true, ease: 'Sine.easeInOut' });
        s.tweens.add({
            targets: this, delay: 520, duration: 1300, ease: 'Cubic.easeIn',
            x: this.x + this.facing * 260, y: this.arena.y - 260,
            onComplete: () => { this.setVisible(false); s.onBossDefeated(this); }
        });
    }

    *teleport() {
        this.hidden = true;
        this.scene.tweens.add({ targets: this, alpha: 0, duration: 250 });
        yield 400;
        const x = this.randomArenaX(70);
        const y = Phaser.Math.Between(this.arena.y + 70, this.arena.floorY - 120);
        this.body.reset(x, y);
        this.scene.tweens.add({ targets: this, alpha: 1, duration: 250 });
        yield 300;
        this.hidden = false;
        this.setAlpha(1);
    }

    *pattern() {
        yield* this.teleport();
        this.face();
        yield 300;
        for (let i = 0; i < 8; i++) {
            const a = (Math.PI * 2 * i) / 8;
            this.shoot('enemy_bullet', Math.cos(a) * 155, Math.sin(a) * 155, { damage: 5, x: this.x, y: this.y });
        }
        yield 650;
        for (let i = 0; i < 2; i++) {
            this.face();
            const v = this.aim(205);
            this.shoot('enemy_bullet', v.vx, v.vy, { damage: 4, x: this.x, y: this.y }).setScale(1.4);
            yield 500;
        }
        // oyuncuya doğru süzül
        const t0 = this.now;
        yield () => {
            const dx = this.player.x - this.x, dy = (this.player.y - 70) - this.y;
            const d = Math.hypot(dx, dy) || 1;
            this.body.setVelocity(dx / d * 110, dy / d * 110);
            this.face();
            return this.now - t0 > 650;
        };
        this.body.setVelocity(0, 0);
        yield 450;
    }
}

// v1.4.7: GİZLİ BÖLÜM BOSSU — DOKTOR ROBOTU (içine binilen dev robot).
//  Canı uçan robotla aynı. Yürür (ağır adım sesi), taramalılarla bir noktaya seri atar
//  (her mermi 1 can), güdümlü roket fırlatır, oyuncuya doğru zıplayıp yeri sarsar.
export class DoktorMech extends Boss {
    constructor(scene, x, y, cfg) {
        super(scene, x, y, cfg);
        this.stepAt = 0;
    }

    tick(time) {
        // yürürken ağır robot adımları
        if (this.onGround && Math.abs(this.body.velocity.x) > 10 && time > this.stepAt) {
            this.stepAt = time + 420;
            Sfx.play('robotStep');
            this.scene.fx.shake(80, 0.003);
        }
    }

    rocket(spread = 0) {
        const t0 = this.now;
        this.shoot('missile', this.facing * 150, -190 + spread, {
            damage: 4, life: 3300, y: this.y - 48, x: this.x - this.facing * 20, body: [16, 10],
            behavior: (s, time) => {
                if (time - t0 < 380 || time - t0 > 1800) return;
                const p = this.player;
                const cur = Math.atan2(s.body.velocity.y, s.body.velocity.x);
                const want = Math.atan2(p.y - s.y, p.x - s.x);
                const a = Phaser.Math.Angle.RotateTo(cur, want, 0.034);
                s.body.setVelocity(Math.cos(a) * 165, Math.sin(a) * 165);
                s.setRotation(a).setFlipX(false);
            }
        });
        Sfx.play('rocket');
    }

    /** Taramalı: başlarken oyuncunun yerine kilitlenir, hep oraya seri atar (etrafa saçmaz). */
    *burst() {
        this.stop();
        this.face();
        const tx = this.player.x, ty = this.player.y;
        const mark = this.scene.add.image(tx, ty, 'spark').setTint(0xff3030).setScale(2.6).setDepth(30);
        this.scene.tweens.add({ targets: mark, scale: 1.6, alpha: 0.5, duration: 260, yoyo: true, repeat: -1 });
        Sfx.play('spinUp');
        this.attackPoseUntil = this.now + 1500;
        yield 520;
        for (let i = 0; i < 9; i++) {
            const gx = this.x + this.facing * 30, gy = this.y - 40 + (i % 2 ? -8 : 8);
            const a = Math.atan2(ty - gy, tx - gx) + Phaser.Math.FloatBetween(-0.025, 0.025);
            this.shoot('enemy_bullet', Math.cos(a) * 360, Math.sin(a) * 360, { damage: 1, chip: true, x: gx, y: gy, life: 1600 }).setScale(0.7);
            Sfx.play('gatling');
            yield 85;
        }
        mark.destroy();
        yield 450;
    }

    *leap() {
        this.stop();
        this.face();
        this.attackPoseUntil = this.now + 380;
        Sfx.play('servo');
        yield 380;
        this.jumpTo(this.player.x - this.facing * 30, 150);
        yield this.untilGround();
        this.stop();
        Sfx.play('robotLand');
        this.scene.fx.shake(320, 0.014);
        this.scene.fx.pop(this.x - 30, this.y + this.displayHeight * 0.45, 0xc9b8ff);
        this.scene.fx.pop(this.x + 30, this.y + this.displayHeight * 0.45, 0xc9b8ff);
        yield 520;
    }

    *pattern() {
        // oyuncuya doğru yürü
        const t0 = this.now;
        yield () => {
            this.face();
            const far = Math.abs(this.player.x - this.x) > 190;
            this.body.setVelocityX(far ? this.facing * 75 : 0);
            return this.now - t0 > 1200 || !far;
        };
        this.stop();
        yield 250;
        yield* this.burst();
        this.face();
        this.rocket(0);
        yield 420;
        this.rocket(70);
        yield 800;
        yield* this.leap();
        yield* this.burst();
        yield 300;
    }
}
