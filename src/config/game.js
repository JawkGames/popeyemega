// =====================================================================
//  GENEL OYUN AYARLARI
//  Fizik, oyuncu hızı, can, ekran boyutu gibi her şey burada.
//  Değerleri değiştirip oyunun hissini kolayca ayarlayabilirsin.
// =====================================================================

export const GAME_TITLE = 'Popeye Mega';   // v1.4.3: bütün dillerde aynı ad

/** Bir karonun (tile) piksel boyutu. Bölüm haritalarındaki her karakter = 1 karo. */
export const TILE = 32;

/** Oyunun iç çözünürlüğü (yatay). Ekrana sığacak şekilde otomatik büyütülür. */
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
/**
 * v1.4.3: ekranın gerçek oyun ölçüsü. Oyun (Phaser.Scale.EXPAND) her telefonda ekranı tam kaplar:
 * yükseklik 360 kalır, geniş telefonda genişlik büyür (ör. 20:9 = 800). Tablette (4:3) yükseklik büyür.
 * main.js ekran boyu değişince günceller. Kenara yaslanan her şey (tuşlar, HUD, arka plan) bunu kullanır.
 */
export const VIEW = { w: GAME_WIDTH, h: GAME_HEIGHT };

/** Bölümler kaç "ekran"lık parçalardan oluşuyor (levels/ klasörüne bak). */
export const SCREEN_COLS = 20;
export const SCREEN_ROWS = 12;

export const PHYS = {
    gravity: 1500,      // yerçekimi (px/s²)
    maxFall: 640        // en yüksek düşme hızı
};

export const PLAYER = {
    size: 28,           // görsel boyutu (px)
    bodyW: 22,          // çarpışma kutusu
    bodyH: 28,
    speed: 160,         // yürüme hızı
    jump: -560,         // zıplama gücü (yaklaşık 3 karo yükseklik)
    jumpCut: -180,      // zıplama tuşu erken bırakılırsa hız buna düşer (değişken zıplama)
    climbSpeed: 120,    // merdiven hızı
    iceAccel: 260,      // buzda hızlanma (düşük = daha kaygan)
    iceDecel: 140,      // buzda yavaşlama
    maxHp: 28,          // can çubuğu (8-bit klasiği: 28 çentik)
    iframes: 1300,      // hasar sonrası dokunulmazlık (ms)
    knockback: 120,     // hasar alınca geri itilme hızı
    knockbackTime: 320, // geri itilme süresi (ms)
    maxShots: 3,        // ekranda aynı anda en fazla temel mermi
    startLives: 3,
    freezeTime: 700     // buz saldırısıyla donma süresi (ms)
};

export const ENERGY_MAX = 60;          // her özel silahın enerji çubuğu

export const CONVEYOR_SPEED = 70;      // bant hızı

export const TOUCH = {
    show: true,     // true = her zaman (PC'de de, test için), 'auto' = sadece dokunmatik cihazda, false = asla
    alpha: 0.38,    // tuşların şeffaflığı
    // Tuş simgeleri (varsa yazının yerine çizilir; silinirse yazılı daire çizilir). public/assets/ui/touch/
    // icepath: ÖZEL tuşu sadece buz yolu açıksa bu simgeyle görünür (tut-at açıksa grab simgesi).
    icons: Object.fromEntries(['shoot', 'jump', 'dash', 'grab', 'icepath', 'weapon', 'pause', 'stickBase', 'stickKnob']
        .map((k) => [k, 'assets/ui/touch/' + k + '.webp']))
};

/** true yaparsan çarpışma kutuları görünür (bölüm tasarlarken işine yarar). */
export const DEBUG_PHYSICS = false;

/** Ses efektleri (basit sentez, dosya gerekmez). */
export const SOUND = { enabled: true, volume: 0.18 };

/** İlerleme tarayıcıya kaydedilsin mi (yenilen bosslar). */
export const SAVE_PROGRESS = true;
