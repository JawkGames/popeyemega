// Boss yenilince: yeni silah ekranı.
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { BOSSES } from '../config/bosses.js';
import { WEAPONS } from '../config/weapons.js';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { text, inputGuard } from './ui-helpers.js';

export class WeaponGetScene extends Phaser.Scene {
    constructor() { super('WeaponGet'); }

    init(data) { this.bossId = data.boss; }

    create() {
        const boss = BOSSES[this.bossId];
        const w = WEAPONS[boss.weapon];
        this.cameras.main.setBackgroundColor(0x000010);
        text(this, GAME_WIDTH / 2, 60, TEXT.weaponGet, 22, { color: '#ffe060' });
        const pl = this.add.image(GAME_WIDTH / 2, 160, 'player').setDisplaySize(64, 64);
        this.time.addEvent({
            delay: 120, repeat: 14,
            callback: () => { pl.setTint(pl.tintTopLeft === w.color ? 0xffffff : w.color); }
        });
        this.time.delayedCall(1900, () => pl.setTint(w.color));
        text(this, GAME_WIDTH / 2, 230, w.name, 20, { color: '#' + w.color.toString(16).padStart(6, '0') });
        text(this, GAME_WIDTH / 2, 262, `${boss.name} YENİLDİ`, 12, { color: '#a0a0c0' });
        if (GameState.allBossesDefeated()) {
            text(this, GAME_WIDTH / 2, 290, 'DOKTOR\'UN KALESİ AÇILDI!', 13, { color: '#ff80ff' });
        }
        this.hint = text(this, GAME_WIDTH / 2, GAME_HEIGHT - 26, TEXT.continueHint, 11).setVisible(false);
        this.ok = inputGuard(this, 1800);
        this.time.delayedCall(1800, () => this.hint.setVisible(true));
        this.input.on('pointerdown', () => this.go());
        Sfx.play('victory');
    }

    go() {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        Sfx.play('select');
        this.scene.start('StageSelect');
    }

    update() { if (Controls.confirmPressed()) this.go(); }
}
