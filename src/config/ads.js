// =====================================================================
//  REKLAMLAR (AdMob) — kimlikler ve ayarlar. Reklam kodu: systems/Ads.js
//
//  Nerede çıkar:
//    geçiş (interstitial)        → her bölüm sonunda (boss yenilince) ve
//                                  bütün canlar bitip BÖLÜM SEÇ'e dönülürken
//    ödüllü geçiş (rew. interst.) → yandan çıkan teklif: yeteneği 30 SN dene
//    ödüllü (rewarded)            → yandan çıkan teklif: yeteneği BU BÖLÜMDE kullan
//                                  ve OYUN BİTTİ'de son kontrol noktasından devam
//
//  Tarayıcıda gerçek reklam yok: 3 sn'lik sahte "REKLAM" ekranı çıkar (akışı denemek için).
//  Telefonda (Capacitor) gerçek AdMob reklamı çıkar.
// =====================================================================
export const ADS = {
    appId: 'ca-app-pub-7983529419004158~2515889522',   // AndroidManifest'e de yazılır (AAB adımında)
    interstitial: 'ca-app-pub-7983529419004158/1246719082',
    rewardedInterstitial: 'ca-app-pub-7983529419004158/7385072821',
    rewarded: 'ca-app-pub-7983529419004158/1514458186',

    /** İki geçiş reklamı arasında en az bu kadar ms (oyuncuyu bıktırmasın). */
    interstitialGap: 60000,
    /** Tarayıcıdaki sahte reklamın süresi (ms). */
    fakeMs: 3000,
    /** true: Google'ın test reklamları çıkar (gerçek gelir yok). Cihaz AdMob'da test cihazı
     *  olarak kayıtlıysa gerek yok; kayıtsız bir telefonda denerken aç, yayından önce kapat. */
    testing: false,
    /** Reklam yüklenemezse ödül yine de verilsin mi? */
    rewardIfNoFill: false
};

/** Yandan çıkan reklam teklifi: sahip olunmayan bir form yeteneğini dener. */
export const AD_OFFER = {
    firstDelay: 40000,   // bölüme girdikten bu kadar ms sonra ilk teklif
    every: 90000,        // sonraki teklifler arası (ms, oyun süresi)
    visible: 12000,      // teklif ekranda bu kadar kalır
    trialMs: 30000       // ödüllü geçiş ile denenen yeteneğin süresi
};
