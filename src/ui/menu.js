import { WEAPON_ORDER } from '../config/weapons.js';
import { Sfx } from '../systems/Sfx.js';
import { SOUND } from '../config/game.js';
import { t, heroName } from '../config/lang.js';

export const forms = WEAPON_ORDER.map((id) => heroName(id));   // v1.4.3: cihazın dilinde (Popeye ...)
export const suit = id => id === 'buster' ? 'player' : 'player_' + id;
export const suitName = id => forms[WEAPON_ORDER.indexOf(id)];
export const photo = key => 'assets/portraits/' + key + '.webp';

/** Dokunmatik tuşlarla aynı altın-mavi çerçeveli yuvarlak portre (Hud, karakter listesi). */
export const medal = (src, cls = '') =>
    `<div class="medal ${cls}"><div class="pic"><img src="${src}" alt=""></div><img class="ring" src="assets/ui/frame.webp" alt=""></div>`;

/** Mega Man tarzı çentikli çubuk: N çentik; fill(el, oran) ile doldurulur. */
export const notches = (cls, n = 28) => `<div class="seg ${cls}">${'<i></i>'.repeat(n)}</div>`;
export function fill(el, frac) {
    const segs = el.children, on = Math.max(0, Math.min(segs.length, Math.ceil(frac * segs.length - 1e-6)));
    if (el._on === on) return;
    el._on = on;
    for (let i = 0; i < segs.length; i++) segs[i].classList.toggle('on', i < on);
    el.classList.toggle('low', on > 0 && on <= segs.length / 4);
}

const paths = {
    anchor:'<circle cx="12" cy="4" r="2.5"/><path d="M12 7v15M7 10h10M2 15c2 5 5 6 10 7 5-1 8-2 10-7M2 19v-4l4 1m12 0 4-1v4"/>',
    play:'<path fill="currentColor" d="M6 3v18l14-9z"/>',
    prev:'<path d="m15 5-7 7 7 7"/>',
    next:'<path d="m9 5 7 7-7 7"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
    muted:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    up:'<path d="m5 15 7-7 7 7"/>',
    home:'<path d="M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10"/>'
};
export function icon(name) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linejoin="round" stroke-linecap="round">'+paths[name]+'</svg>';
}

// Phaser owns navigation and input. DOM lettering stays crisp on high-DPI screens.
export function screen(scene, kind, html) {
    scene.leaving = false;
    const panel = document.createElement('section');
    panel.className = kind;
    panel.innerHTML = html;
    document.querySelector('#screens').append(panel);
    scene.events.once('shutdown', () => panel.remove());
    return panel;
}

export function soundButton(panel) {
    const btn = panel.querySelector('.sound');
    function update() {
        btn.innerHTML = icon(SOUND.enabled ? 'sound' : 'muted');
        btn.setAttribute('aria-label', SOUND.enabled ? t('soundOff') : t('soundOn'));
    }
    update();
    btn.onclick = () => {
        SOUND.enabled = !SOUND.enabled;
        update();
        Sfx.unlock();
        Sfx.play('move');
    };
}
