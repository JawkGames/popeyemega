# Popeye Mega (eski adı: Kabasakal Avcısı 3D)

> Geliştirmeye başlamadan önce **[ROADMAP.md](ROADMAP.md)** (tasarım kuralları ve yapılacaklar) ve
> **[CLAUDE.md](CLAUDE.md)** (komutlar, kod haritası) dosyalarını oku.

Temel Reis'in mavi denizci zırhıyla başla. Açılıştaki oklarla altı özel zırhı da inceleyebilirsin.
Önizleme kayıt dosyasını değiştirmez. Bir Kabasakal'ı yendiğinde silahı ve ona bağlı zırh açılır.
Q ve E, duraklatma menüsü veya dokunmatik oklarla zırh değiştirebilirsin.
Altı bölümü tamamlayınca Doktor'un iki aşamalı kalesi açılır.

Oynanabilir sürüm için `play/` klasörünü bir statik HTTP sunucusunda aç.
Örneğin proje kökünde `python3 -m http.server 3000 --directory play` çalıştır.

## Bölüm rotaları

Bölüm uzunlukları 1987 klasiğinin yürüme süresine göre ayarlandı: ana bölümlerde 11–17 ekran ve ikişer kontrol noktası, Doktor’un kalesi en uzunu: 26 ekran ve dört kontrol noktası. Kalenin ortasındaki Güç yolunda her ekran bir bossun silahını ister. Ekran başına ortalama iki düşman düşer. Sayılara dikey geçişler ve boss odaları dahil. Sağ üstteki gösterge bulunduğun etabı ve kalan etap sayısını takip etmeni sağlar. Yeşil işaretleri geçince yeni bir kontrol noktası açılır. Canın kaldığı sürece son işaretten devam edersin. Tüm canlar bitince tekrar denemek bölümü baştan başlatır.

`src/levels/` dosyalarında `sections` dizisi ilk etabın ve soldan sağa sıralanan her kontrol noktasının adını içerir. Haritadaki `null` alanlar oynanabilir ekran sayısına dahil edilmez.

## Kapı muhafızı ve bosslar

Son kapıdaki yaylı muhafızın 6 canı var. Kırmızı göze veya çevresindeki metal halkaya nişan al. Gövdeye isabet eden atış muhafızı 0,65 saniye durdurur. Bu sırada kısa bir sıçrayışla göz hizasından ateş edebilirsin. Temas 7 can götürür.

Bosslar ilk saldırıdan önce kısa bir süre bekler. Kesici, Ateş, Elektrik ve Bombacı üç saldırı turunda bir yer değiştirir. Buz her üçüncü turda kayar. Hareket hazırlığını gördüğünde yön değiştirmek kaçmayı kolaylaştırır.

## Çalıştırma

Gerekli: Node.js 20.19+ veya 22.12+

```bash
npm ci        # ilk seferde
npm run dev        # geliştirme sunucusu (telefonda da açılır, aynı Wi-Fi'de terminaldeki Network adresi)
npm run build      # yayın için dist/ klasörü üretir
npm run preview    # build'i yerelde dene
npm run check-models   # 3D modelleri ve dışa aktarılan dosyaları doğrula
npm run check-levels   # bölüm haritalarını kontrol et (hatalı karakter, ulaşılamayan yer)
```

`dist/` klasörünü herhangi bir statik sunucuya (itch.io, Netlify, GitHub Pages) yükleyebilirsin.
Uygulama mağazası için Capacitor ya da Cordova ile `dist/` klasörünü sarmalayabilirsin.

## 3D görünüm nasıl çalışıyor?

- Arkada Babylon.js tuvali (`#view3d`), önünde şeffaf Phaser tuvali var.
- Phaser oyunu her zamanki gibi çalıştırır. Dünyadaki her nesne (oyuncu, boss, düşman, mermi,
  toplanabilir) her karede 3D sahnede karşılığıyla çizilir (`src/three-d/View3D.js`).
- Menüler ve can göstergeleri HTML/CSS ile çizilir. Dokunmatik kontroller Phaser tuvalindedir.
- `src/three-d/crew.js` karakterleri, `machines.js` araçları, robotları ve nesneleri üretir.
  `workshop.js` birlikte hareket eden parçaları malzemeye göre birleştirir ve köşe renklerine gölge ekler.
- `surfaces.js` bölüm temasına göre metal, buz, lav, kapı, platform ve blok dokularını oluşturur.
  `backdrop.js` kamerayla kayan tuğla duvarı ve farklı derinliklerdeki 3D sütunları oluşturur.
  `vista.js` her bölüme özgü uzak manzarayı ve orta katmanı (vinçler, kayalıklar, trafo direkleri,
  buzullar, yanardağ, cephanelik, laboratuvar tüpleri) bir kez boyar; üç katman ayrı hızlarda kayar.
  Uzak sis bölümün ufuk rengini, kenar ışığı bölümün vurgu rengini alır.
  `effects.js` temas gölgelerini ve ışık efektlerini üretir.
- `public/assets/world/` içindeki liman ve iki adet 2×2 manzara atlası yalnızca menü ve geçiş ekranlarında `src/ui/menu.css` üzerinden kullanılır.
  `public/assets/portraits/` içindeki WebP portreleri GLB aracıyla alınan PNG'lerden türetilir.

Kamera ve sahne ayarları `src/config/models3d.js` > `VIEW3D`:

| Ayar | Ne yapar |
|---|---|
| `fov` | Görüş açısı. Küçük = daha düz, büyük = daha derin perspektif |
| `playerAngle` | Temel Reis’in oyun içinde tüm zırhlardaki kameraya dönüşü (radyan) |
| `crewAngle` | Kabasakalların kameraya dönüşü |
| `faceCamera` | Diğer modellerin kameraya ne kadar döndüğü (0 = tam yandan) |
| `tileDepth` | Zemin bloklarının derinliği |
| `backdrop` | Bölüme özgü manzarayı, tuğla duvarı, sütunları ve parçacıkları açar |
| `detailTiles` | Ayrıntılı yüzeyler kullanır. Kapatınca eski PNG karolarını ve kutu dokularını kullanır |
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
Tarayıcısız: `node tools/export-models.mjs --png enemy_turret` (GLB ve önizleme PNG'si yazar).

## Hazır 3D modeller (`models-export/`)

| Grup | Modeller |
|---|---|
| Oyuncu | `player.glb` (Temel Reis) |
| Özel zırhlar | `player_kesici.glb`, `player_tas.glb`, `player_elektrik.glb`, `player_buz.glb`, `player_ates.glb`, `player_bomba.glb` |
| Bosslar | `boss_kesici.glb`, `boss_tas.glb`, `boss_elektrik.glb`, `boss_buz.glb`, `boss_ates.glb`, `boss_bomba.glb` |
| Doktor | `boss_doktor1.glb` (yürüyen makine), `boss_doktor2.glb` (uçan kapsül) |
| Düşmanlar | `enemy_walker.glb`, `enemy_flyer.glb`, `enemy_turret.glb`, `enemy_jumper.glb`, `enemy_bomber.glb`, `saw.glb`, `enemy_hatch.glb`, `enemy_clam.glb`, `enemy_shielder.glb`, `enemy_eye.glb`, `enemy_lava.glb`, `enemy_popper.glb`, `enemy_crawler.glb`, `enemy_propeller.glb`, `enemy_plane.glb`, `enemy_walker_rock.glb` |
| Mermiler | `bullet.glb`, `enemy_bullet.glb`, `cutter.glb`, `rock.glb`, `rock_frag.glb`, `ice_shard.glb`, `fireball.glb`, `bomb.glb`, `missile.glb`, `pickaxe.glb`, `charge_shot.glb` |
| Nesneler | `checkpoint.glb`, `blink_block.glb`, `drop_platform.glb`, `gun_platform.glb`, `power_door.glb` |
| Toplanabilirler | `pickup_hp_s.glb`, `pickup_hp_l.glb`, `pickup_en_s.glb`, `pickup_en_l.glb`, `pickup_1up.glb` |

Her modelin önizleme resmi `models-export/onizleme/` içinde, hepsi bir arada `models-export/hepsi.png`.

## Kontroller

| İşlem | Klavye | Dokunmatik |
|---|---|---|
| Yürü / merdiven | Ok tuşları veya WASD | Kayan joystick: sol yarıda nereye dokunursan orada çıkar |
| Zıpla (basılı tut = yüksek) | Space / Z / K | ZIPLA |
| Ateş | X / J / Shift | ATEŞ |
| Silah değiştir | Q / E | Sağdaki silah tuşuna dokun |
| Karakter listesi | F / Tab (1-7 seç, Esc kapat) | Silah tuşunu basılı tut |
| Duraklat + silah menüsü | Enter / Esc / P | Üstteki II |
| Özel (tut / buz yolu) | C / L | ÖZEL (açılınca görünür) |
| Şarjlı vuruş | Ateşi basılı tut, bırak | ATEŞ basılı tut |
| Atılma (atılırken vurulmazsın) | V / U ya da aynı yöne iki kez seri | ATIL (açılınca görünür) |
| Çift zıplama / jetpack | Havada zıpla / basılı tut | ZIPLA |
| Güç kapısına gir | Kapının önünde yukarı | Yukarı |
| Hile: bütün yetenek ve formlar | P-O-P-O yaz (her ekranda) | yok |
| Uzak kamera + ışınlanma (test) | M: uzaklaş, ok/WASD kaydır, teker yakınlaş, tıkla: ışınlan | yok (uygulamada kapalı) |

Yetenekler her bölümdeki güç kapısından açılır (o bölümün bossunun formuyla girilir), sonra her formda çalışır.

Gamepad de çalışır. Dokunmatik tuşlar sadece dokunmatik cihazda görünür
(`src/config/game.js` > `TOUCH.show`). Tuş yerleri `src/scenes/TouchScene.js` > `LAYOUT`.
Telefon dikey tutulursa "yan çevir" uyarısı çıkar. Oyun ekrana sığacak şekilde ölçeklenir.

## Bosslar, silahlar, zayıflıklar

| Boss | Bölüm özelliği | Verdiği silah | Zayıf olduğu silah |
|---|---|---|---|
| KESİCİ KABASAKAL | testereler, taşıyan bantlar, dikenler | KESİCİ BIÇAK (bumerang) | TAŞ KALDIR |
| KOCA KABASAKAL | yerde taşlar, hareketli platformlar; boss taşları kaldırıp atar, yere vurunca seni sersemletir | TAŞ KALDIR (taşı kaldır, fırlat) | BOMBA |
| ELEKTRİK KABASAKAL | dikey bölüm, merdivenler, yanıp sönen elektrik ışınları | ŞİMŞEK (3 delici yıldırım) | KESİCİ BIÇAK |
| BUZ KABASAKAL | kaygan buz zemin, dikenler; boss mermilerinden kaçar | BUZ IŞINI (düşmanı dondurur) | ŞİMŞEK |
| ATEŞ KABASAKAL | lav, yerden fışkıran ateş sütunları | ATEŞ KALKANI (dönen ateş topları) | BUZ IŞINI |
| BOMBACI KABASAKAL | kırılabilir bloklar, bombacılar | BOMBA (kırılabilir blokları da kırar) | ATEŞ KALKANI |
| DOKTOR (1. aşama makine) | son bölüm, hepsinin karışımı | — | BOMBA |
| DOKTOR (2. aşama kapsül) | ışınlanır, 8 yöne ateş eder | — | KESİCİ BIÇAK, BUZ IŞINI |

Etkileşimler: taşları sadece TAŞ KALDIR alabilir, BOMBA taşları ve `B` blokları patlatır, KOCA KABASAKAL
odadaki taşları kaldırıp sana atar. Kırılabilir blokların içinde gizli ödüller var.

### Bölüm üstünlükleri

Bir bossu iyi yenen silah, o bossun bölümünde de işe yarar (`src/systems/WeaponPerks.js`):

| Silah | Bölüm | Ne yapar |
|---|---|---|
| KESİCİ BIÇAK | Elektrik | Elektrik ışınının kablosunu keser, ışın bir daha yanmaz |
| ŞİMŞEK | Buz | Buz kütlelerini (`I`) çatlatır; içlerinde enerji ve can var |
| BUZ IŞINI | Ateş | Lavı ve ateş sütunlarını 8 saniye dondurur, üstüne basılır; lav üstünde gizli ödüller var |
| ATEŞ KALKANI | Bombacı | Barut sandıklarını (`B`) zincirleme patlatır, bombacıları tek vuruşta yakar |
| BOMBA | Taş | Taşları ve çatlak duvarları (`B`) patlatır |
| TAŞ KALDIR | Kesici | Fırlatılan taş, başka silahın işlemediği testereleri kırar; testerelerin yanında taş var |

Hasar tablosu: `src/config/weapons.js` > `BOSS_DAMAGE`. Silah adı, renk ve enerji maliyeti de orada.

Düşmana hasar (`ENEMY_DAMAGE`): MERMİ 2, KESİCİ 3, ŞİMŞEK 3, BUZ 2, ATEŞ 4, TAŞ 5, BOMBA 5, ŞARJLI VURUŞ 10.
Küçük düşmanların canı 2 (her silah tek vurur); orta düşmanlar 5-10 can (mermi 3-5, özel silah 2-4 vuruş).
Bir bölümde o bölüm bossunu en iyi yenen silah o bölümün düşmanlarına 2 kat vurur (`STAGE_WEAK`).
ŞİMŞEK 4 atış yapar: 2 ileri, 1 tam yukarı, 1 tam aşağı (sarı).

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
| Düşmanlar | `src/entities/Enemy.js` (ayar tablosu `B`) |
| Silah davranışları | `src/weapons/PlayerWeapons.js` |

## Phaser kareleri ve yedek dokular

Phaser bu görselleri nesne boyutu, animasyon karesi ve poz takibi için kullanır.
3D karakterleri değiştirmek için yukarıdaki model ayarlarını kullan.
Kutu ve karo PNG'lerini görmek için `VIEW3D.detailTiles` değerini `false` yap.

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
| Oyuncu | `player.png` (Phaser pozları) |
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
`B` kırılabilir blok, `R` taş, `I` buz kütlesi, `M` `V` hareketli platform, `Z` elektrik ışını, `F` ateş sütunu,
`S` çelik duvar (şarjlı vuruş kırar), `L` şalter (fırlatılan düşman açar), `G` şalter kapısı,
`C` kontrol noktası, `D` boss kapısı, `P` oyuncu, `X` boss,
`J` büyük kapı muhafızı, `w` `f` `t` `j` `b` `s` diğer düşmanlar, `h` `+` `e` `E` `1` toplanabilirler.

Düşman davranışları (1987 kalıplarından uyarlandı, tasarımlar bizim):
- `w` yürüyen: kepini indirip saklanır (mermi seker), yaklaşınca açılıp üçlü ateş eder, yürür, yeniden saklanır.
- `f` uçan: süzülür, yaklaşınca oyuncunun o anki yerine dalar, sonra yükselir.
- `t` kule: yaklaşınca açılır, iki üçlü atış yapar, kapanır (kapalıyken hasar almaz).
- `j` zıplayan: kısa aralıklı sekmeler, her üçüncüsü yüksek. `J` kapı muhafızı iki alçak bir yüksek zıplar.
- `b` bombacı: patlayınca dört parçaya ayrılan bomba atar. `s` testere: aynı sıraya gelince hızlanır.
- Ekran dışına çıkan düşman kaybolur, doğduğu yer görüş alanına yeniden girince geri gelir (`J` hariç).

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
  ui/                menüler, portreler ve can göstergeleri
public/assets/       manzaralar, portreler, Phaser kareleri ve zemin karoları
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
