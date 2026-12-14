// =====================================================================
//  GÖRSEL ANAHTARLARI (TEK YER)
//
//  Tüm görseller public/assets/sprites/ altında piksel sanat PNG olarak hazır.
//  Kendi görselini koymak için:
//    1) PNG dosyasını  public/assets/  klasörüne koy
//    2) İlgili satırda  url  değerini kendi dosyanla değiştir
//    3) Tek kare (animasyonsuz) görsel koyduysan  frames, fps, poses  alanlarını sil
//  url: null yaparsan oyun o anahtar için basit renkli şekli çizer (shape/color).
//  Görsel, w x h boyutuna otomatik ölçeklenir; çarpışma kutusu değişmez.
//
//  frames: yan yana kaç kare var (her kare w x h).  fps: animasyon hızı.
//  poses:  karakterin durumuna göre hangi kareler (oyuncu: dur/koş/zıpla/tırman/ateş,
//          boss: dur/yürü/zıpla/saldır). poses yoksa kareler sırayla döner.
//  once:   animasyon bir kez oynar (patlama).
//
//  shape: 'circle' | 'rect' | 'diamond' | 'tri'  (url: null iken kullanılan yedek şekil)
//  face:  true ise yedek şekilde bakılan yönü gösteren göz çizilir
// =====================================================================

export const ASSETS = {
    // --- Oyuncu -------------------------------------------------------
    player:        { url: 'assets/sprites/player.png', shape: 'circle', w: 28, h: 28, color: 0xffffff, face: true, frames: 7, fps: 6, poses: { idle: [0], run: [1, 2, 3, 2], jump: [4], climb: [5], shoot: [6] } },

    // --- Bosslar (renkleri config/bosses.js ile aynı tut) -------------
    boss_kesici:   { url: 'assets/sprites/boss_kesici.png', shape: 'rect', w: 40, h: 44, color: 0xb8c0cc, face: true, frames: 4, fps: 6, poses: { idle: [0], move: [0, 1], jump: [2], attack: [3] } },
    boss_tas:      { url: 'assets/sprites/boss_tas.png', shape: 'rect', w: 52, h: 52, color: 0x8b5a2b, face: true, frames: 4, fps: 6, poses: { idle: [0], move: [0, 1], jump: [2], attack: [3] } },
    boss_elektrik: { url: 'assets/sprites/boss_elektrik.png', shape: 'rect', w: 40, h: 44, color: 0xffe12e, face: true, frames: 4, fps: 6, poses: { idle: [0], move: [0, 1], jump: [2], attack: [3] } },
    boss_buz:      { url: 'assets/sprites/boss_buz.png', shape: 'rect', w: 40, h: 44, color: 0x9fe6ff, face: true, frames: 4, fps: 6, poses: { idle: [0], move: [0, 1], jump: [2], attack: [3] } },
    boss_ates:     { url: 'assets/sprites/boss_ates.png', shape: 'rect', w: 42, h: 46, color: 0xff5a1e, face: true, frames: 4, fps: 6, poses: { idle: [0], move: [0, 1], jump: [2], attack: [3] } },
    boss_bomba:    { url: 'assets/sprites/boss_bomba.png', shape: 'rect', w: 44, h: 46, color: 0x3c3c48, face: true, frames: 4, fps: 6, poses: { idle: [0], move: [0, 1], jump: [2], attack: [3] } },
    boss_doktor1:  { url: 'assets/sprites/boss_doktor1.png', shape: 'rect', w: 112, h: 80, color: 0x7a2fd0, face: true, frames: 2, fps: 6 },
    boss_doktor3:  { url: null, shape: 'rect', w: 92, h: 116, color: 0x7a2fd0, face: true },
    boss_doktor2:  { url: 'assets/sprites/boss_doktor2.png', shape: 'circle', w: 56, h: 56, color: 0xb05cff, face: true, frames: 2, fps: 6 },

    // --- Düşmanlar ----------------------------------------------------
    enemy_walker:  { url: 'assets/sprites/enemy_walker.png', shape: 'rect', w: 26, h: 24, color: 0xe04848, face: true, frames: 2, fps: 6 },
    enemy_flyer:   { url: 'assets/sprites/enemy_flyer.png', shape: 'diamond', w: 26, h: 20, color: 0xff8ad8, frames: 2, fps: 6 },
    enemy_turret:  { url: 'assets/sprites/enemy_turret.png', shape: 'rect', w: 28, h: 22, color: 0x2fa84f, frames: 2, fps: 6 },
    enemy_jumper:  { url: 'assets/sprites/enemy_jumper.png', shape: 'rect', w: 24, h: 24, color: 0xffa23a, face: true, frames: 2, fps: 6 },
    enemy_bomber:  { url: 'assets/sprites/enemy_bomber.png', shape: 'rect', w: 26, h: 28, color: 0x707088, face: true, frames: 2, fps: 6 },
    enemy_hatch:   { url: null, shape: 'rect', w: 28, h: 22, color: 0x2a6fd0 },
    enemy_clam:    { url: null, shape: 'diamond', w: 24, h: 20, color: 0x8aa0c8 },
    enemy_shielder:{ url: null, shape: 'rect', w: 24, h: 30, color: 0x3a5a90, face: true },
    enemy_eye:     { url: null, shape: 'circle', w: 24, h: 24, color: 0x2fc0ff, face: true },
    enemy_lava:    { url: null, shape: 'circle', w: 22, h: 22, color: 0xff5a14 },
    enemy_popper:  { url: null, shape: 'rect', w: 22, h: 28, color: 0x5a8a3a, face: true },
    enemy_crawler: { url: null, shape: 'rect', w: 28, h: 16, color: 0x7a5ad0, face: true },
    enemy_walker_rock: { url: null, shape: 'rect', w: 26, h: 24, color: 0x9a7a52, face: true },
    enemy_propeller: { url: null, shape: 'circle', w: 24, h: 24, color: 0x2f9a5a, face: true },
    enemy_plane:   { url: null, shape: 'diamond', w: 32, h: 16, color: 0xa9c6dd, face: true },
    saw:           { url: 'assets/sprites/saw.png', shape: 'circle', w: 30, h: 30, color: 0xd0d0d8, frames: 4, fps: 16 },

    // --- Mermiler / efektler ------------------------------------------
    bullet:        { url: 'assets/sprites/bullet.png', shape: 'circle', w: 9,  h: 9,  color: 0xffffaa },
    enemy_bullet:  { url: 'assets/sprites/enemy_bullet.png', shape: 'circle', w: 9,  h: 9,  color: 0xff6060 },
    cutter:        { url: 'assets/sprites/cutter.png', shape: 'tri',    w: 20, h: 20, color: 0xe8eef8, frames: 4, fps: 16 },
    rock:          { url: 'assets/sprites/rock.png', shape: 'rect',   w: 32, h: 32, color: 0x9a6b3c },
    pickaxe:       { url: null, shape: 'tri',    w: 18, h: 18, color: 0xb0b8c8 },
    rock_frag:     { url: 'assets/sprites/rock_frag.png', shape: 'rect',   w: 12, h: 12, color: 0x9a6b3c },
    bolt:          { url: 'assets/sprites/bolt.png', shape: 'diamond', w: 26, h: 12, color: 0xfff35c, frames: 2, fps: 12 },
    ice_shard:     { url: 'assets/sprites/ice_shard.png', shape: 'diamond', w: 20, h: 12, color: 0xc8f4ff },
    fireball:      { url: 'assets/sprites/fireball.png', shape: 'circle', w: 16, h: 16, color: 0xff7a1a, frames: 2, fps: 10 },
    flame:         { url: 'assets/sprites/flame.png', shape: 'tri',    w: 22, h: 30, color: 0xff4a10, frames: 3, fps: 10 },
    bomb:          { url: 'assets/sprites/bomb.png', shape: 'circle', w: 16, h: 16, color: 0x222228, frames: 2, fps: 8 },
    explosion:     { url: 'assets/sprites/explosion.png', shape: 'circle', w: 64, h: 64, color: 0xffd040, frames: 6, fps: 18, once: true },
    spark:         { url: 'assets/sprites/spark.png', shape: 'circle', w: 8,  h: 8,  color: 0xffffff },
    charge_shot:   { url: null, shape: 'circle', w: 20, h: 20, color: 0xfff07a },
    missile:       { url: 'assets/sprites/missile.png', shape: 'diamond', w: 20, h: 12, color: 0xff3060, frames: 2, fps: 12 },

    // --- Nesneler -----------------------------------------------------
    platform:      { url: 'assets/sprites/platform.png', shape: 'rect', w: 96, h: 16, color: 0xc49a3c },
    door:          { url: 'assets/sprites/door.png', shape: 'rect', w: 32, h: 32, color: 0x5560a0 },
    breakable:     { url: 'assets/sprites/breakable.png', shape: 'rect', w: 32, h: 32, color: 0xa07850 },
    ice_block:     { url: null, shape: 'rect', w: 32, h: 32, color: 0x9fdcf6 },
    blink_block:   { url: null, shape: 'rect', w: 32, h: 32, color: 0x58e0ff },
    steel_block:   { url: null, shape: 'rect', w: 32, h: 32, color: 0x8496ae },
    gate_block:    { url: null, shape: 'rect', w: 32, h: 32, color: 0x3c4a66 },
    switch_block:  { url: null, shape: 'rect', w: 32, h: 32, color: 0x3fbf62 },
    gun_platform:  { url: null, shape: 'rect', w: 96, h: 16, color: 0x8a96a8 },
    drop_platform: { url: null, shape: 'rect', w: 64, h: 16, color: 0xd08a3c },
    power_door:    { url: null, shape: 'rect', w: 40, h: 64, color: 0x34465f },
    checkpoint:    { url: 'assets/sprites/checkpoint.png', shape: 'rect', w: 8,  h: 32, color: 0x40ff90, frames: 2, fps: 3 },

    // --- Toplanabilirler ----------------------------------------------
    pickup_hp_s:   { url: 'assets/sprites/pickup_hp_s.png', shape: 'rect', w: 12, h: 12, color: 0xff4a6a, frames: 2, fps: 6 },
    pickup_hp_l:   { url: 'assets/sprites/pickup_hp_l.png', shape: 'rect', w: 20, h: 20, color: 0xff4a6a, frames: 2, fps: 6 },
    pickup_en_s:   { url: 'assets/sprites/pickup_en_s.png', shape: 'diamond', w: 12, h: 12, color: 0x4ad0ff, frames: 2, fps: 6 },
    pickup_en_l:   { url: 'assets/sprites/pickup_en_l.png', shape: 'diamond', w: 20, h: 20, color: 0x4ad0ff, frames: 2, fps: 6 },
    pickup_1up:    { url: 'assets/sprites/pickup_1up.png', shape: 'circle', w: 22, h: 22, color: 0x6aff6a, frames: 2, fps: 6 }
};

/**
 * Karo görselleri. Her bölümün kendi 256x32 karo seti var (public/assets/tiles/).
 * 8 karo yan yana (her biri 32x32):
 *   sıra: zemin, buz, bant-sol, bant-sağ, tek-yönlü platform, merdiven, diken, lav
 * url: tüm bölümler için tek karo seti kullanmak istersen buraya yaz (perStage'i ezer).
 * perStage: bölüm id'si -> dosya. Bir satırı null yaparsan o bölüm renkli şekillerle çizilir.
 */
export const TILESET = {
    url: null,
    perStage: {
        kesici:   'assets/tiles/tiles_kesici.png',
        tas:      'assets/tiles/tiles_tas.png',
        elektrik: 'assets/tiles/tiles_elektrik.png',
        buz:      'assets/tiles/tiles_buz.png',
        ates:     'assets/tiles/tiles_ates.png',
        bomba:    'assets/tiles/tiles_bomba.png',
        doktor:   'assets/tiles/tiles_doktor.png'
    }
};
