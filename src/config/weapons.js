import { t } from './lang.js';
// =====================================================================
//  SİLAHLAR VE HASAR TABLOSU (TAŞ-KAĞIT-MAKAS)
//
//  Zayıflık döngüsü:
//    KESİCİ > ELEKTRİK (kabloları keser)
//    ELEKTRİK > BUZ    (şimşek buzu çatlatır)
//    BUZ   > ATEŞ      (buz ateşi söndürür)
//    ATEŞ  > BOMBA     (ateş fitili tutuşturur)
//    BOMBA > TAŞ       (patlama kayayı parçalar)
//    TAŞ   > KESİCİ    (taş bıçağı köreltir)
//  Bu üstünlükler bölümlerde de geçerli (bkz. README > Bölüm üstünlükleri).
//  Kesici kendi bıçağından normal mermi kadar hasar alır. Diğer beş boss kendi silahına bağışıktır.
// =====================================================================

export const WEAPONS = {
    buster:   { id: 'buster',   name: t('w_buster'), short: 'M', color: 0xffffaa, cost: 0 },
    kesici:   { id: 'kesici',   name: t('w_kesici'), short: 'K', color: 0xe8eef8, cost: 1 },
    tas:      { id: 'tas',      name: t('w_tas'), short: 'T', color: 0x9a6b3c, cost: 1 },
    elektrik: { id: 'elektrik', name: t('w_elektrik'), short: 'Ş', color: 0xfff35c, cost: 1 },
    buz:      { id: 'buz',      name: t('w_buz'), short: 'B', color: 0xc8f4ff, cost: 1 },
    ates:     { id: 'ates',     name: t('w_ates'), short: 'A', color: 0xff7a1a, cost: 1 },
    bomba:    { id: 'bomba',    name: t('w_bomba'), short: 'O', color: 0x9090a0, cost: 1 }
};

/** Silah değiştirme sırası. */
export const WEAPON_ORDER = ['buster', 'kesici', 'tas', 'elektrik', 'buz', 'ates', 'bomba'];

/**
 * Bosslara verilen hasar: BOSS_DAMAGE[silah][hedef]
 * hedef: boss id'si ya da doktor aşamaları (doktor1, doktor2)
 */
export const BOSS_DAMAGE = {
    //         kesici tas elektrik buz ates bomba doktor1 doktor2
    buster:   { kesici: 1, tas: 1, elektrik: 1, buz: 1, ates: 1, bomba: 1, doktor1: 1, doktor2: 1 },
    kesici:   { kesici: 1, tas: 2, elektrik: 7, buz: 2, ates: 2, bomba: 2, doktor1: 1, doktor2: 5 },
    tas:      { kesici: 7, tas: 0, elektrik: 2, buz: 2, ates: 2, bomba: 2, doktor1: 2, doktor2: 2 },
    elektrik: { kesici: 2, tas: 2, elektrik: 0, buz: 7, ates: 2, bomba: 2, doktor1: 2, doktor2: 2 },
    buz:      { kesici: 2, tas: 2, elektrik: 2, buz: 0, ates: 7, bomba: 2, doktor1: 1, doktor2: 4 },
    ates:     { kesici: 2, tas: 2, elektrik: 2, buz: 2, ates: 0, bomba: 7, doktor1: 2, doktor2: 2 },
    bomba:    { kesici: 2, tas: 7, elektrik: 2, buz: 2, ates: 2, bomba: 0, doktor1: 6, doktor2: 1 }
};

/**
 * Normal düşmanlara verilen hasar (v1.3.0 dengesi).
 * Küçük düşmanlar (2 can) her silahla tek vuruşta ölür; orta düşmanlar (5-10 can) MERMİ ile
 * 3-5, özel silahlarla 2-3 vuruşta ölür. Hiçbir özel silah her şeyi tek vuruşta öldürmez.
 */
export const ENEMY_DAMAGE = {
    buster: 2, kesici: 3, tas: 5, elektrik: 3, buz: 2, ates: 4, bomba: 5
};

/** Bölüm üstünlüğü: o bölümün bossunu yenen silah, o bölümün düşmanlarına bu kat vurur. */
export const STAGE_WEAK_MULT = 2;

/** Bölüm → o bölümün bossuna en çok vuran silah (BOSS_DAMAGE'den türetilir). */
export const STAGE_WEAK = Object.fromEntries(
    ['kesici', 'tas', 'elektrik', 'buz', 'ates', 'bomba'].map((stage) => [stage,
        Object.keys(BOSS_DAMAGE).reduce((best, w) => (BOSS_DAMAGE[w][stage] > BOSS_DAMAGE[best][stage] ? w : best), 'buster')])
);
