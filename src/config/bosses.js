import { up, t, heroName, villainName, DOCTOR, DR_SHORT, MECHA } from './lang.js';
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
        name: up(villainName('kesici')),
        weapon: 'kesici',          // yenince verdiği silah (config/weapons.js)
        texture: 'boss_kesici',    // config/assets.js anahtarı
        color: 0xb8c0cc,
        hp: 28,
        contactDamage: 5,          // değince verdiği hasar
    },
    tas: {
        id: 'tas',
        name: up(villainName('tas')),
        weapon: 'tas',
        texture: 'boss_tas',
        color: 0x8b5a2b,
        hp: 28,
        contactDamage: 7,
    },
    elektrik: {
        id: 'elektrik',
        name: up(villainName('elektrik')),
        weapon: 'elektrik',
        texture: 'boss_elektrik',
        color: 0xffe12e,
        hp: 28,
        contactDamage: 5,
    },
    buz: {
        id: 'buz',
        name: up(villainName('buz')),
        weapon: 'buz',
        texture: 'boss_buz',
        color: 0x9fe6ff,
        hp: 28,
        contactDamage: 5,
    },
    ates: {
        id: 'ates',
        name: up(villainName('ates')),
        weapon: 'ates',
        texture: 'boss_ates',
        color: 0xff5a1e,
        hp: 28,
        contactDamage: 6,
    },
    bomba: {
        id: 'bomba',
        name: up(villainName('bomba')),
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
    name: up(DOCTOR),
    color: 0x7a2fd0,
    phases: [
        { key: 'doktor1', label: up(DR_SHORT) + ' • ' + MECHA, texture: 'boss_doktor1', hp: 28, contactDamage: 8 },
        { key: 'doktor2', label: up(DOCTOR), texture: 'boss_doktor2', hp: 28, contactDamage: 6 }
    ]
};

/** v1.4.7: Gizli bölüm. Her bölümün son kısmı (bossa giden kontrol noktasından bir önceki) sırayla
 *  oynanır; 1-5. bölümde boss kapısı sıradaki bölüme götürür, sonuncunun kapısında Doktor'un dev robotu var.
 *  Canı uçan robotla (doktor2) aynı, silah hasarı da onun tablosundan. */
export const SECRET_ORDER = BOSS_ORDER;
export const DOKTOR_MECH = { key: 'doktor3', damageKey: 'doktor2', label: up(DR_SHORT) + ' • ' + t('mechName'), texture: 'boss_doktor3', hp: 28, contactDamage: 7 };

/** Oyuncunun adı (sadece yazılarda geçer). */
export const PLAYER_NAME = up(heroName('buster'));
