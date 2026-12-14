import Phaser from 'phaser';
import { icon, screen } from '../ui/menu.js';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { PLAYER } from '../config/game.js';
import { Sfx } from '../systems/Sfx.js';
import { inputGuard } from './ui-helpers.js';
import { Ads } from '../systems/Ads.js';

export class GameOverScene extends Phaser.Scene {
    constructor() { super('GameOver'); }

    init(data) { this.stage = data.stage; this.checkpoint = data.checkpoint ?? -1; }

    create() {
        this.options = [
            // ödüllü reklam: canlar dolar, son kontrol noktasından devam
            { label: icon('play') + 'REKLAM İZLE, DEVAM ET', ad: true, action: () => this.continueByAd() },
            { label: 'TEKRAR DENE', action: () => { GameState.refillEnergy(); this.scene.start('Game', { stage: this.stage }); } },
            // ana ekrana dönerken geçiş reklamı
            { label: 'BÖLÜM SEÇ', action: () => Ads.interstitial().then(() => this.scene.start('StageSelect')) }
        ];
        if (!this.stage) this.options.splice(0, 2);
        const panel = screen(this, 'chart over', `
            <div class="mark">${icon('anchor')}</div>
            <h2>${TEXT.gameOver}</h2>
            ${this.stage ? '<p class="caption">REKLAMLA SON KONTROL NOKTASINDAN DEVAM EDEBİLİRSİN</p>' : ''}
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

    async continueByAd() {
        const ok = await Ads.rewarded();
        if (!ok) {
            const cap = document.querySelector('.over .caption');
            if (cap) cap.textContent = Ads.noFill ? 'ŞU AN REKLAM YOK, BİRAZ SONRA DENE' : 'REKLAM TAMAMLANMADI';
            this.leaving = false;
            return;
        }
        GameState.lives = PLAYER.startLives;
        GameState.refillEnergy();
        this.scene.start('Game', { stage: this.stage, checkpoint: this.checkpoint });
    }

    update() {
        const p = Controls.pressed;
        if (p.up || p.down) { this.index = (this.index + 1) % this.options.length; this.refresh(); Sfx.play('move'); }
        if (Controls.confirmPressed()) this.choose();
    }
}
