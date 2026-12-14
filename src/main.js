import './ui/menu.css';
// =====================================================================
//  GİRİŞ NOKTASI — Phaser 4 oyun ayarları.
// =====================================================================
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, VIEW, PHYS, DEBUG_PHYSICS } from './config/game.js';
import { applyLang, t } from './config/lang.js';
import { Controls } from './systems/Controls.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { StageSelectScene } from './scenes/StageSelectScene.js';
import { GameScene } from './scenes/GameScene.js';
import { WeaponGetScene } from './scenes/WeaponGetScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { TouchScene } from './scenes/TouchScene.js';
import { View3D } from './three-d/View3D.js';
import { Ads } from './systems/Ads.js';
import { Mobile } from './systems/Mobile.js';

const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    transparent: true,          // 3D sahne arkada görünsün
    pixelArt: false,
    roundPixels: true,
    scale: {
        // v1.4.3: EXPAND = siyah kenar yok, her telefon/tablette tam ekran (ölçü VIEW'de)
        mode: Phaser.Scale.EXPAND,
        fullscreenTarget: document.documentElement,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    input: { activePointers: 4 },
    physics: {
        default: 'arcade',
        arcade: { gravity: { x: 0, y: PHYS.gravity }, debug: DEBUG_PHYSICS }
    },
    scene: [BootScene, TitleScene, StageSelectScene, GameScene, WeaponGetScene,
        PauseScene, GameOverScene, EndingScene, TouchScene]
});

applyLang();   // v1.4.3: cihaz diline göre yön (ar/ur sağdan sola) ve <html lang>
const syncView = () => {
    VIEW.w = game.scale.width;
    VIEW.h = game.scale.height;
    const r = game.canvas?.getBoundingClientRect();
    if (r) document.documentElement.style.setProperty('--gk', (r.height / VIEW.h).toFixed(4));
};
game.scale.on(Phaser.Scale.Events.RESIZE, syncView);
game.events.once(Phaser.Core.Events.READY, syncView);
syncView();

Controls.attach(game);
Ads.init();   // telefonda AdMob'u başlatır, reklamları önceden yükler
Mobile.init(game);   // telefonda geri tuşu ve arka plana gidince duraklatma
game.events.on(Phaser.Core.Events.PRE_STEP, () => Controls.update());

// Telefonda dikey tutulursa uyarı göster (index.html > #rotate)
function checkOrientation() {
    const el = document.getElementById('rotate');
    if (el) el.style.display = window.innerHeight > window.innerWidth && window.innerWidth < 900 ? 'flex' : 'none';
}
window.addEventListener('resize', checkOrientation);
checkOrientation();

// 3D görünüm (Babylon.js): oyun hazır olunca başlar
game.events.once(Phaser.Core.Events.READY, () => { window.__view3d = new View3D(game); });

// v1.3.8: beklenmeyen hata ya da görüntü kartı (WebGL) sıfırlanırsa ekranın altında kısa bir not
// çıkar ve son hata kaydedilir (localStorage 'sonHata'): donma bildirilince sebebi buradan okunur.
function showCrash(text) {
    try { localStorage.setItem('sonHata', new Date().toISOString() + ' ' + text); } catch (e) { /* yer yoksa geç */ }
    let el = document.getElementById('crash');
    if (!el) {
        el = document.createElement('div');
        el.id = 'crash';
        el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;max-width:70vw;padding:6px 10px;border-radius:6px;' +
            'background:#3a0d12e6;color:#ffd6d6;font:12px/1.35 monospace;pointer-events:none;white-space:pre-wrap';
        document.body.append(el);
    }
    el.textContent = 'HATA: ' + text;
}
window.addEventListener('error', (e) => showCrash((e.message || 'bilinmeyen') + (e.filename ? ' @ ' + e.filename.split('/').pop() + ':' + e.lineno : '')));
window.addEventListener('unhandledrejection', (e) => showCrash(String(e.reason?.message || e.reason)));
for (const c of document.querySelectorAll('canvas')) {
    c.addEventListener('webglcontextlost', () => showCrash(t('crash')));
}
game.events.once(Phaser.Core.Events.READY, () => game.canvas.addEventListener('webglcontextlost',
    () => showCrash(t('crash'))));

// Konsoldan test için
window.__game = game;
