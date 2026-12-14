# CLAUDE.md: bu depoda çalışan yapay zekâ için

**Önce `ROADMAP.md` dosyasını oku.** Oyunun yerleşik tasarım kuralları ve yapılacaklar listesi orada.
Bir maddeyi bitirince orada durumunu **Yapıldı** yap ve nasıl/nerede yaptığını bir satırla yaz.

## Proje
- Kabasakal Avcısı 3D: Phaser 4 (oyun mantığı, Arcade fizik) + Babylon.js 9 (3D görünüm), Vite.
- Oyunun sahibi Cemre Türkçe yazar; kod yorumları, metinler ve notlar Türkçe.
- Kaynak kökte (`src/`). Oynanabilir derleme `play/` klasöründe ve depoya eklenir.

## Komutlar
```bash
npm ci
npm run check-levels      # bölüm haritaları (her değişiklikten sonra)
npm run check-models      # 3D modeller + models-export/ dosyaları
node tools/export-models.mjs --png <model> ...   # model değişince GLB + önizleme üret
rm -rf play && npx vite build --outDir play      # oynanabilir derleme
```

## Gönderme ve oynama linki
- Değişiklikleri `main` dalına gönder (Cemre ayrıca `codex/temel-reis-3d` dalını da aynı tutuyor).
- Her gönderimden sonra Cemre'ye hemen oynama linki ver:
  `https://raw.githack.com/JawkGames/popeyemega/<tam commit sha>/play/index.html`
  (önce `play/` derlemesini güncelle).

## Android / AAB (JawkGames ortak kuralları)
- Paket adı `com.jawk.popeyemega`. Android projesi `android/` (Capacitor 9); telefon davranışları `src/systems/Mobile.js`.
- **İmza: JawkGames ortak upload key**: org secrets `UPLOAD_KEYSTORE_BASE64` + `UPLOAD_KEY_PASSWORD`, alias `upload`.
  Yeni anahtar ÜRETME, kullanıcıya anahtar verme.
- Derleme: `.github/workflows/android-aab.yml` (+ `build-aab.sh`). `android/`, `src/` ya da `package.json` değişip push edilince
  çalışır; çıktılar Releases'e düz dosya olarak gider (AAB, test APK, mapping.txt, build.log), sadece son 2 sürüm kalır.
- Sürüm: `package.json` `version` ile `android/app/build.gradle` `versionName` aynı; `versionCode` her AAB'de artar (1.3.9 → 10309).

### AAB ALMA KURALLARI (her AAB'de, sırayla)
1. **Kontrol et:** reklam kimlikleri gerçek mi (test kimliği `ca-app-pub-3940256099942544` YOK; `src/config/ads.js` + Manifest
   APPLICATION_ID dolu, `ADS.testing: false`); AAB ortak anahtarla imzalı mı (AAB'de `META-INF/*.RSA`); targetSdk Google'ın
   istediği seviyede mi; Manifest'te `uses-feature` hep `required="false"` (`screen.landscape`/`screen.portrait` dahil, yoksa
   "Zorunlu donanım özelliği" hatası); immersive tam ekran + çentik; geri tuşu; arka plana gidince duraklatma; titreşim izni.
   Optimizasyon: release'te `minifyEnabled true` + `shrinkResources true`, keep kuralları `proguard-rules.pro`, mapping.txt Releases'te.
2. **Eksik/sorun VARSA AAB ALINMAZ.** Cevabın en üstüne kocaman **⚠️⚠️ DİKKAT!!! ⚠️⚠️** yaz; sorunları 🔴 (engel) / 🟡 (uyarı)
   ile madde madde söyle ve "onaylıyor musun, düzelteyim mi?" diye sor. Onay gelmeden düzeltme yapılmaz, AAB alınmaz.
3. **Sorun yoksa (sormadan):** PC/tarayıcıya özel şeyler uygulamada kapalı mı bak (uzak kamera, "ENTER" yazısı, tam ekran
   isteği), sürümü artır, push et, `android-aab.yml`i elle çalıştır (push derleme başlatmaz), Releases'ten AAB + APK indirme linkini ver.

## Kod haritası
- `src/levels/*.js`: 20x12 ASCII ekranlardan bölümler; harfler `src/levels/legend.js`.
- `src/entities/`: oyuncu, düşmanlar (`Enemy.js`), tehlikeler, platformlar, mermiler.
- `src/systems/WeaponPerks.js`: silahların bölümlerdeki üstünlükleri.
- `src/scenes/GameScene.js`: bölüm kurulumu, çarpışmalar, boss akışı.
- `src/three-d/`: 3D görünüm. `View3D.js` her Phaser nesnesini 3D modeliyle eşler;
  modeller `machines.js` (robotlar, nesneler), `crew.js` + `sailor.js` (Temel Reis, Kabasakallar).
- `tools/check-*.mjs`: doğrulayıcılar. `tools/export-models.mjs`: tarayıcısız GLB dışa aktarma.

## Dikkat
- Bulut ortamında WebGL olmayabilir; oyun tarayıcıda siyah görünür. Bu bir hata değildir.
  Modelleri önizleme PNG'siyle, mantığı kontrol betikleriyle doğrula ve bunu söyle.
- Referans görseller Mega Man'den; mekaniği al, görseli kopyalama.
