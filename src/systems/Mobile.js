// =====================================================================
//  TELEFON DAVRANIŞLARI (sadece Android uygulamasında, @capacitor/app)
//    geri tuşu  → oyunda: duraklatma menüsü / menü açıksa: kapatır
//                 diğer ekranlarda: 2 sn içinde 2. basış uygulamayı kapatır
//    arka plan  → oyun sürüyorsa duraklatma menüsü açılır
// =====================================================================
import { TEXT } from '../config/texts.js';
import { Ads } from './Ads.js';

const native = () => !!window.Capacitor?.isNativePlatform?.();
let lastBack = 0;

/** Ekranın altında kısa yazı (2 sn). */
export function toast(text) {
    let el = document.getElementById('toast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'toast';
        el.style.cssText = 'position:fixed;left:50%;bottom:14%;transform:translateX(-50%);z-index:90;'
            + 'background:#000c;color:#fff;padding:8px 16px;border-radius:18px;'
            + "font:700 15px 'Barlow Condensed',sans-serif;letter-spacing:1px;pointer-events:none;transition:opacity .3s";
        document.body.append(el);
    }
    el.textContent = text;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = '0'; }, 1800);
}

function onBack(game, App) {
    if (Ads.showing) return;
    const sm = game.scene;
    const pause = sm.getScene('Pause');
    if (pause && sm.isActive('Pause')) { pause.close(); return; }
    const gs = sm.getScene('Game');
    if (gs?.forms) { gs.forms.close(); return; }
    if (gs && sm.isActive('Game') && gs.openPause()) return;
    if (sm.isActive('Game') || sm.isPaused('Game')) return;   // ölüm / bölüm sonu anı: yok say
    const now = Date.now();
    if (now - lastBack < 2000) { App.exitApp(); return; }
    lastBack = now;
    toast(TEXT.backExit);
}

export const Mobile = {
    async init(game) {
        if (!native()) return;
        try {
            const { App } = await import('@capacitor/app');
            App.addListener('backButton', () => onBack(game, App));
            App.addListener('pause', () => {
                const gs = game.scene.getScene('Game');
                if (gs && game.scene.isActive('Game')) gs.openPause();
            });
        } catch (e) { /* eklenti yoksa tarayıcı gibi davran */ }
    }
};
