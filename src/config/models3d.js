// =====================================================================
//  3D MODEL AYARLARI (TEK YER) — sadece 3D sürüm için.
//
//  Şu an tüm modeller koddan üretiliyor (src/three-d/models.js).
//  Kendi .glb modelini koymak için:
//    1) Dosyayı  public/models/  klasörüne koy (ör. public/models/kabasakal.glb)
//    2) Aşağıda ilgili satırda  url: null  yerine  url: 'models/kabasakal.glb'  yaz
//    3) scale ile boyutunu, yaw ile baktığı yönü (radyan) ayarla.
//       Modelin sağa (+x) bakması ve 1 birim = 1 karo (32 px) olması beklenir.
//  Dosya yüklenemezse koddaki model kullanılmaya devam eder.
//
//  Hazır modellerin .glb kopyaları ve önizleme resimleri  models-export/  klasöründe;
//  Blender vb. ile açıp düzenleyip buraya geri koyabilirsin.
// =====================================================================

export const MODELS3D = {
    player:        { url: null, scale: 1, yaw: 0 },
    player_kesici: { url: null, scale: 1, yaw: 0 },
    player_tas: { url: null, scale: 1, yaw: 0 },
    player_elektrik: { url: null, scale: 1, yaw: 0 },
    player_buz: { url: null, scale: 1, yaw: 0 },
    player_ates: { url: null, scale: 1, yaw: 0 },
    player_bomba: { url: null, scale: 1, yaw: 0 },
    boss_kesici:   { url: null, scale: 1, yaw: 0 },
    boss_tas:      { url: null, scale: 1, yaw: 0 },
    boss_elektrik: { url: null, scale: 1, yaw: 0 },
    boss_buz:      { url: null, scale: 1, yaw: 0 },
    boss_ates:     { url: null, scale: 1, yaw: 0 },
    boss_bomba:    { url: null, scale: 1, yaw: 0 },
    boss_doktor1:  { url: null, scale: 1, yaw: 0 },
    boss_doktor2:  { url: null, scale: 1, yaw: 0 },
    boss_doktor3:  { url: null, scale: 1, yaw: 0 },
    enemy_walker:  { url: null, scale: 1, yaw: 0 },
    enemy_flyer:   { url: null, scale: 1, yaw: 0 },
    enemy_turret:  { url: null, scale: 1, yaw: 0 },
    enemy_jumper:  { url: null, scale: 1, yaw: 0 },
    enemy_bomber:  { url: null, scale: 1, yaw: 0 },
    saw:           { url: null, scale: 1, yaw: 0 }
};

/** Kamera ve sahne ayarları. */
export const VIEW3D = {
    fov: 0.62,
    cameraLift: 3.6,       // kameranın Temel Reis'e bakış yüksekliği (karo). Sabit: zıplarken/merdivende açı değişmez             // dikey görüş açısı (radyan). Küçük = daha düz, büyük = daha derin perspektif
    playerAngle: 0.49,    // Temel Reis’in bütün zırhlarla kameraya dönüşü
    crewAngle: 0.79,      // Kabasakalların kameraya dönüşü
    faceCamera: 0.45,      // karakterlerin kameraya ne kadar döndüğü (0 = tam yandan)
    tileDepth: 1,          // zemin bloklarının derinliği (karo)
    detailTiles: true,    // metal, buz ve lav yüzeyleri (false = PNG karo seti)
    backdrop: true,        // kayan tuğla duvar, sütunlar ve parçacıklar
    maxPixelRatio: 2       // telefonda performans için çözünürlük sınırı
};
