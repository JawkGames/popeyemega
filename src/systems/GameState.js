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
    formClears: [],     // v1.4.7: boss kapısına o bölümün formuyla girilip 2. kez yenilen bölümler (gizli bölüm şartı)
    secretDone: false,  // v1.4.7: gizli bölümün dev robotu yenildi
    allWeapons: false,  // POPO hilesi: bütün formlar açık (bosslar yenilmiş sayılmaz)
    boosts: {},         // reklamla geçici alınan yetenekler: id → { ms (kalan; null = bölüm boyu), stage } (kaydedilmez)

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
            this.formClears = Array.isArray(d.formClears) ? d.formClears.filter((id) => BOSSES[id]) : [];
            this.secretDone = !!d.secretDone;
        } catch (e) { /* kayıt bozuksa yok say */ }
    },

    save() {
        if (!SAVE_PROGRESS) return;
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({ defeated: this.defeated, finished: this.finished, abilities: this.abilities, form: this.form, allWeapons: this.allWeapons, formClears: this.formClears, secretDone: this.secretDone }));
        } catch (e) { /* gizli sekme vb. */ }
    },

    reset() {
        this.defeated = [];
        this.finished = false;
        this.abilities = [];
        this.allWeapons = false;
        this.formClears = [];
        this.secretDone = false;
        this.boosts = {};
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

    /** Yetenek şu an kullanılabilir mi (kalıcı ya da reklamla geçici). */
    has(ability) { return this.abilities.includes(ability) || !!this.boosts[ability]; },

    /** Yetenek güç kapısından kalıcı olarak alınmış mı. */
    owns(ability) { return this.abilities.includes(ability); },

    /** Reklam ödülü: yeteneği `ms` süre (null = bu bölüm boyunca) ver. */
    boost(ability, ms, stage) { this.boosts[ability] = { ms, stage }; },

    /** Geçici yetenekleri sil; `keepStage` verilirse o bölümün yetenekleri kalır. */
    clearBoosts(keepStage) {
        for (const [id, b] of Object.entries(this.boosts)) if (!keepStage || b.stage !== keepStage) delete this.boosts[id];
    },

    /** Süreli yeteneklerin süresini azaltır; süresi biten id'leri döner. */
    tickBoosts(delta) {
        const ended = [];
        for (const [id, b] of Object.entries(this.boosts)) {
            if (b.ms == null) continue;
            b.ms -= delta;
            if (b.ms <= 0) { delete this.boosts[id]; ended.push(id); }
        }
        return ended;
    },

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

    /** v1.4.7: bölüm kendi formuyla 2. kez bitti (ikinci tik). */
    formClear(id) {
        if (BOSSES[id] && !this.formClears.includes(id)) this.formClears.push(id);
        this.save();
    },

    /** v1.4.7: gizli bölüm şartları: Doktor yenildi, bütün bölüm güçleri, her bölüm kendi formuyla 2. kez. */
    secretReqs() {
        const powers = Object.values(ABILITIES).map((a) => a.id);
        return {
            doktor: this.finished,
            powers: powers.filter((a) => this.abilities.includes(a)).length, powersMax: powers.length,
            forms: BOSS_ORDER.filter((id) => this.formClears.includes(id)).length, formsMax: BOSS_ORDER.length
        };
    },

    secretOpen() {
        const r = this.secretReqs();
        return r.doktor && r.powers >= r.powersMax && r.forms >= r.formsMax;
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
