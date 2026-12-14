import { Sfx } from '../systems/Sfx.js';
// =====================================================================
//  HUD — can çubuğu, silah enerjisi, boss çubuğu, silah adı, can sayısı.
//  Kameraya sabit (scrollFactor 0).
// =====================================================================
import { PLAYER, ENERGY_MAX } from '../config/game.js';
import { GameState } from '../systems/GameState.js';
import { JET } from '../config/abilities.js';
import { icon, photo, screen, suit, medal, notches, fill } from './menu.js';
import { WEAPONS } from '../config/weapons.js';
import { up, sectionName } from '../config/lang.js';

export class Hud {
    constructor(scene) {
        this.scene = scene;
        const panel = screen(scene, 'hud', `
            <div class="status">${medal('')}
                <div class="meters"><div class="stats"><span></span><b></b></div>
                    ${notches('health')}${notches('energy')}
                    <div class="gauges">${notches('jet', 12)}${notches('cool', 12)}</div>
                </div>
            </div>
            <div class="route" aria-live="polite">
                <div>${icon('anchor')}<strong></strong><b></b></div>
                <div class="stops"></div>
            </div>
            <div class="status rival">${medal('')}
                <div class="meters"><div class="stats"></div>${notches('health')}</div>
            </div>`);
        this.hero = panel.querySelector('.status');
        this.jetBar = this.hero.querySelector('.jet');       // v1.4.5: jetpack yakıtı
        this.coolBar = this.hero.querySelector('.cool');     // v1.4.5: forma özel şarjlı vuruş beklemesi
        this.rival = panel.querySelector('.rival');
        this.bossVisible = false;
        this.route = panel.querySelector('.route');
        this.showSection();
        this.refresh();
    }

    showSection() {
        const { def, checkpointIndex } = this.scene;
        const names = def.sections;
        this.route.hidden = !names;
        if (!names) return;
        const current = checkpointIndex + 1;
        this.route.querySelector('strong').textContent = up(sectionName(names[current]));
        this.route.querySelector('b').textContent = (current + 1) + ' / ' + names.length;
        this.route.querySelector('.stops').innerHTML = names.map((_, i) =>
            i <= current ? '<i class="reached"></i>' : '<i></i>').join('');
        if (checkpointIndex >= 0) this.route.animate([
            {boxShadow:'0 0 1.6cqw #6cfac9'}, {boxShadow:'none'}
        ], 1100);
    }

    refresh() {
        const s = this.scene;
        const w = s.weapons.current;
        const h = this.hero;
        fill(h.querySelector('.health'), s.player.hp / PLAYER.maxHp);
        const en = h.querySelector('.energy');
        en.hidden = w.id === 'buster';
        fill(en, GameState.energy[w.id] / ENERGY_MAX);
        h.querySelector('.stats span').textContent = w.name;
        h.querySelector('.stats b').textContent = 'x' + Math.max(0, GameState.lives);
        if (this.equipped !== w.id) {
            h.querySelector('.pic img').src = photo(suit(w.id));
            h.style.setProperty('--wc', '#' + WEAPONS[w.id].color.toString(16).padStart(6, '0'));
            this.equipped = w.id;
        }
        this.rival.hidden = !this.bossVisible;
        this.route.hidden = this.bossVisible || !s.def.sections;
        if (this.bossVisible) {
            fill(this.rival.querySelector('.health'), this.bossHp / this.bossMax);
        }
    }

    /** Her kare: jetpack yakıtı ve şarjlı vuruş beklemesi (DOM'a yalnız değişince yazar). */
    tick() {
        const s = this.scene;
        const jet = GameState.has('jetpack');
        if (this.jetBar.hidden === jet) this.jetBar.hidden = !jet;
        if (jet) fill(this.jetBar, s.player.fuel / JET.fuel);
        const cool = s.weapons.chargeCool();
        if (this.coolBar.hidden === (cool !== null)) this.coolBar.hidden = cool === null;
        if (cool !== null) {
            fill(this.coolBar, cool);
            const ready = cool >= 1;
            if (this.coolReady !== ready) { this.coolBar.classList.toggle('ready', ready); this.coolReady = ready; }
        }
    }

    showBoss(max, color) {
        const s = this.scene;
        this.rival.querySelector('.pic img').src = photo(s.boss.texture.key);
        this.rival.querySelector('.stats').textContent = s.bossConfig(s.bossPhase).name;
        this.bossVisible = true;
        this.bossMax = max;
        this.bossHp = 0;
        this.rival.style.setProperty('--bc', '#' + (color ?? 0xff4040).toString(16).padStart(6,'0'));
        this.refresh();
    }

    /** Klasik boss girişi: çubuk tek tek dolar. */
    fillBoss(target, onDone) {
        this.bossHp = 0;
        const ev = this.scene.time.addEvent({
            delay: 40, repeat: target - 1, callback: () => {
                this.bossHp++;
                Sfx.play('bossFill');
                this.refresh();
                if (this.bossHp >= target) { ev.remove(); onDone && onDone(); }
            }
        });
    }

    setBossHp(hp, max) { this.bossHp = hp; this.bossMax = max; this.refresh(); }

    hideBoss() { this.bossVisible = false; this.refresh(); }
}
