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
