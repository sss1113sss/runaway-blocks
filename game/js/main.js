/* Меню, экраны, монеты, подсказки, обучение, миры, сундук, задания дня, скины, реклама, сохранения. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var S = { level: 1, coins: 0, hints: 2, sound: true, music: true, giftDay: '', seen: {}, chest: 0, skin: 0, owned: [0], daily: null, gold: { level: 0, ids: [] } };
  var HINT_PRICE = 40, CHEST_STARS = 15, contUsed = false, doubled = false, lastReward = 0, levelsSinceAd = 0, goingNext = false, tutMoves = 0, tutOn = false;
  var screens = ['menu', 'pause', 'win', 'lose', 'top', 'buy', 'daily', 'skins', 'chestScr'];
  var LV = { combo: 0 }; // статистика текущего уровня

  /* Миры меняются каждые 15 уровней: свой фон и цвет лотка */
  var WORLDS = [
    { bg: ['#36d8bb', '#24c9ad', '#0b8f82'], tray: '#f2fbf8', s1: '#cfe9e2', s2: '#e2f4ef', shadow: 'rgba(4,58,52,0.30)', stone: '#9aa9a6', stoneD: '#6f7f7c' },
    { bg: ['#6fd0ff', '#3ba3f5', '#1c5fb8'], tray: '#f3f8ff', s1: '#cfdff5', s2: '#e3eefb', shadow: 'rgba(10,40,90,0.32)', stone: '#a3afc2', stoneD: '#74819a' },
    { bg: ['#ffc07a', '#ff8f5e', '#c8505a'], tray: '#fff6ee', s1: '#f3dccb', s2: '#fbeadf', shadow: 'rgba(90,30,20,0.30)', stone: '#c49a7c', stoneD: '#93694f' },
    { bg: ['#6b5ce0', '#4233b0', '#1f1760'], tray: '#f0effe', s1: '#d3d0f2', s2: '#e4e2fa', shadow: 'rgba(10,5,40,0.40)', stone: '#9d98bd', stoneD: '#6d6891' },
    { bg: ['#ffa6da', '#f06bb8', '#a8458f'], tray: '#fff3fa', s1: '#f3d2e5', s2: '#fbe4f1', shadow: 'rgba(80,10,50,0.30)', stone: '#c3a0b5', stoneD: '#926b83' }
  ];
  function worldOf(n) { return Math.floor((n - 1) / 15) % WORLDS.length; }
  function applyWorld(n) {
    var w = WORLDS[worldOf(n)], app = $('app');
    app.style.setProperty('--bg1', w.bg[0]); app.style.setProperty('--bg2', w.bg[1]); app.style.setProperty('--bg3', w.bg[2]);
    Game.setWorld(w);
  }

  /* Скины блоков: цвета по направлениям вверх, вправо, вниз, влево */
  function P(top, mid, dark, ink) { return { top: top, mid: mid, dark: dark, ink: ink }; }
  var SKINS = [
    { price: 0, pal: [P('#ff8a80', '#ff5a4e', '#c73a30', '#6e1812'), P('#7cc0ff', '#2f80ff', '#1d58c4', '#0b2a66'), P('#8ee8a8', '#2fca62', '#1f9446', '#0b3d1c'), P('#cfa8ff', '#a66bff', '#7440d1', '#341570')] },
    { price: 500, pal: [P('#ffc4d6', '#ff9ebb', '#e0708f', '#7a2440'), P('#c4ecff', '#8fd8ff', '#5fb0dc', '#164a66'), P('#fff1b8', '#ffe27a', '#e0b84a', '#6b5200'), P('#d9f7c4', '#a8e88a', '#78bd5a', '#2c5a14')] },
    { price: 1000, pal: [P('#ff7ab8', '#ff2d8e', '#b8005f', '#ffffff'), P('#7affea', '#00e5c7', '#00a08b', '#003b33'), P('#f4ff7a', '#d9f500', '#97ab00', '#3a4200'), P('#a98bff', '#7a4dff', '#4b1fd1', '#ffffff')] },
    { price: 1600, pal: [P('#ff9b8a', '#ff6047', '#cc3a24', '#5a1206'), P('#b2ec84', '#7cd34a', '#4f9e24', '#1e4a06'), P('#ffcf85', '#ffa53d', '#cf7400', '#5a3000'), P('#e7a1ff', '#c65cf0', '#8f2dbb', '#3f0b56')] },
    { price: 2400, pal: [P('#8f9bb8', '#5d6b8f', '#3a4563', '#ffe9a3'), P('#7f8fb3', '#4a5a85', '#2b385c', '#ffe9a3'), P('#a3a0c4', '#6f6b9e', '#46426e', '#ffe9a3'), P('#9a8fb8', '#695b8f', '#433763', '#ffe9a3')] }
  ];

  /* Задания дня */
  var QUESTS = [
    { t: 'levels', n: [3, 4, 5], r: 50 }, { t: 'perfect', n: [1, 2, 3], r: 60 }, { t: 'combo', n: [1], r: 50 },
    { t: 'blocks', n: [40, 60, 90], r: 40 }, { t: 'ice', n: [4, 6, 8], r: 50, from: 6 }, { t: 'bomb', n: [1, 2], r: 70, from: 12 },
    { t: 'gold', n: [3, 5], r: 50, from: 3 }
  ];
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function ensureDaily() {
    var day = today();
    if (S.daily && S.daily.day === day) return;
    var seed = 0; for (var i = 0; i < day.length; i++) seed = seed * 31 + day.charCodeAt(i) | 0;
    var rnd = mulberry32(seed), pool = QUESTS.filter(function (q) { return !q.from || S.level >= q.from; }), list = [];
    while (list.length < 3 && pool.length) {
      var k = Math.floor(rnd() * pool.length), q = pool.splice(k, 1)[0];
      list.push({ t: q.t, n: q.n[Math.floor(rnd() * q.n.length)], r: q.r, p: 0, c: false });
    }
    S.daily = { day: day, list: list, bonus: false };
  }
  function quest(t, k) {
    ensureDaily();
    S.daily.list.forEach(function (q) { if (q.t === t && !q.c) q.p = Math.min(q.n, q.p + (k || 1)); });
  }
  function dailyReady() { ensureDaily(); return S.daily.list.filter(function (q) { return !q.c && q.p >= q.n; }).length; }

  function show(id) {
    screens.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    var playing = !id || id === 'pause' || id === 'buy' || id === 'win' || id === 'lose' || id === 'chestScr';
    $('hud').classList.toggle('hidden', !playing);
    $('tools').classList.toggle('hidden', !!id);
    if (id) { $('tip').classList.add('hidden'); $('hand').classList.add('hidden'); $('banner').classList.add('hidden'); }
  }
  function save() { Platform.save(S); }
  function refresh() {
    $('coins').textContent = $('menuCoins').textContent = S.coins;
    $('nHint').textContent = S.hints > 0 ? S.hints : '+';
    $('nHint').classList.toggle('plus', S.hints <= 0);
    $('btnPlay').innerHTML = '';
    $('btnPlay').appendChild(document.createTextNode(T('play')));
    var sm = document.createElement('small'); sm.textContent = T('levelN', { n: S.level }) + ', ' + T('worlds')[worldOf(S.level)]; $('btnPlay').appendChild(sm);
    ['btnSound', 'btnSound2'].forEach(function (b) { $(b).classList.toggle('off', !S.sound); $(b).setAttribute('aria-label', T(S.sound ? 'soundOn' : 'soundOff')); });
    ['btnMusic', 'btnMusic2'].forEach(function (b) { $(b).classList.toggle('off', !S.music); $(b).setAttribute('aria-label', T(S.music ? 'musicOn' : 'musicOff')); });
    $('buyCoins').textContent = T('buyFor', { n: HINT_PRICE });
    $('buyCoins').disabled = S.coins < HINT_PRICE;
    $('btnGift').classList.toggle('hidden', S.giftDay === today());
    $('btnGift').textContent = T('gift');
    $('dailyDot').classList.toggle('hidden', !dailyReady());
    $('btnPrivacy').classList.toggle('hidden', !Platform.privacyOptions);
  }
  function buildLogo() {
    var el = $('logo'); el.innerHTML = '';
    var k = 0;
    T('title').split(' ').forEach(function (word) {
      var row = document.createElement('div'); row.className = 'row';
      Array.from(word).forEach(function (ch) {
        var t = document.createElement('span'); t.className = 'tile t' + (k % 4);
        t.style.animationDelay = (0.05 + k * 0.06) + 's';
        t.textContent = ch.toUpperCase(); row.appendChild(t); k++;
      });
      el.appendChild(row);
    });
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 1300);
  }
  var tipTimer = null;
  function tip(msg, ms) {
    var t = $('tip'); clearTimeout(tipTimer);
    if (!msg) { t.classList.add('hidden'); return; }
    t.textContent = msg; t.classList.remove('hidden');
    if (ms) tipTimer = setTimeout(function () { t.classList.add('hidden'); }, ms);
  }
  function banner(title, sub, boss) {
    var b = $('banner'); $('bnTitle').textContent = title; $('bnSub').textContent = sub || '';
    $('bnSub').classList.toggle('hidden', !sub); b.classList.toggle('boss', !!boss);
    b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    setTimeout(function () { b.classList.add('hidden'); }, 1650);
  }
  function floatCoin(x, y, n) {
    var f = document.createElement('span'); f.style.left = (x - 16) + 'px'; f.style.top = (y - 20) + 'px';
    f.innerHTML = '<i class="ic-coin"></i>'; f.appendChild(document.createTextNode('+' + n));
    $('floats').appendChild(f); setTimeout(function () { f.remove(); }, 1000);
  }
  function renderHearts(h, hit) {
    var el = $('hearts'), s = '';
    for (var i = 0; i < Game.maxHearts; i++) s += '<i class="' + (i < h ? '' : 'off') + (hit && i === h ? ' lost' : '') + '">♥</i>';
    el.innerHTML = s;
  }
  function placeHand() {
    if (!tutOn) { $('hand').classList.add('hidden'); return; }
    var id = Game.bestMove(), p = id >= 0 ? Game.piecePos(id) : null;
    if (!p) { $('hand').classList.add('hidden'); return; }
    var h = $('hand'); h.classList.remove('hidden');
    h.style.left = (p.x - 14) + 'px'; h.style.top = (p.y - 6) + 'px';
  }
  function coinMult(n) { var k = levelKind(n); return k === 'boss' ? 3 : k === 'hard' ? 2 : 1; }

  function startLevel(n) {
    contUsed = false; doubled = false; tutMoves = 0; LV = { combo: 0 };
    applyWorld(n);
    Game.setSkin(SKINS[S.skin].pal);
    Game.start(n);
    // золото каждого блока даётся один раз: после «Заново» собранные блоки уже обычные
    if (S.gold.level !== n) S.gold = { level: n, ids: [] };
    Game._state().pieces.forEach(function (q) { if (S.gold.ids.indexOf(q.id) >= 0) q.gold = 0; });
    show(null); refresh();
    var kind = levelKind(n);
    $('lvl').textContent = T('levelN', { n: n });
    tutOn = n === 1;
    tip(null);
    // баннер уровня: новый мир, босс или сложный уровень
    if (n > 1 && (n - 1) % 15 === 0) banner(T('newWorld'), T('worlds')[worldOf(n)]);
    else if (kind === 'boss') banner(T('kindBoss'), T('kindBossSub'), true);
    else if (kind === 'hard') banner(T('kindHard'), T('kindHardSub'));
    var L = Game._state().L, has = function (f) { return L.pieces.some(f); };
    var delay = kind !== 'normal' || (n > 1 && (n - 1) % 15 === 0) ? 1700 : 0;
    setTimeout(function () {
      if (Game.level !== n) return;
      if (n === 1) tip(T('tut1'));
      else if (L.stones.length && !S.seen.stone) { tip(T('tutStone'), 4000); S.seen.stone = 1; }
      else if (has(function (p) { return p.ice; }) && !S.seen.ice) { tip(T('tutIce'), 4500); S.seen.ice = 1; }
      else if (has(function (p) { return p.lock !== undefined; }) && !S.seen.lock) { tip(T('tutLock'), 5000); S.seen.lock = 1; }
      else if (has(function (p) { return p.bomb; }) && !S.seen.bomb) { tip(T('tutBomb'), 4500); S.seen.bomb = 1; }
      else if (has(function (p) { return p.gold; }) && !S.seen.gold) { tip(T('tutGold'), 3500); S.seen.gold = 1; }
      save();
    }, delay);
    setTimeout(placeHand, 900);
    $('bHint').classList.remove('glow');
    Platform.gameplayStart();
  }

  Game.onHeart = function (h, hit) {
    renderHearts(h, hit);
    if (hit && h === 1 && S.hints > 0) $('bHint').classList.add('glow');
  };
  Game.onProgress = function (d, t) { $('bar').firstElementChild.style.width = (t ? d / t * 100 : 0) + '%'; };
  Game.onMove = function () {
    if (tutOn) { tutMoves++; if (tutMoves >= 3) { tutOn = false; tip(null); } setTimeout(placeHand, 350); }
    $('bHint').classList.remove('glow');
  };
  Game.onExit = function (q, pos) {
    quest('blocks');
    if (q.gold) { var g = 3 * coinMult(Game.level); S.coins += g; S.gold.ids.push(q.id); floatCoin(pos.x, pos.y, g); Sfx.coin(); quest('gold'); refresh(); }
    if (q.hadBomb) quest('bomb');
  };
  Game.onIce = function () { quest('ice'); };
  Game.onBombTick = function () { var m = Game.minBomb(); if (m && m <= 3) $('bHint').classList.add('glow'); };
  Game.onFirstMistake = function () { if (Game.level <= 3) tip(T('tut2'), 3500); };
  Game.onLocked = function () { tip(T('lockedMsg'), 2000); };
  Game.onCombo = function (c) { if (c >= 5 && !LV.combo) { LV.combo = 1; quest('combo'); } if (c === 3 || c === 5 || c % 5 === 0) toast(T('combo', { n: c })); };
  var winView = null;
  Game.onWin = function (r) {
    Platform.gameplayStop();
    var n = Game.level;
    var stars = r.mistakes === 0 ? 3 : r.mistakes === 1 ? 2 : 1;
    var reward = (10 + Math.min(n, 20) + (stars === 3 ? 5 : 0)) * coinMult(n);
    lastReward = reward; S.coins += reward;
    if (n >= S.level) S.level = n + 1;
    quest('levels'); if (stars === 3) quest('perfect');
    var before = S.chest; S.chest = Math.min(CHEST_STARS, S.chest + stars);
    Platform.save(S, true); Platform.setScore(S.level - 1);
    winView = { stars: stars, reward: reward, before: before };
  };
  Game.onWinShow = function () {
    var stars = winView.stars, reward = winView.reward, before = winView.before;
    $('winTitle').textContent = T(stars === 3 ? 'winPerfect' : 'winOk');
    var st = $('stars').children;
    for (var i = 0; i < 3; i++) { st[i].className = ''; void st[i].offsetWidth; if (i < stars) st[i].className = 'on'; }
    countUp($('wCoins'), reward);
    var bar = $('chestBar').querySelector('.cb i');
    bar.style.transition = 'none'; bar.style.width = (before / CHEST_STARS * 100) + '%'; void bar.offsetWidth; bar.style.transition = '';
    requestAnimationFrame(function () { bar.style.width = (S.chest / CHEST_STARS * 100) + '%'; });
    $('chestTxt').textContent = S.chest + ' / ' + CHEST_STARS;
    $('btnChest').classList.toggle('hidden', S.chest < CHEST_STARS);
    $('btnDouble').classList.remove('hidden');
    show('win'); refresh(); levelsSinceAd++;
  };
  var loseReason = 'hearts';
  Game.onLose = function (why) {
    Platform.gameplayStop();
    loseReason = why || 'hearts';
    var bomb = loseReason === 'bomb';
    $('loseTitle').textContent = T(bomb ? 'loseBomb' : 'lose');
    $('loseText').textContent = T(bomb ? 'loseBombText' : 'loseText');
    $('btnCont').textContent = T(bomb ? 'contBomb' : 'cont');
    $('btnCont').classList.toggle('hidden', contUsed);
    show('lose');
  };
  function countUp(el, to) {
    var t0 = performance.now(), from = +el.textContent || 0;
    if (from > to) from = 0;
    (function step(t) { var k = Math.min(1, (t - t0) / 600); el.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(step); })(t0);
  }

  function bind(id, f) { $(id).addEventListener('click', function (e) { Sfx.unlock(); Sfx.click(); f(e); }); }

  bind('btnPlay', function () { if (S.music) Sfx.startMusic(); startLevel(S.level); });
  bind('btnNext', function () {
    if (goingNext) return; // второе нажатие, пока открывается реклама
    goingNext = true;
    var go = function () { goingNext = false; startLevel(Game.level + 1); };
    if (Game.level >= 3 && levelsSinceAd >= 2) { levelsSinceAd = 0; Platform.showInterstitial().then(go); } else go();
  });
  bind('btnChest', function () {
    S.chest = 0;
    var coins = 60 + Math.floor(Math.random() * 7) * 10, hint = Math.random() < 0.6 ? 1 : 0;
    S.coins += coins; S.hints += hint; save(); refresh();
    var loot = $('loot'); loot.innerHTML = '';
    var a = document.createElement('div'); a.innerHTML = '<i class="ic-coin"></i>'; a.appendChild(document.createTextNode('+' + coins)); loot.appendChild(a);
    if (hint) { var b = document.createElement('div'); b.textContent = '+1 ' + T('hintB'); loot.appendChild(b); }
    var cb = $('chestBig'); cb.innerHTML = '<div class="lid"></div><div class="box"></div>';
    Sfx.chest(); show('chestScr');
  });
  bind('btnTake', function () { $('btnChest').classList.add('hidden'); $('chestBar').querySelector('.cb i').style.width = '0%'; $('chestTxt').textContent = '0 / ' + CHEST_STARS; show('win'); });
  bind('btnDouble', function () {
    if (doubled) return;
    Platform.showRewarded().then(function (ok) {
      if (!ok) { toast(T('adFail')); return; }
      doubled = true; S.coins += lastReward; save(); refresh();
      countUp($('wCoins'), lastReward * 2); $('btnDouble').classList.add('hidden');
    });
  });
  bind('btnCont', function () {
    Platform.showRewarded().then(function (ok) {
      if (!ok) { toast(T('adFail')); return; }
      contUsed = true; Game.revive(); show(null); Platform.gameplayStart();
    });
  });
  bind('btnRetry', function () { startLevel(Game.level); });
  bind('btnHome3', function () { Game.clear(); show('menu'); refresh(); });
  bind('btnPause', function () { if (Game.won) return; Game.paused = true; Platform.gameplayStop(); show('pause'); });
  bind('btnResume', function () { Game.paused = false; show(null); Platform.gameplayStart(); });
  bind('btnRestart', function () { startLevel(Game.level); });
  bind('bRestart', function () { if (Game.won) return; startLevel(Game.level); });
  bind('btnHome', function () { Game.clear(); show('menu'); refresh(); });

  function useHint() {
    if (Game.done || Game.hintShown()) return;
    if (S.hints <= 0) { Game.paused = true; show('buy'); refresh(); return; }
    if (Game.hint()) { S.hints--; save(); refresh(); $('bHint').classList.remove('glow'); }
  }
  bind('bHint', useHint);
  bind('buyAd', function () {
    Platform.showRewarded().then(function (ok) {
      if (!ok) { toast(T('adFail')); return; }
      S.hints++; save(); Game.paused = false; show(null); refresh(); useHint();
    });
  });
  bind('buyCoins', function () {
    if (S.coins < HINT_PRICE) { toast(T('notEnough')); return; }
    S.coins -= HINT_PRICE; S.hints++; save(); Game.paused = false; show(null); refresh(); useHint();
  });

  /* Задания дня */
  function renderDaily() {
    ensureDaily();
    var box = $('dailyList'); box.innerHTML = '';
    S.daily.list.forEach(function (q, i) {
      var row = document.createElement('div'); row.className = 'q' + (q.c ? ' done' : '');
      var name = document.createElement('b'); name.textContent = T('q_' + q.t, { n: q.n }) + '  ' + q.p + '/' + q.n;
      var bar = document.createElement('div'); bar.className = 'qb'; var fill = document.createElement('i'); fill.style.width = (q.p / q.n * 100) + '%'; bar.appendChild(fill);
      var btn = document.createElement('button');
      if (q.c) { btn.textContent = T('claimed'); btn.disabled = true; }
      else { btn.innerHTML = '<i class="ic-coin"></i>'; btn.appendChild(document.createTextNode(q.r)); btn.disabled = q.p < q.n; }
      btn.addEventListener('click', function () {
        if (q.c || q.p < q.n) return;
        q.c = true; S.coins += q.r; Sfx.coin();
        if (!S.daily.bonus && S.daily.list.every(function (x) { return x.c; })) { S.daily.bonus = true; S.hints++; toast(T('dailyAll')); }
        save(); refresh(); renderDaily();
      });
      row.appendChild(name); row.appendChild(btn); row.appendChild(bar); box.appendChild(row);
    });
  }
  bind('btnDaily', function () { renderDaily(); show('daily'); });

  /* Скины */
  function renderSkins() {
    var box = $('skinList'); box.innerHTML = '';
    SKINS.forEach(function (sk, i) {
      var row = document.createElement('div'); row.className = 'sk' + (S.skin === i ? ' on' : '');
      var sw = document.createElement('div'); sw.className = 'sw';
      sk.pal.forEach(function (c) { var d = document.createElement('i'); d.style.background = c.mid; sw.appendChild(d); });
      var name = document.createElement('b'); name.textContent = T('skinNames')[i];
      var btn = document.createElement('button'), own = S.owned.indexOf(i) >= 0;
      if (S.skin === i) { btn.textContent = T('inUse'); btn.disabled = true; }
      else if (own) btn.textContent = T('use');
      else { btn.className = 'buy'; btn.innerHTML = '<i class="ic-coin"></i>'; btn.appendChild(document.createTextNode(sk.price)); }
      btn.addEventListener('click', function () {
        if (!own) { if (S.coins < sk.price) { toast(T('notEnough')); return; } S.coins -= sk.price; S.owned.push(i); Sfx.chest(); }
        S.skin = i; save(); refresh(); renderSkins();
      });
      row.appendChild(sw); row.appendChild(name); row.appendChild(btn); box.appendChild(row);
    });
  }
  bind('btnSkins', function () { renderSkins(); show('skins'); });

  document.querySelectorAll('.back').forEach(function (b) {
    b.addEventListener('click', function () {
      Sfx.click();
      if (!$('buy').classList.contains('hidden')) { Game.paused = false; show(null); } else { show('menu'); refresh(); }
    });
  });

  function toggleSound() { S.sound = Sfx.sound = !S.sound; save(); refresh(); }
  function toggleMusic() { S.music = Sfx.music = !S.music; if (S.music) Sfx.startMusic(); save(); refresh(); }
  bind('btnSound', toggleSound); bind('btnSound2', toggleSound);
  bind('btnMusic', toggleMusic); bind('btnMusic2', toggleMusic);
  bind('btnPrivacy', function () { Platform.showPrivacyOptions(); });
  bind('btnGift', function () { S.giftDay = today(); S.coins += 30; save(); refresh(); toast(T('giftTaken')); });
  bind('btnTop', function () {
    var list = $('topList'); list.innerHTML = '';
    show('top');
    Platform.getTop().then(function (rows) {
      if (!rows || !rows.length) {
        var li = document.createElement('li'); li.textContent = T('noTop', { n: S.level - 1 }); list.appendChild(li); return;
      }
      rows.forEach(function (r) {
        var li = document.createElement('li'); if (r.me) li.className = 'me';
        var a = document.createElement('span'); a.textContent = r.rank + '. ' + (r.me ? T('you') : r.name);
        var b = document.createElement('b'); b.textContent = r.score;
        li.appendChild(a); li.appendChild(b); list.appendChild(li);
      });
    });
  });

  window.addEventListener('resize', function () { setTimeout(placeHand, 50); });
  function lowClass() { $('app').classList.toggle('low', Game.isLow()); }
  window.addEventListener('resize', lowClass);
  // Паузу ставят и игра, и сам Яндекс, поэтому её состояние берём с экрана, а не запоминаем
  Platform.onPause(function () { Game.paused = true; Sfx.pauseAll(); });
  Platform.onResume(function () { if (Platform.adBusy) return; Game.paused = !$('pause').classList.contains('hidden') || !$('buy').classList.contains('hidden'); Sfx.resumeAll(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) Sfx.pauseAll(); else if (!Platform.adBusy) Sfx.resumeAll(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* Сохранение могло повредиться: берём только правильные поля, остальное остаётся по умолчанию */
  function readSave(d) {
    function num(v, def, min) { v = v === null || v === '' ? NaN : Math.floor(Number(v)); return isFinite(v) && v >= min ? v : def; }
    function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
    S.level = num(d.level, S.level, 1); S.coins = num(d.coins, S.coins, 0); S.hints = num(d.hints, S.hints, 0);
    S.chest = Math.min(CHEST_STARS, num(d.chest, 0, 0));
    ['sound', 'music'].forEach(function (k) { if (typeof d[k] === 'boolean') S[k] = d[k]; });
    if (typeof d.giftDay === 'string') S.giftDay = d.giftDay;
    if (obj(d.seen)) S.seen = d.seen;
    if (Array.isArray(d.owned)) S.owned = d.owned.filter(function (i) { return SKINS[i] && typeof i === 'number'; });
    if (S.owned.indexOf(0) < 0) S.owned.push(0);
    S.skin = S.owned.indexOf(d.skin) >= 0 ? d.skin : 0;
    if (obj(d.gold) && Array.isArray(d.gold.ids)) S.gold = { level: num(d.gold.level, 0, 0), ids: d.gold.ids };
    if (obj(d.daily) && Array.isArray(d.daily.list) && d.daily.list.every(function (q) {
      return obj(q) && QUESTS.some(function (x) { return x.t === q.t; }) && num(q.n, 0, 1) && num(q.r, 0, 1) && num(q.p, -1, 0) >= 0;
    })) S.daily = d.daily;
  }

  Game.init($('cv')); lowClass();
  Platform.init().then(function () {
    LANG = pickLang(Platform.lang);
    applyI18n();
    return Platform.load();
  }).then(function (d) {
    readSave(d || {});
    Sfx.sound = S.sound; Sfx.music = S.music;
    applyWorld(S.level);
    buildLogo(); refresh(); show('menu');
    $('loading').classList.add('hidden');
    Platform.ready();
  });
})();
