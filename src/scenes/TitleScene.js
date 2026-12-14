import Phaser from 'phaser';
import { GAME_TITLE } from '../config/game.js';
import { WEAPON_ORDER } from '../config/weapons.js';
import { Controls } from '../systems/Controls.js';
import { Sfx } from '../systems/Sfx.js';
import { inputGuard } from './ui-helpers.js';
import { TEXT } from '../config/texts.js';
import { screen, icon, soundButton, suit, forms } from '../ui/menu.js';
import { t, up } from '../config/lang.js';

/** Android uygulaması mı (Capacitor)? PC'ye özel yazı/davranışlar uygulamada çıkmaz. */
const APP = !!window.Capacitor?.isNativePlatform?.();

export class TitleScene extends Phaser.Scene {
    constructor() { super('Title'); }

    create() {
        this.panel = screen(this, 'title', `
            <button class="round sound"></button>
            <div class="title-left">
                <div class="mark">${icon('anchor')}</div>
                <h1 class="logo">${GAME_TITLE.split(' ').map(word=>'<span>'+word+'</span>').join('')}</h1>
                <button class="cta">${icon('play')} OYNA</button>
                <div class="hint">${APP ? t('tapStart') : TEXT.pressStart}</div>
            </div>
            <div class="form-picker">
                <button class="round prev" aria-label="${t('prevSuit')}">${icon('prev')}</button>
                <div><div class="form-name" aria-live="polite"></div><div class="dots"></div></div>
                <button class="round next" aria-label="${t('nextSuit')}">${icon('next')}</button>
            </div>`);
        this.ok = inputGuard(this, 240);
        this.index = 0;
        this.preview(0);
        soundButton(this.panel);
        this.panel.querySelector('.prev').onclick = () => this.preview(-1);
        this.panel.querySelector('.next').onclick = () => this.preview(1);
        this.panel.querySelector('.cta').onclick = e => this.go(e.pointerType === 'touch');
    }

    preview(step) {
        this.index = (this.index+step+forms.length)%forms.length;
        this.form = suit(WEAPON_ORDER[this.index]);
        this.panel.querySelector('.form-name').textContent = up(forms[this.index]);
        this.panel.querySelector('.dots').innerHTML = forms.map((_,i)=>'<i class="'+(i===this.index?'on':'')+'"></i>').join('');
        if (step) Sfx.play('move');
    }

    go(touch) {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        Sfx.unlock();
        Sfx.play('select');
        if (touch && !APP && !this.scale.isFullscreen) {   // uygulama zaten tam ekran
            try { this.scale.startFullscreen(); } catch { /* unsupported */ }
        }
        this.scene.start('StageSelect');
    }

    update() {
        const p = Controls.pressed;
        if (p.left || p.prev) this.preview(-1);
        if (p.right || p.next) this.preview(1);
        if (Controls.confirmPressed()) this.go(false);
    }
}
