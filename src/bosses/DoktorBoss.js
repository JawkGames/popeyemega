// DOKTOR — iki aşama.
//  1) DOKTOR MAKİNESİ: dev makine, güdümlü füze + zıplayan toplar ve seyrek sıçramalar.
//  2) DOKTOR (kapsül): uçar, ışınlanır, 8 yöne patlama ve nişanlı atış.
import Phaser from 'phaser';
import { Boss } from './Boss.js';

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
