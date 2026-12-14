// =====================================================================
//  YANDAN REKLAM TEKLİFİ — oyun sırasında arada bir sol kenarda
//  sahip olunmayan bir form yeteneği teklif edilir:
//    30 SN      → ödüllü geçiş reklamı, yetenek 30 saniye
//    BU BÖLÜM   → ödüllü reklam, yetenek bölüm bitene kadar (ölünce de kalır)
//  Ayarlar: config/ads.js > AD_OFFER. Geçici yetenekler: GameState.boosts.
//  Altında, süren geçici yeteneklerin kalan süresi gösterilir.
// =====================================================================
import { ABILITIES } from '../config/abilities.js';
import { AD_OFFER } from '../config/ads.js';
import { GameState } from '../systems/GameState.js';
import { Ads } from '../systems/Ads.js';
import { Sfx } from '../systems/Sfx.js';
import { icon, photo, screen, suit } from './menu.js';
import { t } from '../config/lang.js';

const byId = Object.fromEntries(Object.entries(ABILITIES).map(([form, a]) => [a.id, { ...a, form }]));

export class AdOffer {
    constructor(scene) {
        this.scene = scene;
        const panel = screen(scene, 'adoffer', `
            <div class="offer" hidden>
                <div class="badge"><img alt=""></div>
                <div class="txt"><small>${t('adTry')}</small><b></b></div>
                <button class="trial">${icon('play')}${t('sec', { n: 30 })}</button>
                <button class="whole">${icon('play')}${t('thisStage')}</button>
                <i class="bar"><i></i></i>
            </div>
            <div class="boosts"></div>
            <div class="toast" hidden></div>`);
        this.box = panel.querySelector('.offer');
        this.bar = panel.querySelector('.bar i');
        this.list = panel.querySelector('.boosts');
        this.toastEl = panel.querySelector('.toast');
        panel.querySelector('.trial').onclick = () => this.take('rewardedInterstitial', AD_OFFER.trialMs);
        panel.querySelector('.whole').onclick = () => this.take('rewarded', null);
        this.wait = AD_OFFER.firstDelay;
        this.left = 0;
        this.ability = null;
        this.drawAt = 0;
        this.drawBoosts();
    }

    /** Teklif çıkabilir mi: oyun akarken, boss odası ve geçişler dışında. */
    canOffer() {
        const s = this.scene, p = s.player;
        return !s.intro && !s.ending && !s.boss && s.doorState === 'idle' && !s.powerEntering && !p.dead && !p.locked;
    }

    update(delta) {
        if (GameState.tickBoosts(delta).length) { this.scene.hud.refresh(); this.drawBoosts(); }
        if ((this.drawAt -= delta) <= 0) this.drawBoosts();

        if (!this.box.hidden) {
            this.left -= delta;
            this.bar.style.width = Math.max(0, 100 * this.left / AD_OFFER.visible) + '%';
            if (this.left <= 0 || !this.canOffer()) this.hide();
            return;
        }
        if (!this.canOffer() || Ads.showing) return;
        if ((this.wait -= delta) > 0) return;
        this.wait = AD_OFFER.every;
        const free = Object.values(byId).filter((a) => !GameState.has(a.id));
        if (free.length) this.offer(free[Math.floor(Math.random() * free.length)]);
    }

    offer(a) {
        this.ability = a;
        this.left = AD_OFFER.visible;
        this.box.querySelector('img').src = photo(suit(a.form));
        this.box.querySelector('b').textContent = a.name;
        this.box.hidden = false;
        this.box.animate([{ transform: 'translateX(-120%)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
        Sfx.play('move');
    }

    hide() { this.box.hidden = true; }

    async take(kind, ms) {
        const a = this.ability, s = this.scene;
        if (!a || this.box.hidden || Ads.showing) return;
        this.hide();
        this.wait = AD_OFFER.every;
        Sfx.play('select');
        const ok = await s.watchAd(kind);
        if (!s.sys.isActive()) return;   // sahne kapandıysa
        if (!ok) { if (Ads.noFill) this.toast(t('noAd')); return; }
        GameState.boost(a.id, ms, s.stageId);
        Sfx.play('oneUp');
        s.hints.gain(a.name, a.how);
        s.hud.refresh();
        this.drawBoosts();
    }

    toast(text) {
        const t = this.toastEl;
        t.textContent = text;
        t.hidden = false;
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
    }

    /** Süren geçici yetenekler: ad + kalan süre (ya da BÖLÜM). */
    drawBoosts() {
        this.drawAt = 250;
        const html = Object.entries(GameState.boosts).map(([id, b]) => {
            const a = byId[id];
            if (!a) return '';
            const sec = b.ms == null ? t('stage') : t('sec', { n: Math.ceil(b.ms / 1000) });
            const low = b.ms != null && b.ms < 5000 ? ' class="low"' : '';
            return `<div${low}><img src="${photo(suit(a.form))}" alt="">${a.name}<b>${sec}</b></div>`;
        }).join('');
        if (html !== this.html) { this.html = html; this.list.innerHTML = html; }
    }
}
