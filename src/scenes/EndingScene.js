import Phaser from 'phaser';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { Sfx } from '../systems/Sfx.js';
import { inputGuard } from './ui-helpers.js';
import { icon, screen } from '../ui/menu.js';
import { t, up } from '../config/lang.js';

export class EndingScene extends Phaser.Scene {
    constructor() { super('Ending'); }

    init(data) { this.data2 = data || {}; }

    create() {
        // v1.4.7: Doktor kaçtıysa gizli bölümü haber ver; gizli bölüm bittiyse dev robot da yıkıldı.
        const lines = [...TEXT.endingLines];
        if (this.data2.fled) lines[0] = t('endEscape');
        if (this.data2.secret) lines[3] = t('endSecret');
        const panel = screen(this,'award',`<div class="title-left">
            <div class="mark">${icon('anchor')}</div>
            <h2>${TEXT.endingTitle}</h2>
            ${lines.filter(Boolean).map(l=>'<div class="caption">'+l+'</div>').join('')}
            <button class="cta" disabled>${up(t('home'))}</button>
        </div>`);
        this.ok = inputGuard(this, 2700);
        this.time.delayedCall(2700, () => { panel.querySelector('button').disabled = false; });
        panel.onclick = () => this.go();
        Sfx.play('victory');
    }

    go() {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        this.scene.start('Title');
    }

    update() { if (Controls.confirmPressed()) this.go(); }
}
