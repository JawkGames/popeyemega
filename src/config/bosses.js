// =====================================================================
//  BOSS LİSTESİ — İSİMLER, RENKLER, ZAYIFLIKLAR (TEK YER)
//
//  İsimleri istediğin gibi değiştirebilirsin; oyunun her yerine buradan gider.
//  id'leri (kesici, tas, ...) DEĞİŞTİRME; kod ve bölüm dosyaları onlara bağlı.
//
// =====================================================================

export const BOSSES = {
    kesici: {
        id: 'kesici',
        name: 'KESİCİ KABASAKAL',
        weapon: 'kesici',          // yenince verdiği silah (config/weapons.js)
        texture: 'boss_kesici',    // config/assets.js anahtarı
        color: 0xb8c0cc,
        hp: 28,
        contactDamage: 5,          // değince verdiği hasar
    },
    tas: {
        id: 'tas',
        name: 'KOCA KABASAKAL',
        weapon: 'tas',
        texture: 'boss_tas',
        color: 0x8b5a2b,
        hp: 28,
        contactDamage: 7,
    },
    elektrik: {
        id: 'elektrik',
        name: 'ELEKTRİK KABASAKAL',
        weapon: 'elektrik',
        texture: 'boss_elektrik',
        color: 0xffe12e,
        hp: 28,
        contactDamage: 5,
    },
    buz: {
        id: 'buz',
        name: 'BUZ KABASAKAL',
        weapon: 'buz',
        texture: 'boss_buz',
        color: 0x9fe6ff,
        hp: 28,
        contactDamage: 5,
    },
    ates: {
        id: 'ates',
        name: 'ATEŞ KABASAKAL',
        weapon: 'ates',
        texture: 'boss_ates',
        color: 0xff5a1e,
        hp: 28,
        contactDamage: 6,
    },
    bomba: {
        id: 'bomba',
        name: 'BOMBACI KABASAKAL',
        weapon: 'bomba',
        texture: 'boss_bomba',
        color: 0x3c3c48,
        hp: 28,
        contactDamage: 6,
    }
};

export const BOSS_ORDER = ['kesici', 'tas', 'elektrik', 'buz', 'ates', 'bomba'];

/** Final bossu: iki aşamalı. Önce dev makine, sonra uçan kapsül. */
export const DOKTOR = {
    id: 'doktor',
    name: 'DOKTOR KABASAKAL',
    color: 0x7a2fd0,
    phases: [
        { key: 'doktor1', label: 'DR. KABASAKAL • MEKA', texture: 'boss_doktor1', hp: 28, contactDamage: 8 },
        { key: 'doktor2', label: 'DOKTOR KABASAKAL', texture: 'boss_doktor2', hp: 28, contactDamage: 6 }
    ]
};

/** Oyuncunun adı (sadece yazılarda geçer). */
export const PLAYER_NAME = 'TEMEL REİS';
