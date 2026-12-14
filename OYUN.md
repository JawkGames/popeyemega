# Popeye Mega (Kabasakal Avcısı 3D) — v1.4.9

## Yapı (2026-12-14, v1.3.8)
- Phaser 4 (oyun mantığı, Arcade fizik) + Babylon.js 9 (3D görünüm), Vite. Kaynak `src/`, oynanabilir derleme `play/` (depoya eklenir).
- `index.html` = tek sayfa. Arkada Babylon tuvali (`#view3d`), önünde şeffaf Phaser tuvali, en önde HTML menüler (`#screens`).
- Babylon sınıfları tek dosyadan alınır: `src/three-d/babylon.js` (yalnızca gereken parçalar paketlenir).
- Kayıt: localStorage `kabasakal_avcisi_kayit_v1` (açılan silahlar, kalıcı yetenekler, canlar). Son hata: `sonHata`.
- PWA: `public/manifest.webmanifest` (`short_name` "Popeye Mega", yatay, tam ekran), ikonlar `public/icon-192.png`, `public/icon-512.png`.
- Mağaza görselleri oyuna girmez: `store/banner-1024x500.png` (Play Console öne çıkan görsel).

## Dil sistemi (v1.4.3)
- Oyun içi bütün yazılar 11 dilde: `src/config/lang.js` (`D` sözlüğü, `t(key, vars)`, `up()` dile göre büyük harf). Diller tr, en, zh, hi, es, fr, ar, bn, pt, ru, ur.
- Dil cihazdan gelir; `?lang=xx` veya localStorage `pm_lang` ile değişir; bilinmeyen dil = İngilizce. ar/ur'da düzen aynalanmaz (yalnız yazı sağdan sola).
- Adlar: Türkçe Temel Reis / Kabasakal, diğer dillerde Popeye / Bluto (`heroName`, `villainName`, `DOCTOR`). Bölüm adları `sectionName`.
- Oyunun adı bütün dillerde **Popeye Mega** (`GAME_TITLE`, sayfa başlığı, manifest).
- Yeni yazı: düz metin yazma, `D`ye anahtar ekle (en az tr + en), `t('anahtar')` kullan.

## Tam ekran ve menü arka planı (v1.4.3)
- `Phaser.Scale.EXPAND`: her telefon / tablette siyah kenar yok. Gerçek ölçü `VIEW {w,h}` (`config/game.js`), boyut değişince güncellenir.
  Menü ekranları (`#screens > section`) pencereyi kaplar; bölüm seçme haritası 16:9 kalır. Oyunda oda kamerası geniş ekranda ortalanır.
- Giriş / menü arka planı fotoğraf değil: `View3D.menuBackdrop()` + `buildMenuSet()` oyundaki 3D modellerle (iskele ayakları, uçan makineler, uzaktaki boss'lar, sis) derinlikli sahne. `harbor.webp` silindi.
- Dokunmatik tuş simgeleri HTML `#touch` katmanında cihaz çözünürlüğünde çizilir (net), ekranın kenarlarına göre yerleşir (`TouchScene` `EDGE`).
  Simgeler (v1.4.4) Cemre'nin 2048 px simge sayfasından kesilmiş 512 px webp.

## Oynanış
- Yandan görünüşlü aksiyon platform oyunu. Temel Reis mavi denizci zırhıyla başlar; altı Kabasakal bölümünü istediği sırayla seçer.
- Her bölümün sonunda bir boss var. Boss yenilince silahı ve ona bağlı zırh (form) açılır.
- Silahlar taş-kağıt-makas döngüsünde birbirine üstün (`src/config/weapons.js`):
  KESİCİ > ELEKTRİK > BUZ > ATEŞ > BOMBA > TAŞ > KESİCİ. Zayıf silahla boss 7 hasar alır; kendi silahına bağışıktır.
- Altı boss yenilince Doktor Kabasakal'ın kalesi açılır: en uzun bölüm, iki aşamalı son boss (`doktor1`, `doktor2`).
- Can: 28 çentik, 3 hak. Yeşil kontrol noktaları; hak bitince bölüm baştan (ya da reklamla son kontrol noktasından).
- Toplanabilirler: küçük / büyük can, küçük / büyük silah enerjisi, +1 hak.

## Kontroller
- Klavye: yön ok tuşları / WASD · zıpla Space / Z / K · ateş X / J / Shift · özel C / L · silah değiştir Q / E · duraklat Enter / Esc / P.
- Dokunmatik: ekran tuşları (`TouchScene`, telefonda otomatik). Gamepad de desteklenir (`src/systems/Controls.js`).
- Hile (yalnız PC): P-O-P-O yaz → bütün yetenekler ve formlar açılır.

## Bölümler
| Bölüm | Boss | Verdiği silah | Etaplar |
|---|---|---|---|
| Kesici | Kesici Kabasakal | Kesici bıçak | Tersane, Hurda bandı, Yük hattı, Pres hattı, Son kapı |
| Taş | Koca Kabasakal | Taş kaldır | Taş ocağı, Maden kuyusu, Galeri, Heyelan, Son kapı |
| Elektrik | Elektrik Kabasakal | Şimşek | Trafo sahası, Santral, Bobinler, Yüksek gerilim, Son kapı |
| Buz | Buz Kabasakal | Buz ışını | Donmuş iskele, Kırağı kanyonu, Buzul yarığı, Çığ yolu, Son kapı |
| Ateş | Ateş Kabasakal | Ateş kalkanı | Kazan dairesi, Lav nehri, Yanardağ, Erime kulesi, Son kapı |
| Bomba | Bombacı Kabasakal | Bomba | Cephanelik, Maden asansörleri, Barut iskelesi, Fitil hattı, Son kapı |
| Doktor | Doktor Kabasakal (2 aşama) | – | Dış sur, Soğuk depo, Laboratuvar, Güç yolu, Saat kulesi, Reaktör, İç kale … |

### Gizli bölüm ve Doktor'un dev robotu (v1.4.7)
- Doktor bölümünde uçan robot (2. aşama) canı yarıya inince ölmez, uçup kaçar; bitişte "Doktor kaçtı, gizli bölüm seni bekliyor" yazar.
- Bölüm seçiminde Doktor kartı yarıya daraldı, sağında GİZLİ BÖLÜM kartı (`boss_doktor3`). Kilitliyken dokununca şartlar çıkar:
  1. Doktoru yen. 2. Her bölümü 2. kez geç, güç kapısından özel gücünü al (6/6; bölüm kartındaki sarı ikinci tik). Kart kilitliyken ilerleme "kilit n / 6".
- v1.4.8 otomatik güç: 2. geçişte (o bölümün formu varken) güç alınmadan boss kapısına gelinirse karakter kendiliğinden o forma döner, güç kapısına geri yürür, girer, gücü alır (ekranda gücün adı ve nasıl kullanıldığı yazar; elle girince de yazar), sonra boss kapısına yürüyüp girer (`GameScene.autoPower`).
- Oynanış (`GameScene.secretSetup/secretNext`, `SECRET_ORDER`): kesici → taş → elektrik → buz → ateş → bomba sırasıyla her bölümün son kısmı; bossa giden kontrol noktasından bir öncekinden başlanır, 4 karo arkasında geri dönülmeyen duvar. 1-5. bölümde boss kapısı sıradaki bölüme götürür; bombanın boss kapısında dev robot. Ölünce aynı bölümün son kısmı baştan.
- Dev robot (`DoktorMech`, `DOKTOR_MECH`): can 28 (uçan robotla aynı, silah hasarı `doktor2` tablosundan). Oyuncuya yürür (ağır adım sesi, hafif sarsıntı), taramalı: başlarken oyuncunun yerine kilitlenir (kırmızı hedef), oraya 9 mermi; her mermi 1 can, dokunulmazlığa bakmaz (`chip`). İki güdümlü roket, oyuncuya doğru zıplayıp yere iner (sarsıntı). Yenince bitiş ekranı + `GameState.secretDone`.
- Roket modeli (`missile`) gerçek roket gibi: beyaz gövde, kırmızı burun, koyu kanatçıklar, turuncu alev.
- Robot sesleri `Sfx.js` (robotStep, robotLand, servo, spinUp, gatling, rocket, chip) dosyasız sentez.
- Haritalar: `src/levels/*.js` (20×12 ASCII ekranlar, harfler `legend.js`). Doğrulama: `npm run check-levels`.

## Form yetenekleri (`src/config/abilities.js`)
Her bölümün boss kapısı yanındaki güç kapısından (YUKARI ile, yalnızca o bölümün formuyla) alınır; alınınca her formda çalışır.
| Form | Yetenek | Nasıl |
|---|---|---|
| Elektrik | Şarjlı vuruş | Ateşi basılı tut, bırak |
| Bomba | Çift zıplama | Havada tekrar zıpla |
| Kesici | Atılma | ATIL tuşu (klavye V) ya da ileriye iki kez seri bas |
| Ateş | Jetpack | Havada zıplayı basılı tut |
| Buz | Buz yolu | Özel tuşu: önüne buz blok (en çok 10) |
| Taş | Tut ve at | Özel ile tut, ateş ile at |

v1.4.5 (`SPECIAL` / `CHARGED`): şarjlı vuruş TEMEL REİS'te delici mermi; diğer formlarda forma özel ve 10 sn beklemeli:
KESİCİ 12 yöne dönen bıçak, TAŞ halkalı deprem zıplaması (oraya alınabilir taş düşer), ŞİMŞEK ekrandaki her düşmana bir vuruş,
ATEŞ 1.6 sn alev kusma, BOMBA küçük bombalara ayrılan büyük bomba, BUZ (v1.4.6) ekrandaki herkesi (boss dahil) 3 sn mavi buzla dondurur. Atılma 3 sn bekler. Buz yolu bloğu 2 mana (TEMEL REİS'te 1 can).
Jetpack yakıtı 0.64 sn, süzülme düşüşü 130; HUD'da yakıt (turuncu) ve şarj beklemesi (mor) çubukları. Jetpack alınınca ayak altında roket ağzı (havada görünür, alev atar).
Dönen KESİCİ bıçağı kalkanlıya arkadan vurur.

## Reklam katmanı (`src/systems/Ads.js`, ayarlar `src/config/ads.js`)
- Telefonda `@capacitor-community/admob` 9, tarayıcıda 3 sn'lik sahte "REKLAM" ekranı. Reklam açıkken sahne durur (`GameScene.watchAd`) ve ses susar (`Sfx.hold`).
- **Geçiş:** boss yenilip DEVAM'a basınca, Doktor yenilince, OYUN BİTTİ'den BÖLÜM SEÇ'e dönerken. İki geçiş arası en az 60 sn.
- **Yandan teklif** (`src/ui/AdOffer.js`): bölüme girdikten 40 sn sonra, sonra 90 sn'de bir sol kenarda sahip olunmayan bir yetenek 12 sn görünür.
  **30 SN** = ödüllü geçiş reklamı, **BU BÖLÜM** = ödüllü reklam (ölünce de kalır). Boss odasında çıkmaz. Simge: o formun Temel Reis portresi.
- **Reklamla devam:** OYUN BİTTİ'de "REKLAM İZLE, DEVAM ET": canlar dolar, son kontrol noktasından başlar.
- Reklam yüklenemezse ödül verilmez (`rewardIfNoFill: false`), "ŞU AN REKLAM YOK" yazısı çıkar.
- `ADS.testing: true` Google test reklamlarını açar (cihaz AdMob'da test cihazı olarak kayıtlıysa gerek yok).

## Android / AdMob
- Capacitor 9 Android projesi `android/` (paket `com.jawk.popeyemega`, ad "Popeye Mega", yatay, tam ekran, ekran kapanmaz).
  `capacitor.config.json` > `webDir: dist`. Eklentiler: `@capacitor-community/admob`, `@capacitor/app`.
- Telefon davranışları (`src/systems/Mobile.js`): geri tuşu oyunda duraklatma menüsünü açar, menü açıksa kapatır; diğer
  ekranlarda 2 sn içinde 2. basış uygulamayı kapatır ("ÇIKMAK İÇİN TEKRAR BAS"). Arka plana gidince oyun duraklar.
  Uygulamada başlık ekranında "/ ENTER" yazısı ve tarayıcı tam ekran isteği yok; uzak kamera (M) kurulmaz.
- `AndroidManifest.xml`: `com.google.android.gms.ads.APPLICATION_ID` = `@string/admob_app_id` (= `ADS.appId`), `AD_ID` ve
  `VIBRATE` izinleri, `uses-feature` (screen.landscape/portrait, touchscreen) `required="false"`.
- İkonlar `public/icon-512.png`'den (adaptive, lacivert arka plan); Play ikonu `store/play-icon-512.png`.
- İmza: JawkGames ortak upload key (org secrets, alias `upload`). Derleme `.github/workflows/android-aab.yml` yalnız elle (Actions > Run), push başlatmaz, aynı anda tek derleme, Gradle 4 GB; çıktılar Releases'te.
- Kimlikler (gerçek): uygulama `ca-app-pub-7983529419004158~2515889522` · geçiş `ca-app-pub-7983529419004158/1246719082` ·
  ödüllü geçiş `ca-app-pub-7983529419004158/7385072821` · ödüllü `ca-app-pub-7983529419004158/1514458186`.
- Onay formu (AB): açılışta `requestConsentInfo()`, gerekirse `showConsentForm()`.

## Dosyalar
- `public/assets/sprites/`: 2D yedek görseller (oyuncu, bosslar, düşmanlar, mermiler, platformlar).
- `public/assets/portraits/`: menü / HUD / teklif portreleri (`player*.webp`, `boss_*.webp`).
- `public/assets/tiles/`: bölüm karoları · `public/assets/world/`: menü manzaraları · `public/assets/materials/`: bazalt, buzul.
- 3D modeller kodla üretilir (`src/three-d/crew.js`, `sailor.js`, `machines.js`); GLB kopyaları `models-export/`.
- Sesler dosyasız 8-bit sentez (`src/systems/Sfx.js`); müzik yok.

## Google Play mağaza metinleri
Sınırlar: uygulama adı en çok 30, kısa açıklama en çok 80, tam açıklama en çok 4000 karakter.
⚠ "Popeye" adı ve karakteri başka bir şirketin tescilli markasıdır; Google bu adla yayını reddedebilir.

### tr — Türkçe
**Uygulama adı:** Popeye Mega
**Kısa açıklama:** Temel Reis zırhını giy, 6 Kabasakal'ı yen, silahlarını kap ve kaleyi yık!
**Tam açıklama:**
```
Temel Reis mavi denizci zırhıyla sahnede! Kabasakal çetesi şehri ele geçirdi; onları tek tek durdurma sırası sende.

★ 6 BÖLÜM, 6 BOSS
Tersane, taş ocağı, trafo sahası, donmuş iskele, lav nehri ve cephanelik. Bölüm sırasını sen seç; her birinin sonunda bir Kabasakal seni bekliyor.

★ YENDİĞİN BOSSUN SİLAHI SENİN
Kesici bıçak, taş, şimşek, buz ışını, ateş kalkanı ve bomba. Her silahın üstün olduğu bir boss var: doğru silahı bul, savaşı kısalt.

★ ZIRH DEĞİŞTİR, YETENEK KAZAN
Çift zıplama, atılma, jetpack, şarjlı vuruş, buz yolu, tut ve at. Gizli güç kapılarını bul, yeteneklerini birleştir.

★ DOKTOR KABASAKAL'IN KALESİ
Altı bossu yenince açılan en uzun bölüm ve iki aşamalı son savaş.

★ 3D GÖRÜNÜM, KLASİK HİS
Parlak 3D modeller ve bölümlere özel manzaralar, sıkı ve hızlı 8-bit tarzı kontroller.

• Dokunmatik ekran, klavye ve gamepad desteği
• Kontrol noktaları ve otomatik kayıt
• İnternetsiz oynanır
• Ücretsiz; isteğe bağlı ödüllü reklamlarla yetenek dene ya da kaldığın yerden devam et
```

### en — English
**App name:** Popeye Mega
**Short description:** Suit up as Popeye, beat 6 bosses, steal their weapons and storm the fortress!
**Full description:**
```
Popeye is back in his blue sailor armor! The Bluto gang has taken over the city, and it is up to you to stop them one by one.

★ 6 STAGES, 6 BOSSES
Shipyard, quarry, power station, frozen pier, lava river and armory. Pick your own order; a boss waits at the end of each stage.

★ BEAT A BOSS, TAKE ITS WEAPON
Cutter blade, rock, lightning, ice beam, fire shield and bomb. Every weapon is strong against one boss: find the right one and win faster.

★ SWITCH ARMOR, GAIN ABILITIES
Double jump, dash, jetpack, charged shot, ice path, grab and throw. Find the hidden power doors and combine your skills.

★ THE DOCTOR'S FORTRESS
Beat all six bosses to unlock the longest stage and a two-phase final battle.

★ 3D LOOK, CLASSIC FEEL
Shiny 3D models and unique scenery for every stage, with tight and fast retro-style controls.

• Touch screen, keyboard and gamepad support
• Checkpoints and auto save
• Play offline
• Free; optional rewarded ads let you try abilities or continue where you fell
• Game text is currently in Turkish
```

### zh — 中文
**应用名称:** Popeye Mega
**简短说明:** 穿上大力水手铠甲，击败6个首领，夺取武器，攻破最终堡垒！
**完整说明:**
```
大力水手身穿蓝色水手铠甲回来了！布鲁托帮占领了城市，现在轮到你逐一阻止他们。

★ 6 个关卡，6 个首领
船坞、采石场、变电站、冰冻码头、熔岩河和军火库。关卡顺序由你决定，每关尽头都有首领等着你。

★ 打败首领，夺取武器
切割刀、岩石、闪电、冰光束、火焰护盾和炸弹。每种武器都克制一个首领：找到正确的武器，更快获胜。

★ 切换铠甲，获得能力
二段跳、冲刺、喷气背包、蓄力射击、冰之路、抓取投掷。找到隐藏的能量门，组合你的技能。

★ 博士的堡垒
击败全部六个首领后解锁最长的关卡和两阶段的最终决战。

★ 3D 画面，经典手感
闪亮的 3D 模型、每关独特的场景，以及紧凑快速的复古操作。

• 支持触屏、键盘和手柄
• 检查点与自动存档
• 无需联网即可游玩
• 免费；可选的奖励广告让你试用能力或从倒下的地方继续
• 游戏内文字目前为土耳其语
```

### hi — हिन्दी
**ऐप का नाम:** Popeye Mega
**छोटा विवरण:** पोपाय का कवच पहनो, 6 बॉस हराओ, उनके हथियार लो और किले पर धावा बोलो!
**पूरा विवरण:**
```
पोपाय अपने नीले नाविक कवच में लौट आया है! ब्लूटो गिरोह ने शहर पर कब्ज़ा कर लिया है, अब उन्हें एक-एक करके रोकने की बारी तुम्हारी है।

★ 6 स्टेज, 6 बॉस
शिपयार्ड, पत्थर की खदान, बिजलीघर, जमा हुआ घाट, लावा नदी और शस्त्रागार। क्रम तुम चुनो; हर स्टेज के अंत में एक बॉस इंतज़ार कर रहा है।

★ बॉस को हराओ, उसका हथियार लो
कटर ब्लेड, पत्थर, बिजली, बर्फ़ की किरण, आग की ढाल और बम। हर हथियार किसी एक बॉस पर भारी है: सही हथियार ढूँढो और जल्दी जीतो।

★ कवच बदलो, शक्तियाँ पाओ
डबल जंप, डैश, जेटपैक, चार्ज शॉट, बर्फ़ का रास्ता, पकड़ो और फेंको। छिपे पावर दरवाज़े ढूँढो और अपनी शक्तियाँ जोड़ो।

★ डॉक्टर का किला
छहों बॉस हराने पर सबसे लंबा स्टेज और दो चरणों वाली अंतिम लड़ाई खुलती है।

★ 3D रूप, क्लासिक एहसास
चमकदार 3D मॉडल, हर स्टेज का अलग नज़ारा और तेज़, सटीक रेट्रो कंट्रोल।

• टच स्क्रीन, कीबोर्ड और गेमपैड सपोर्ट
• चेकपॉइंट और ऑटो सेव
• बिना इंटरनेट खेलें
• मुफ़्त; वैकल्पिक इनाम वाले विज्ञापन से शक्तियाँ आज़माओ या जहाँ गिरे वहीं से जारी रखो
• गेम का टेक्स्ट अभी तुर्की भाषा में है
```

### es — Español
**Nombre de la app:** Popeye Mega
**Descripción breve:** ¡Usa la armadura de Popeye, vence a 6 jefes, roba sus armas y toma la fortaleza!
**Descripción completa:**
```
¡Popeye vuelve con su armadura azul de marinero! La banda de Brutus se ha apoderado de la ciudad y te toca detenerlos uno por uno.

★ 6 NIVELES, 6 JEFES
Astillero, cantera, central eléctrica, muelle helado, río de lava y arsenal. Elige tú el orden; al final de cada nivel te espera un jefe.

★ VENCE A UN JEFE Y QUÉDATE CON SU ARMA
Cuchilla, roca, rayo, rayo de hielo, escudo de fuego y bomba. Cada arma es fuerte contra un jefe: encuentra la correcta y gana más rápido.

★ CAMBIA DE ARMADURA, GANA HABILIDADES
Doble salto, embestida, jetpack, disparo cargado, camino de hielo, agarrar y lanzar. Encuentra las puertas de poder ocultas y combina tus habilidades.

★ LA FORTALEZA DEL DOCTOR
Vence a los seis jefes para abrir el nivel más largo y una batalla final en dos fases.

★ ASPECTO 3D, SENSACIÓN CLÁSICA
Modelos 3D brillantes, paisajes únicos en cada nivel y controles retro precisos y rápidos.

• Pantalla táctil, teclado y mando
• Puntos de control y guardado automático
• Juega sin conexión
• Gratis; anuncios con recompensa opcionales para probar habilidades o seguir donde caíste
• Los textos del juego están por ahora en turco
```

### fr — Français
**Nom de l'appli :** Popeye Mega
**Description courte :** Enfile l'armure de Popeye, bats 6 boss, vole leurs armes et prends le fort !
**Description complète :**
```
Popeye revient dans son armure bleue de marin ! Le gang de Brutus a pris la ville : à toi de les arrêter un par un.

★ 6 NIVEAUX, 6 BOSS
Chantier naval, carrière, centrale électrique, quai gelé, rivière de lave et arsenal. Choisis ton ordre ; un boss t'attend au bout de chaque niveau.

★ BATS UN BOSS, PRENDS SON ARME
Lame, rocher, éclair, rayon de glace, bouclier de feu et bombe. Chaque arme est forte contre un boss : trouve la bonne et gagne plus vite.

★ CHANGE D'ARMURE, GAGNE DES POUVOIRS
Double saut, ruée, jetpack, tir chargé, chemin de glace, saisir et lancer. Trouve les portes de pouvoir cachées et combine tes talents.

★ LA FORTERESSE DU DOCTEUR
Bats les six boss pour ouvrir le plus long niveau et un combat final en deux phases.

★ LOOK 3D, SENSATIONS CLASSIQUES
Modèles 3D brillants, décors uniques pour chaque niveau et commandes rétro précises et rapides.

• Écran tactile, clavier et manette
• Points de contrôle et sauvegarde automatique
• Jouable hors ligne
• Gratuit ; des pubs récompensées facultatives pour essayer un pouvoir ou reprendre là où tu es tombé
• Les textes du jeu sont pour l'instant en turc
```

### ar — العربية
**اسم التطبيق:** Popeye Mega
**الوصف المختصر:** ارتدِ درع باباي، اهزم 6 زعماء، استولِ على أسلحتهم واقتحم القلعة!
**الوصف الكامل:**
```
باباي يعود بدرعه البحري الأزرق! عصابة بلوتو استولت على المدينة، والآن دورك لإيقافهم واحدًا تلو الآخر.

★ 6 مراحل، 6 زعماء
حوض السفن، المحجر، محطة الكهرباء، الرصيف المتجمد، نهر الحمم ومخزن السلاح. اختر الترتيب بنفسك؛ في نهاية كل مرحلة زعيم ينتظرك.

★ اهزم الزعيم وخذ سلاحه
نصل قاطع، صخرة، برق، شعاع جليد، درع ناري وقنبلة. لكل سلاح زعيم يتفوق عليه: اعثر على السلاح المناسب واربح أسرع.

★ بدّل الدرع واكسب القدرات
قفزة مزدوجة، اندفاع، حقيبة نفاثة، طلقة مشحونة، طريق جليدي، الإمساك والرمي. اعثر على أبواب القوة المخفية واجمع مهاراتك.

★ قلعة الدكتور
اهزم الزعماء الستة لتفتح أطول مرحلة ومعركة نهائية من مرحلتين.

★ مظهر ثلاثي الأبعاد وإحساس كلاسيكي
نماذج ثلاثية الأبعاد لامعة، مناظر خاصة بكل مرحلة، وتحكم كلاسيكي سريع ودقيق.

• دعم شاشة اللمس ولوحة المفاتيح ويد التحكم
• نقاط حفظ وحفظ تلقائي
• العب دون إنترنت
• مجاني؛ إعلانات اختيارية بمكافأة لتجربة القدرات أو المتابعة من حيث سقطت
• نصوص اللعبة حاليًا باللغة التركية
```

### bn — বাংলা
**অ্যাপের নাম:** Popeye Mega
**সংক্ষিপ্ত বিবরণ:** পপাইয়ের বর্ম পরো, ৬ বসকে হারাও, তাদের অস্ত্র নাও আর দুর্গ দখল করো!
**পূর্ণ বিবরণ:**
```
পপাই তার নীল নাবিক বর্মে ফিরে এসেছে! ব্লুটোর দল শহর দখল করেছে, এবার একে একে তাদের থামানোর পালা তোমার।

★ ৬টি স্টেজ, ৬ জন বস
জাহাজঘাটা, পাথরের খনি, বিদ্যুৎকেন্দ্র, বরফে জমা জেটি, লাভার নদী আর অস্ত্রাগার। ক্রম তুমি বেছে নাও; প্রতিটি স্টেজের শেষে একজন বস অপেক্ষা করছে।

★ বসকে হারাও, তার অস্ত্র নাও
কাটার ব্লেড, পাথর, বজ্র, বরফ রশ্মি, আগুনের ঢাল আর বোমা। প্রতিটি অস্ত্র একজন বসের বিরুদ্ধে শক্তিশালী: সঠিক অস্ত্র খুঁজে দ্রুত জেতো।

★ বর্ম বদলাও, ক্ষমতা পাও
ডাবল জাম্প, ড্যাশ, জেটপ্যাক, চার্জ শট, বরফের পথ, ধরো আর ছোড়ো। লুকানো শক্তির দরজা খুঁজে নিজের দক্ষতা মিলিয়ে নাও।

★ ডাক্তারের দুর্গ
ছয় বসকেই হারালে খুলবে সবচেয়ে লম্বা স্টেজ আর দুই ধাপের শেষ লড়াই।

★ 3D চেহারা, ক্লাসিক অনুভূতি
ঝকঝকে 3D মডেল, প্রতিটি স্টেজের নিজস্ব দৃশ্য আর দ্রুত, নিখুঁত রেট্রো নিয়ন্ত্রণ।

• টাচ স্ক্রিন, কিবোর্ড ও গেমপ্যাড সাপোর্ট
• চেকপয়েন্ট ও অটো সেভ
• ইন্টারনেট ছাড়াই খেলো
• ফ্রি; ঐচ্ছিক পুরস্কারযুক্ত বিজ্ঞাপনে ক্ষমতা পরখ করো বা যেখানে পড়েছিলে সেখান থেকে চালিয়ে যাও
• গেমের লেখা এখন তুর্কি ভাষায়
```

### pt — Português
**Nome do app:** Popeye Mega
**Descrição curta:** Vista a armadura do Popeye, vença 6 chefes, pegue as armas e invada a fortaleza!
**Descrição completa:**
```
Popeye está de volta com sua armadura azul de marinheiro! A gangue do Brutus tomou a cidade e agora é sua vez de detê-los um por um.

★ 6 FASES, 6 CHEFES
Estaleiro, pedreira, usina elétrica, cais congelado, rio de lava e arsenal. Escolha a ordem; um chefe espera no fim de cada fase.

★ VENÇA UM CHEFE E FIQUE COM A ARMA DELE
Lâmina, rocha, raio, raio de gelo, escudo de fogo e bomba. Cada arma é forte contra um chefe: ache a certa e vença mais rápido.

★ TROQUE DE ARMADURA, GANHE HABILIDADES
Pulo duplo, investida, jetpack, tiro carregado, caminho de gelo, agarrar e arremessar. Encontre as portas de poder escondidas e combine suas habilidades.

★ A FORTALEZA DO DOUTOR
Vença os seis chefes para abrir a fase mais longa e uma batalha final em duas etapas.

★ VISUAL 3D, SENSAÇÃO CLÁSSICA
Modelos 3D brilhantes, cenários únicos em cada fase e controles retrô rápidos e precisos.

• Tela sensível ao toque, teclado e controle
• Checkpoints e salvamento automático
• Jogue sem internet
• Grátis; anúncios premiados opcionais para testar habilidades ou continuar de onde caiu
• Os textos do jogo estão por enquanto em turco
```

### ru — Русский
**Название:** Popeye Mega
**Краткое описание:** Надень броню Попая, победи 6 боссов, забери их оружие и штурмуй крепость!
**Полное описание:**
```
Попай возвращается в синей броне моряка! Банда Блуто захватила город, и теперь твоя очередь остановить их одного за другим.

★ 6 УРОВНЕЙ, 6 БОССОВ
Верфь, каменоломня, электростанция, ледяной причал, лавовая река и арсенал. Выбирай порядок сам; в конце каждого уровня ждёт босс.

★ ПОБЕДИ БОССА — ЗАБЕРИ ЕГО ОРУЖИЕ
Клинок, камень, молния, ледяной луч, огненный щит и бомба. Каждое оружие сильно против одного босса: найди нужное и побеждай быстрее.

★ МЕНЯЙ БРОНЮ, ПОЛУЧАЙ СПОСОБНОСТИ
Двойной прыжок, рывок, джетпак, заряженный выстрел, ледяная дорожка, схватить и бросить. Находи скрытые двери силы и сочетай умения.

★ КРЕПОСТЬ ДОКТОРА
Победи всех шестерых боссов, чтобы открыть самый длинный уровень и финальную битву в две фазы.

★ 3D-ГРАФИКА, КЛАССИЧЕСКИЕ ОЩУЩЕНИЯ
Яркие 3D-модели, свои пейзажи на каждом уровне и быстрое, точное ретро-управление.

• Сенсорный экран, клавиатура и геймпад
• Контрольные точки и автосохранение
• Играй без интернета
• Бесплатно; необязательная реклама с наградой — попробуй способность или продолжи с места падения
• Тексты в игре пока на турецком языке
```

### ur — اردو
**ایپ کا نام:** Popeye Mega
**مختصر تفصیل:** پوپائی کا زرہ پہنو، 6 باسز کو ہراؤ، ان کے ہتھیار لو اور قلعے پر دھاوا بولو!
**مکمل تفصیل:**
```
پوپائی اپنے نیلے ملاح زرہ میں واپس آ گیا ہے! بلوٹو کے گروہ نے شہر پر قبضہ کر لیا ہے، اب ایک ایک کر کے انہیں روکنے کی باری تمہاری ہے۔

★ 6 مرحلے، 6 باس
جہاز گھاٹ، پتھر کی کان، بجلی گھر، جما ہوا گھاٹ، لاوے کا دریا اور اسلحہ خانہ۔ ترتیب تم خود چنو؛ ہر مرحلے کے آخر میں ایک باس انتظار کر رہا ہے۔

★ باس کو ہراؤ، اس کا ہتھیار لو
کاٹنے والا بلیڈ، پتھر، بجلی، برف کی شعاع، آگ کی ڈھال اور بم۔ ہر ہتھیار کسی ایک باس پر بھاری ہے: صحیح ہتھیار ڈھونڈو اور جلدی جیتو۔

★ زرہ بدلو، صلاحیتیں پاؤ
ڈبل جمپ، ڈیش، جیٹ پیک، چارج شاٹ، برف کا راستہ، پکڑو اور پھینکو۔ چھپے ہوئے طاقت کے دروازے ڈھونڈو اور اپنی مہارتیں ملاؤ۔

★ ڈاکٹر کا قلعہ
چھ کے چھ باسز کو ہرانے پر سب سے لمبا مرحلہ اور دو حصوں والی آخری جنگ کھلتی ہے۔

★ 3D انداز، کلاسک احساس
چمکدار 3D ماڈل، ہر مرحلے کا الگ منظر اور تیز، درست ریٹرو کنٹرول۔

• ٹچ اسکرین، کی بورڈ اور گیم پیڈ کی سپورٹ
• چیک پوائنٹس اور خودکار محفوظ
• انٹرنیٹ کے بغیر کھیلو
• مفت؛ اختیاری انعامی اشتہارات سے صلاحیتیں آزماؤ یا جہاں گرے تھے وہیں سے جاری رکھو
• گیم کی تحریریں ابھی ترکی زبان میں ہیں
```
