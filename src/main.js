import './ui/menu.css';
// =====================================================================
//  GİRİŞ NOKTASI — Phaser 4 oyun ayarları.
// =====================================================================
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, PHYS, DEBUG_PHYSICS } from './config/game.js';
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

const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    transparent: true,          // 3D sahne arkada görünsün
    pixelArt: false,
    roundPixels: true,
    scale: {
        mode: Phaser.Scale.FIT,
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

Controls.attach(game);
Ads.init();   // telefonda AdMob'u başlatır, reklamları önceden yükler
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

// Konsoldan test için
window.__game = game;
