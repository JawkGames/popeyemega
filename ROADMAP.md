# Kabasakal Avcısı 3D: Tasarım notları ve yol haritası

> **Bu dosyayı ilk sen oku.** İnsan ya da yapay zekâ (Claude vb.) fark etmez: bu oyunda bir şey
> değiştirmeden önce buradaki kuralları ve listeyi oku. Bir maddeyi bitirince durumunu
> **Yapıldı** yap ve altına "nasıl / nerede" diye bir satır yaz. Bitmeyenler **Yapılacak** kalır,
> senden sonra gelen oradan devam eder. Yeni fikirleri listenin sonuna ekle.
>
> Fikirlerin sahibi: Cemre (oyunun sahibi). Referanslar NES Mega Man oyunlarından ekran görüntüleri;
> **mekaniği örnek alıyoruz, görseli asla kopyalamıyoruz**: her şey kendi Temel Reis / Kabasakal
> dünyamızda, kendi 3D modellerimizle yapılır.

Kod düzeni, derleme ve gönderme adımları için `CLAUDE.md` dosyasına bak.

---

## 1. Yerleşik tasarım kuralları (bunlar karar verildi, bozma)

1. **Zayıflık zinciri** (boss hasarı 7, `src/config/weapons.js` > `BOSS_DAMAGE`):
   `KESİCİ > ELEKTRİK > BUZ > ATEŞ > BOMBA > TAŞ > KESİCİ`.
   Her boss kendi silahına bağışık (0 hasar).
2. **Bölüm üstünlükleri:** bir bossu iyi yenen silah, o bossun bölümünün yolunda da işe yarar
   (`src/systems/WeaponPerks.js`, README > Bölüm üstünlükleri):
   - KESİCİ, elektrik ışınlarının kablosunu keser (Elektrik bölümü).
   - ŞİMŞEK, buz kütlelerini (`I`) kırar (Buz bölümü).
   - BUZ, lavı ve ateş sütunlarını dondurur, üstüne basılır (Ateş bölümü).
   - ATEŞ, barut sandıklarını (`B`) zincirleme patlatır, bombacıları tek vuruşta yakar (Bomba bölümü).
   - BOMBA, taşları ve çatlak duvarları patlatır (Taş bölümü).
   - TAŞ, testereleri kırar; yoldaki taşları (`R`) sadece TAŞ KALDIR alır (Kesici bölümü).
   Yeni engel eklerken bu zinciri koru: engeli o bölümün zayıflık silahı çözsün.
3. **Her bölümün kendi düşman çeşidi:** aynı düşman türü her bölümde **aynı mantıkla** çalışır ama
   **görseli ve attığı şey o bölüme özgü** olur (Kesici'de bıçak, Taş'ta kazma, Buz'da buz parçası,
   Ateş'te ateş topu, Elektrik'te kıvılcım, Bomba'da bomba). Renk vurgusu bölüm temasından gelir.
   Kod tarafında bu `src/entities/Enemy.js` > `STAGE_LOOK` tablosu ile yapılır (aşağıya bak).
4. **Kamera:** sabit açıyla bakar, Temel Reis'i yukarı aşağı ve sağa sola takip eder
   (`src/three-d/View3D.js`, `src/config/models3d.js` > `VIEW3D`). Arka plan kamera ile kaymaz.
5. **Buzda kayma:** yön tuşu bırakılınca Temel Reis kaymaya devam eder ama **ayakları durur**;
   yürüme animasyonu sadece bir yöne basılıyken oynar (`src/entities/Player.js` > `moveInput`).
6. **Kubbeli taret:** saydamlaşmaz; kapağını kapatıp yerin altına saklanır, kapak açılınca çıkar,
   namlusunu oyuncuya çevirip üçlü atar. Sadece tamamen dışarıdayken vurulur
   (`Enemy.js` > `Turret`, `machines.js` > `bot(...,'turret')`).
7. **Kaş:** Temel Reis'in sağ kaşı hafif italik S (`src/three-d/sailor.js`). Yüzü bozma.
8. **Efektler saydam:** ateş, ışın, lav efektleri parçacıkla ve saydam (`src/three-d/hazards3d.js`).
9. **Bölüm uzunluğu ve düşman yoğunluğu:** klasik 1987 oyununun yürüme süresine göre; ana bölümler
   11–17 ekran ve iki kontrol noktası, Doktor 18 ekran ve üç kontrol noktası, ekran başına ~2 düşman.
   Düşmanlar doğma noktası ekrana girince doğar, ekrandan çıkıp tekrar girince yeniden doğar
   (`GameScene.updateSpawns`, `Enemy.js` > `NO_RESPAWN`). Düşman ayarları `Enemy.js` > `B` tablosunda.
10. Dil: oyun metinleri, kod yorumları ve bu dosyalar **Türkçe**.

---

## 2. Fikir listesi

Durumlar: **Yapıldı** / **Yapılacak** / **Kısmen** (kısmen yapılmışsa neyin kaldığı yazılır).
Harf: bölüm haritasında (`src/levels/*.js`) düşmanı yerleştiren karakter (`src/levels/legend.js`).

### 1. Uçan platform: üstüne binilir, etrafa mermi atar
- **Durum:** Yapıldı
- **Nasıl/nerede:** `N` harfi, `src/entities/MovingPlatform.js` > `GunPlatform` (`GUN_PLATFORM` ayarları), model `gun_platform`. `M` gibi yatay gider gelir ve binilir (`platforms` grubunda, düşman değil). Oyuncu yakınken 2,6 sn'de bir, namlu ağızları parladıktan sonra (`drv_charge`) iki yana düz ve iki yana çapraz aşağı mermi atar; üstündeki oyuncuya değmez. Oyuncu mermisi değince 2,6 sn durur, gözleri kapanıp açılır (`drv_awake`; çarpışma `GameScene` > `playerShots`/`platforms` overlap). Kesici r21, Taş r17 ve Bomba r06 çukurlarında.
- **Fikir:** Havada süzülen bir platform-robot. Oyuncu üstüne binip boşluğu geçer; robot ara ara
  etrafına (çapraz 4 yön veya 8 yön) mermi saçar. Referans: kırmızı-beyaz gözlü uçan platformlar,
  üstünde Mega Man duruyor.
- **Plan:** `MovingPlatform` gibi binilebilir (üstten katı) ama düşman grubunda olmayan bir nesne;
  belli aralıkla `enemyShots`'a mermi ekler. Vurulunca bir süre durur (yok olmaz, yol olduğu için).

### 2. Uçak gibi uçan, değişik mermili düşman
- **Durum:** Yapıldı
- **Nasıl/nerede:** `l` harfi, `Enemy.js` > `Plane` (`B.plane`), model `enemy_plane` (burnunda dönen pervane, kanat ve kuyruk bölüm renginde). Doğunca oyuncuya döner, düz uçar, önüne bölüm mermisi atar (`straightShot`), oyuncunun üstünden geçerken bir bomba bırakır (Bomba bölümünde patlayan `lobBomb`), sonra uçup gider. Her bölümde açık havalı 2 ekranda.
- **Fikir:** Ekranın bir yanından girip düz uçarak geçen küçük uçak. Önüne mermi atar ya da
  altına bomba bırakır. Bölüme göre mermisi değişir.

### 3. Oyuncu o zemine basınca hızlanan düşman
- **Durum:** Yapıldı
- **Nasıl/nerede:** Testere (`s`) hizaya gelince hızlanıyor (`Saw`). Ayrıca `c` harfi, `Enemy.js` > `Crawler` (`B.crawler`), model `enemy_crawler`: yerde yavaş sürünür, oyuncu aynı zemine inip 7 karo yakına gelince hızlanıp üstüne koşar, silahla ölür.
- **Fikir:** Yerde yavaş sürünen düşman. Oyuncu aynı zemine (aynı satıra, yakına) inince hızlanıp
  üstüne koşar.

### 4. Alevli yerden fırlayan ateş düşmanı
- **Durum:** Yapıldı
- **Nasıl/nerede:** `a` harfi (lavın hemen üstündeki hücreye konur), `Enemy.js` > `LavaJumper` (`B.lava`), model `enemy_lava`. Lavın içinde saklanır, belli aralıkla fırlayıp geri düşer; silahlar seker, BUZ (`cfg.weak: 'buz'`) tek vuruşta söndürür. Ateş ve Doktor bölümlerindeki lav çukurlarında.
- **Fikir:** Lavdan / ateş çukurundan belli aralıkla yukarı fırlayıp geri düşen ateş topu yaratık.
  Silahla ölmez; BUZ ile donup düşer (zayıflık zinciri: buz > ateş). Ateş bölümünde lav çukurlarında.

### 5. Yerden çıkan düşman (ve tavandan çıkan hali)
- **Durum:** Yapıldı
- **Nasıl/nerede:** `p` harfi, `Enemy.js` > `Popper` (`B.popper`), model `enemy_popper` (gövde `drv_open_py_18` ile yerden yükselir). Oyuncu 5 karo yakına gelince çıkar, iki kez nişanlı atar, geri girer; sadece dışarıdayken vurulur. Hücrenin üstü dolu ve altı boşsa tavandan baş aşağı çıkar (sprite 180° döner). Her bölümün ilk ekranında bir tane var.
- **Fikir:** Oyuncu yaklaşınca zeminden (ya da tavandan, baş aşağı) çıkar, ateş eder, geri girer.

### 6. Kapağını açıp dört yöne mermi atan düşman
- **Durum:** Yapıldı
- **Nasıl/nerede:** `k` harfi, `Enemy.js` > `Hatch` (ayarlar `B.hatch`), model `enemy_hatch` (`machines.js` > `hatchPod`). Oyuncu yaklaşınca kapak açılır (`open` 0→1), açıldığı an 8 yöne bölüm mermisi saçar (kavisli bölümlerde düz `enemy_bullet`), `open < 0.8` iken zırhlı.
- **Fikir:** Kapalıyken zırhlı (vurulmaz). Kapağını açınca 4 yöne (+ çaprazlar) mermi saçar,
  açıkken vurulur. Referans: yerde duran mavi kapaklı robot, etrafta 8 mermi.

### 7. Can veren eşya: Popeye'nin surat resmi
- **Durum:** Yapıldı
- **Nasıl/nerede:** `pickup_1up` modeli (`machines.js`) artık iki yüzünde Temel Reis'in kabartma yüzü olan, dönen altın madalyon (`sailorHead`, yassı ölçekli).
- **Fikir:** Ekstra can (`1`, `pickup_1up`) Temel Reis'in yüzü olan bir madalyon olsun.

### 8. Kalkanlı adam
- **Durum:** Yapıldı
- **Nasıl/nerede:** `g` harfi, `Enemy.js` > `Shielder` (`B.shielder`), model `enemy_shielder` (`shieldBot`). Kalkan inikken önden gelen mermi seker (arkadan vurulur); oyuncu yaklaşınca kalkanı başının üstüne kaldırır (`open`=1, vurulur) ve `throwStage()` ile bölüme özgü şeyi iki kez atar.
- **Fikir:** Kalkanını önünde tutarken önden vurulmaz (mermi seker). Saldırırken kalkanı kaldırır,
  o an vurulur. Referans: yeşil kalkanlı asker (Sniper Joe tarzı).

### 9. Şapkalı, açılıp kapanan düşman (kayalı bölüme uygun)
- **Durum:** Yapıldı
- **Nasıl/nerede:** Yürüyen (`w`) kaskına saklanır, açılıp 3'lü atar (`Walker`). v1.3.4: Temel Reis kepi yerine kendi koyu çelik savaş kaskı (göz yarığı, sırt, anten). Taş bölümünde aynı düşman `enemy_walker_rock` modeliyle çıkar: yumrulu taş baret ve maden feneri (`machines.js` > `bot(..., rock=true)`, `Walker` kurucusu bölüm id'sine bakar).
- **Fikir:** Baretinin altına saklanır (vurulmaz). Oyuncu yaklaşınca baretini kaldırır, üçlü atar,
  biraz yürür, tekrar saklanır. Taş bölümünde kaya rengi baret.

### 10. Yolun eksik olduğu yerde oyuncuyu aşağı atan platformlar
- **Durum:** Yapıldı
- **Nasıl/nerede:** `K` harfi, `src/entities/Blocks.js` > `DropPlatform` (`DROP` ayarları), model `drop_platform`. 2 karo; oyuncu basınca 450 ms titrer (`drv_wobble` eklemi), sonra hızlanarak düşer (üstündeki oyuncuyu çukura götürür), 2,4 sn sonra yerine solarak geri gelir. Taş, Ateş ve Doktor bölümlerinde çukur üstlerine kondu.
- **Fikir:** Boşluk üstündeki platform; üstüne basınca kısa süre sonra aşağı düşer ya da
  devrilip oyuncuyu aşağı atar. Hızlı geçmek gerekir. Sonra yerine geri gelir.

### 11. Dönen pervaneli uçan düşman
- **Durum:** Yapıldı
- **Nasıl/nerede:** `r` harfi, `Enemy.js` > `Propeller` (`Flyer`'dan türer: süzülür, üstüne dalar), model `enemy_propeller`: tepede hızla dönen pervane (`rotor` eklemi altında `spin`). Taş bölümündeki bütün uçanlar ve diğer bölümlerdeki her üç uçandan biri pervaneli.
- **Fikir:** Tepesinde pervane, havada süzülür, oyuncunun hizasına gelince üstüne dalar.
  Referans: kayalı arka planda yeşil pervaneli kafalar.

### 12. Kalkanlı, kazma atan adam
- **Durum:** Yapıldı
- **Nasıl/nerede:** Taş bölümünde `g` kalkanlı adam kavisli `pickaxe` (kazma, yeni model) fırlatır (`STAGE_LOOK.tas`, `arc: true`). Diğer bölümler: Buz'da buz parçası, Ateş'te ateş topu, Elektrik'te şimşek, Bomba'da bomba (`lobBomb`), Doktor'da düz mermi.
- **Fikir:** 8. maddenin Taş bölümü çeşidi: kalkanını tutar, kaldırınca kavisli kazma fırlatır.
  (Kural 3: aynı mantık, bölüme özgü görsel ve mermi.)

### 13. Kesici bölümü için bıçak atan otomat
- **Durum:** Yapıldı
- **Nasıl/nerede:** Kesici bölümünde `g` kalkanlı adam dönen bıçak (`cutter`) atar (`STAGE_LOOK.kesici`). Ayrı bir otomat modeli yapılmadı; aynı mantık, bölüm rengi ve mermisi.
- **Fikir:** 8. maddenin Kesici bölümü çeşidi: bıçak fırlatan otomat.

### 14. Göz açıkken yürüyen, kapalıyken duran ve vurulmayan düşman
- **Durum:** Yapıldı
- **Nasıl/nerede:** `o` harfi, `Enemy.js` > `EyeBot` (`B.eye`), model `enemy_eye`. Göz kapağı `drv_open_py_8.5` ile yukarı kayar; açıkken yürür (uçurumda döner) ve vurulur, kapalıyken durur ve zırhlı.
- **Fikir:** Gözünü açınca sağa sola yürür ve vurulur; gözünü kapatınca durur, zırhlıdır.

### 15. Havada uçarak geçen, saldırırken kapağını açan düşman
- **Durum:** Yapıldı
- **Nasıl/nerede:** `u` harfi, `Enemy.js` > `Clam` (mod `h`, `B.clamH`), model `enemy_clam`. v1.3.4: doğduğu yerin iki yanında 5'er karo sağa sola devriye uçar, hiç durmaz; oyuncu yakındayken 0.7 sn kapalı, 3.2 sn açık kalır (açıkken vurulur), açılınca 3'lü atar. 12 can: açıkken 6 MERMİ ya da 2 özel silah vuruşu (`specialHits`) öldürür.
- **Fikir:** Havada yatay geçer. Kapağı kapalıyken vurulmaz; saldırmak için kapağını açar ve
  o an vurulur.

### 16. Yukarı aşağı uçan, açılıp vurup saklanan düşman
- **Durum:** Yapıldı
- **Nasıl/nerede:** `y` harfi, `Enemy.js` > `Clam` (mod `v`, `B.clamV`), aynı `enemy_clam` modeli. Dikey sinüsle gidip gelir; oyuncu yakınken açılıp nişanlı atar, sonra kapanır. Sadece açıkken vurulur.
- **Fikir:** Dikey gidip gelir; açılıp ateş eder, kapanıp saklanır. Sadece açıkken vurulur.
  Referans: yeşil kapaklı uçan robot, dikey koridorda.

### 17. Yanıp sönen bloklar
- **Durum:** Yapıldı
- **Nasıl/nerede:** `Y` harfi, `src/entities/Blocks.js` > `BlinkChain` (`BLINK` ayarları), model `blink_block`. Birbirine 4 karodan yakın `Y`'ler zincir olur; zincir ekrana girince saat başlar, bloklar 900 ms arayla belirir, her biri 1,8 sn durur, sönmeden önce titrer. Kapalı blokta gövde kapanır (`GameScene.blockAt` kapalıları saymaz). Buz, Bomba ve Doktor bölümlerinde.
- **Fikir:** Bloklar sırayla belirip kaybolur; oyuncu zamanlayarak birinden ötekine atlar.
  Referans: boşluk üstünde sırayla beliren bloklar.

### 18. Özel güç gerektiren yerler
- **Durum:** Yapıldı
- **Fikir:** Bir bölümde bir engel ya da gizli ödül sadece belli bir bossun gücüyle açılır
  (Taş adam gücüyle kaldırılan blok gibi).
- **Yapılan:** Kural 2'deki bölüm üstünlükleri: `R` taşlarını sadece TAŞ KALDIR alır, `B` blokları
  BOMBA/ATEŞ ile, `I` buz kütleleri ŞİMŞEK ile kırılır, lav BUZ ile donar, ışınlar KESİCİ ile
  kesilir (`WeaponPerks.js`, `GameScene.shotHitsBlock`). Arkalarında ödüller var.
- **Nasıl / nerede (v1.2.0):** Her bölümde boss kapısının 3 kare gerisinde bir **güç kapısı** var
  (`GameScene.setupPowerDoor`, model `machines.power_door`). Önünde YUKARI'ya basınca sadece o
  bölümün bossunun formu girebilir; girince o forma bir yetenek açılır (`src/config/abilities.js`,
  `GameState.abilities`, kayıtta saklanır). Yanlış formla gelince ve özel güç isteyen engellerin
  yanında konuşma balonunda gereken formun kafası görünür (`src/ui/Hints.js`, `GameScene.updateHints`).

### 19. Yol yapan güç
- **Durum:** Yapıldı
- **Fikir:** Enerji harcayarak oyuncunun önüne basılabilir geçici platform yaratan bir güç
  (Mega Man'deki mıknatıs ışını gibi). Başka türlü ulaşılamayan yerlere çıkmak için.
- **Nasıl / nerede (v1.2.0):** BUZ YOLU yeteneği (buz bölümünün güç kapısı). BUZ formunda ÖZEL
  tuşu önüne (havadaysa ayağının altına) buz bloğu koyar; en çok 10 tane, 11.'de ilki erir
  (`PlayerWeapons.buildIce`, blok türü `icepath`).

### 21. Form yetenekleri (güç kapısından açılır)
- **Durum:** Yapıldı
- **Nasıl / nerede (v1.2.0):** `src/config/abilities.js` değerleri tutar.
  ELEKTRİK: şarjlı vuruş (ateşi basılı tut, bırak; `PlayerWeapons.updateCharge`, model `charge_shot`).
  BOMBA: çift zıplama, ATEŞ: jetpack/süzülme (zıplamayı havada basılı tut), KESİCİ: atılma
  (aynı yöne iki kez seri basış, v1.3.2) — üçü `Player.js` içinde. TAŞ: tut ve at (ÖZEL ile en yakın düşmanı tutar, ATEŞ ile
  fırlatır; şarjlı vuruş kadar vurur, attığı ölür, boss tutulmaz, dev düşman 2 kat vurur; tutulan
  düşman boss odasına taşınabilir; `PlayerWeapons.grab/throwHeld`). BUZ: buz yolu (#19).
  Yetenek hangi formdaysan çalışır. ÖZEL tuşu (C / L, dokunmatikte ÖZEL) sadece tut ya da buz yolu
  açılınca görünür.

### 22. Form devam eder
- **Durum:** Yapıldı
- **Nasıl / nerede (v1.2.0):** Ölünce, bölüm baştan açılınca ve boss odasına girince en son seçilen
  form kalır (`GameState.form`, kayıtta saklanır; `PlayerWeapons` bununla başlar).

### 23. Form şapkaları ve efekt kenarları
- **Durum:** Yapıldı
- **Nasıl / nerede (v1.2.0):** Şapka rengi formun ayakkabı/zırh renginin biraz açığı
  (`sailor.js` `suitCap`). Hata: `patch` renk alanı anahtara göre önbelleğe alındığı için ilk kurulan
  şapkanın rengi hepsine geçiyordu; anahtar artık palete bağlı. Menü kafa resimleri de aynı renge
  boyandı. Efekt sayfalarında parıltı kareden taşıp köşeli kesiliyordu: `effects.js` parıltıyı
  kareye sığdırır, ışın halesi ve lav parıltısının uçları söner (`hazards3d.js` `fadeEnds`).

### 24. Silah gücü dengesi ve ŞİMŞEK atışı
- **Durum:** Yapıldı
- **Nasıl / nerede (v1.3.0):** `weapons.js` `ENEMY_DAMAGE` yeniden ölçeklendi (mermi 2, özel silahlar 2-5),
  düşman canları `Enemy.js` `B` aynı ölçekte (küçükler 2, orta 5-10, kapı muhafızı 14). Böylece
  KESİCİ her yerde tek vuruşta öldürmez. Bölüm üstünlüğü: bölüm bossunu en iyi yenen silah o bölümün
  düşmanlarına 2 kat (`STAGE_WEAK`, `STAGE_WEAK_MULT`). Şarjlı vuruş düşmana 10 (`CHARGE.enemy`).
  ŞİMŞEK: 2 ileri, 1 tam yukarı, 1 tam aşağı, sarı (`PlayerWeapons.js` FIRE.elektrik).

### 25. Yetenek isteyen gizli odalar
- **Durum:** Yapıldı
- **Nasıl / nerede (v1.3.0):** Her bölümde boş duvar yuvasına `gizli` ekranı (layout'ta). Yeni karakterler:
  `S` çelik duvar (`charged` mermi kırar, bitişikler birlikte, `GameScene.breakSteel`), `L` şalter ve `G`
  kapı (fırlatılan düşman şaltere çarpınca en yakın kapılar kalkar, `hitSwitch`). Yakınına gelince yetenek
  yoksa kilitli form kafası balonu çıkar. Odalar: Kesici şarj + yüksek çıkıntı, Taş atılma tüneli + şalter,
  Elektrik jetpack çukuru + çelik, Buz şalter + yüksek çıkıntı (çift zıplama / buz yolu), Ateş atılma +
  jetpack çukuru, Bomba çelik + atılma + şalter, Doktor atılma + yüksek çıkıntı + çelik. Ödül 1UP / büyük enerji.

### 20. Doktor bölümü: uzun ve her gücü isteyen
- **Durum:** Yapıldı
- **Nasıl/nerede:** `src/levels/doktor.js`, `r20` ile `r40` arasına 7 ekranlık **Güç yolu** etabı (`p1`-`p7`, yeni kontrol noktası; bölüm 19 → 26 ekran). Tavanlı tünellerde engeller tam boy, atlanamaz: `p1` KESİCİ ile kesilen ışınlar, `p2` sadece TAŞ'ın kırdığı testereler ve taş duvar (TAŞ KALDIR / BOMBA), `p3` ŞİMŞEK'in kırdığı buz kütlesi, `p4` BUZ'la dondurulacak 13 karo lav, `p5` BOMBA'yla açılan çatlak duvar, `p6` ATEŞ'in zincirleme patlattığı barut yığını ve bombacılar, `p7` silahlı uçan platformla çukur. Sonradan (v1.3.x) her ekrana güç istemeyen üst basamaklar eklendi; güçler alt geçitleri ve ödülleri açar, `check-levels` güç kullanmadan geçilebilirliği arar.
- **Fikir:** Son bölüm diğerlerinden uzun olsun; her bossun gücüne özel bir engel/bölüm içersin,
  geçmek için hepsini kullanmak gereksin.

### 26. Taşı sağ elde, başın üstünde tutmak
- **Durum:** Yapıldı
- **Nasıl / nerede (v1.3.1):** TAŞ KALDIR'da `PlayerWeapons` oyuncuya `liftRock`, taşa `heldBy` verir.
  `View3D.animate` sağ kolu (`armF`) dik yukarı çevirir, eklemini başın tepesine kaldırır (`liftHeight`, bir kez
  ölçülür) ve eldivenin ucunu `o.liftHand`'e yazar; `updateObject` taşı elin üstüne oturtur. Fırlatınca kol iner.

### 27. Bölüm seçiminde güç tiki
- **Durum:** Yapıldı
- **Nasıl / nerede (v1.3.1):** `StageSelectScene` `powerTick`: bölümün güç kapısından yetenek alındıysa yenilen
  tikin altında sarı ikinci tik. Fareyle üstüne gelince ya da dokununca (`.show`, bölümü başlatmaz) yeteneğin adı
  (`ABILITIES[bölüm].name`) çıkar. Stil `menu.css` `.mission b.power`, `.power .tip`.

### 28. Bölümleri iki katı uzat (Cemre, 13 Aralık)
- **İstek:** Her bölüm yaklaşık iki katı uzun olsun. Tekrar yok: her ekran farklı bir olay
  (atlama dizisi, platform türü, düşman yerleşimi). Yeni düşman türü yok, yeni platform olayı olabilir.
  Bölüm bölüm yap, her bölüm bitince push et ve oyna linkini ver.
- **Kurallar:** Ana yol özel güç istemez (`tools/check-levels.mjs` güçsüz arar). Güçler kestirme ve ödül açar.
  Yeni etap = yeni kontrol noktası `C` + `sections` listesine ad. Ekran adları: bölümdeki eski adlarla çakışmasın.
  `check-levels` artık `M`/`N` yürüyen güvertelerini, `V` asansörünü, `K` ve `Y`yi de basılabilir sayar.
- **Kesici:** Yapıldı. 13 → 25 ekran. `r05`'ten sonra **Hurda bandı** (`h01`-`h06`: ters bantlar ve diken
  aralıkları, testereli zemin + basamak platformlar, iki silahlı güverte arası atlama, basamak kulesi,
  yanıp sönen bloklar, düşen platformlar). `r21`'den sonra **Pres hattı** (`p01`-`p06`: üstünde ikinci yol olan
  testereli alçak tünel, basamaklı duvar, ters bant, biri yüksekte iki yürüyen güverte, asansörle duvar aşma,
  bloklarla ödüle çıkış).
- **Taş:** Yapıldı. 14 → 27 ekran. `r04`'ten sonra **Maden kuyusu** (`t01`-`t07`: moloz tepesi, düşen kayalarla
  yukarı tırmanış, kuyu ağzından merdivenle yeraltına iniş (layout'a 3. satır eklendi), solda ödüllü yeraltı,
  iki yürüyen güverteli yeraltı uçurumu, merdivenle çıkış, kaya rafları). `r23`'ten sonra **Heyelan**
  (`v01`-`v06`: yanıp sönen bloklarla yamaç, iki asansör, diken üstünde sütun atlama, iki kat tek yönlü raf,
  silahlı güverte + düşen kaya, alçak ve yüksek tavanlı sarkıt mağarası).
- **Elektrik:** Yapıldı. 18 → 35 ekran. `r07`'den sonra **Santral** (`a01`-`a08`: tavan altında sırayla yanan
  ışın kapıları ve aralarda bekleme cepleri, ters akan bantta iki ışın, asansörle diken çukurundan yüksek rafa,
  yanıp sönen bloklarla diken üstünde kemer, alçaktan yükseğe iki yürüyen güverte, düşen platform zinciri,
  silahlı güverteyle kalkanlının rafına, merdivenle kablo kulesinin üst yoluna ve yolu kesen ışın).
  `r18b`'den sonra **Yüksek gerilim** (`b01`-`b09`: raflardan ışınlı üst yola, kuyu ağzından alt satırdaki kablo
  dehlizine iniş ve gerçek çukurlar (solda ödül), ışının içinden geçen yürüyen güverte, iki asansör arası dar raf,
  yanıp sönen bloklar ve merdivenle geri çıkış, merdiven başında ışın, düşen platformlarla iniş, ileri iten bantta
  ışın cepleri).
- **Buz:** Yapıldı. 14 → 28 ekran. `r06`'dan sonra **Kırağı kanyonu** (`c01`-`c07`: diken üstünde kaygan basamaklar,
  diken aralıklı donmuş göl, sarkıt tavanlı koridor (yüksek zıplayan dikene değer, alçak zıpla ya da vur),
  düşen buz kalıpları, yürüyen güverteden kaygan adaya ve uzun atlayış, bloklarla yukarı merdivenle aşağı,
  buzda hız alıp iki çukur). `r19`'dan sonra **Çığ yolu** (`d01`-`d07`: dikene iten bant ve karşı bant, çığ
  kuyusundan alt satırdaki buz mağarasına iniş (gerçek çukur, solda ödül), boşluk üstünde kaygan buz sütunları,
  asansörle kaygan rafa ve merdivenle çıkış, buz kütlelerinde gizli can, raflar ve düşen kalıpla iniş).
- **Ateş:** Yapıldı (v1.3.3). 14 → 28 ekran, ayrıntı madde 28 (Ateş).
- **Bomba:** Yapıldı (v1.3.4). 12 → 24 ekran. `r06`'dan sonra **Maden asansörleri** (`m01`-`m06`: tavandan
  çıkanlı alçak tünel, diken üstünde asansör ve taretli iskele, vagonla dikenli ray köprüsü, bombacılı sandık
  basamakları, çöken galeri, tek yönlü rampa). `r14`'ten sonra **Fitil hattı** (`f01`-`f06`: çukura iten bant,
  barut kuleleri arası sütun atlama, taretli alçak tünel, çift asansör, açık çukur üstünde düşen sandıklar,
  son iskele).
- **Doktor:** Yapıldı (v1.3.4). 26 → 53 ekran (en uzun bölüm). `r20`'den sonra **Laboratuvar** (`L01`-`L09`:
  tavandan çıkanlı koridor, geri iten bantta dikenli çukur, açık çukur üstünde sırayla beliren basamaklar,
  testereli koridor ve üst geçit, diken üstünde asansörle taret rafına, çöken raflar, göz robotlarının odası,
  ışının altından vagon, kalkanlının balkonu). `p7`'den sonra **Saat kulesi** (`k01`-`k09`: iten bantlar ve
  duvar, merdivenle kule içine çıkış (üst satır), silahlı salla dişli çukuru, çöken platformlarla kalkanlının
  rafına yükseliş, ışın perdesinden iniş, dikenli aralıklı buz adaları, delikten alt satıra iniş).
  `r40`'tan sonra **Reaktör** (`x01`-`x09`: ateş sütunları, lav kuyusu kemerleri, alçak tavanlı dikenli tünel,
  çift asansörlü lav havuzu, lav üstünde zıt bantlı köprü, reaktör çekirdeği, iskele kulesinden duvar aşma,
  dikenli çukurlu nöbet yeri, çıkış). Etap adları sırası da düzeltildi (`sections`).

### 28. Ateş bölümü 2 katı ve POPO hilesi
- **Durum:** Yapıldı
- **Nasıl / nerede (v1.3.3):** `levels/ates.js` 14 → 28 ekran. Yeni etaplar (ikisi de C ile başlar):
  Lav nehri (a01-a07: sütundan sütuna, yürüyen sal, çöken taşlar, ateş sütunlu ada, sırayla yanan
  basamaklar, lav fışkıran merdiven, silahlı sal) ve Erime kulesi (t01-t07: ters bantlar, merdivenle
  kuleye çıkış, asansör, düşen kalıplar, yürüyen köprü, delikten erime havuzuna iniş). Yeni düşman yok;
  her boşluğun altı lav ya da diken. Hile: `Controls.js` `CHEATS` (klavyeyle sırayla yazılan kelime →
  iş), `popo` → `GameState.unlockAll()` (bütün yetenekler + `allWeapons`, bosslar yenilmiş sayılmaz).

---

## 3. Uygulama notları (sonraki geliştirici için)

- **Yeni düşman eklemek:** `src/entities/Enemy.js` içinde `Enemy`'den türet, `think(time)` yaz,
  `ENEMY_TYPES`'a ekle; `src/levels/legend.js` > `ENEMY_CHARS`'a bir harf ver ve başlık yorumuna yaz;
  `src/config/assets.js`'e görsel anahtarı ekle (`url: null` olabilir, 3D model çizilir);
  `src/three-d/machines.js` > `machines`'e 3D modelini ekle; sonra
  `node tools/export-models.mjs --png <anahtar>` ile GLB ve önizlemeyi üret, README tablosuna ekle.
- **Hareketli parçalar:** model içinde adı `drv_<özellik>_<kanal>_<miktar>` olan bir `joint`,
  oyundaki nesnenin o özelliğine (0..1) göre otomatik hareket eder (`View3D.animate`).
  Kanallar: `rz` (z ekseninde döner, radyan), `ry`, `px`, `py` (konum kayar), `sy` (dikey ölçek,
  özellik 0 iken `miktar` katı), `sa` (her yönde ölçek, aynı şekilde). Özellik yoksa 1 sayılır.
  Örnek: `joint(n,'drv_open_rz_1.6',...)` → `enemy.open` 0 iken kapalı, 1 iken 1.6 radyan açık.
- **Bölüme özgü görünüm:** `Enemy.js` > `STAGE_LOOK` her bölüm için renk (`tint`) ve atılacak
  şeyi (`shot`, `spin`, kavisli için `arc`) tutar. Her düşman `setup()`ta `this.look` ve
  `this.stageTint` alır. `throwStage()` bölüm şeyini oyuncuya atar, `straightShot()` düz atar.
  Modelde adı `stage` olan joint'in altındaki parçalar bölüm rengine boyanır (`View3D.paintStage`);
  bu parçaları beyaz (`0xf2f4f8`) ve `paint` ya da metal türünde yap, `lit` tür boyanmaz.
- **Kapak döngüsü:** `Enemy.hatchCycle(time, C)` kapalı → açılıyor → açık → kapanıyor sırasını
  `this.open` (0..1) olarak sürer, açık evreye girince `onOpen()` çağırır. `C` içinde
  `closed, opening, open, closing` (ms) olmalı.
- **Görsel kontrol:** bulut ortamında WebGL yok; oyunu tarayıcıda göremiyorsan modelleri
  `tools/export-models.mjs --png` önizlemesiyle kontrol et.

### 29. Yürüyenin kaskı ve yatay kapaklı uçanın dengesi (Cemre, 13 Aralık)
- **Durum:** Yapıldı (v1.3.4)
- **Yürüyen (`w`):** Temel Reis kepine benzeyen beyaz denizci kepi kalktı; kendi koyu çelik savaş kaskı
  (göz yarığı, sırt, anten) geldi (`machines.js` > `bot`, eklem adı `visor` aynı, saklanma animasyonu aynı).
- **Yatay kapaklı uçan (`u`, `Clam` mod `h`):** artık durup saldırmıyor; doğduğu yerin iki yanında 5'er karo
  devriye uçar, oyuncu yakındayken 0.7 sn kapalı / 3.2 sn açık döner (açılınca 3'lü atar). Can 12: açıkken
  6 MERMİ ya da 2 özel silah vuruşu öldürür. Kural `Enemy.hurt` > `cfg.specialHits` (özel silah hasarı en az
  `can / specialHits`; MERMİ ve şarjlı vuruş kendi hasarıyla vurur).

### 30. Donma, imkânsız atlamalar, tavan dikenleri, uzak kamera (Cemre, 13 Aralık)
- **Durum:** Yapıldı (v1.3.5)
- **Donma (pervaneli uçan yakınında):** büyük olasılıkla 3D takılma. Bölüm açılırken bütün düşman ve mermi
  modelleri bir kez kurulup gölgelendiricileri derlenir (`View3D.prewarm`); kadraj dışına çıkan model hemen
  silinmez, 3 sn gizli bekler (geri gelince yeniden kurulmaz).
- **Tavan dikenleri:** üstü dolu, altı boş `^` 3D'de ters (ucu aşağı) çizilir (`level3d.js` `spikeDown`).
- **Uzun atlamalar:** `check-levels` artık iki kez dener: hareketli taşıyıcılar (M, N) ve yanıp sönen
  bloklar (Y) olmadan da bölüm sonuna gidilebilmeli; yoksa "Sabit basamak olmadan geçilemeyen uzun boşluk"
  hatası verir. Bütün bölümlerdeki böyle boşluklara diken/lav arasında sabit sütun ya da tek yönlü taş kondu.
- **Buz r06:** aynı boşluktaki çift basamak (yanıp sönen bloklar) kaldırıldı, platformlar kaldı.
- **Uzak kamera (sadece PC/tarayıcı, `systems/FarCam.js`):** M uzaklaşır ve oyunu durdurur; ok/WASD
  kaydırır, fare tekeri yakınlaştırır, sol tık oraya ışınlar ve normale döner. Android uygulamasında
  (Capacitor) kurulmaz.

### 31. Her boşlukta tek geçiş yolu, atılırken vurulmama (Cemre, 13 Aralık)
- **Durum:** Yapıldı (v1.3.6)
- **Çift geçiş kaldırıldı:** hareketli güverte (M, N) olan boşluklara v1.3.5'te eklenen taşlar ve sütunlar geri alındı
  (güverte tek yol). Yanıp sönen blok (Y) ya da düşen platform (K) ile sabit taşların aynı boşlukta olduğu yerlerde
  Y / K kaldırıldı (kesici h05, elektrik a04, doktor r18, bomba r14, taş r03, ateş r06); ateş t07'de güvertenin üstündeki taş kalktı.
- **Görünmeyen sütun:** dikenle aynı hizadaki tek karo sütun 3D'de dikenlerin arkasında kayboluyordu. Buz c06 ve ateş a05'te
  sütunlar bir karo yükseldi (Y'ler kalktı). `check-levels` artık böyle sütunu hata sayar.
- **Basamaksız boşluklar:** elektrik ve ateş gizli odalarına tek yönlü taşlar, taş t04'te 4 karoluk boşluk 3'e indi.
- **Katı kontrol:** hareketli güverteler geçiş sayılır, yanıp sönen bloklar sayılmaz.
- **Atılma:** atılırken ve bittikten sonra `DASH.safe` (120 ms) boyunca düşman ve mermi hasarı işlemez; diken, lav, çukur yine öldürür.

### 32. AdMob reklamları (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.3.7)
- **Kimlikler ve ayarlar:** `src/config/ads.js` (`ADS`, `AD_OFFER`); reklam kodu `src/systems/Ads.js`
  (`@capacitor-community/admob` 9). Tarayıcıda gerçek reklam yok, 3 sn'lik sahte "REKLAM" ekranı çıkar.
- **Geçiş:** boss yenilip ödül ekranında DEVAM'a basınca (`WeaponGetScene.go`), Doktor yenilince bitiş ekranından önce,
  OYUN BİTTİ'de BÖLÜM SEÇ'e dönerken. İki geçiş arası en az 60 sn (`interstitialGap`).
- **Yandan teklif:** `src/ui/AdOffer.js`. Bölüme girdikten 40 sn sonra, sonra 90 sn'de bir sol kenarda sahip olunmayan
  bir form yeteneği (çift zıplama, şarjlı vuruş, atılma, jetpack, buz yolu, tut ve at) 12 sn teklif edilir:
  **30 SN** = ödüllü geçiş, **BU BÖLÜM** = ödüllü reklam (ölünce de kalır, bölümden çıkınca biter). Boss odasında çıkmaz.
  Geçici yetenekler `GameState.boosts` (kaydedilmez); `GameState.has` bunlara da bakar, güç kapısı ve bölüm seçimindeki
  tik `GameState.owns` (sadece kalıcı) kullanır. Kalan süreler HUD'un altında görünür. Reklam açıkken sahne durur (`GameScene.watchAd`).
- **Reklamla devam:** OYUN BİTTİ'de "REKLAM İZLE, DEVAM ET" = ödüllü reklam; canlar dolar, son kontrol noktasından başlar.
- **AAB adımında yapılacak:** Capacitor Android projesi kurulunca `AndroidManifest.xml`'e
  `com.google.android.gms.ads.APPLICATION_ID` = `ADS.appId` yazılmalı; reklam kimlikleri gerçek (test değil).

### 33. Son kontrol: sızıntı, boyut, ikon, ses (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.3.8)
- **Donma / bellek sızıntısı:** her ölümde tehlike efektlerinin 5 malzemesi silinmiyordu (`hazards3d.js` > `dispose`);
  boyalı model kopyalarının malzemeleri de model silinince siliniyor (`View3D.instantiate`). 3 dk otomatik oyunda malzeme sayısı sabit (36).
- **Hata notu:** beklenmeyen hata ya da WebGL kopması ekranın sol altında kırmızı notla görünür, son hata
  `localStorage.sonHata`'ya yazılır (`main.js` > `showCrash`).
- **Boyut:** Babylon tek dosyadan (`src/three-d/babylon.js`) parça parça alınıyor; ana JS 9.5 MB → 3.3 MB (gzip 2.2 → 0.85 MB).
  .glb yükleyici sadece `models3d.js`'de `url` verilen model varsa indirilir.
- **Reklam:** `ADS.testing` (varsayılan kapalı) Google test reklamlarını açar. Reklam açıkken ses susar (`Sfx.hold`).
- **Görünüm:** yandan teklifteki "30 SN" tek satır. Play Console banner'ı oyundan çıkarıldı (`store/banner-1024x500.png`).
- **Ses:** gürültü tamponları önbellekte (her patlamada yeniden üretilmiyor).
- **Belge:** `OYUN.md` (MappyBlast `OYUN.md` düzeninde): oyunun yapısı + 11 dilde Google Play mağaza metinleri.

### 34. Google Play AAB (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.3.8, versionCode 10308)
- **Android projesi:** Capacitor 9 (`android/`, `capacitor.config.json`), paket `com.jawk.popeyemega`, yatay, tam ekran.
  AdMob uygulama kimliği manifestte (`@string/admob_app_id`), reklam kimlikleri gerçek, `ADS.testing: false`.
- **Derleme:** bulutta Android SDK inmediği için AAB GitHub Actions'ta (`.github/workflows/android-aab.yml`, dal gönderiminde) üretilir.
- **İmza:** v1.3.9'da JawkGames ortak upload key'e geçildi (bkz. 35).

### 35. AAB kuralları, ortak anahtar, paket adı (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.3.9, versionCode 10309)
- **Paket adı:** `com.jawk.popeyemega`. **İmza:** JawkGames ortak upload key (org secrets, alias `upload`); v1.3.8'deki ayrı anahtar kullanılmaz.
- **Geri tuşu / arka plan:** `src/systems/Mobile.js` (`@capacitor/app`), duraklatma `GameScene.openPause`.
- **Manifest:** `uses-feature` hepsi `required="false"`, `VIBRATE` izni. **Optimizasyon:** R8 + kaynak küçültme, mapping.txt Releases'te.
- **Derleme:** AAB + test APK + mapping Releases'e, son 2 sürüm kalır. Kurallar `CLAUDE.md` > "AAB ALMA KURALLARI".

### 36. Kayan joystick, ATIL ve silah tuşu (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.4.0, simgeler v1.4.1)
- **Kayan joystick (PUBG tarzı):** ekranın sol yarısında (üst şerit hariç) nereye dokunulursa taban orada çıkar, bırakınca
  sol alttaki yerine soluk döner (`Controls.stick`, `TouchScene` `LAYOUT.stick`). Yukarı/aşağı daha belirgin itince sayılır.
- **ATIL tuşu:** atılma alınınca görünür (`dash` eylemi, klavye V/U, gamepad tetik); basılı yöne, yoksa baktığı yöne atılır.
  İki kez seri basma da çalışır.
- **Silah tuşu:** sağdaki ‹ › okların yerine tek tuş: dokununca sıradaki silah, kenarı silah renginde, üstünde silah harfi.
- **Simgeler (v1.4.1):** Cemre'nin 3x3 simge sayfasından kesildi: `public/assets/ui/touch/*.webp` (ateş, zıpla, atıl, tut-at,
  buz yolu, silah, duraklat, joystick tabanı/topuzu; 192 px, yuvarlak saydam). ÖZEL tuşu sadece buz yolu açıksa buz simgesi,
  silah tuşunun sağ altında silah harfi silah renginde. Dosya silinirse o tuş yazılı daireye döner.
- **Test:** `TOUCH.show: true`, tuşlar PC'de de görünür.

### 37. Arayüz yenilemesi: büyük tuşlar, karakter listesi, çentikli can çubuğu (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.4.2)
- **Tuşlar büyüdü** (`TouchScene` `LAYOUT`): ateş r40, zıpla r34, atıl/özel r28, silah r26, joystick r48. Silah tuşundaki harf kalktı.
- **Silah tuşu:** kısa dokunuş = sıradaki karakter; ilk 3 dokunuşta "BASILI TUT: KARAKTER LİSTESİ" yazar (`pm_formHint`).
  Basılı tut (420 ms) = ekranın ortasında karakter listesi (`src/ui/FormPicker.js`, `GameScene.openForms`; oyun durur).
  Liste: 7 form çerçeveli portreyle, açık olana dokun = seç, kilitliler soluk "???". Boşluk / KAPAT / geri tuşu kapatır. PC: F / Tab aç, 1-7 seç, Esc kapat.
- **Çerçeve:** simge sayfasından çıkarılan altın-mavi halka `public/assets/ui/frame.webp`; `menu.js` `medal()` (HUD ve boss portresi, liste).
- **Çentikli çubuklar (Mega Man tarzı):** can, silah enerjisi (silah renginde) ve boss canı 28 çentik (`menu.js` `notches()/fill()`);
  dörtte birin altında yanıp söner. HUD ve bölüm paneli altın kenarlı koyu lacivert, Anton yazı.

---

### 38. Dil, tam ekran, 3D menü arka planı, net tuşlar (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.4.3)
- Bütün oyun içi yazılar 11 dilde (`src/config/lang.js`); oyunun adı her dilde Popeye Mega.
- Menü arka planı fotoğraf yerine oyundaki 3D modellerle derinlikli sahne (`View3D.buildMenuSet`).
- `Scale.EXPAND` ile her telefonda tam ekran; tuş simgeleri HTML katmanında net çizilir.
- v1.4.4: dokunmatik simgeler Cemre'nin simge sayfasından 512 px webp. AAB derlemesi yalnız elle başlar (push başlatmaz, aynı anda tek derleme), Gradle 4 GB bellek.

### 39. Forma özel şarjlı vuruşlar ve yetenek dengesi (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.4.5). Değerler `src/config/abilities.js` > `SPECIAL`, kod `PlayerWeapons.js` > `CHARGED`.
- Delici şarj mermisi yalnız TEMEL REİS'in.
- BUZ (v1.4.6): ekrandaki herkes (boss dahil) 3 sn mavi buzla donar, etraflarına buz kırıkları saçılır; hasar vermez.
- KESİCİ: saat yönlerinin hepsine 12 bıçak, aynı mesafe gidip döner. Dönen bıçak kalkanlıya arkadan değerse vurur, önden değerse seker (bıçağın gidiş yönüne bakılır).
- TAŞ: taş olmasa da basılı tutulur; önde yerde halka düşeceği yeri gösterir, bırakınca oraya zıplar, deprem vuruşu, yanına alınabilir taş düşer. Taş modeli tek parça köşeli kaya.
- ŞİMŞEK: ekrandaki her düşmana gökten şimşek, her birine şimşeğin bir vuruşu kadar.
- ATEŞ: kollar ileride, 1.6 sn ileri alev kusar (alev dilleri büyüyerek gider).
- BOMBA: büyük bomba; patlayınca 6 küçük bombaya ayrılır, onlar da patlar.
- Forma özel şarjlar 10 sn bekler (HUD'da mor çubuk, hazırken sarı).
- Atılma 3 sn bekler. Buz yolu: her blok 2 mana, TEMEL REİS'te 1 can (son can yenmez).
- Jetpack: yakıt %25 az, süzülme daha hızlı düşer, HUD'da turuncu yakıt çubuğu. Yetenek alınınca her formda ayakların altında delikli roket ağzı: yerde tabana girer, havada çıkar ve alev atar.
- Düşman tutma (TAŞ kapısı) zaten her formda çalışıyor.


### 40. Gizli bölüm ve Doktor'un dev robotu (Cemre, 14 Aralık)
- **Durum:** Yapıldı (v1.4.7). Ayrıntı `OYUN.md` > "Gizli bölüm".
- Uçan robot yarı canda kaçar. Bölüm seçiminde gizli kart; şartlar: Doktor, 6 bölüm gücü, her bölüm kendi formuyla 2. kez.
- Gizli bölüm: 6 bölümün son kısmı, kapıdan kapıya; sonda dev robot (taramalı seri atış her mermi 1 can, güdümlü roket, zıplama, robot sesleri).
- Açık: robot sesleri Pixabay'den mp3 olarak gelirse `Sfx.js` sentezinin yerine konacak (bu ortamdan Pixabay'e erişilemedi).
- v1.4.8: şart sadeleşti: Doktor + her bölümün 2. geçişte güç kapısından alınan gücü (6/6). "Formla boss kapısı" şartı (formClears) kaldırıldı. Güç alınmadan boss kapısına gelinirse otomatik forma dönüşüp güç kapısına girer, sonra boss kapısına gider.
- v1.4.9: çentik ayarı (`MainActivity` `LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES`, Android 9+): yatay oyunda çentik tarafında siyah boşluk kalmaz, oyun bütün ekranı kaplar.
---
