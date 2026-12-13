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
        yield 950;
        if (++this.round % 3 === 0) {
            this.face();
            this.attackPoseUntil = this.now + 650;
            yield 650;
            const start = this.now;
            this.body.setVelocityX(this.facing * 195);
            yield () => this.now - start > 1550 || this.body.blocked.left || this.body.blocked.right;
            this.stop();
            this.face();
        }
        yield 1100;
    }
}
