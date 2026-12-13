// ATEŞ KABASAKAL — yere düşünce alev bırakan ateş topları, yerde ilerleyen alev dalgası.
import { Boss } from './Boss.js';

export class AtesBoss extends Boss {
    groundFlame(x) {
        const y = this.arena.floorY - 15;
        this.shoot('flame', 0, 0, {
            x, y, damage: 4, life: 1600, wall: 'pass', pierce: true, body: [18, 26],
            behavior: (s, time) => s.setScale(1, 0.85 + Math.sin(time / 60) * 0.15)
        });
    }

    fireball() {
        this.face();
        const dx = this.player.x - this.x;
        this.shoot('fireball', Math.max(-300, Math.min(300, dx * 1.3)), -260, {
            damage: 4, gravity: 800, life: 3000, body: [14, 14],
            wall: (s) => { this.groundFlame(s.x); s.destroy(); }
        });
    }

    *pattern() {
        this.fireball();
        yield 820;
        this.fireball();
        yield 1050;
        // alev dalgası: yerde ilerleyen iki alev
        this.face();
        for (let i = 0; i < 2; i++) {
            this.shoot('flame', this.facing * 190, 0, { damage: 4, y: this.arena.floorY - 15, wall: 'pass', pierce: true, body: [18, 26], life: 3000 });
            yield 380;
        }
        yield 820;
        yield* this.reposition(100);
    }
}
