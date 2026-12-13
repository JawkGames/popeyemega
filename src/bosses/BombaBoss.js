// BOMBACI KABASAKAL — oyuncunun olduğu yere kavisli bombalar atar (blokları da kırar) ve iki turda bir yer değiştirir.
import { Boss } from './Boss.js';

export class BombaBoss extends Boss {
    *pattern() {
        for (let i = 0; i < 2; i++) {
            this.face();
            // oyuncunun gittiği yöne biraz önden at
            const lead = this.player.body.velocity.x * 0.2;
            this.scene.attacks.lobBomb(this, this.player.x + lead, { damage: 5, radius: 47, flight: 1.05 + i * 0.1, breakBlocks: true });
            yield 850;
        }
        yield 300;
        yield* this.reposition(110);
    }
}
