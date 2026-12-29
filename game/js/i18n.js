/* Тексты игры. Язык выбирается автоматически (через SDK Яндекса или язык браузера). */
var I18N = {
  ru: {
    kindHard: 'Сложный уровень', kindHardSub: 'Монеты x2', kindBoss: 'Босс-уровень', kindBossSub: 'Бомбы и камни. Монеты x3',
    newWorld: 'Новый мир', worlds: ['Мятная поляна', 'Морской берег', 'Закатная пустыня', 'Ночной сад', 'Конфетное облако'],
    tutStone: 'Камень не двигается. Через него не проехать', tutBomb: 'Бомба: убери её, пока не кончились ходы', tutGold: 'Золотой блок приносит монеты',
    loseBomb: 'Бомба взорвалась', loseBombText: 'Её нужно было выпустить быстрее.', contBomb: 'Реклама: +6 ходов',
    chest: 'Сундук', chestOpen: 'Открыть сундук', chestGot: 'В сундуке', chestBar: 'Звёзды до сундука: {a} из {b}', take: 'Забрать',
    daily: 'Задания', dailySub: 'Новые задания каждый день', dailyAll: 'Все задания выполнены! Подсказка в подарок', claimed: 'Получено',
    q_levels: 'Пройди уровни: {n}', q_perfect: 'Пройди без ошибок: {n}', q_combo: 'Сделай серию из 5', q_blocks: 'Выпусти блоков: {n}',
    q_ice: 'Расколи лёд: {n}', q_bomb: 'Обезвредь бомбы: {n}', q_gold: 'Собери золотые блоки: {n}',
    skins: 'Блоки', skinsSub: 'Новый вид для всех блоков', use: 'Выбрать', inUse: 'Выбрано',
    skinNames: ['Классика', 'Леденцы', 'Неон', 'Фрукты', 'Ночь'],
    levelN: 'Уровень {n}', tutIce: 'Блок во льду: первое касание раскалывает лёд', tutLock: 'Блок с замком откроется, когда уедет блок с таким же ключом', lockedMsg: 'Сначала выпусти блок с ключом', loseText: 'Ещё немного, и поле было бы чистым.', winPerfect: 'Без единой ошибки!', winOk: 'Поле чистое!',
    title: 'Беглые блоки', tagline: 'Нажми на блок, и он убежит по стрелке. Найди порядок и не врежься.',
    level: 'Уровень', play: 'Играть', top: 'Рейтинг',
    paused: 'Пауза', resume: 'Продолжить', restart: 'Заново', home: 'В меню', back: 'Назад', cancel: 'Отмена',
    soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', musicOn: 'Музыка: вкл', musicOff: 'Музыка: выкл',
    win: 'Поле чистое!', next: 'Дальше', double: 'Реклама: монеты x2',
    lose: 'Сердца кончились', cont: 'Реклама: +2 сердца', retry: 'Начать уровень заново',
    hintB: 'Подсказка', hintInfo: 'Подсветить блок, который можно убрать.',
    getFree: 'Реклама: получить +1', buyFor: 'Купить за {n}', notEnough: 'Не хватает монет',
    tut1: 'Нажми на блок, и он убежит по стрелке', tut2: 'Если на пути другой блок, ты потеряешь сердце',
    gift: 'Подарок дня: 30 монет', giftTaken: 'Подарок получен!',
    noTop: 'Рейтинг доступен в версии на Яндекс Играх. Твой уровень: {n}', you: 'Ты',
    addemo: 'Реклама (демо)', addemotext: 'Здесь платформа покажет рекламу.',
    privacy: 'Настройки согласия на рекламу',
    adFail: 'Реклама сейчас недоступна, попробуй позже', combo: 'Серия x{n}!', perfect: 'Без ошибок! +{n}'
  },
  en: {
    kindHard: 'Hard level', kindHardSub: 'Coins x2', kindBoss: 'Boss level', kindBossSub: 'Bombs and stones. Coins x3',
    newWorld: 'New world', worlds: ['Mint meadow', 'Seashore', 'Sunset desert', 'Night garden', 'Candy cloud'],
    tutStone: 'Stones never move. Nothing can pass through them', tutBomb: 'Bomb: get it out before the moves run out', tutGold: 'Golden blocks give coins',
    loseBomb: 'The bomb went off', loseBombText: 'It had to leave sooner.', contBomb: 'Watch ad: +6 moves',
    chest: 'Chest', chestOpen: 'Open the chest', chestGot: 'In the chest', chestBar: 'Stars to the chest: {a} of {b}', take: 'Collect',
    daily: 'Tasks', dailySub: 'New tasks every day', dailyAll: 'All tasks done! A free hint for you', claimed: 'Collected',
    q_levels: 'Clear levels: {n}', q_perfect: 'Clear without mistakes: {n}', q_combo: 'Make a streak of 5', q_blocks: 'Free blocks: {n}',
    q_ice: 'Crack ice: {n}', q_bomb: 'Defuse bombs: {n}', q_gold: 'Collect golden blocks: {n}',
    skins: 'Blocks', skinsSub: 'A new look for every block', use: 'Use', inUse: 'In use',
    skinNames: ['Classic', 'Lollipop', 'Neon', 'Fruit', 'Night'],
    levelN: 'Level {n}', tutIce: 'Frozen block: the first tap cracks the ice', tutLock: 'A locked block opens when the block with its key leaves', lockedMsg: 'Free the block with the key first', loseText: 'So close to a clear board.', winPerfect: 'Not a single mistake!', winOk: 'Board cleared!',
    title: 'Runaway Blocks', tagline: 'Tap a block and it runs off along its arrow. Find the order and don’t crash.',
    level: 'Level', play: 'Play', top: 'Leaderboard',
    paused: 'Paused', resume: 'Resume', restart: 'Restart', home: 'Menu', back: 'Back', cancel: 'Cancel',
    soundOn: 'Sound: on', soundOff: 'Sound: off', musicOn: 'Music: on', musicOff: 'Music: off',
    win: 'Board cleared!', next: 'Next', double: 'Watch ad: coins x2',
    lose: 'Out of hearts', cont: 'Watch ad: +2 hearts', retry: 'Restart level',
    hintB: 'Hint', hintInfo: 'Highlight a block that can leave.',
    getFree: 'Watch ad: get +1', buyFor: 'Buy for {n}', notEnough: 'Not enough coins',
    tut1: 'Tap a block and it runs off along its arrow', tut2: 'If another block is in the way, you lose a heart',
    gift: 'Daily gift: 30 coins', giftTaken: 'Gift collected!',
    noTop: 'The leaderboard works in the Yandex Games version. Your level: {n}', you: 'You',
    addemo: 'Ad (demo)', addemotext: 'The platform shows an ad here.',
    privacy: 'Ad consent settings',
    adFail: 'No ad right now, try later', combo: 'Streak x{n}!', perfect: 'No mistakes! +{n}'
  },
  tr: {
    kindHard: 'Zor seviye', kindHardSub: 'Altın x2', kindBoss: 'Patron seviyesi', kindBossSub: 'Bombalar ve taşlar. Altın x3',
    newWorld: 'Yeni dünya', worlds: ['Nane çayırı', 'Deniz kıyısı', 'Gün batımı çölü', 'Gece bahçesi', 'Şeker bulutu'],
    tutStone: 'Taş hiç kıpırdamaz, içinden geçilmez', tutBomb: 'Bomba: hamleler bitmeden çıkar', tutGold: 'Altın bloklar altın verir',
    loseBomb: 'Bomba patladı', loseBombText: 'Daha erken çıkması gerekiyordu.', contBomb: 'Reklam izle: +6 hamle',
    chest: 'Sandık', chestOpen: 'Sandığı aç', chestGot: 'Sandıkta', chestBar: 'Sandığa yıldız: {a} / {b}', take: 'Al',
    daily: 'Görevler', dailySub: 'Her gün yeni görevler', dailyAll: 'Tüm görevler tamam! Hediye ipucu', claimed: 'Alındı',
    q_levels: 'Seviye geç: {n}', q_perfect: 'Hatasız geç: {n}', q_combo: '5 seri yap', q_blocks: 'Blok çıkar: {n}',
    q_ice: 'Buz kır: {n}', q_bomb: 'Bomba etkisizleştir: {n}', q_gold: 'Altın blok topla: {n}',
    skins: 'Bloklar', skinsSub: 'Tüm bloklara yeni görünüm', use: 'Seç', inUse: 'Seçili',
    skinNames: ['Klasik', 'Şeker', 'Neon', 'Meyve', 'Gece'],
    levelN: 'Seviye {n}', tutIce: 'Buzlu blok: ilk dokunuş buzu kırar', tutLock: 'Kilitli blok, anahtarlı blok çıkınca açılır', lockedMsg: 'Önce anahtarlı bloğu çıkar', loseText: 'Tahta neredeyse temizdi.', winPerfect: 'Hiç hata yok!', winOk: 'Tahta temiz!',
    title: 'Kaçak Bloklar', tagline: 'Bir bloğa dokun, okunun yönünde kayar. Çarpma!',
    level: 'Seviye', play: 'Oyna', top: 'Sıralama',
    paused: 'Duraklatıldı', resume: 'Devam', restart: 'Yeniden', home: 'Menü', back: 'Geri', cancel: 'İptal',
    soundOn: 'Ses: açık', soundOff: 'Ses: kapalı', musicOn: 'Müzik: açık', musicOff: 'Müzik: kapalı',
    win: 'Tahta temiz!', next: 'İleri', double: 'Reklam izle: altın x2',
    lose: 'Kalpler bitti', cont: 'Reklam izle: +2 kalp', retry: 'Seviyeyi yeniden başlat',
    hintB: 'İpucu', hintInfo: 'Çıkabilen bir bloğu göster.',
    getFree: 'Reklam izle: +1 al', buyFor: '{n} altına al', notEnough: 'Yeterli altın yok',
    tut1: 'Bir bloğa dokun: okunun yönünde kayar', tut2: 'Yolda başka blok varsa bir kalp kaybedersin',
    gift: 'Günün hediyesi: 30 altın', giftTaken: 'Hediye alındı!',
    noTop: 'Sıralama Yandex Games sürümünde çalışır. Seviyen: {n}', you: 'Sen',
    addemo: 'Reklam (demo)', addemotext: 'Platform burada reklam gösterir.',
    privacy: 'Reklam izni ayarları',
    adFail: 'Şu an reklam yok, sonra dene', combo: 'Seri x{n}!', perfect: 'Hatasız! +{n}'
  }
};
var LANG = 'ru';
function pickLang(code) {
  code = (code || '').slice(0, 2).toLowerCase();
  if (I18N[code]) return code;
  if (['be', 'kk', 'uk', 'uz', 'ky', 'tg', 'hy', 'az', 'ka'].indexOf(code) >= 0) return 'ru';
  return 'en';
}
function T(key, vars) {
  var s = (I18N[LANG] && I18N[LANG][key]);
  if (s === undefined) s = I18N.en[key];
  if (s === undefined) return key;
  if (vars) for (var k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}
function applyI18n() {
  document.documentElement.lang = LANG;
  document.title = T('title');
  var els = document.querySelectorAll('[data-i]');
  for (var i = 0; i < els.length; i++) els[i].textContent = T(els[i].getAttribute('data-i'));
}
