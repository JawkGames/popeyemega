// =====================================================================
//  KARAKTER LİSTESİ — sağdaki silah tuşu basılı tutulunca ekranın ortasında açılır.
//  Bütün formlar (Temel Reis + 6 boss formu) altın-mavi çerçeveli portreyle görünür;
//  açık olana dokununca o forma geçilir, kilitliler soluk ve seçilemez.
//  Açıkken oyun sahnesi durur (GameScene.openForms).
// =====================================================================
import { WEAPONS, WEAPON_ORDER } from '../config/weapons.js';
import { ENERGY_MAX } from '../config/game.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { medal, photo, suit, suitName } from './menu.js';
import { t, up } from '../config/lang.js';

export class FormPicker {
    /** onClose: liste kapanınca çağrılır. */
    constructor(scene, onClose) {
        this.onClose = onClose;
        const open = GameState.unlockedWeapons();
        const cur = scene.weapons.current.id;
        const el = this.el = document.createElement('section');
        el.className = 'forms';
        el.innerHTML = `<h2>${t('pickChar')}</h2><div class="grid">${WEAPON_ORDER.map((id) => {
            const ok = open.includes(id);
            const en = id === 'buster' ? '∞' : Math.round(100 * GameState.energy[id] / ENERGY_MAX) + '%';
            return `<button data-id="${id}" class="${ok ? '' : 'locked'} ${id === cur ? 'current' : ''}" ${ok ? '' : 'disabled'}>
                ${medal(photo(suit(id)))}<span>${ok ? up(suitName(id)) : '???'}</span>
                <small>${ok ? WEAPONS[id].name + ' · ' + en : t('locked')}</small></button>`;
        }).join('')}</div><button class="close">${t('close')}</button>`;
        el.querySelectorAll('.grid button').forEach((b) => {
            b.onclick = (e) => {
                e.stopPropagation();
                if (b.disabled) return;
                scene.weapons.select(b.dataset.id);
                this.close();
            };
        });
        el.onclick = () => { Sfx.play('move'); this.close(); };   // boşluğa ya da KAPAT'a dokun
        // PC: Esc / F / Tab kapatır, 1-7 seçer
        this.key = (e) => {
            if (['Escape', 'KeyF', 'Tab', 'Enter', 'KeyP'].includes(e.code)) { e.preventDefault(); this.close(); }
            const n = +e.key;
            if (n >= 1 && n <= WEAPON_ORDER.length) el.querySelectorAll('.grid button')[n - 1].click();
        };
        setTimeout(() => this.el && window.addEventListener('keydown', this.key), 0);
        document.querySelector('#screens').append(el);
        Sfx.play('select');
    }

    close() {
        if (!this.el) return;
        this.el.remove();
        this.el = null;
        window.removeEventListener('keydown', this.key);
        this.onClose && this.onClose();
    }
}
