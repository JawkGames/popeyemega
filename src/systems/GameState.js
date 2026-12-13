// =====================================================================
//  OYUN DURUMU — yenilen bosslar, açılan silahlar, can sayısı, enerji.
//  localStorage'a kaydedilir (config/game.js > SAVE_PROGRESS).
// =====================================================================
import { BOSS_ORDER, BOSSES } from '../config/bosses.js';
import { WEAPON_ORDER } from '../config/weapons.js';
import { ENERGY_MAX, PLAYER, SAVE_PROGRESS } from '../config/game.js';
import { ABILITIES } from '../config/abilities.js';

const SAVE_KEY = 'kabasakal_avcisi_kayit_v1';

export const GameState = {
    defeated: [],
    lives: PLAYER.startLives,
    energy: {},
    finished: false,
    form: 'buster',     // son seçilen form: ölünce, boss odasında ve yeni bölümde aynı kalır
    abilities: [],      // güç kapılarından alınan yetenekler (config/abilities.js)
    allWeapons: false,  // POPO hilesi: bütün formlar açık (bosslar yenilmiş sayılmaz)

    load() {
        if (!SAVE_PROGRESS) return;
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return;
            const d = JSON.parse(raw);
            this.defeated = Array.isArray(d.defeated) ? d.defeated.filter((id) => BOSSES[id]) : [];
            this.finished = !!d.finished;
            const ids = Object.values(ABILITIES).map((a) => a.id);
            this.abilities = Array.isArray(d.abilities) ? d.abilities.filter((a) => ids.includes(a)) : [];
            if (typeof d.form === 'string') this.form = d.form;
            this.allWeapons = !!d.allWeapons;
        } catch (e) { /* kayıt bozuksa yok say */ }
    },

    save() {
        if (!SAVE_PROGRESS) return;
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({ defeated: this.defeated, finished: this.finished, abilities: this.abilities, form: this.form, allWeapons: this.allWeapons }));
        } catch (e) { /* gizli sekme vb. */ }
    },

    reset() {
        this.defeated = [];
        this.finished = false;
        this.abilities = [];
        this.allWeapons = false;
        this.form = 'buster';
        this.lives = PLAYER.startLives;
        this.refillEnergy();
        this.save();
    },

    isDefeated(id) { return this.defeated.includes(id); },

    defeat(id) {
        if (BOSSES[id] && !this.defeated.includes(id)) this.defeated.push(id);
        this.save();
    },

    has(ability) { return this.abilities.includes(ability); },

    unlock(ability) {
        if (!this.abilities.includes(ability)) this.abilities.push(ability);
        this.save();
    },

    /** POPO hilesi (PC klavyesi): bütün yetenekler ve formlar açılır. */
    unlockAll() {
        this.abilities = Object.values(ABILITIES).map((a) => a.id);
        this.allWeapons = true;
        this.refillEnergy();
        this.save();
    },

    allBossesDefeated() { return BOSS_ORDER.every((id) => this.defeated.includes(id)); },

    hasWeapon(wid) {
        if (wid === 'buster' || this.allWeapons) return true;
        return BOSS_ORDER.some((id) => BOSSES[id].weapon === wid && this.defeated.includes(id));
    },

    unlockedWeapons() { return WEAPON_ORDER.filter((w) => this.hasWeapon(w)); },

    refillEnergy() {
        for (const w of WEAPON_ORDER) this.energy[w] = ENERGY_MAX;
    }
};

GameState.refillEnergy();
