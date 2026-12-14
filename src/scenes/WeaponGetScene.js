import Phaser from 'phaser';
import { BOSSES } from '../config/bosses.js';
import { WEAPONS } from '../config/weapons.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { inputGuard } from './ui-helpers.js';
import { Ads } from '../systems/Ads.js';
import { icon, screen, suit, suitName } from '../ui/menu.js';
import { t, up } from '../config/lang.js';

export class WeaponGetScene extends Phaser.Scene {
    constructor() { super('WeaponGet'); }

    init(data) { this.bossId = data.boss; }

    create() {
        const boss = BOSSES[this.bossId];
        const w = WEAPONS[boss.weapon];
        this.form = 'player';
        const panel = screen(this, 'award', `
            <div class="title-left">
                <div class="mark">${icon('anchor')}</div>
                <p class="caption">${t('bossBeaten', { boss: boss.name })}</p>
                <h2>${up(suitName(w.id))}</h2>
                <h3>${w.name}</h3>
                <div class="caption">${GameState.allBossesDefeated()?t('castleOpen'):t('switchSuit')}</div>
                <button class="cta" disabled>${t('resume')} ${icon('next')}</button>
            </div>`);
        this.time.delayedCall(560, () => {
            this.form = suit(w.id);
            this.cameras.main.flash(270,164,238,255);
        });
        this.ok = inputGuard(this, 1500);
        this.time.delayedCall(1500, () => { panel.querySelector('button').disabled = false; });
        panel.onclick = () => this.go();
        Sfx.play('victory');
    }

    go() {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        Sfx.play('select');
        Ads.interstitial().then(() => this.scene.start('StageSelect'));   // bölüm sonu geçiş reklamı
    }

    update() { if (Controls.confirmPressed()) this.go(); }
}
