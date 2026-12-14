import Phaser from 'phaser';
import { BOSSES, BOSS_ORDER, SECRET_ORDER } from '../config/bosses.js';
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
        this.slots = [...BOSS_ORDER,'doktor','gizli'];
        const unlocked = GameState.allBossesDefeated();
        const secret = GameState.secretOpen(), req = GameState.secretReqs();
        const line = (ok, txt) => `<li class="${ok ? 'ok' : ''}">${icon(ok ? 'check' : 'lock')}<span>${txt}</span></li>`;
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
                        ${GameState.formClears.includes(id) ? '<b class="formc">' + icon('check') + '</b>' : ''}
                        <span class="boss-name">${b.name}</span>
                    </button>`;
                }).join('')}
                <button class="mission doktor" aria-disabled="${!unlocked}">
                    <img src="${photo('boss_doktor2')}" alt="">
                    <span class="boss-name">${up(DR_SHORT)}</span>
                    <span class="progress">${unlocked ? t('unlocked') : icon('lock') + GameState.defeated.length + ' / 6'}</span>
                </button>
                <button class="mission gizli" aria-disabled="${!secret}">
                    <img src="${photo('boss_doktor3')}" alt="">
                    <span class="boss-name">${t('secretStage')}</span>
                    <span class="progress">${secret ? (GameState.secretDone ? icon('check') : t('unlocked')) : icon('lock') + ((req.doktor ? 1 : 0) + (req.powers >= req.powersMax ? 1 : 0) + (req.forms >= req.formsMax ? 1 : 0)) + ' / 3'}</span>
                </button>
            </div>
            <button class="reset">${TEXT.resetSave}</button>
            <div class="secret-req" hidden>
                <h3>${t('secretNeed')}</h3>
                <ul>
                    ${line(req.doktor, t('reqDoktor'))}
                    ${line(req.powers >= req.powersMax, t('reqPowers') + ' (' + req.powers + ' / ' + req.powersMax + ')')}
                    ${line(req.forms >= req.formsMax, t('reqForms') + ' (' + req.forms + ' / ' + req.formsMax + ')')}
                </ul>
                <button class="cta">${t('close')}</button>
            </div>`);
        this.req = panel.querySelector('.secret-req');
        this.req.querySelector('button').onclick = (ev) => { ev.stopPropagation(); this.req.hidden = true; };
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
        this.cursor = secret && !GameState.secretDone ? 7 : unlocked ? 6 : BOSS_ORDER.findIndex(id => !GameState.isDefeated(id));
        if (this.cursor < 0) this.cursor = 6;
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
        if (this.req && !this.req.hidden) return;
        // v1.4.7: alt satırda iki kart (Doktor solda, gizli bölüm sağda)
        const pos = (i) => i < 6 ? [Math.floor(i / 3), i % 3] : [2, i === 6 ? 0 : 2];
        let [r, c] = pos(this.cursor);
        if (dy) r = (r + dy + 3) % 3;
        if (dx) c = r === 2 ? (c === 0 ? 2 : 0) : (c + dx + 3) % 3;
        this.cursor = r < 2 ? r * 3 + c : (c < 2 ? 6 : 7);
        this.updateCursor();
        Sfx.play('move');
    }

    choose() {
        if (!this.ok() || this.leaving) return;
        const id = this.slots[this.cursor];
        if (this.req && !this.req.hidden) { this.req.hidden = true; return; }
        if (id === 'doktor' && !GameState.allBossesDefeated()) { Sfx.play('error'); return; }
        if (id === 'gizli' && !GameState.secretOpen()) { Sfx.play('error'); this.req.hidden = false; return; }
        this.leaving = true;
        Sfx.unlock();
        Sfx.play('select');
        GameState.refillEnergy();
        if (id === 'gizli') this.scene.start('Game', { stage: SECRET_ORDER[0], secret: true });
        else this.scene.start('Game', { stage: id });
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
