// ELEKTRİK KABASAKAL — üç yöne şimşek, nişanlı atış, yerden kıvılcım.
import { Boss } from './Boss.js';

export class ElektrikBoss extends Boss {
    bolts(angles, speed = 245) {
        this.face();
        const base = this.facing > 0 ? 0 : Math.PI;
        for (const a0 of angles) {
            const a = base + a0 * this.facing;
            const s = this.shoot('bolt', Math.cos(a) * speed, Math.sin(a) * speed, { damage: 4, body: [22, 10], life: 2500 });
            s.setRotation(a).setFlipX(false);
        }
    }

    spark() {
        this.face();
        const floorY = this.arena.floorY - 8;
        this.shoot('spark', this.facing * 185, 0, {
            damage: 4, y: floorY, life: 3000, body: [10, 10],
            behavior: (s, time) => { s.setScale(1.5 + Math.sin(time / 30) * 0.6); }
        });
    }

    *pattern() {
        this.bolts([-0.32, 0, 0.32]);
        yield 1250;
        this.spark();
        yield 1050;
        this.face();
        const a = this.aim(250);
        const s = this.shoot('bolt', a.vx, a.vy, { damage: 4, body: [22, 10], life: 2500 });
        s.setRotation(a.angle).setFlipX(false);
        yield 650;
        yield* this.reposition(110);
    }
}
