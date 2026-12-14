// v1.4.3: Dil sistemi. Oyunun bütün yazıları buradan gelir.
// Dil cihazın dilinden seçilir (test için ?lang=en ya da localStorage pm_lang); bilinmeyen dilde İngilizce.
// Sıra: tr en zh hi es fr ar bn pt ru ur. Eksik çeviri İngilizceye düşer.
// Karakter adları: Temel Reis = Popeye, Kabasakal = Bluto (diğer dillerde). Oyunun adı her dilde "Popeye Mega".

export const LANGS = ['tr', 'en', 'zh', 'hi', 'es', 'fr', 'ar', 'bn', 'pt', 'ru', 'ur'];

function pickLang() {
    const ok = (c) => { c = String(c || '').toLowerCase().split(/[-_]/)[0]; return LANGS.includes(c) ? c : null; };
    try {
        const q = ok(new URLSearchParams(location.search).get('lang'));
        if (q) { localStorage.setItem('pm_lang', q); return q; }
        const s = ok(localStorage.getItem('pm_lang'));
        if (s) return s;
    } catch { /* depolama kapalı olabilir */ }
    const list = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
    for (const l of list) { const c = ok(l); if (c) return c; }
    return 'en';
}

export const LANG = pickLang();
export const LI = LANGS.indexOf(LANG);
export const RTL = LANG === 'ar' || LANG === 'ur';

const D = {
    pressStart: ['BAŞLAMAK İÇİN DOKUN / ENTER', 'TAP TO START / ENTER', '点击开始 / ENTER', 'शुरू करने के लिए टैप करें / ENTER', 'TOCA PARA EMPEZAR / ENTER', 'TOUCHE POUR COMMENCER / ENTRÉE', 'المس للبدء / ENTER', 'শুরু করতে ট্যাপ করো / ENTER', 'TOQUE PARA COMEÇAR / ENTER', 'НАЖМИ, ЧТОБЫ НАЧАТЬ / ENTER', 'شروع کرنے کے لیے چھوئیں / ENTER'],
    tapStart: ['BAŞLAMAK İÇİN DOKUN', 'TAP TO START', '点击开始', 'शुरू करने के लिए टैप करें', 'TOCA PARA EMPEZAR', 'TOUCHE POUR COMMENCER', 'المس للبدء', 'শুরু করতে ট্যাপ করো', 'TOQUE PARA COMEÇAR', 'НАЖМИ, ЧТОБЫ НАЧАТЬ', 'شروع کرنے کے لیے چھوئیں'],
    play: ['OYNA', 'PLAY', '开始', 'खेलें', 'JUGAR', 'JOUER', 'العب', 'খেলো', 'JOGAR', 'ИГРАТЬ', 'کھیلیں'],
    stageSelect: ['BÖLÜM SEÇ', 'STAGE SELECT', '选择关卡', 'स्टेज चुनें', 'ELIGE NIVEL', 'CHOIX DU NIVEAU', 'اختر المرحلة', 'স্টেজ বাছো', 'ESCOLHER FASE', 'ВЫБОР УРОВНЯ', 'مرحلہ منتخب کریں'],
    ready: ['HAZIR', 'READY', '准备', 'तैयार', '¡LISTO!', 'PRÊT', 'استعد', 'প্রস্তুত', 'PRONTO', 'ГОТОВ', 'تیار'],
    gameOver: ['OYUN BİTTİ', 'GAME OVER', '游戏结束', 'गेम ओवर', 'FIN DEL JUEGO', 'PARTIE TERMINÉE', 'انتهت اللعبة', 'গেম ওভার', 'FIM DE JOGO', 'ИГРА ОКОНЧЕНА', 'کھیل ختم'],
    continueHint: ['DEVAM İÇİN DOKUN', 'TAP TO CONTINUE', '点击继续', 'जारी रखने के लिए टैप करें', 'TOCA PARA SEGUIR', 'TOUCHE POUR CONTINUER', 'المس للمتابعة', 'চালিয়ে যেতে ট্যাপ করো', 'TOQUE PARA CONTINUAR', 'НАЖМИ, ЧТОБЫ ПРОДОЛЖИТЬ', 'جاری رکھنے کے لیے چھوئیں'],
    weaponGet: ['YENİ SİLAH', 'NEW WEAPON', '新武器', 'नया हथियार', 'NUEVA ARMA', 'NOUVELLE ARME', 'سلاح جديد', 'নতুন অস্ত্র', 'NOVA ARMA', 'НОВОЕ ОРУЖИЕ', 'نیا ہتھیار'],
    paused: ['DURAKLATILDI — SİLAH SEÇ', 'PAUSED — PICK A WEAPON', '已暂停 — 选择武器', 'रुका हुआ — हथियार चुनें', 'PAUSA — ELIGE ARMA', 'PAUSE — CHOISIS UNE ARME', 'إيقاف مؤقت — اختر سلاحًا', 'থামানো — অস্ত্র বাছো', 'PAUSADO — ESCOLHA A ARMA', 'ПАУЗА — ВЫБЕРИ ОРУЖИЕ', 'رکا ہوا — ہتھیار چنیں'],
    pausedTitle: ['DURAKLATILDI', 'PAUSED', '已暂停', 'रुका हुआ', 'PAUSA', 'PAUSE', 'إيقاف مؤقت', 'থামানো', 'PAUSADO', 'ПАУЗА', 'رکا ہوا'],
    resume: ['DEVAM', 'CONTINUE', '继续', 'जारी रखें', 'SEGUIR', 'CONTINUER', 'متابعة', 'চালিয়ে যাও', 'CONTINUAR', 'ДАЛЕЕ', 'جاری رکھیں'],
    quit: ['ÇIKIŞ', 'QUIT', '退出', 'बाहर', 'SALIR', 'QUITTER', 'خروج', 'বের হও', 'SAIR', 'ВЫХОД', 'باہر نکلیں'],
    backExit: ['ÇIKMAK İÇİN TEKRAR BAS', 'PRESS AGAIN TO EXIT', '再按一次退出', 'बाहर निकलने के लिए फिर दबाएँ', 'PULSA DE NUEVO PARA SALIR', 'APPUIE ENCORE POUR QUITTER', 'اضغط مجددًا للخروج', 'বের হতে আবার চাপো', 'APERTE DE NOVO PARA SAIR', 'НАЖМИ ЕЩЁ РАЗ ДЛЯ ВЫХОДА', 'باہر نکلنے کے لیے دوبارہ دبائیں'],
    formsHint: ['BASILI TUT: KARAKTER LİSTESİ', 'HOLD: CHARACTER LIST', '长按：角色列表', 'दबाए रखें: किरदार सूची', 'MANTÉN: LISTA DE PERSONAJES', 'MAINTIENS : LISTE DES PERSONNAGES', 'اضغط مطولًا: قائمة الشخصيات', 'চেপে ধরো: চরিত্র তালিকা', 'SEGURE: LISTA DE PERSONAGENS', 'УДЕРЖИВАЙ: СПИСОК ГЕРОЕВ', 'دبائے رکھیں: کرداروں کی فہرست'],
    lives: ['CAN', 'LIVES', '生命', 'जान', 'VIDAS', 'VIES', 'أرواح', 'প্রাণ', 'VIDAS', 'ЖИЗНИ', 'جانیں'],
    resetSave: ['KAYDI SİL', 'DELETE SAVE', '删除存档', 'सेव मिटाएँ', 'BORRAR PARTIDA', 'EFFACER LA SAUVEGARDE', 'حذف الحفظ', 'সেভ মুছো', 'APAGAR PROGRESSO', 'УДАЛИТЬ СОХРАНЕНИЕ', 'محفوظ ڈیٹا مٹائیں'],
    doktorLocked: ['Önce 6 bossu yen', 'Beat the 6 bosses first', '先击败6个首领', 'पहले 6 बॉस हराएँ', 'Primero vence a los 6 jefes', "Bats d'abord les 6 boss", 'اهزم الزعماء الستة أولًا', 'আগে ৬ বসকে হারাও', 'Vença os 6 chefes primeiro', 'Сначала победи 6 боссов', 'پہلے 6 باس ہرائیں'],
    endingTitle: ['TEBRİKLER!', 'CONGRATULATIONS!', '恭喜！', 'बधाई हो!', '¡FELICIDADES!', 'FÉLICITATIONS !', 'تهانينا!', 'অভিনন্দন!', 'PARABÉNS!', 'ПОЗДРАВЛЯЕМ!', 'مبارک ہو!'],
    end1: ['DOKTOR YENİLDİ.', 'THE DOCTOR IS BEATEN.', '博士被击败了。', 'डॉक्टर हार गया।', 'EL DOCTOR HA CAÍDO.', 'LE DOCTEUR EST VAINCU.', 'هُزم الدكتور.', 'ডক্টর হেরে গেছে।', 'O DOUTOR FOI DERROTADO.', 'ДОКТОР ПОВЕРЖЕН.', 'ڈاکٹر ہار گیا۔'],
    end2: ['KABASAKAL ÇETESİ DAĞILDI.', "BLUTO'S GANG IS BROKEN UP.", '布鲁托的团伙被瓦解了。', 'ब्लूटो का गिरोह बिखर गया।', 'LA BANDA DE BLUTO SE DISOLVIÓ.', 'LA BANDE DE BLUTO EST DISPERSÉE.', 'تفرقت عصابة بلوتو.', 'ব্লুটোর দল ভেঙে গেছে।', 'A GANGUE DO BLUTO SE DESFEZ.', 'БАНДА БЛУТО РАЗБИТА.', 'بلوٹو کا گروہ بکھر گیا۔'],
    end3: ['ŞEHİR YENİDEN GÜVENDE.', 'THE CITY IS SAFE AGAIN.', '城市再次安全了。', 'शहर फिर से सुरक्षित है।', 'LA CIUDAD VUELVE A ESTAR A SALVO.', 'LA VILLE EST DE NOUVEAU EN SÉCURITÉ.', 'عادت المدينة آمنة.', 'শহর আবার নিরাপদ।', 'A CIDADE ESTÁ SEGURA DE NOVO.', 'ГОРОД СНОВА В БЕЗОПАСНОСТИ.', 'شہر پھر سے محفوظ ہے۔'],
    end5: ['OYUN BİTTİ — OYNADIĞIN İÇİN TEŞEKKÜRLER', 'THE END — THANKS FOR PLAYING', '完 — 感谢游玩', 'समाप्त — खेलने के लिए धन्यवाद', 'FIN — GRACIAS POR JUGAR', 'FIN — MERCI D’AVOIR JOUÉ', 'النهاية — شكرًا للعب', 'সমাপ্ত — খেলার জন্য ধন্যবাদ', 'FIM — OBRIGADO POR JOGAR', 'КОНЕЦ — СПАСИБО ЗА ИГРУ', 'اختتام — کھیلنے کا شکریہ'],
    endingHint: ['BAŞA DÖNMEK İÇİN DOKUN', 'TAP TO RETURN TO START', '点击返回开头', 'शुरुआत पर लौटने के लिए टैप करें', 'TOCA PARA VOLVER AL INICIO', 'TOUCHE POUR REVENIR AU DÉBUT', 'المس للعودة إلى البداية', 'শুরুতে ফিরতে ট্যাপ করো', 'TOQUE PARA VOLTAR AO INÍCIO', 'НАЖМИ, ЧТОБЫ ВЕРНУТЬСЯ В НАЧАЛО', 'شروع پر واپس جانے کے لیے چھوئیں'],
    home: ['Ana menü', 'Main menu', '主菜单', 'मुख्य मेनू', 'Menú principal', 'Menu principal', 'القائمة الرئيسية', 'প্রধান মেনু', 'Menu principal', 'Главное меню', 'مرکزی مینو'],
    unlocked: ['AÇILDI', 'UNLOCKED', '已解锁', 'खुल गया', 'DESBLOQUEADO', 'DÉBLOQUÉ', 'مفتوح', 'খোলা হয়েছে', 'LIBERADO', 'ОТКРЫТО', 'کھل گیا'],
    sure: ['EMİN MİSİN? TEKRAR DOKUN', 'ARE YOU SURE? TAP AGAIN', '确定吗？再点一次', 'पक्का? फिर टैप करें', '¿SEGURO? TOCA DE NUEVO', 'TU ES SÛR ? TOUCHE ENCORE', 'هل أنت متأكد؟ المس مجددًا', 'নিশ্চিত? আবার ট্যাপ করো', 'TEM CERTEZA? TOQUE DE NOVO', 'ТОЧНО? НАЖМИ ЕЩЁ РАЗ', 'کیا آپ کو یقین ہے؟ دوبارہ چھوئیں'],
    adContinue: ['REKLAM İZLE, DEVAM ET', 'WATCH AD, CONTINUE', '看广告继续', 'विज्ञापन देखें, जारी रखें', 'VER ANUNCIO Y SEGUIR', 'VOIR UNE PUB ET CONTINUER', 'شاهد إعلانًا وتابع', 'বিজ্ঞাপন দেখো, চালিয়ে যাও', 'VER ANÚNCIO E CONTINUAR', 'РЕКЛАМА — И ДАЛЬШЕ', 'اشتہار دیکھیں، جاری رکھیں'],
    retry: ['TEKRAR DENE', 'TRY AGAIN', '再试一次', 'फिर कोशिश करें', 'REINTENTAR', 'RÉESSAYER', 'حاول مجددًا', 'আবার চেষ্টা করো', 'TENTAR DE NOVO', 'ЕЩЁ РАЗ', 'دوبارہ کوشش کریں'],
    // v1.4.7: gizli bölüm ve kaçan Doktor
    secretStage: ['GİZLİ BÖLÜM', 'SECRET STAGE', '隐藏关卡', 'गुप्त स्टेज', 'NIVEL SECRETO', 'NIVEAU SECRET', 'المرحلة السرية', 'গোপন স্টেজ', 'FASE SECRETA', 'СЕКРЕТНЫЙ УРОВЕНЬ', 'خفیہ مرحلہ'],
    secretNeed: ['GİZLİ BÖLÜM İÇİN:', 'TO OPEN THE SECRET STAGE:', '解锁隐藏关卡需要：', 'गुप्त स्टेज खोलने के लिए:', 'PARA ABRIR EL NIVEL SECRETO:', 'POUR OUVRIR LE NIVEAU SECRET :', 'لفتح المرحلة السرية:', 'গোপন স্টেজ খুলতে:', 'PARA ABRIR A FASE SECRETA:', 'ЧТОБЫ ОТКРЫТЬ СЕКРЕТНЫЙ УРОВЕНЬ:', 'خفیہ مرحلہ کھولنے کے لیے:'],
    reqDoktor: ['Doktoru yen', 'Beat the Doctor', '击败博士', 'डॉक्टर को हराएँ', 'Vence al Doctor', 'Bats le Docteur', 'اهزم الدكتور', 'ডক্টরকে হারাও', 'Vença o Doutor', 'Победи Доктора', 'ڈاکٹر کو ہرائیں'],
    reqPowers: ['Her bölümün özel gücünü aç', "Unlock every stage's special power", '解锁每关的特殊能力', 'हर स्टेज की खास शक्ति खोलें', 'Desbloquea el poder especial de cada nivel', 'Débloque le pouvoir spécial de chaque niveau', 'افتح القوة الخاصة لكل مرحلة', 'প্রতিটি স্টেজের বিশেষ শক্তি খোলো', 'Libere o poder especial de cada fase', 'Открой особую силу каждого уровня', 'ہر مرحلے کی خاص طاقت کھولیں'],
    reqForms: ['Her bölümü 2. kez bitir: boss kapısına o bölümün formuyla gir', "Clear every stage again: enter the boss door in that stage's suit", '再次通关每一关：穿着该关的装甲进入首领门', 'हर स्टेज दोबारा जीतें: उसी स्टेज के सूट में बॉस के दरवाज़े से जाएँ', 'Supera cada nivel otra vez: entra a la puerta del jefe con el traje de ese nivel', 'Refais chaque niveau : passe la porte du boss avec la tenue de ce niveau', 'أنهِ كل مرحلة مرة ثانية: ادخل باب الزعيم ببدلة تلك المرحلة', 'প্রতিটি স্টেজ আবার জেতো: সেই স্টেজের পোশাকে বসের দরজায় ঢোকো', 'Vença cada fase de novo: entre na porta do chefe com o traje daquela fase', 'Пройди каждый уровень ещё раз: войди в дверь босса в костюме этого уровня', 'ہر مرحلہ دوبارہ جیتیں: اسی مرحلے کے سوٹ میں باس کے دروازے سے داخل ہوں'],
    mechName: ['DEV ROBOT', 'GIANT ROBOT', '巨型机器人', 'विशाल रोबोट', 'ROBOT GIGANTE', 'ROBOT GÉANT', 'الروبوت العملاق', 'বিশাল রোবট', 'ROBÔ GIGANTE', 'ГИГАНТСКИЙ РОБОТ', 'دیو ہیکل روبوٹ'],
    fled: ['KAÇTI!', 'HE ESCAPED!', '他逃跑了！', 'वह भाग गया!', '¡ESCAPÓ!', 'IL S’EST ENFUI !', 'لقد هرب!', 'সে পালিয়েছে!', 'ELE FUGIU!', 'ОН СБЕЖАЛ!', 'وہ بھاگ گیا!'],
    endEscape: ['DOKTOR KAÇTI! BÖLÜM SEÇİMİNDE GİZLİ BÖLÜM SENİ BEKLİYOR.', 'THE DOCTOR ESCAPED! A SECRET STAGE AWAITS IN STAGE SELECT.', '博士逃跑了！隐藏关卡在关卡选择中等着你。', 'डॉक्टर भाग गया! स्टेज चुनने में गुप्त स्टेज तुम्हारा इंतज़ार कर रहा है।', '¡EL DOCTOR ESCAPÓ! UN NIVEL SECRETO TE ESPERA EN LA SELECCIÓN.', 'LE DOCTEUR S’EST ENFUI ! UN NIVEAU SECRET T’ATTEND DANS LE CHOIX DES NIVEAUX.', 'هرب الدكتور! مرحلة سرية تنتظرك في اختيار المراحل.', 'ডক্টর পালিয়েছে! স্টেজ বাছাইয়ে গোপন স্টেজ অপেক্ষা করছে।', 'O DOUTOR FUGIU! UMA FASE SECRETA TE ESPERA NA ESCOLHA DE FASES.', 'ДОКТОР СБЕЖАЛ! В ВЫБОРЕ УРОВНЕЙ ТЕБЯ ЖДЁТ СЕКРЕТНЫЙ УРОВЕНЬ.', 'ڈاکٹر بھاگ گیا! مرحلہ چننے میں خفیہ مرحلہ آپ کا انتظار کر رہا ہے۔'],
    endSecret: ['DOKTORUN DEV ROBOTU DA YIKILDI. ARTIK GERÇEKTEN BİTTİ!', "THE DOCTOR'S GIANT ROBOT IS DOWN TOO. NOW IT'S REALLY OVER!", '博士的巨型机器人也倒下了。这次真的结束了！', 'डॉक्टर का विशाल रोबोट भी गिर गया। अब सच में खत्म!', 'EL ROBOT GIGANTE DEL DOCTOR TAMBIÉN CAYÓ. ¡AHORA SÍ SE ACABÓ!', 'LE ROBOT GÉANT DU DOCTEUR EST TOMBÉ AUSSI. CETTE FOIS, C’EST FINI !', 'سقط روبوت الدكتور العملاق أيضًا. الآن انتهى الأمر حقًا!', 'ডক্টরের বিশাল রোবটও ভেঙে পড়েছে। এবার সত্যিই শেষ!', 'O ROBÔ GIGANTE DO DOUTOR TAMBÉM CAIU. AGORA ACABOU DE VERDADE!', 'ГИГАНТСКИЙ РОБОТ ДОКТОРА ТОЖЕ ПОВЕРЖЕН. ТЕПЕРЬ ТОЧНО КОНЕЦ!', 'ڈاکٹر کا دیو ہیکل روبوٹ بھی گر گیا۔ اب سچ میں ختم!'],
    adCaption: ['REKLAMLA SON KONTROL NOKTASINDAN DEVAM EDEBİLİRSİN', 'WATCH AN AD TO CONTINUE FROM THE LAST CHECKPOINT', '看广告即可从最后检查点继续', 'विज्ञापन देखकर आखिरी चेकपॉइंट से जारी रखें', 'CON UN ANUNCIO SIGUES DESDE EL ÚLTIMO PUNTO DE CONTROL', 'AVEC UNE PUB, REPRENDS AU DERNIER POINT DE CONTRÔLE', 'شاهد إعلانًا لتتابع من آخر نقطة حفظ', 'বিজ্ঞাপন দেখে শেষ চেকপয়েন্ট থেকে চালিয়ে যাও', 'COM UM ANÚNCIO VOCÊ CONTINUA DO ÚLTIMO CHECKPOINT', 'С РЕКЛАМОЙ ПРОДОЛЖИШЬ С ПОСЛЕДНЕЙ ТОЧКИ', 'اشتہار دیکھ کر آخری چیک پوائنٹ سے جاری رکھیں'],
    noAd: ['ŞU AN REKLAM YOK, BİRAZ SONRA DENE', 'NO AD RIGHT NOW, TRY AGAIN SOON', '暂无广告，请稍后再试', 'अभी विज्ञापन नहीं है, थोड़ी देर बाद कोशिश करें', 'NO HAY ANUNCIO AHORA, PRUEBA EN UN RATO', 'PAS DE PUB POUR LE MOMENT, RÉESSAIE BIENTÔT', 'لا يوجد إعلان الآن، حاول بعد قليل', 'এখন বিজ্ঞাপন নেই, একটু পরে চেষ্টা করো', 'SEM ANÚNCIO AGORA, TENTE DAQUI A POUCO', 'СЕЙЧАС НЕТ РЕКЛАМЫ, ПОПРОБУЙ ПОЗЖЕ', 'ابھی اشتہار نہیں، تھوڑی دیر بعد کوشش کریں'],
    adIncomplete: ['REKLAM TAMAMLANMADI', 'AD NOT FINISHED', '广告未看完', 'विज्ञापन पूरा नहीं हुआ', 'EL ANUNCIO NO TERMINÓ', 'PUB NON TERMINÉE', 'لم يكتمل الإعلان', 'বিজ্ঞাপন শেষ হয়নি', 'ANÚNCIO NÃO CONCLUÍDO', 'РЕКЛАМА НЕ ДОСМОТРЕНА', 'اشتہار مکمل نہیں ہوا'],
    bossBeaten: ['{boss} YENİLDİ', '{boss} DEFEATED', '{boss}已被击败', '{boss} हार गया', '{boss} DERROTADO', '{boss} VAINCU', 'هُزم {boss}', '{boss} হেরে গেছে', '{boss} DERROTADO', '{boss} ПОВЕРЖЕН', '{boss} ہار گیا'],
    castleOpen: ["DOKTOR'UN KALESİ AÇILDI!", "THE DOCTOR'S CASTLE IS OPEN!", '博士的城堡开放了！', 'डॉक्टर का किला खुल गया!', '¡EL CASTILLO DEL DOCTOR ESTÁ ABIERTO!', 'LE CHÂTEAU DU DOCTEUR EST OUVERT !', 'فُتحت قلعة الدكتور!', 'ডক্টরের দুর্গ খুলে গেছে!', 'O CASTELO DO DOUTOR FOI ABERTO!', 'ЗАМОК ДОКТОРА ОТКРЫТ!', 'ڈاکٹر کا قلعہ کھل گیا!'],
    switchSuit: ['Q / E İLE ZIRH DEĞİŞTİR', 'Q / E TO SWITCH SUIT', '按 Q / E 切换装甲', 'Q / E से कवच बदलें', 'Q / E PARA CAMBIAR DE TRAJE', 'Q / E POUR CHANGER DE TENUE', 'Q / E لتبديل الدرع', 'Q / E দিয়ে বর্ম বদলাও', 'Q / E PARA TROCAR DE TRAJE', 'Q / E — СМЕНИТЬ БРОНЮ', 'Q / E سے زرہ بدلیں'],
    pickChar: ['KARAKTER SEÇ', 'CHOOSE CHARACTER', '选择角色', 'किरदार चुनें', 'ELIGE PERSONAJE', 'CHOISIS UN PERSONNAGE', 'اختر شخصية', 'চরিত্র বাছো', 'ESCOLHA O PERSONAGEM', 'ВЫБЕРИ ГЕРОЯ', 'کردار چنیں'],
    locked: ['KİLİTLİ', 'LOCKED', '未解锁', 'बंद', 'BLOQUEADO', 'VERROUILLÉ', 'مقفل', 'বন্ধ', 'BLOQUEADO', 'ЗАКРЫТО', 'بند'],
    close: ['KAPAT', 'CLOSE', '关闭', 'बंद करें', 'CERRAR', 'FERMER', 'إغلاق', 'বন্ধ করো', 'FECHAR', 'ЗАКРЫТЬ', 'بند کریں'],
    adTry: ['REKLAM İZLE, DENE', 'WATCH AD, TRY IT', '看广告试用', 'विज्ञापन देखें, आज़माएँ', 'VER ANUNCIO Y PROBAR', 'VOIR UNE PUB ET ESSAYER', 'شاهد إعلانًا وجرّب', 'বিজ্ঞাপন দেখো, চেষ্টা করো', 'VER ANÚNCIO E TESTAR', 'РЕКЛАМА — И ПОПРОБОВАТЬ', 'اشتہار دیکھیں، آزمائیں'],
    sec: ['{n} SN', '{n} S', '{n}秒', '{n} सेकंड', '{n} S', '{n} S', '{n} ث', '{n} সে.', '{n} S', '{n} С', '{n} سیکنڈ'],
    thisStage: ['BU BÖLÜM', 'THIS STAGE', '本关', 'यह स्टेज', 'ESTE NIVEL', 'CE NIVEAU', 'هذه المرحلة', 'এই স্টেজ', 'ESTA FASE', 'ЭТОТ УРОВЕНЬ', 'یہ مرحلہ'],
    stage: ['BÖLÜM', 'STAGE', '关卡', 'स्टेज', 'NIVEL', 'NIVEAU', 'المرحلة', 'স্টেজ', 'FASE', 'УРОВЕНЬ', 'مرحلہ'],
    soundOff: ['Sesi kapat', 'Mute', '静音', 'आवाज़ बंद करें', 'Silenciar', 'Couper le son', 'كتم الصوت', 'শব্দ বন্ধ করো', 'Desativar som', 'Выключить звук', 'آواز بند کریں'],
    soundOn: ['Sesi aç', 'Unmute', '开启声音', 'आवाज़ चालू करें', 'Activar sonido', 'Activer le son', 'تشغيل الصوت', 'শব্দ চালু করো', 'Ativar som', 'Включить звук', 'آواز چالو کریں'],
    prevSuit: ['Önceki zırh', 'Previous suit', '上一套装甲', 'पिछला कवच', 'Traje anterior', 'Tenue précédente', 'الدرع السابق', 'আগের বর্ম', 'Traje anterior', 'Предыдущая броня', 'پچھلی زرہ'],
    nextSuit: ['Sonraki zırh', 'Next suit', '下一套装甲', 'अगला कवच', 'Traje siguiente', 'Tenue suivante', 'الدرع التالي', 'পরের বর্ম', 'Próximo traje', 'Следующая броня', 'اگلی زرہ'],
    rotate: ['Lütfen telefonu yan çevir', 'Please turn your phone sideways', '请横屏', 'कृपया फ़ोन को आड़ा करें', 'Gira el teléfono de lado', 'Tourne ton téléphone sur le côté', 'يرجى تدوير الهاتف أفقيًا', 'ফোনটি আড়াআড়ি করো', 'Gire o celular de lado', 'Поверни телефон горизонтально', 'براہ کرم فون کو افقی کریں'],
    crash: ['görüntü kartı bağlantısı koptu (WebGL), birkaç saniye bekle', 'graphics connection lost (WebGL), wait a few seconds', '图形连接中断 (WebGL)，请稍候', 'ग्राफ़िक्स कनेक्शन टूट गया (WebGL), कुछ सेकंड रुकें', 'se perdió la conexión gráfica (WebGL), espera unos segundos', 'connexion graphique perdue (WebGL), patiente quelques secondes', 'انقطع اتصال الرسوميات (WebGL)، انتظر قليلًا', 'গ্রাফিক্স সংযোগ বিচ্ছিন্ন (WebGL), কয়েক সেকেন্ড অপেক্ষা করো', 'conexão gráfica perdida (WebGL), aguarde alguns segundos', 'связь с графикой потеряна (WebGL), подожди несколько секунд', 'گرافکس کنکشن ٹوٹ گیا (WebGL)، چند سیکنڈ رکیں'],
    adWord: ['REKLAM', 'AD', '广告', 'विज्ञापन', 'ANUNCIO', 'PUB', 'إعلان', 'বিজ্ঞাপন', 'ANÚNCIO', 'РЕКЛАМА', 'اشتہار'],
    adInter: ['GEÇİŞ', 'INTERSTITIAL'],
    adRew: ['ÖDÜLLÜ', 'REWARDED'],
    adRewInter: ['ÖDÜLLÜ GEÇİŞ', 'REWARDED INTERSTITIAL'],
    adTest: ['tarayıcı testi (telefonda gerçek reklam çıkar)', 'browser test (a real ad shows on the phone)'],

    // Silahlar
    w_buster: ['MERMİ', 'SHOT', '子弹', 'गोली', 'DISPARO', 'TIR', 'رصاصة', 'গুলি', 'TIRO', 'ВЫСТРЕЛ', 'گولی'],
    w_kesici: ['KESİCİ BIÇAK', 'CUTTER BLADE', '切割刀', 'कटर ब्लेड', 'CUCHILLA', 'LAME', 'شفرة قاطعة', 'কাটার ব্লেড', 'LÂMINA', 'ЛЕЗВИЕ', 'کٹر بلیڈ'],
    w_tas: ['TAŞ KALDIR', 'ROCK LIFT', '举石', 'पत्थर उठाओ', 'LEVANTAR ROCA', 'SOULÈVE-ROC', 'رفع الصخر', 'পাথর তোলা', 'ERGUER PEDRA', 'ПОДЪЁМ КАМНЯ', 'پتھر اٹھاؤ'],
    w_elektrik: ['ŞİMŞEK', 'LIGHTNING', '闪电', 'बिजली', 'RAYO', 'ÉCLAIR', 'صاعقة', 'বজ্র', 'RAIO', 'МОЛНИЯ', 'بجلی'],
    w_buz: ['BUZ IŞINI', 'ICE BEAM', '冰光束', 'बर्फ़ किरण', 'RAYO DE HIELO', 'RAYON DE GLACE', 'شعاع الجليد', 'বরফ রশ্মি', 'RAIO DE GELO', 'ЛЕДЯНОЙ ЛУЧ', 'برف کی شعاع'],
    w_ates: ['ATEŞ KALKANI', 'FIRE SHIELD', '火焰护盾', 'आग ढाल', 'ESCUDO DE FUEGO', 'BOUCLIER DE FEU', 'درع النار', 'আগুন ঢাল', 'ESCUDO DE FOGO', 'ОГНЕННЫЙ ЩИТ', 'آگ کی ڈھال'],
    w_bomba: ['BOMBA', 'BOMB', '炸弹', 'बम', 'BOMBA', 'BOMBE', 'قنبلة', 'বোমা', 'BOMBA', 'БОМБА', 'بم'],

    // Yetenekler (ad + nasıl kullanılır)
    a_charge: ['ŞARJLI VURUŞ', 'CHARGE SHOT', '蓄力射击', 'चार्ज शॉट', 'DISPARO CARGADO', 'TIR CHARGÉ', 'ضربة مشحونة', 'চার্জ শট', 'TIRO CARREGADO', 'ЗАРЯЖЕННЫЙ ВЫСТРЕЛ', 'چارج شاٹ'],
    h_charge: ['ATEŞİ BASILI TUT, BIRAK', 'HOLD FIRE, THEN RELEASE', '按住射击后松开', 'फायर दबाए रखें, फिर छोड़ें', 'MANTÉN DISPARO Y SUELTA', 'MAINTIENS TIR, PUIS LÂCHE', 'اضغط مطولًا على الإطلاق ثم اترك', 'ফায়ার চেপে ধরো, তারপর ছাড়ো', 'SEGURE O TIRO E SOLTE', 'ЗАЖМИ ОГОНЬ И ОТПУСТИ', 'فائر دبائے رکھیں، پھر چھوڑیں'],
    a_double: ['ÇİFT ZIPLAMA', 'DOUBLE JUMP', '二段跳', 'डबल जंप', 'DOBLE SALTO', 'DOUBLE SAUT', 'قفزة مزدوجة', 'ডাবল জাম্প', 'PULO DUPLO', 'ДВОЙНОЙ ПРЫЖОК', 'ڈبل جمپ'],
    h_double: ['HAVADA TEKRAR ZIPLA', 'JUMP AGAIN IN THE AIR', '空中再跳一次', 'हवा में फिर कूदें', 'SALTA OTRA VEZ EN EL AIRE', 'SAUTE ENCORE EN L’AIR', 'اقفز مجددًا في الهواء', 'হাওয়ায় আবার লাফাও', 'PULE DE NOVO NO AR', 'ПРЫГНИ ЕЩЁ РАЗ В ВОЗДУХЕ', 'ہوا میں دوبارہ کودیں'],
    a_dash: ['ATILMA', 'DASH', '冲刺', 'डैश', 'IMPULSO', 'RUÉE', 'اندفاع', 'ড্যাশ', 'AVANÇO', 'РЫВОК', 'ڈیش'],
    h_dash: ['ATIL TUŞU (YA DA İLERİYE İKİ KEZ BAS)', 'DASH BUTTON (OR TAP FORWARD TWICE)', '冲刺键（或连按两次前进）', 'डैश बटन (या आगे दो बार दबाएँ)', 'BOTÓN IMPULSO (O ADELANTE DOS VECES)', 'TOUCHE RUÉE (OU AVANT DEUX FOIS)', 'زر الاندفاع (أو اضغط للأمام مرتين)', 'ড্যাশ বোতাম (বা সামনে দুবার চাপো)', 'BOTÃO AVANÇO (OU FRENTE DUAS VEZES)', 'КНОПКА РЫВКА (ИЛИ ДВАЖДЫ ВПЕРЁД)', 'ڈیش بٹن (یا آگے دو بار دبائیں)'],
    a_jetpack: ['JETPACK', 'JETPACK', '喷气背包', 'जेटपैक', 'JETPACK', 'JETPACK', 'حقيبة نفاثة', 'জেটপ্যাক', 'JETPACK', 'РЕАКТИВНЫЙ РАНЕЦ', 'جیٹ پیک'],
    h_jetpack: ['HAVADA ZIPLAYI BASILI TUT', 'HOLD JUMP IN THE AIR', '空中按住跳跃', 'हवा में जंप दबाए रखें', 'MANTÉN SALTO EN EL AIRE', 'MAINTIENS SAUT EN L’AIR', 'اضغط مطولًا على القفز في الهواء', 'হাওয়ায় জাম্প চেপে ধরো', 'SEGURE O PULO NO AR', 'ДЕРЖИ ПРЫЖОК В ВОЗДУХЕ', 'ہوا میں جمپ دبائے رکھیں'],
    a_icepath: ['BUZ YOLU', 'ICE PATH', '冰路', 'बर्फ़ रास्ता', 'CAMINO DE HIELO', 'CHEMIN DE GLACE', 'طريق الجليد', 'বরফ পথ', 'CAMINHO DE GELO', 'ЛЕДЯНАЯ ТРОПА', 'برف کا راستہ'],
    h_icepath: ['ÖZEL TUŞU: ÖNÜNE BUZ', 'SPECIAL BUTTON: ICE AHEAD', '特殊键：前方结冰', 'स्पेशल बटन: आगे बर्फ़', 'BOTÓN ESPECIAL: HIELO DELANTE', 'TOUCHE SPÉCIALE : GLACE DEVANT', 'الزر الخاص: جليد أمامك', 'স্পেশাল বোতাম: সামনে বরফ', 'BOTÃO ESPECIAL: GELO À FRENTE', 'СПЕЦ-КНОПКА: ЛЁД ВПЕРЕДИ', 'اسپیشل بٹن: آگے برف'],
    a_grab: ['TUT VE AT', 'GRAB & THROW', '抓取投掷', 'पकड़ो और फेंको', 'AGARRAR Y LANZAR', 'ATTRAPER ET LANCER', 'امسك وارمِ', 'ধরো আর ছোড়ো', 'PEGAR E JOGAR', 'ХВАТАЙ И БРОСАЙ', 'پکڑو اور پھینکو'],
    h_grab: ['ÖZEL İLE TUT, ATEŞ İLE AT', 'GRAB WITH SPECIAL, THROW WITH FIRE', '特殊键抓取，射击键投掷', 'स्पेशल से पकड़ें, फायर से फेंकें', 'AGARRA CON ESPECIAL, LANZA CON DISPARO', 'ATTRAPE AVEC SPÉCIAL, LANCE AVEC TIR', 'امسك بالخاص، وارمِ بالإطلاق', 'স্পেশাল দিয়ে ধরো, ফায়ার দিয়ে ছোড়ো', 'PEGUE COM ESPECIAL, JOGUE COM TIRO', 'ХВАТАЙ СПЕЦ-КНОПКОЙ, БРОСАЙ ОГНЁМ', 'اسپیشل سے پکڑیں، فائر سے پھینکیں']
};

/** Anahtarın bu dildeki yazısı; {ad} yerine vars.ad konur. */
export function t(key, vars) {
    const r = D[key];
    let s = r ? (r[LI] ?? r[1] ?? r[0]) : key;
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
}

/** Dile uygun büyük harf (Türkçede i → İ). */
export const up = (s) => String(s ?? '').toLocaleUpperCase(LANG);

// ---- Karakter adları: Temel Reis / Kabasakal = Popeye / Bluto ----
const HERO = ['Temel Reis', 'Popeye', '大力水手', 'पोपाय', 'Popeye', 'Popeye', 'باباي', 'পপাই', 'Popeye', 'Попай', 'پوپائے'];
const PAT = [   // [kahraman, kötü]
    ['{x} Reis', '{x} Kabasakal'], ['{x} Popeye', '{x} Bluto'], ['{x}大力水手', '{x}布鲁托'], ['{x} पोपाय', '{x} ब्लूटो'],
    ['Popeye {x}', 'Bluto {x}'], ['Popeye {x}', 'Bluto {x}'], ['باباي {x}', 'بلوتو {x}'], ['{x} পপাই', '{x} ব্লুটো'],
    ['Popeye {x}', 'Bluto {x}'], ['Попай-{x}', 'Блуто-{x}'], ['{x} پوپائے', '{x} بلوٹو']
];
const WORD = {
    kesici:   ['Kesici', 'Cutter', '切割', 'कटर', 'Cortador', 'Tranchant', 'القاطع', 'কাটার', 'Cortador', 'Резак', 'کٹر'],
    tas:      ['Taş', 'Rock', '岩石', 'पत्थर', 'Roca', 'Roc', 'الصخري', 'পাথর', 'Pedra', 'Камень', 'پتھر'],
    elektrik: ['Elektrik', 'Electric', '闪电', 'बिजली', 'Eléctrico', 'Électrique', 'الكهربائي', 'বিদ্যুৎ', 'Elétrico', 'Электро', 'بجلی'],
    buz:      ['Buz', 'Ice', '冰霜', 'बर्फ़', 'Hielo', 'Glace', 'الجليدي', 'বরফ', 'Gelo', 'Лёд', 'برف'],
    ates:     ['Ateş', 'Fire', '火焰', 'आग', 'Fuego', 'Feu', 'الناري', 'আগুন', 'Fogo', 'Огонь', 'آگ'],
    bomba:    ['Bombacı', 'Bomber', '炸弹', 'बम', 'Bombardero', 'Bombardier', 'المفجّر', 'বোমা', 'Bombardeiro', 'Бомбер', 'بم'],
    koca:     ['Koca', 'Big', '巨型', 'विशाल', 'Gran', 'Grand', 'الضخم', 'বিশাল', 'Grande', 'Громила', 'بڑا']
};
const pick = (r) => r[LI] ?? r[1];

/** Oyuncu zırhının adı (buster = Temel Reis / Popeye). */
export const heroName = (id) => (!id || id === 'buster') ? pick(HERO) : pick(PAT)[0].replace('{x}', pick(WORD[id]));
/** Boss adı (tas bossu "Koca"). */
export const villainName = (id) => pick(PAT)[1].replace('{x}', pick(WORD[id === 'tas' ? 'koca' : id]));
export const DOCTOR = ['Doktor Kabasakal', 'Doctor Bluto', '布鲁托博士', 'डॉक्टर ब्लूटो', 'Doctor Bluto', 'Docteur Bluto', 'الدكتور بلوتو', 'ডক্টর ব্লুটো', 'Doutor Bluto', 'Доктор Блуто', 'ڈاکٹر بلوٹو'][LI];
export const DR_SHORT = ['Dr. Kabasakal', 'Dr. Bluto', '布鲁托博士', 'डॉ. ब्लूटो', 'Dr. Bluto', 'Dr Bluto', 'د. بلوتو', 'ডা. ব্লুটো', 'Dr. Bluto', 'Др. Блуто', 'ڈاکٹر بلوٹو'][LI];
export const MECHA = ['MEKA', 'MECHA', '机甲', 'मेका', 'MECA', 'MÉCA', 'الآلي', 'মেকা', 'MECHA', 'МЕХА', 'میکا'][LI];

// ---- Bölüm içi kısım adları (bölüm dosyaları Türkçe kalır, gösterirken çevrilir) ----
// [en, zh, hi, es, fr, ar, bn, pt, ru, ur]
const SEC = {
    'Tersane': ['Shipyard', '船坞', 'शिपयार्ड', 'Astillero', 'Chantier naval', 'حوض السفن', 'জাহাজঘাট', 'Estaleiro', 'Верфь', 'شپ یارڈ'],
    'Hurda bandı': ['Scrap belt', '废料传送带', 'कबाड़ बेल्ट', 'Cinta de chatarra', 'Tapis de ferraille', 'سير الخردة', 'ভাঙারি বেল্ট', 'Esteira de sucata', 'Лента металлолома', 'کباڑ بیلٹ'],
    'Yük hattı': ['Cargo line', '货运线', 'माल लाइन', 'Línea de carga', 'Ligne de fret', 'خط الشحن', 'মালের লাইন', 'Linha de carga', 'Грузовая линия', 'مال لائن'],
    'Pres hattı': ['Press line', '冲压线', 'प्रेस लाइन', 'Línea de prensas', 'Ligne de presses', 'خط المكابس', 'প্রেস লাইন', 'Linha de prensas', 'Линия прессов', 'پریس لائن'],
    'Son kapı': ['Final gate', '最后之门', 'अंतिम द्वार', 'Puerta final', 'Porte finale', 'البوابة الأخيرة', 'শেষ দরজা', 'Portão final', 'Последние врата', 'آخری دروازہ'],
    'Taş ocağı': ['Quarry', '采石场', 'खदान', 'Cantera', 'Carrière', 'المحجر', 'পাথরখাদ', 'Pedreira', 'Каменоломня', 'پتھر کی کان'],
    'Maden kuyusu': ['Mine shaft', '矿井', 'खान कुआँ', 'Pozo minero', 'Puits de mine', 'بئر المنجم', 'খনির কূপ', 'Poço de mina', 'Шахта', 'کان کا کنواں'],
    'Galeri': ['Gallery', '坑道', 'गैलरी', 'Galería', 'Galerie', 'الرواق', 'গ্যালারি', 'Galeria', 'Штольня', 'گیلری'],
    'Heyelan': ['Landslide', '山崩', 'भूस्खलन', 'Derrumbe', 'Éboulement', 'انهيار أرضي', 'ভূমিধস', 'Deslizamento', 'Обвал', 'لینڈ سلائیڈ'],
    'Trafo sahası': ['Transformer yard', '变电站', 'ट्रांसफॉर्मर यार्ड', 'Patio de transformadores', 'Poste de transformation', 'ساحة المحولات', 'ট্রান্সফরমার চত্বর', 'Pátio de transformadores', 'Трансформаторная', 'ٹرانسفارمر یارڈ'],
    'Santral': ['Power plant', '发电厂', 'बिजलीघर', 'Central', 'Centrale', 'محطة الكهرباء', 'বিদ্যুৎকেন্দ্র', 'Usina', 'Электростанция', 'بجلی گھر'],
    'Bobinler': ['Coils', '线圈', 'कॉइल', 'Bobinas', 'Bobines', 'الملفات', 'কয়েল', 'Bobinas', 'Катушки', 'کوائلز'],
    'Yüksek gerilim': ['High voltage', '高压区', 'हाई वोल्टेज', 'Alta tensión', 'Haute tension', 'الجهد العالي', 'উচ্চ ভোল্টেজ', 'Alta tensão', 'Высокое напряжение', 'ہائی وولٹیج'],
    'Donmuş iskele': ['Frozen pier', '冰冻码头', 'जमी हुई जेटी', 'Muelle helado', 'Quai gelé', 'الرصيف المتجمد', 'জমাট জেটি', 'Cais congelado', 'Замёрзший причал', 'منجمد گھاٹ'],
    'Kırağı kanyonu': ['Frost canyon', '霜冻峡谷', 'पाला घाटी', 'Cañón de escarcha', 'Canyon de givre', 'وادي الصقيع', 'তুষার গিরিখাত', 'Cânion da geada', 'Каньон инея', 'کہر کی وادی'],
    'Buzul yarığı': ['Glacier crevasse', '冰川裂缝', 'हिमनद दरार', 'Grieta glaciar', 'Crevasse glaciaire', 'صدع الجليد', 'হিমবাহ ফাটল', 'Fenda glacial', 'Ледниковая трещина', 'گلیشیئر دراڑ'],
    'Çığ yolu': ['Avalanche road', '雪崩之路', 'हिमस्खलन मार्ग', 'Camino del alud', 'Route d’avalanche', 'طريق الانهيار الثلجي', 'তুষারধস পথ', 'Caminho da avalanche', 'Лавинная тропа', 'برفانی تودے کا راستہ'],
    'Kazan dairesi': ['Boiler room', '锅炉房', 'बॉयलर रूम', 'Sala de calderas', 'Chaufferie', 'غرفة الغلايات', 'বয়লার ঘর', 'Casa das caldeiras', 'Котельная', 'بوائلر روم'],
    'Lav nehri': ['Lava river', '熔岩河', 'लावा नदी', 'Río de lava', 'Rivière de lave', 'نهر الحمم', 'লাভা নদী', 'Rio de lava', 'Лавовая река', 'لاوا دریا'],
    'Yanardağ': ['Volcano', '火山', 'ज्वालामुखी', 'Volcán', 'Volcan', 'البركان', 'আগ্নেয়গিরি', 'Vulcão', 'Вулкан', 'آتش فشاں'],
    'Erime kulesi': ['Smelting tower', '熔炼塔', 'गलाई टावर', 'Torre de fundición', 'Tour de fonte', 'برج الصهر', 'গলন টাওয়ার', 'Torre de fundição', 'Плавильная башня', 'پگھلاؤ ٹاور'],
    'Cephanelik': ['Armory', '军火库', 'शस्त्रागार', 'Arsenal', 'Arsenal', 'مستودع الذخيرة', 'অস্ত্রাগার', 'Arsenal', 'Арсенал', 'اسلحہ خانہ'],
    'Maden asansörleri': ['Mine lifts', '矿井升降机', 'खान लिफ्ट', 'Ascensores mineros', 'Ascenseurs de mine', 'مصاعد المنجم', 'খনির লিফট', 'Elevadores da mina', 'Шахтные лифты', 'کان کی لفٹیں'],
    'Barut iskelesi': ['Powder dock', '火药码头', 'बारूद घाट', 'Muelle de pólvora', 'Quai à poudre', 'رصيف البارود', 'বারুদ ঘাট', 'Cais da pólvora', 'Пороховой причал', 'بارود گھاٹ'],
    'Fitil hattı': ['Fuse line', '引信线', 'फ्यूज़ लाइन', 'Línea de mechas', 'Ligne de mèches', 'خط الفتيل', 'ফিউজ লাইন', 'Linha do pavio', 'Линия фитилей', 'فیوز لائن'],
    'Dış sur': ['Outer wall', '外城墙', 'बाहरी दीवार', 'Muralla exterior', 'Rempart extérieur', 'السور الخارجي', 'বাইরের প্রাচীর', 'Muralha externa', 'Внешняя стена', 'بیرونی فصیل'],
    'Soğuk depo': ['Cold store', '冷库', 'कोल्ड स्टोर', 'Cámara fría', 'Chambre froide', 'المخزن البارد', 'হিমঘর', 'Câmara fria', 'Холодный склад', 'کولڈ اسٹور'],
    'Laboratuvar': ['Laboratory', '实验室', 'प्रयोगशाला', 'Laboratorio', 'Laboratoire', 'المختبر', 'ল্যাবরেটরি', 'Laboratório', 'Лаборатория', 'لیبارٹری'],
    'Güç yolu': ['Power route', '能源通道', 'पावर मार्ग', 'Ruta de energía', 'Voie d’énergie', 'ممر الطاقة', 'শক্তির পথ', 'Rota de energia', 'Энергопуть', 'پاور راستہ'],
    'Saat kulesi': ['Clock tower', '钟楼', 'घंटाघर', 'Torre del reloj', 'Tour de l’horloge', 'برج الساعة', 'ঘড়িঘর', 'Torre do relógio', 'Часовая башня', 'گھنٹہ گھر'],
    'Reaktör': ['Reactor', '反应堆', 'रिएक्टर', 'Reactor', 'Réacteur', 'المفاعل', 'রিঅ্যাক্টর', 'Reator', 'Реактор', 'ری ایکٹر'],
    'İç kale': ['Inner keep', '内堡', 'भीतरी किला', 'Torre del homenaje', 'Donjon', 'القلعة الداخلية', 'ভেতরের দুর্গ', 'Torre de menagem', 'Цитадель', 'اندرونی قلعہ']
};
/** Bölüm dosyasındaki Türkçe kısım adının bu dildeki karşılığı. */
export const sectionName = (tr) => (LI === 0 || !SEC[tr]) ? tr : (SEC[tr][LI - 1] ?? SEC[tr][0]);

/** <html lang/dir>, yan çevir yazısı. main.js açılışta çağırır. */
export function applyLang() {
    const h = document.documentElement;
    h.lang = LANG;
    // dir=rtl verilmez: arayüz yerleşimi aynalanmasın; Arapça/Urduca yazı kendi yönünde akar.
    h.classList.toggle('rtl', RTL);
    const r = document.getElementById('rotate');
    if (r) r.textContent = t('rotate') + ' 📱↻';
}
