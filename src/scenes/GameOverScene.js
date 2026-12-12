import Phaser from 'phaser';
import { GAME_WIDTH } from '../config/game.js';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { inputGuard } from './ui-helpers.js';

export class GameOverScene extends Phaser.Scene {
    constructor() { super('GameOver'); }

    init(data) { this.stage = data.stage; }

    create() {
        this.options = [
            { label: 'TEKRAR DENE', action: () => { GameState.refillEnergy(); this.scene.start('Game', { stage: this.stage }); } },
            { label: 'BÖLÜM SEÇ', action: () => this.scene.start('StageSelect') }
        ];
        if (!this.stage) this.options.shift();
        const panel = screen(this, 'chart over', `
            <div class="mark">${icon('anchor')}</div>
            <h2>${TEXT.gameOver}</h2>
            <div class="loadout">${this.options.map(o => '<button>'+o.label+'</button>').join('')}</div>`);
        this.labels = [...panel.querySelectorAll('button')];
        this.labels.forEach((el,i) => { el.onclick = () => { this.index=i; this.choose(); }; });
        this.index = 0;
        this.refresh();
        this.ok = inputGuard(this, 900);
    }

    refresh() { this.labels.forEach((l, i) => l.classList.toggle('selected', i===this.index)); }

    choose() {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        Sfx.play('select');
        this.options[this.index].action();
    }

    update() {
        const p = Controls.pressed;
        if (p.up || p.down) { this.index = (this.index + 1) % this.options.length; this.refresh(); Sfx.play('move'); }
        if (Controls.confirmPressed()) this.choose();
    }
}
