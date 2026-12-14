// Duraklatma + silah seçme menüsü. Oyun sahnesinin üstünde açılır.
import Phaser from 'phaser';
import { ENERGY_MAX } from '../config/game.js';
import { WEAPONS } from '../config/weapons.js';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { screen, photo, suit, suitName } from '../ui/menu.js';
import { inputGuard } from './ui-helpers.js';
import { t, up } from '../config/lang.js';

export class PauseScene extends Phaser.Scene {
    constructor() { super('Pause'); }

    init(data) { this.from = data.from || 'Game'; }

    create() {
        this.game_ = this.scene.get(this.from);
        this.weapons = this.game_.weapons;
        this.items = [...this.weapons.list.map(id => ({ kind:'weapon',id })), { kind:'resume' }, { kind:'quit' }];
        this.panel = screen(this,'pause',`
            <h2>${t('pausedTitle')}</h2>
            <div class="locker">
                <div class="portrait"><img alt=""><div></div></div>
                <div class="loadout">
                    ${this.items.map(it => {
                        if (it.kind !== 'weapon') return '<button>'+TEXT[it.kind]+'</button>';
                        const w = WEAPONS[it.id];
                        const energy = it.id==='buster' ? '∞' : GameState.energy[it.id] + ' / ' + ENERGY_MAX;
                        return `<button><img src="${photo(suit(it.id))}" alt="">${w.name}<small>${energy}</small></button>`;
                    }).join('')}
                </div>
            </div>`);
        this.rows = [...this.panel.querySelectorAll('button')];
        this.rows.forEach((row,i) => {
            row.onclick = () => { this.index = i; this.choose(); };
            row.onpointermove = () => { this.index = i; this.refresh(); };
        });
        this.index = Math.max(0, this.weapons.list.indexOf(this.weapons.current.id));
        this.refresh();
        this.ok = inputGuard(this, 240);
    }

    refresh() {
        this.rows.forEach((r,i) => r.classList.toggle('selected',i===this.index));
        const id = this.items[this.index].id || this.weapons.current.id;
        this.panel.querySelector('.portrait img').src = photo(suit(id));
        this.panel.querySelector('.portrait div').textContent = up(suitName(id));
    }

    choose() {
        if (!this.ok()) return;
        const it = this.items[this.index];
        if (it.kind === 'weapon') { this.weapons.select(it.id); this.close(); }
        else if (it.kind === 'resume') this.close();
        else {
            Sfx.play('select');
            this.scene.stop(this.from);
            this.scene.start('StageSelect');
        }
    }

    close() {
        this.scene.resume(this.from);
        this.scene.stop();
    }

    update() {
        const p = Controls.pressed;
        const n = this.items.length;
        if (p.up || p.prev) { this.index = (this.index - 1 + n) % n; this.refresh(); Sfx.play('move'); }
        if (p.down || p.next) { this.index = (this.index + 1) % n; this.refresh(); Sfx.play('move'); }
        if (p.pause && this.ok()) { this.close(); return; }
        if (p.jump || p.shoot) this.choose();
    }
}
