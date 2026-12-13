import { Sfx } from '../systems/Sfx.js';
// =====================================================================
//  HUD — can çubuğu, silah enerjisi, boss çubuğu, silah adı, can sayısı.
//  Kameraya sabit (scrollFactor 0).
// =====================================================================
import { PLAYER, ENERGY_MAX } from '../config/game.js';
import { GameState } from '../systems/GameState.js';
import { icon, photo, screen, suit } from './menu.js';

export class Hud {
    constructor(scene) {
        this.scene = scene;
        const panel = screen(scene, 'hud', `
            <div class="status"><div class="badge"><img alt=""></div>
                <div class="meters"><div class="stats"><span></span><b></b></div>
                    <div class="health"><i></i></div><div class="energy"><i></i></div>
                </div>
            </div>
            <div class="route" aria-live="polite">
                <div>${icon('anchor')}<strong></strong><b></b></div>
                <div class="stops"></div>
            </div>
            <div class="status rival"><div class="badge"><img alt=""></div>
                <div class="meters"><div class="stats"></div><div class="health"><i></i></div></div>
            </div>`);
        this.hero = panel.querySelector('.status');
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
        this.route.querySelector('strong').textContent = names[current].toLocaleUpperCase('tr');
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
        h.querySelector('.health i').style.width = 100 * s.player.hp / PLAYER.maxHp + '%';
        h.querySelector('.energy').hidden = w.id === 'buster';
        h.querySelector('.energy i').style.width = 100 * GameState.energy[w.id] / ENERGY_MAX + '%';
        h.querySelector('.stats span').textContent = w.name;
        h.querySelector('.stats b').textContent = '× ' + Math.max(0, GameState.lives);
        if (this.equipped !== w.id) {
            h.querySelector('img').src = photo(suit(w.id));
            this.equipped = w.id;
        }
        this.rival.hidden = !this.bossVisible;
        this.route.hidden = this.bossVisible || !s.def.sections;
        if (this.bossVisible) {
            this.rival.querySelector('.health i').style.width = 100 * this.bossHp / this.bossMax + '%';
        }
    }

    showBoss(max, color) {
        const s = this.scene;
        this.rival.querySelector('img').src = photo(s.boss.texture.key);
        this.rival.querySelector('.stats').textContent = s.bossConfig(s.bossPhase).name;
        this.bossVisible = true;
        this.bossMax = max;
        this.bossHp = 0;
        this.rival.querySelector('.badge').style.borderColor = '#' + (color ?? 0xff4040).toString(16).padStart(6,'0');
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
