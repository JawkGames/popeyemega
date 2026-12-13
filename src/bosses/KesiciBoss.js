// KESİCİ KABASAKAL — bıçak geri dönene kadar bekler, üç turda bir yer değiştirir.
import Phaser from 'phaser';
import { Boss } from './Boss.js';

export class KesiciBoss extends Boss {
    throwCutter() {
        if (this.cutter && this.cutter.active) return;
        this.face();
        const tx = this.player.x, ty = this.player.y;
        const t0 = this.now;
        const a = this.aim(270);
        const dist = Phaser.Math.Clamp(Phaser.Math.Distance.Between(this.x, this.y, tx, ty), 120, 340);
        const outTime = dist / 270 * 1000;
        this.cutter = this.shoot('cutter', a.vx, a.vy, {
            damage: 4, wall: 'pass', spin: -900, life: 5000, offscreenKill: false, y: this.y - 10,
            behavior: (s, time) => {
                if (time - t0 < outTime) return;
                if (!this.active || this.dead) { s.destroy(); return; }
                const dx = this.x - s.x, dy = this.y - s.y, d = Math.hypot(dx, dy) || 1;
                s.body.setVelocity(dx / d * 300, dy / d * 300);
                if (d < 20) s.destroy();
            }
        });
    }

    *pattern() {
        this.throwCutter();
        yield () => !this.cutter?.active;
        yield 450;
        yield* this.reposition(90);
    }
}
