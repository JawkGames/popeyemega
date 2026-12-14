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
    elektrik: { id: 'charge',  name: 'ŞARJLI VURUŞ', how: 'ATEŞİ BASILI TUT, BIRAK' },
    bomba:    { id: 'double',  name: 'ÇİFT ZIPLAMA', how: 'HAVADA TEKRAR ZIPLA' },
    kesici:   { id: 'dash',    name: 'ATILMA',       how: 'ATIL TUŞU (YA DA İLERİYE İKİ KEZ BAS)' },
    ates:     { id: 'jetpack', name: 'JETPACK',      how: 'HAVADA ZIPLAYI BASILI TUT' },
    buz:      { id: 'icepath', name: 'BUZ YOLU',     how: 'ÖZEL TUŞU: ÖNÜNE BUZ' },
    tas:      { id: 'grab',    name: 'TUT VE AT',    how: 'ÖZEL İLE TUT, ATEŞ İLE AT' }
};

/** Şarjlı vuruş: ne kadar basılı tutulur, hasarı. Tutup atılan düşman da bu kadar vurur (dev 2 kat). */
export const CHARGE = { time: 750, show: 260, enemy: 10, boss: 3, speed: 430 };
/** Atılma: hız, süre; doubleTap = iki yön basışı arasındaki en uzun süre (ms). */
// v1.3.6: atılma sırasında ve bittikten sonra `safe` ms boyunca düşman/mermi hasarı işlemez (diken/lav/çukur yine öldürür).
export const DASH = { speed: 380, ms: 230, doubleTap: 260, safe: 120 };
export const JET = { fuel: 0.85, lift: -110, accel: 1700, glide: 70 };
export const ICE_PATH = { max: 10 };
export const GRAB = { reach: 1.15, throwVx: 340, throwVy: -150, gravity: 700 };
