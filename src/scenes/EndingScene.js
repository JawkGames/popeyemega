// Doktor yenilince oyun biter: son ekranı.
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { TEXT } from '../config/texts.js';
import { BOSSES, BOSS_ORDER } from '../config/bosses.js';
import { Controls } from '../systems/Controls.js';
import { Sfx } from '../systems/Sfx.js';
import { text, inputGuard } from './ui-helpers.js';

export class EndingScene extends Phaser.Scene {
    constructor() { super('Ending'); }

    create() {
        // 3D sürüm: arkada 3D vitrin görünsün diye şeffaf
        // yıldızlar
        for (let i = 0; i < 60; i++) {
            const s = this.add.rectangle(Math.random() * GAME_WIDTH, Math.random() * GAME_HEIGHT, 2, 2, 0xffffff, Math.random());
            this.tweens.add({ targets: s, alpha: 0.1, yoyo: true, repeat: -1, duration: 400 + Math.random() * 1200 });
        }
        text(this, GAME_WIDTH / 2, 50, TEXT.endingTitle, 30, { color: '#ffe060', strokeThickness: 5 });
        TEXT.endingLines.forEach((line, i) => {
            const t = text(this, GAME_WIDTH / 2, 110 + i * 24, line, 13).setAlpha(0);
            this.tweens.add({ targets: t, alpha: 1, delay: 700 + i * 700, duration: 500 });
        });
        // oyuncu ve yenilen bosslar
        const y = 270;
        this.add.image(GAME_WIDTH / 2, y, 'player').setDisplaySize(32, 32);
        BOSS_ORDER.forEach((id, i) => {
            const x = 90 + i * 92 + (i >= 3 ? 44 : 0);
            const img = this.add.image(x, y + 4, BOSSES[id].texture);
            img.setDisplaySize(26, 26 * img.height / img.width).setAlpha(0.6);
        });
        this.hint = text(this, GAME_WIDTH / 2, GAME_HEIGHT - 22, TEXT.endingHint, 11).setVisible(false);
        const wait = 700 + TEXT.endingLines.length * 700;
        this.ok = inputGuard(this, wait);
        this.time.delayedCall(wait, () => this.hint.setVisible(true));
        this.input.on('pointerdown', () => this.go());
        Sfx.play('victory');
    }

    go() {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        this.scene.start('Title');
    }

    update() { if (Controls.confirmPressed()) this.go(); }
}
