import Phaser from 'phaser';
import { GAME_TITLE, GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { Sfx } from '../systems/Sfx.js';
import { text, inputGuard } from './ui-helpers.js';

export class TitleScene extends Phaser.Scene {
    constructor() { super('Title'); }

    create() {
        // 3D sürüm: arkada dönen 3D Kabasakal vitrini görünsün diye şeffaf
        // arka plan: basit renkli kareler (bosslar)
        const colors = [0xb8c0cc, 0x8b5a2b, 0xffe12e, 0x9fe6ff, 0xff5a1e, 0x3c3c48];
        colors.forEach((c, i) => {
            const r = this.add.rectangle(80 + i * 96, 250, 44, 44, c).setStrokeStyle(2, 0x000000);
            this.tweens.add({ targets: r, y: 240, yoyo: true, repeat: -1, duration: 600 + i * 90, ease: 'Sine.easeInOut' });
        });
        this.add.circle(GAME_WIDTH / 2, 190, 16, 0xffffff);
        text(this, GAME_WIDTH / 2, 90, GAME_TITLE, 34, { strokeThickness: 6, color: '#ffe060' });
        text(this, GAME_WIDTH / 2, 128, '8-BIT AKSİYON PLATFORM', 12, { color: '#a0a0c0' });
        const hint = text(this, GAME_WIDTH / 2, GAME_HEIGHT - 40, TEXT.pressStart, 14);
        this.time.addEvent({ delay: 500, loop: true, callback: () => hint.setVisible(!hint.visible) });
        this.ok = inputGuard(this, 300);
        this.input.on('pointerdown', (p) => this.go(p.wasTouch));
    }

    go(touch) {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        Sfx.unlock();
        Sfx.play('select');
        if (touch && !this.scale.isFullscreen) {
            try { this.scale.startFullscreen(); } catch (e) { /* desteklenmiyor */ }
        }
        this.scene.start('StageSelect');
    }

    update() {
        if (Controls.confirmPressed()) this.go(false);
    }
}
