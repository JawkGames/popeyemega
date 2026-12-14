// =====================================================================
//  REKLAM SİSTEMİ — AdMob (Capacitor eklentisi @capacitor-community/admob).
//  Telefonda gerçek reklam, tarayıcıda 3 sn'lik sahte ekran.
//  Her çağrı bir Promise döner; reklam kapanınca çözülür:
//    Ads.interstitial()          → true/false (gösterildi mi)
//    Ads.rewarded()              → true ise ödül kazanıldı
//    Ads.rewardedInterstitial()  → true ise ödül kazanıldı
//  Reklam açıkken oyun sahnesini durdurmak çağıranın işi (GameScene.watchAd).
// =====================================================================
import { ADS } from '../config/ads.js';
import { Sfx } from './Sfx.js';
import { t } from '../config/lang.js';

const native = () => !!window.Capacitor?.isNativePlatform?.();

// tür → eklentideki fonksiyon ve olay adları
const KINDS = {
    interstitial: {
        id: () => ADS.interstitial, prepare: 'prepareInterstitial', show: 'showInterstitial',
        loaded: 'interstitialAdLoaded', failLoad: 'interstitialAdFailedToLoad',
        dismissed: 'interstitialAdDismissed', failShow: 'interstitialAdFailedToShow'
    },
    rewarded: {
        id: () => ADS.rewarded, prepare: 'prepareRewardVideoAd', show: 'showRewardVideoAd',
        loaded: 'onRewardedVideoAdLoaded', failLoad: 'onRewardedVideoAdFailedToLoad',
        dismissed: 'onRewardedVideoAdDismissed', failShow: 'onRewardedVideoAdFailedToShow',
        reward: 'onRewardedVideoAdReward'
    },
    rewardedInterstitial: {
        id: () => ADS.rewardedInterstitial, prepare: 'prepareRewardInterstitialAd', show: 'showRewardInterstitialAd',
        loaded: 'onRewardedInterstitialAdLoaded', failLoad: 'onRewardedInterstitialAdFailedToLoad',
        dismissed: 'onRewardedInterstitialAdDismissed', failShow: 'onRewardedInterstitialAdFailedToShow',
        reward: 'onRewardedInterstitialAdReward'
    }
};

let AdMob = null;
let ready = null;
let busy = false;
let lastInterstitial = -Infinity;
const state = {};   // tür → { loaded, loading, rewarded, done }

function preload(kind) {
    const s = state[kind], k = KINDS[kind];
    if (!AdMob || s.loaded || s.loading) return;
    s.loading = true;
    AdMob[k.prepare]({ adId: k.id(), isTesting: ADS.testing }).catch(() => { s.loading = false; });
}

async function init() {
    if (!native()) return;
    try {
        ({ AdMob } = await import('@capacitor-community/admob'));
        await AdMob.initialize({ initializeForTesting: ADS.testing });
        // AB/İngiltere kullanıcıları için onay formu (gerekirse)
        try {
            const info = await AdMob.requestConsentInfo();
            if (info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
        } catch (e) { /* onay formu yoksa devam */ }
        for (const kind of Object.keys(KINDS)) {
            const k = KINDS[kind];
            const s = state[kind] = { loaded: false, loading: false, rewarded: false, done: null };
            AdMob.addListener(k.loaded, () => { s.loaded = true; s.loading = false; });
            AdMob.addListener(k.failLoad, () => {
                s.loaded = false; s.loading = false;
                setTimeout(() => preload(kind), 30000);   // biraz sonra tekrar dene
            });
            if (k.reward) AdMob.addListener(k.reward, () => { s.rewarded = true; });
            const finish = () => { s.loaded = false; const d = s.done; s.done = null; d && d(); preload(kind); };
            AdMob.addListener(k.dismissed, finish);
            AdMob.addListener(k.failShow, finish);
            preload(kind);
        }
    } catch (e) { AdMob = null; }
}

/** Tarayıcıda reklamın yerine geçen sahte ekran (akışı denemek için). */
function fakeAd(kind) {
    return new Promise((done) => {
        const el = document.createElement('div');
        el.className = 'fake-ad';
        const name = { interstitial: t('adInter'), rewarded: t('adRew'), rewardedInterstitial: t('adRewInter') }[kind];
        el.innerHTML = `<b>${t('adWord')}</b><span>${name} · ${t('adTest')}</span><i></i>`;
        document.body.append(el);
        const i = el.querySelector('i');
        let left = Math.ceil(ADS.fakeMs / 1000);
        i.textContent = left;
        const t = setInterval(() => {
            left--;
            i.textContent = left;
            if (left > 0) return;
            clearInterval(t);
            el.remove();
            done(true);
        }, 1000);
    });
}

/** Döner: null = gösterilemedi (yüklenmemiş), 'busy' = başka reklam açık, aksi hâlde true/false (ödül). */
async function show(kind) {
    if (busy) return 'busy';
    busy = true;
    Sfx.hold(true);
    try {
        if (!native()) return await fakeAd(kind);
        await (ready ||= init());
        const s = state[kind];
        if (!AdMob || !s || !s.loaded) { if (s) preload(kind); return null; }
        s.rewarded = false;
        await new Promise((done) => {
            s.done = done;
            AdMob[KINDS[kind].show]().catch(() => { const d = s.done; s.done = null; d && d(); });
        });
        return KINDS[kind].reward ? s.rewarded : true;
    } catch (e) {
        return null;
    } finally {
        busy = false;
        Sfx.hold(false);
    }
}

function reward(r) {
    Ads.noFill = r === null;
    if (r === null) return ADS.rewardIfNoFill;
    return r === true;
}

export const Ads = {
    /** Oyun açılırken çağrılır: eklentiyi başlatır, reklamları önceden yükler. */
    init() { ready ||= init(); return ready; },

    get showing() { return busy; },

    /** Geçiş reklamı. Son geçişten beri `interstitialGap` geçmediyse atlanır. */
    async interstitial() {
        const now = Date.now();
        if (now - lastInterstitial < ADS.interstitialGap) return false;
        const ok = (await show('interstitial')) === true;
        if (ok) lastInterstitial = Date.now();
        return ok;
    },

    /** Ödüllü reklam; true dönerse ödülü ver. */
    async rewarded() { return reward(await show('rewarded')); },

    /** Ödüllü geçiş reklamı; true dönerse ödülü ver. */
    async rewardedInterstitial() { return reward(await show('rewardedInterstitial')); },

    /** Son ödüllü reklam yüklenemediyse true (oyuna "reklam yok" yazdırmak için). */
    noFill: false
};
