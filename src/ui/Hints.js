// =====================================================================
//  İPUCU BALONCUKLARI — bir engelin ya da güç kapısının yanına gelince
//  açmak için gereken formun kafası konuşma balonunda görünür (yazı yok).
//  Form henüz alınmadıysa kilit, kapı doğru formla açılabiliyorsa yukarı
//  oku çıkar. Yetenek alınınca kısa bir duyuru gösterilir.
// =====================================================================
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { icon, photo, screen, suit } from './menu.js';

export class Hints {
    constructor(scene) {
        this.scene = scene;
        const panel = screen(scene, 'hints', `
            <div class="bubble" hidden><div class="badge"><img alt=""></div><span class="mark"></span></div>
            <div class="gain" hidden><b></b><small></small></div>`);
        this.bubble = panel.querySelector('.bubble');
        this.img = this.bubble.querySelector('img');
        this.mark = this.bubble.querySelector('.mark');
        this.banner = panel.querySelector('.gain');
        this.key = '';
    }

    /** Dünya koordinatındaki (x, y) noktasının üstünde baloncuk. mark: 'lock' | 'up' | null */
    show(x, y, form, mark = null) {
        const v = this.scene.cameras.main.worldView;
        const b = this.bubble;
        b.style.left = (x - v.x) / GAME_WIDTH * 100 + '%';
        b.style.top = (y - v.y) / GAME_HEIGHT * 100 + '%';
        const key = form + '|' + mark;
        if (key !== this.key) {
            this.key = key;
            this.img.src = photo(suit(form));
            this.mark.innerHTML = mark ? icon(mark) : '';
            this.mark.className = 'mark ' + (mark || '');
            b.hidden = false;
            b.animate([{ transform: 'translate(-50%,-100%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-100%) scale(1)', opacity: 1 }],
                { duration: 160, easing: 'ease-out' });
        }
        b.hidden = false;
    }

    hide() {
        if (this.bubble.hidden) return;
        this.bubble.hidden = true;
        this.key = '';
    }

    /** Yanlış formla kapıya basınca baloncuk sallanır. */
    shake() {
        this.bubble.animate([
            { marginLeft: '0' }, { marginLeft: '-.8cqw' }, { marginLeft: '.8cqw' }, { marginLeft: '-.5cqw' }, { marginLeft: '0' }
        ], 280);
    }

    /** Yetenek alındı duyurusu. */
    gain(name, how) {
        const g = this.banner;
        g.querySelector('b').textContent = name;
        g.querySelector('small').textContent = how;
        g.hidden = false;
        g.animate([{ opacity: 0, transform: 'translate(-50%,-30%)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 260, easing: 'ease-out' });
        clearTimeout(this.gainTimer);
        this.gainTimer = setTimeout(() => { g.hidden = true; }, 3200);
    }
}
