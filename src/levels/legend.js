// =====================================================================
//  BÖLÜM HARİTASI KARAKTER TABLOSU
//  Her bölüm, 20x12 karakterlik "ekranlar"dan oluşur. Her karakter 1 karo.
//
//  ZEMİN / KARO
//   .  boş                       #  zemin (katı)
//   =  buz zemin (kaygan)        -  tek yönlü platform (alttan geçilir)
//   <  sola taşıyan bant         >  sağa taşıyan bant
//   H  merdiven                  ^  diken (öldürür)
//   ~  lav (öldürür)
//
//  NESNELER
//   B  kırılabilir blok (sadece BOMBA kırar)
//   R  taş (sadece TAŞ KALDIR ile alınır, BOMBA ile kırılır, boss da kullanır)
//   I  buz kütlesi (sadece ŞİMŞEK parçalar)
//   M  yatay hareketli platform (3 karo genişlik, ±3 karo gider gelir)
//   V  dikey hareketli platform (4 karo yukarı çıkar iner)
//   N  2 karoluk silahlı uçan platform (M gibi binilir; ara ara yanlara/çapraz aşağı ateş eder, vurulunca durur)
//   Z  elektrik ışını (yanıp söner, değince hasar)
//   F  ateş sütunu (yerden belli aralıkla fışkırır)
//   Y  yanıp sönen blok (yakın Y'ler zincir olur, sırayla belirir; zamanlayıp atla)
//   K  düşen platform (2 karo; basınca kısa süre sonra düşer, sonra geri gelir)
//   S  çelik duvar (sadece ŞARJLI VURUŞ kırar; bitişik S'ler birlikte kırılır)
//   L  şalter (duvara gömülü; sadece fırlatılan düşman çarpınca açılır)
//   G  şalter kapısı (en yakın L açılınca kalkar)
//   C  kontrol noktası (ölünce buradan başlarsın)
//   D  boss kapısı (üst üste D'ler tek kapı olur)
//   P  oyuncu başlangıcı          X  boss
//
//  DÜŞMANLAR
//   w  yürüyen     f  uçan      t  taret     j  zıplayan   J  iri kapı muhafızı
//   b  bombacı (ATEŞ tek vuruşta yakar)
//   s  testere (silahlar işlemez, sadece TAŞ kırar; ±3 karo gider)
//   k  kapaklı robot (kapağını açıp 8 yöne atar, açıkken vurulur)
//   y  dikey kapaklı uçan (yukarı aşağı uçar, açılıp atar)
//   u  yatay kapaklı uçan (sağa sola devriye uçar, uzun süre açık kalır, açıkken vurulur)
//   g  kalkanlı adam (önden zırhlı; kalkanı kaldırıp bölüme özgü şey atar)
//   o  göz robotu (gözü açıkken yürür ve vurulur)
//   a  lav ateşi (lavın hemen üstüne koy; lavdan fırlar, sadece BUZ söndürür)
//   p  yerden çıkan (üstü dolu altı boşsa tavandan baş aşağı çıkar)
//   c  sürünen (oyuncu aynı zemine inince hızlanır)
//   r  pervaneli uçan (süzülür, üstüne dalar)
//   l  uçak (düz uçarak geçer, önüne atar, üstünden geçerken bomba bırakır)
//
//  TOPLANABİLİR
//   h  küçük can   +  büyük can   e  küçük enerji   E  büyük enerji   1  ekstra can
// =====================================================================

/** Karo seti sırası (Textures.js ile aynı). */
export const T = {
    SOLID: 0,
    ICE: 1,
    CONV_L: 2,
    CONV_R: 3,
    ONEWAY: 4,
    LADDER: 5,
    SPIKE: 6,
    LAVA: 7
};

export const CHAR_TO_TILE = {
    '#': T.SOLID,
    '=': T.ICE,
    '<': T.CONV_L,
    '>': T.CONV_R,
    '-': T.ONEWAY,
    'H': T.LADDER,
    '^': T.SPIKE,
    '~': T.LAVA
};

export const SOLID_TILES = [T.SOLID, T.ICE, T.CONV_L, T.CONV_R];
export const DEADLY_TILES = [T.SPIKE, T.LAVA];

export const ENEMY_CHARS = { w: 'walker', f: 'flyer', t: 'turret', j: 'jumper', J: 'guard', b: 'bomber', s: 'saw',
    k: 'hatch', y: 'clamV', u: 'clamH', g: 'shielder', o: 'eye',
    a: 'lava', p: 'popper', c: 'crawler', r: 'propeller', l: 'plane' };
export const PICKUP_CHARS = { h: 'hp_s', '+': 'hp_l', e: 'en_s', E: 'en_l', '1': '1up' };
