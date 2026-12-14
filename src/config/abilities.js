import { t } from './lang.js';
// =====================================================================
//  FORM YETENEKLERİ — her bölümün boss kapısı yanındaki güç kapısından
//  (biraz geride, YUKARI ile girilir, sadece o bölümün formu girebilir)
//  alınır. Alınınca bütün formlarda çalışır.
//
//    ELEKTRİK → şarjlı vuruş     (ATEŞ basılı tut, bırak)
//    BOMBA    → çift zıplama     (havada tekrar ZIPLA)
//    KESİCİ   → atılma (dash)    (ATIL tuşu ya da aynı yöne İKİ KEZ SERİ bas, havada da bir kez)
//    ATEŞ     → jetpack/süzülme  (havada ZIPLA basılı tut)
//    BUZ      → buz yolu         (ÖZEL: önüne buz blok, en çok 10; 11.'de ilki erir)
//    TAŞ      → tut ve at        (ÖZEL: bir karo yakındaki düşmanı tut, ATEŞ ile fırlat)
// =====================================================================

export const ABILITIES = {
    elektrik: { id: 'charge',  name: t('a_charge'), how: t('h_charge') },
    bomba:    { id: 'double',  name: t('a_double'), how: t('h_double') },
    kesici:   { id: 'dash',    name: t('a_dash'), how: t('h_dash') },
    ates:     { id: 'jetpack', name: t('a_jetpack'), how: t('h_jetpack') },
    buz:      { id: 'icepath', name: t('a_icepath'), how: t('h_icepath') },
    tas:      { id: 'grab',    name: t('a_grab'), how: t('h_grab') }
};

/** Şarjlı vuruş: ne kadar basılı tutulur, hasarı. Tutup atılan düşman da bu kadar vurur (dev 2 kat). */
export const CHARGE = { time: 750, show: 260, enemy: 10, boss: 3, speed: 430 };
/**
 * v1.4.5: forma özel şarjlı vuruşlar. TEMEL REİS (ve şimdilik BUZ) yukarıdaki CHARGE mermisini atar.
 * Bunlar güçlü olduğu için her biri `cooldown` ms bekler (HUD'da mor çubuk).
 *  kesici:   saat yönlerinin hepsine `knives` bıçak, `range` px gidip geri döner
 *  tas:      basılı tutunca önde halka (en çok `reach` px), bırakınca oraya zıplar, `radius` deprem, oraya taş düşer
 *  elektrik: ekrandaki her düşmana gökten şimşek, her birine o formun bir vuruşu kadar
 *  ates:     `ms` boyunca ileri alev kusar (her `every` ms bir alev dili)
 *  bomba:    büyük bomba; patlayınca `mini` küçük bombaya ayrılır, onlar da patlar
 */
export const SPECIAL = {
    cooldown: 10000,
    kesici: { knives: 12, range: 150, speed: 420, enemy: 5, boss: 2 },
    tas: { reach: 140, radius: 70, enemy: 10, boss: 4, jump: -430 },
    ates: { ms: 1600, every: 60, speed: 440, life: 420, enemy: 3, boss: 1 },
    buz: { ms: 3000, shards: 6 },
    bomba: { scale: 1.9, radius: 96, enemy: 8, boss: 4, mini: 6, miniRadius: 40, miniEnemy: 4 }
};
/** Atılma: hız, süre; doubleTap = iki yön basışı arasındaki en uzun süre (ms). */
// v1.3.6: atılma sırasında ve bittikten sonra `safe` ms boyunca düşman/mermi hasarı işlemez (diken/lav/çukur yine öldürür).
// v1.4.5: `cooldown` = iki atılma arası en az süre (ms).
export const DASH = { speed: 380, ms: 230, doubleTap: 260, safe: 120, cooldown: 3000 };
// v1.4.5: yakıt %25 azaldı (0.85 → 0.64 sn), yakıt bitince süzülme daha hızlı düşer (70 → 130). Yakıt HUD'da çubuk.
export const JET = { fuel: 0.64, lift: -110, accel: 1700, glide: 130 };
// v1.4.5: her buz bloğu formun manasından `mana` yer; TEMEL REİS'te (mana yok) candan `hp` yer.
export const ICE_PATH = { max: 10, mana: 2, hp: 1 };
export const GRAB = { reach: 1.15, throwVx: 340, throwVy: -150, gravity: 700 };
