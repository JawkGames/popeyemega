// =====================================================================
//  HUD — can çubuğu, silah enerjisi, boss çubuğu, silah adı, can sayısı.
//  Kameraya sabit (scrollFactor 0).
// =====================================================================
import { PLAYER, ENERGY_MAX, GAME_WIDTH } from '../config/game.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';

const SEG = 3; // her çentik yüksekliği (2px dolu + 1px boşluk)

export class Hud {
    constructor(scene) {
        this.scene = scene;
        this.g = scene.add.graphics().setScrollFactor(0).setDepth(100);
        this.label = scene.add.text(46, 12, '', {
            fontFamily: 'monospace', fontSize: '11px', color: '#ffffff', stroke: '#000000', strokeThickness: 3
        }).setScrollFactor(0).setDepth(100);
        this.bossVisible = false;
        this.bossHp = 0;
        this.bossMax = 28;
        this.bossColor = 0xff4040;
        this.refresh();
    }

    bar(x, y, value, max, color) {
        const g = this.g;
        const h = max * SEG + 2;
        g.fillStyle(0x000000, 0.85).fillRect(x - 1, y - 1, 10, h + 2);
        for (let i = 0; i < max; i++) {
            const yy = y + h - 2 - (i + 1) * SEG + 1;
            g.fillStyle(i < value ? color : 0x303030, 1).fillRect(x + 1, yy, 6, 2);
        }
    }

    refresh() {
        const s = this.scene;
        const g = this.g;
        g.clear();
        const hp = s.player ? s.player.hp : PLAYER.maxHp;
        this.bar(14, 12, hp, PLAYER.maxHp, 0xfff0a0);
        const w = s.weapons?.current;
        if (w && w.id !== 'buster') this.bar(28, 12, GameState.energy[w.id], ENERGY_MAX, w.color);
        if (this.bossVisible) this.bar(GAME_WIDTH - 24, 12, this.bossHp, this.bossMax, this.bossColor);
        const name = w ? w.name : '';
        this.label.setText(`${name}\nCAN x${Math.max(0, GameState.lives)}`);
        this.label.setX(w && w.id !== 'buster' ? 44 : 30);
    }

    showBoss(max, color) {
        this.bossVisible = true;
        this.bossMax = max;
        this.bossHp = 0;
        this.bossColor = color ?? 0xff4040;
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
