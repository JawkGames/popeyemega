import Phaser from 'phaser';
import { BOSSES, BOSS_ORDER } from '../config/bosses.js';
import { ABILITIES } from '../config/abilities.js';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { inputGuard } from './ui-helpers.js';
import { icon, photo, screen } from '../ui/menu.js';
import { t, up, DR_SHORT } from '../config/lang.js';

/** Bölümün güç kapısından alınan yetenek tiki (alınmadıysa boş). */
function powerTick(stage) {
    const a = ABILITIES[stage];
    if (!a || !GameState.owns(a.id)) return '';
    return `<b class="power" role="button" tabindex="-1" aria-label="${a.name}">${icon('check')}<span class="tip">${a.name}</span></b>`;
}

export class StageSelectScene extends Phaser.Scene {
    constructor() { super('StageSelect'); }

    create() {
        GameState.clearBoosts();   // reklamla alınan geçici yetenekler bölümden çıkınca biter
        this.ok = inputGuard(this, 290);
        this.resetArmed = false;
        this.slots = [...BOSS_ORDER,'doktor'];
        const unlocked = GameState.allBossesDefeated();
        const panel = screen(this, 'chart', `
            <button class="home round" aria-label="${t('home')}">${icon('home')}</button>
            <h2>${TEXT.stageSelect}</h2>
            <div class="targets">
                ${BOSS_ORDER.map((id,i) => {
                    const b = BOSSES[id];
                    return `<button class="mission ${id}">
                        <img src="${photo(b.texture)}" alt="">
                        <span class="number">0${i+1}</span>
                        ${GameState.isDefeated(id)?'<b>'+icon('check')+'</b>':''}
                        ${powerTick(id)}
                        <span class="boss-name">${b.name}</span>
                    </button>`;
                }).join('')}
                <button class="mission doktor" aria-disabled="${!unlocked}">
                    <img src="${photo('boss_doktor2')}" alt="">
                    <span class="boss-name">${up(DR_SHORT)}</span>
                    <span class="progress">${unlocked ? t('unlocked') : icon('lock') + GameState.defeated.length + ' / 6'}</span>
                </button>
            </div>
            <button class="reset">${TEXT.resetSave}</button>`);
        this.cells = [...panel.querySelectorAll('.mission')];
        this.cells.forEach((cell,i) => {
            cell.onpointermove = () => { this.cursor = i; this.updateCursor(); };
            cell.onclick = () => { this.cursor = i; this.choose(); };
        });
        // Güç tiki: üstüne gelince (fare) ya da dokununca (mobil) kazanılan yetenek görünür; dokunuş bölümü başlatmaz.
        panel.querySelectorAll('.power').forEach((tick) => {
            tick.onclick = (ev) => {
                ev.stopPropagation();
                const open = !tick.classList.contains('show');
                panel.querySelectorAll('.power.show').forEach((t) => t.classList.remove('show'));
                tick.classList.toggle('show', open);
            };
        });
        panel.querySelector('.home').onclick = () => { if (!this.leaving) this.scene.start('Title'); };
        this.resetText = panel.querySelector('.reset');
        this.resetText.onclick = () => this.askReset();
        this.cursor = unlocked ? 6 : BOSS_ORDER.findIndex(id => !GameState.isDefeated(id));
        this.updateCursor();
    }

    askReset() {
        if (this.leaving) return;
        if (this.resetArmed) {
            GameState.reset();
            this.scene.restart();
            return;
        }
        this.resetArmed = true;
        this.resetText.textContent = t('sure');
        this.time.delayedCall(2500, () => { this.resetArmed = false; this.resetText.textContent = TEXT.resetSave; });
    }

    updateCursor() {
        this.cells.forEach((cell,i) => cell.classList.toggle('selected', i===this.cursor));
    }

    move(dx, dy) {
        const col = this.cursor === 6 ? 1 : this.cursor % 3;
        const row = Math.floor(this.cursor / 3);
        this.cursor = Math.min(6, ((row + dy + 3) % 3) * 3 + (col + dx + 3) % 3);
        this.updateCursor();
        Sfx.play('move');
    }

    choose() {
        if (!this.ok() || this.leaving) return;
        const id = this.slots[this.cursor];
        if (id === 'doktor' && !GameState.allBossesDefeated()) { Sfx.play('error'); return; }
        this.leaving = true;
        Sfx.unlock();
        Sfx.play('select');
        GameState.refillEnergy();
        this.scene.start('Game', { stage: id });
    }

    update() {
        const p = Controls.pressed;
        if (p.left) this.move(-1, 0);
        if (p.right) this.move(1, 0);
        if (p.up) this.move(0, -1);
        if (p.down) this.move(0, 1);
        if (Controls.confirmPressed()) this.choose();
    }
}
