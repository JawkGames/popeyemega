# KABASAKAL AVCISI 3D — Babylon.js 3D görünüm + Phaser 4 oyun, mobil uyumlu

Tam oynanır 3D sürüm. Oyun aynı: 6 boss bölümü (istediğin sırayla), her boss yenilince onun silahı
sende kalır, sonra Doktor'un kalesi açılır. Doktor'u (iki aşama) yenince oyun biter.

Farkı görünüşte: bölümler 3D bloklardan, karakterler low-poly 3D modellerden oluşur ve Babylon.js ile
çizilir. Oyun kuralları, fizik, bosslar, silahlar, kayıt ve dokunmatik tuşlar 2D sürümle birebir aynı
(Phaser 4). Bu sayede oyun 2D kadar sağlam oynanır, görüntü 3D olur.

Tüm 3D modeller koddan üretilir (`src/three-d/models.js`), dosya gerekmez. Hazır `.glb` kopyaları
`models-export/` klasöründe. Kendi modelini tek dosyadan (`src/config/models3d.js`) koyabilirsin.

## Çalıştırma

Gerekli: Node.js 18+ (20 veya üstü önerilir)

```bash
npm install        # ilk seferde
npm run dev        # geliştirme sunucusu (telefonda da açılır, aynı Wi-Fi'de terminaldeki Network adresi)
npm run build      # yayın için dist/ klasörü üretir
npm run preview    # build'i yerelde dene
npm run check-levels   # bölüm haritalarını kontrol et (hatalı karakter, ulaşılamayan yer)
```

`dist/` klasörünü herhangi bir statik sunucuya (itch.io, Netlify, GitHub Pages) yükleyebilirsin.
Uygulama mağazası için Capacitor ya da Cordova ile `dist/` klasörünü sarmalayabilirsin.

## 3D görünüm nasıl çalışıyor?

- Arkada Babylon.js tuvali (`#view3d`), önünde şeffaf Phaser tuvali var.
- Phaser oyunu her zamanki gibi çalıştırır. Dünyadaki her nesne (oyuncu, boss, düşman, mermi,
  toplanabilir) her karede 3D sahnede karşılığıyla çizilir (`src/three-d/View3D.js`).
- Can/enerji çubukları, yazılar, menüler ve dokunmatik tuşlar Phaser'da kalır, 3D'nin üstünde görünür.
- Bölüm haritası küp bloklara dönüşür (`src/three-d/level3d.js`). Blok dokuları o bölümün 2D karo
  PNG'sinden alınır, yani `public/assets/tiles/` içindeki karoyu değiştirirsen 3D bloklar da değişir.
- Patlama, kıvılcım, şimşek ve alev efektleri parlayan kartlar olarak çizilir (2D görsellerden).
- Kapı, hareketli platform ve kırılabilir blok, 2D görselleri giydirilmiş 3D kutulardır.

Kamera ve sahne ayarları `src/config/models3d.js` > `VIEW3D`:

| Ayar | Ne yapar |
|---|---|
| `fov` | Görüş açısı. Küçük = daha düz, büyük = daha derin perspektif |
| `faceCamera` | Karakterlerin kameraya ne kadar döndüğü (0 = tam yandan) |
| `tileDepth` | Zemin bloklarının derinliği |
| `backdrop` | Arka plan duvarı ve dekor sütunları açık/kapalı |
| `maxPixelRatio` | Telefonda performans için çözünürlük sınırı (1 = en hızlı) |

## 3D modelleri değiştirme

1. Kendi `.glb` dosyanı `public/models/` klasörüne koy (ör. `public/models/kabasakal.glb`).
2. `src/config/models3d.js` içinde ilgili satırda `url: null` yerine `url: 'models/kabasakal.glb'` yaz.
3. Gerekirse `scale` ile boyutunu, `yaw` ile baktığı yönü (radyan) ayarla.

Model sağa (+x) bakmalı, 1 birim = 1 karo (32 piksel) olmalı. Model kutusunun ortasına göre
yerleştirilir. Dosya yüklenemezse koddaki model kullanılır, oyun bozulmaz.

Hazır modelleri düzenlemek için: `models-export/` içindeki `.glb` dosyasını Blender gibi bir programda
aç, değiştir, `public/models/` klasörüne kaydet ve yukarıdaki gibi bağla.

Modelleri yeniden dışa aktarmak için: `npm run dev` çalıştır, tarayıcıda `/export3d.html` sayfasını aç.
Her model için GLB ve PNG indirme düğmesi var (koddaki modeli değiştirdiysen buradan yeni GLB alırsın).

## Hazır 3D modeller (`models-export/`)

| Grup | Modeller |
|---|---|
| Oyuncu | `player.glb` (yuvarlak beyaz kahraman, silah rengine boyanır) |
| Bosslar | `boss_kesici.glb`, `boss_tas.glb`, `boss_elektrik.glb`, `boss_buz.glb`, `boss_ates.glb`, `boss_bomba.glb` |
| Doktor | `boss_doktor1.glb` (yürüyen makine), `boss_doktor2.glb` (uçan kapsül) |
| Düşmanlar | `enemy_walker.glb`, `enemy_flyer.glb`, `enemy_turret.glb`, `enemy_jumper.glb`, `enemy_bomber.glb`, `saw.glb` |
| Mermiler | `bullet.glb`, `enemy_bullet.glb`, `cutter.glb`, `rock.glb`, `rock_frag.glb`, `ice_shard.glb`, `fireball.glb`, `bomb.glb`, `missile.glb` |
| Nesneler | `checkpoint.glb` |
| Toplanabilirler | `pickup_hp_s.glb`, `pickup_hp_l.glb`, `pickup_en_s.glb`, `pickup_en_l.glb`, `pickup_1up.glb` |

Her modelin önizleme resmi `models-export/onizleme/` içinde, hepsi bir arada `models-export/hepsi.png`.

## Kontroller

| İşlem | Klavye | Dokunmatik |
|---|---|---|
| Yürü / merdiven | Ok tuşları veya WASD | Sol alttaki yön tuşu |
| Zıpla (basılı tut = yüksek) | Space / Z / K | ZIPLA |
| Ateş | X / J / Shift | ATEŞ |
| Silah değiştir | Q / E | ◀ ▶ |
| Duraklat + silah menüsü | Enter / Esc / P | Üstteki II |

Gamepad de çalışır. Dokunmatik tuşlar sadece dokunmatik cihazda görünür
(`src/config/game.js` > `TOUCH.show`). Tuş yerleri `src/scenes/TouchScene.js` > `LAYOUT`.
Telefon dikey tutulursa "yan çevir" uyarısı çıkar. Oyun ekrana sığacak şekilde ölçeklenir.

## Bosslar, silahlar, zayıflıklar

| Boss | Bölüm özelliği | Verdiği silah | Zayıf olduğu silah |
|---|---|---|---|
| KESİCİ KABASAKAL | testereler, taşıyan bantlar, dikenler | KESİCİ BIÇAK (bumerang) | ŞİMŞEK |
| KOCA KABASAKAL | yerde taşlar, hareketli platformlar; boss taşları kaldırıp atar, yere vurunca seni sersemletir | TAŞ KALDIR (taşı kaldır, fırlat) | BOMBA |
| ELEKTRİK KABASAKAL | dikey bölüm, merdivenler, yanıp sönen elektrik ışınları | ŞİMŞEK (3 delici yıldırım) | BUZ IŞINI |
| BUZ KABASAKAL | kaygan buz zemin, dikenler; boss mermilerinden kaçar | BUZ IŞINI (düşmanı dondurur) | ATEŞ KALKANI |
| ATEŞ KABASAKAL | lav, yerden fışkıran ateş sütunları | ATEŞ KALKANI (dönen ateş topları) | TAŞ KALDIR |
| BOMBA BLUTO | kırılabilir bloklar, bombacılar | BOMBA (kırılabilir blokları da kırar) | KESİCİ BIÇAK |
| DOKTOR (1. aşama makine) | son bölüm, hepsinin karışımı | — | BOMBA |
| DOKTOR (2. aşama kapsül) | ışınlanır, 8 yöne ateş eder | — | KESİCİ BIÇAK, BUZ IŞINI |

Etkileşimler: taşları sadece TAŞ KALDIR alabilir, BOMBA taşları ve `B` blokları patlatır, KOCA KABASAKAL
odadaki taşları kaldırıp sana atar. Kırılabilir blokların içinde gizli ödüller var.

Hasar tablosu: `src/config/weapons.js` > `BOSS_DAMAGE`. Silah adı, renk ve enerji maliyeti de orada.

## Nereyi değiştiririm?

| Ne | Dosya |
|---|---|
| Boss adları, renkleri, can, temas hasarı | `src/config/bosses.js` |
| Silah adları, maliyet, hasar tablosu | `src/config/weapons.js` |
| Oyun adı, zıplama, hız, can, yer çekimi, ses, kayıt | `src/config/game.js` |
| Ekrandaki tüm yazılar | `src/config/texts.js` |
| 3D modeller ve kamera | `src/config/models3d.js` |
| 2D görseller (karo, efekt, yedek) | `src/config/assets.js` |
| Bölüm haritaları | `src/levels/*.js` (karakter tablosu `src/levels/legend.js`) |
| Boss yapay zekası | `src/bosses/*.js` |
| Düşmanlar | `src/entities/Enemy.js` |
| Silah davranışları | `src/weapons/PlayerWeapons.js` |

## 2D görselleri değiştirme (efektler, kutular, bloklar ve 2D yedek)

1. PNG dosyanı `public/assets/` klasörüne koy (ör. `public/assets/kabasakal.png`).
2. `src/config/assets.js` içinde ilgili satırda `url` değerini kendi dosyanla değiştir.
3. Tek kare (animasyonsuz) görsel koyduysan o satırdaki `frames`, `fps`, `poses` alanlarını sil.

Görsel otomatik olarak o satırdaki `w` x `h` boyutuna ölçeklenir, çarpışma kutusu değişmez.
Dosya bulunamazsa ya da `url: null` yazarsan oyun basit renkli şekli çizer, oyun bozulmaz.

Kareli görseller (sprite sheet): kareler soldan sağa yan yana, her kare `w` x `h`.
Oyuncu ve bosslar duruma göre kare seçer (`poses`):

| Kim | Kareler (soldan sağa) |
|---|---|
| Oyuncu (7 kare) | 0 dur, 1-2-3 koş, 4 zıpla, 5 tırman, 6 ateş |
| 6 Kabasakal (4 kare) | 0 dur, 1 yürü, 2 zıpla, 3 saldır |
| Doktor makinesi, kapsül, düşmanlar, mermiler | kareler sırayla döner (`fps` hızında) |
| Patlama (6 kare) | bir kez oynar |

Zemin karoları: her bölümün kendi 256x32 PNG'si var (`public/assets/tiles/tiles_<bölüm>.png`),
soldan sağa 8 kare (32x32): zemin, buz, sola bant, sağa bant, tek yönlü platform, merdiven, diken, lav.
`TILESET.perStage` içinden değiştirilir; `TILESET.url` verirsen tüm bölümler o tek seti kullanır.

## Hazır görseller listesi

| Grup | Dosyalar (`public/assets/sprites/`) |
|---|---|
| Oyuncu | `player.png` (yuvarlak beyaz kahraman, silah rengine boyanır) |
| Bosslar | `boss_kesici.png`, `boss_tas.png`, `boss_elektrik.png`, `boss_buz.png`, `boss_ates.png`, `boss_bomba.png` |
| Doktor | `boss_doktor1.png` (yürüyen makine), `boss_doktor2.png` (uçan kapsül) |
| Düşmanlar | `enemy_walker.png`, `enemy_flyer.png`, `enemy_turret.png`, `enemy_jumper.png`, `enemy_bomber.png`, `saw.png` |
| Mermiler | `bullet.png`, `enemy_bullet.png`, `cutter.png`, `rock.png`, `rock_frag.png`, `bolt.png`, `ice_shard.png`, `fireball.png`, `flame.png`, `bomb.png`, `missile.png` |
| Efektler | `explosion.png` (6 kare), `spark.png` |
| Nesneler | `platform.png`, `door.png`, `breakable.png`, `checkpoint.png` |
| Toplanabilirler | `pickup_hp_s.png`, `pickup_hp_l.png`, `pickup_en_s.png`, `pickup_en_l.png`, `pickup_1up.png` |
| Zemin karoları (`public/assets/tiles/`) | `tiles_kesici.png`, `tiles_tas.png`, `tiles_elektrik.png`, `tiles_buz.png`, `tiles_ates.png`, `tiles_bomba.png`, `tiles_doktor.png` |

Arayüz (can/enerji çubukları, dokunmatik tuşlar, yazılar) kodla çiziliyor, dosya gerektirmez.

## Bölüm düzenleme

Her bölüm 20x12 karakterlik ekranlardan oluşur. `layout` ekranların yerleşimidir
(yan yana = sağa doğru, alt alta = dikey bölüm, `null` = dolu duvar).

```js
layout: [['a1', 'a2', 'arena']],
screens: {
    a1: [
        "....................",
        // ... toplam 12 satır, her satır 20 karakter
    ]
}
```

Karakterler (tam liste `src/levels/legend.js`):
`#` zemin, `=` buz, `-` tek yönlü platform, `<` `>` bant, `H` merdiven, `^` diken, `~` lav,
`B` kırılabilir blok, `R` taş, `M` `V` hareketli platform, `Z` elektrik ışını, `F` ateş sütunu,
`C` kontrol noktası, `D` boss kapısı, `P` oyuncu, `X` boss,
`w` `f` `t` `j` `b` `s` düşmanlar, `h` `+` `e` `E` `1` toplanabilirler.

Değiştirdikten sonra `npm run check-levels` çalıştır: satır uzunluğu, bilinmeyen karakter ve
ulaşılamayan kapı gibi hataları gösterir. Çarpışma kutularını görmek için
`src/config/game.js` > `DEBUG_PHYSICS = true`.

## Kayıt

Yenilen bosslar tarayıcıya kaydedilir. Bölüm seçme ekranında sağ alttaki **KAYDI SİL**'e iki kez
dokunarak sıfırlayabilirsin.

## Klasör yapısı

```
src/
  main.js            oyun ayarları
  config/            tüm ayarlar ve isimler (tek yer)
  levels/            bölüm haritaları
  scenes/            açılış, bölüm seçme, oyun, duraklatma, oyun sonu, bitiş, dokunmatik tuşlar
  entities/          oyuncu, mermiler, düşmanlar, platformlar, tuzaklar, toplanabilirler
  bosses/            6 boss + Doktor
  weapons/           oyuncu silahları
  systems/           kontroller, kayıt, ses, harita okuma, efektler, animasyonlar
  three-d/           3D görünüm (View3D.js), 3D bölüm (level3d.js), modeller (models.js), GLB aracı
public/assets/       piksel sanat görseller (sprites/) ve zemin karoları (tiles/)
  ui/                can ve enerji çubukları
models-export/       hazır 3D modeller (.glb) ve önizlemeleri
export3d.html        modelleri GLB/PNG olarak indirme sayfası (npm run dev ile)
tools/check-levels.mjs   bölüm kontrol aracı
```

Teknoloji: Babylon.js 9 (3D), Phaser 4.3 (oyun), Vite. Sesler kod içinde üretilir, dosya gerekmez.

## Görselleri yeniden üretme (isteğe bağlı)

Piksel sanatın tamamı `tools/art/` içindeki Python koduyla çizildi (Pillow gerekir).
Renkleri ya da şekilleri koddan değiştirip yeniden üretmek için:

```bash
pip install pillow
node -e "import('./src/levels/index.js').then(m=>{const o={};for(const[k,v]of Object.entries(m.LEVELS))o[k]=v.theme;require('fs').writeFileSync('themes.json',JSON.stringify(o))})"
python3 tools/art/build.py public/assets themes.json
```
