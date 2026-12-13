// BUZ KABASAKAL — üç yükseklikte buz parçası dalgası (değen donar), buzda kayarak saldırı.
import Phaser from 'phaser';
import { Boss } from './Boss.js';

export class BuzBoss extends Boss {
    *pattern() {
        this.face();
        for (const h of Phaser.Utils.Array.Shuffle([-36, -8, 12]).slice(0, 2)) {
            this.shoot('ice_shard', this.facing * 220, 0, { damage: 3, freeze: true, y: this.y + h, body: [18, 10] });
            yield 430;
        }
        yield 660;
        if (++this.round % 4 === 0) {
            this.face();
            this.attackPoseUntil = this.now + 650;
            yield 650;
            const start = this.now;
            const run = Math.max(0, Math.abs(this.x-this.player.x)-120);
            this.body.setVelocityX(this.facing * 195);
            yield () => this.now - start >= Math.min(1550, run / 195 * 1000) || this.body.blocked.left || this.body.blocked.right;
            this.stop();
            this.face();
        } else if (this.round % 2 === 0) {
            yield* this.spaceJump(90);
            return;
        }
        yield 680;
    }
}
