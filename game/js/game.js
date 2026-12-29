/* Игровое поле: блоки-беглецы со стрелками, касания, анимации, отрисовка. */
var COLORS = [ // по направлению: вверх, вправо, вниз, влево
  { top: '#ff8a80', mid: '#ff5a4e', dark: '#c73a30', ink: '#6e1812' },
  { top: '#7cc0ff', mid: '#2f80ff', dark: '#1d58c4', ink: '#0b2a66' },
  { top: '#8ee8a8', mid: '#2fca62', dark: '#1f9446', ink: '#0b3d1c' },
  { top: '#cfa8ff', mid: '#a66bff', dark: '#7440d1', ink: '#341570' }
];
var LOCK_COL = ['#ffd54a', '#e8edf3', '#ff9f43'];
var GOLD = { top: '#fff6c4', mid: '#ffc928', dark: '#c98a00', ink: '#5e4100' };

var Game = (function () {
  var G = { hearts: 3, maxHearts: 3, mistakes: 0, paused: false, level: 0, done: true, won: false };
  var cv, cx, dpr = 1, W = 0, H = 0;
  var L = null, occ = [], pieces = [], alive = 0, total = 0, keysOut = {}, loseReason = '';
  var WORLD = { tray: '#f2fbf8', s1: '#cfe9e2', s2: '#e2f4ef', shadow: 'rgba(4,58,52,0.30)', stone: '#9aa9a6', stoneD: '#6f7f7c' };
  var cell = 40, ox = 0, oy = 0, depth = 6;
  var parts = [], rings = [], shake = 0, flash = 0, hintId = -1, hintT = 0, combo = 0, comboT = 0, lastT = 0, endTimer = null, t0 = 0;
  var sweep = -1, stoneWob = {};

  G.onWin = function () {}; G.onWinShow = function () {}; G.onLose = function () {}; G.onHeart = function () {};
  G.onCombo = function () {}; G.onFirstMistake = function () {}; G.onMove = function () {};
  G.onProgress = function () {}; G.onLocked = function () {}; G.onExit = function () {}; G.onIce = function () {}; G.onBombTick = function () {};

  G.init = function (canvas) {
    cv = canvas; cx = cv.getContext('2d');
    window.addEventListener('resize', resize);
    cv.addEventListener('pointerdown', onDown);
    resize();
    requestAnimationFrame(loop);
  };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    layout();
  }
  G.isLow = function () { return W > H && H < 540; };
  function layout() {
    if (!L) return;
    var top = 118, bottom = 112, side = 22;
    if (G.isLow()) { top = 16; bottom = 20; side = 150; } // телефон на боку: кнопки по бокам, см. .low в style.css
    var aw = W - side * 2, ah = H - top - bottom;
    cell = Math.floor(Math.min(aw / L.w, ah / (L.h + 0.15), 74));
    depth = Math.round(cell * 0.13);
    ox = Math.round((W - cell * L.w) / 2);
    oy = Math.round(top + (ah - cell * L.h) / 2 - depth / 2);
  }

  G.start = function (n) {
    clearTimeout(endTimer);
    L = genLevel(n); G.level = n;
    occ = new Array(L.w * L.h).fill(-1); keysOut = {}; loseReason = '';
    L.stones.forEach(function (c) { occ[c] = -2; });
    pieces = L.pieces.map(function (p) {
      var q = { id: p.id, hx: p.hx, hy: p.hy, dir: p.dir, len: p.len, ice: p.ice || 0, lock: p.lock, key: p.key, bomb: p.bomb || 0, gold: p.gold || 0,
        state: 'idle', off: 0, vel: 0, bumpMax: 0, wob: 0, pop: 0, gone: false, appear: 0, face: 0, faceT: 0,
        blink: 1 + Math.random() * 5, blinkT: 0, crack: 0, unlockT: 0 };
      cellsOf(q).forEach(function (c) { occ[c] = q.id; });
      return q;
    });
    // блоки падают на поле волной сверху вниз
    pieces.forEach(function (q) { q.appear = -(q.hy * 0.05 + q.hx * 0.018) - 0.1; });
    alive = total = pieces.length; parts = []; rings = []; hintId = -1; combo = 0; sweep = -1; flash = 0;
    G.hearts = G.maxHearts; G.mistakes = 0; G.done = false; G.won = false; G.paused = false; t0 = performance.now();
    layout(); G.onHeart(G.hearts, false); G.onProgress(0, total);
  };

  function cellsOf(q) {
    var D = DIRS[q.dir], r = [];
    for (var k = 0; k < q.len; k++) r.push((q.hy - D.y * k) * L.w + (q.hx - D.x * k));
    return r;
  }
  function inside(x, y) { return x >= 0 && y >= 0 && x < L.w && y < L.h; }
  function scan(q) {
    var D = DIRS[q.dir], x = q.hx + D.x, y = q.hy + D.y, n = 0;
    while (inside(x, y)) { var o = occ[y * L.w + x]; if (o !== -1) return { free: n, blocker: o }; n++; x += D.x; y += D.y; }
    return { free: n, blocker: -1 };
  }
  function locked(q) { return q.lock !== undefined && !keysOut[q.lock]; }

  function onDown(e) {
    if (!L || G.paused || G.done) return;
    Sfx.unlock();
    var r = cv.getBoundingClientRect();
    var px = e.clientX - r.left, py = e.clientY - r.top;
    var gx = Math.floor((px - ox) / cell), gy = Math.floor((py - oy) / cell);
    if (!inside(gx, gy)) return;
    var id = occ[gy * L.w + gx];
    if (id < 0) { if (id === -2) { stoneWob[gy * L.w + gx] = 1; Sfx.locked(); } return; }
    rings.push({ x: px, y: py, t: 0 });
    tap(pieces[id]);
  }

  function center(q, k) {
    var D = DIRS[q.dir];
    return { x: ox + (q.hx - D.x * k + 0.5 + D.x * q.off) * cell, y: oy + (q.hy - D.y * k + 0.5 + D.y * q.off) * cell };
  }

  function tap(q) {
    if (q.state !== 'idle' || q.appear < 0.6) return;
    q.pop = 1;
    if (hintId === q.id) hintId = -1;
    if (locked(q)) {
      q.wob = 0.8; q.face = 4; q.faceT = 0.7; Sfx.locked(); G.onLocked(q.lock);
      return;
    }
    var s = scan(q);
    G.onMove(q.id);
    if (s.blocker === -1) {
      if (q.ice) {
        q.ice = 0; q.crack = 1; Sfx.ice(); q.wob = 0.5; G.onIce(); tick(q);
        var c = center(q, Math.floor(q.len / 2));
        for (var i = 0; i < 16; i++) {
          var a = Math.random() * 6.28, v = 120 + Math.random() * 260;
          parts.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0.7, max: 0.7, c: i % 2 ? '#ffffff' : '#bfefff', s: 3 + Math.random() * 4, shard: true, rot: a });
        }
        return;
      }
      q.hadBomb = q.bomb > 0; q.bomb = 0;
      q.state = 'out'; q.vel = 7; q.exitAt = s.free + 0.5; q.puffed = false; q.face = 2; q.faceT = 9;
      cellsOf(q).forEach(function (c) { occ[c] = -1; });
      alive--;
      if (q.key !== undefined) { keysOut[q.key] = true; pieces.forEach(function (o) { if (o.lock === q.key && !o.gone) o.unlockT = 1; }); Sfx.unlocked(); }
      var now = performance.now();
      combo = (now - comboT < 1400) ? combo + 1 : 1; comboT = now;
      Sfx.go(q.len, combo); if (combo >= 3) G.onCombo(combo);
      G.onProgress(total - alive, total);
      G.onExit(q, center(q, 0));
      if (alive === 0) finish(); else tick(q);
    } else {
      q.state = 'bump'; q.bumpMax = s.free + 0.16; q.vel = 15; q.fwd = true; q.hitId = s.blocker;
      q.face = 1; q.faceT = 0.9;
      combo = 0;
      G.hearts--; G.mistakes++;
      Sfx.hit(); shake = 10; flash = 1;
      if (navigator.vibrate) try { navigator.vibrate(45); } catch (e) {}
      G.onHeart(G.hearts, true);
      if (G.mistakes === 1) G.onFirstMistake();
      if (G.hearts <= 0) { G.done = true; loseReason = 'hearts'; endTimer = setTimeout(function () { Sfx.lose(); G.onLose('hearts'); }, 750); }
      else tick(q);
    }
  }

  /* Ход сделан: у бомб на поле убавляется счётчик. */
  function tick(except) {
    if (G.done) return;
    var boom = null;
    pieces.forEach(function (o) {
      if (o.gone || !o.bomb || o === except && o.state === 'out') return;
      o.bomb--; o.tickT = 1;
      if (o.bomb <= 0 && !boom) boom = o;
    });
    if (pieces.some(function (o) { return !o.gone && o.bomb && o.bomb <= 3; })) Sfx.tickWarn();
    G.onBombTick();
    if (boom) explode(boom);
  }
  function explode(q) {
    G.done = true; loseReason = 'bomb';
    var c = center(q, 0);
    shake = 22; flash = 1; Sfx.boom();
    for (var i = 0; i < 40; i++) {
      var a = Math.random() * 6.28, v = 150 + Math.random() * 500;
      parts.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.5, max: 1.1, c: i % 3 ? '#ff8a3d' : '#ffe08a', s: 4 + Math.random() * 7 });
    }
    q.face = 1; q.faceT = 9; q.wob = 1;
    endTimer = setTimeout(function () { Sfx.lose(); G.onLose('bomb'); }, 900);
  }

  function finish() {
    G.done = G.won = true;
    G.onWin({ mistakes: G.mistakes, time: (performance.now() - t0) / 1000 }); // награда сразу, экран после анимации
    endTimer = setTimeout(function () {
      sweep = 0; confetti(); Sfx.win();
      endTimer = setTimeout(function () { G.onWinShow(); }, 700);
    }, 420);
  }

  G.addHearts = function (k) { G.hearts = Math.min(G.maxHearts, G.hearts + k); G.done = alive === 0; G.onHeart(G.hearts, false); };
  /* Продолжить после проигрыша: сердца или ходы бомбам */
  G.revive = function () {
    if (loseReason === 'bomb') { pieces.forEach(function (o) { if (!o.gone && o.bomb) { o.bomb += 6; o.face = 0; } }); G.done = alive === 0; G.onBombTick(); }
    else G.addHearts(2);
    loseReason = ''; G.paused = false;
  };
  G.setWorld = function (w) { for (var k in w) WORLD[k] = w[k]; };
  G.setSkin = function (pal) { for (var i = 0; i < 4; i++) COLORS[i] = pal[i]; };
  G.minBomb = function () { var m = 0; pieces.forEach(function (o) { if (!o.gone && o.bomb && (!m || o.bomb < m)) m = o.bomb; }); return m; };

  /* Срочность блоков: наименьший счётчик среди бомб, которым этот блок мешает уехать (сам, через другие блоки или замок). */
  function bombDue() {
    var due = {};
    function mark(q, t) {
      if (due[q.id] <= t) return;
      due[q.id] = t;
      var D = DIRS[q.dir], x = q.hx + D.x, y = q.hy + D.y;
      for (; inside(x, y); x += D.x, y += D.y) { var o = occ[y * L.w + x]; if (o >= 0) mark(pieces[o], t); }
      if (locked(q)) pieces.forEach(function (k) { if (k.key === q.lock) mark(k, t); });
    }
    pieces.forEach(function (q) { if (q.bomb && q.state !== 'out' && !q.gone) mark(q, q.bomb); });
    return due;
  }
  /* Лучший ход: сначала то, что нужно самой срочной бомбе, затем свободный блок, который открывает путь большему числу других. */
  G.bestMove = function () {
    if (!L) return -1;
    var best = -1, bestScore = -1, bestDue = Infinity, due = bombDue();
    pieces.forEach(function (q) {
      if (q.gone || q.state === 'out' || locked(q) || scan(q).blocker !== -1) return;
      var sc = (q.key !== undefined ? 5 : 0) + (q.ice ? -0.5 : 0), d = due[q.id] || Infinity;
      pieces.forEach(function (o) { if (!o.gone && o.state === 'idle' && o !== q && scan(o).blocker === q.id) sc++; });
      if (d < bestDue || d === bestDue && sc > bestScore) { bestDue = d; bestScore = sc; best = q.id; }
    });
    return best;
  };
  /* Лучший ход уже подсвечен: новая подсказка ничего не добавит */
  G.hintShown = function () { return hintId >= 0 && hintId === G.bestMove(); };
  G.hint = function () {
    if (!L || G.done) return false;
    var b = G.bestMove(); if (b < 0) return false;
    hintId = b; hintT = 0; Sfx.hint(); return true;
  };
  G.piecePos = function (id) {
    var q = pieces[id]; if (!q || q.gone) return null;
    var D = DIRS[q.dir], k = (q.len - 1) / 2;
    return { x: ox + (q.hx - D.x * k + 0.5) * cell, y: oy + (q.hy - D.y * k + 0.5) * cell, cell: cell };
  };
  G.boardTop = function () { return oy; };

  function confetti() {
    var cols = ['#ff5a4e', '#2f80ff', '#ffc531', '#a66bff', '#ffffff'];
    for (var i = 0; i < 110; i++) {
      parts.push({ x: W / 2 + (Math.random() - 0.5) * 80, y: H * 0.42, vx: (Math.random() - 0.5) * 1000, vy: -350 - Math.random() * 750,
        life: 1.8 + Math.random(), max: 2.8, c: cols[i % cols.length], s: 6 + Math.random() * 6, rot: Math.random() * 6, conf: true });
    }
  }
  function puff(x, y, col, D) {
    for (var i = 0; i < 14; i++) {
      var a = Math.atan2(D.y, D.x) + (Math.random() - 0.5) * 2.2, v = 120 + Math.random() * 260;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45 + Math.random() * 0.3, max: 0.75, c: i % 3 ? col : '#ffffff', s: 3 + Math.random() * 5 });
    }
    for (var j = 0; j < 3; j++) parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 140 + D.x * 160, vy: (Math.random() - 0.5) * 140 + D.y * 160 - 60, life: 0.8, max: 0.8, c: '#fff7c2', s: 7, star: true, rot: 0 });
  }

  function update(dt) {
    pieces.forEach(function (q) {
      if (q.gone) return;
      if (q.appear < 1) q.appear = Math.min(1, q.appear + dt * 2.6);
      q.pop = Math.max(0, q.pop - dt * 5);
      q.wob = Math.max(0, q.wob - dt * 2.6);
      q.crack = Math.max(0, q.crack - dt * 2);
      q.unlockT = Math.max(0, q.unlockT - dt * 1.5);
      if (q.faceT > 0) { q.faceT -= dt; if (q.faceT <= 0 && q.state !== 'out') q.face = 0; }
      q.blink -= dt; if (q.blink < 0) { q.blinkT = 0.14; q.blink = 2.5 + Math.random() * 4.5; }
      q.blinkT = Math.max(0, q.blinkT - dt);
      if (q.state === 'out') {
        q.vel += 80 * dt; q.off += q.vel * dt;
        if (!q.puffed && q.off >= q.exitAt) {
          q.puffed = true; var D = DIRS[q.dir];
          puff(ox + (q.hx + 0.5 + D.x * q.exitAt) * cell, oy + (q.hy + 0.5 + D.y * q.exitAt) * cell, COLORS[q.dir].mid, D);
        }
        if (q.off > q.exitAt + q.len + 30) q.gone = true;
      } else if (q.state === 'bump') {
        if (q.fwd) {
          q.off += q.vel * dt;
          if (q.off >= q.bumpMax) {
            q.off = q.bumpMax; q.fwd = false;
            var h = q.hitId >= 0 ? pieces[q.hitId] : null; if (h) { h.wob = 1; h.face = 3; h.faceT = 0.8; } else if (q.hitId === -2) { var D2 = DIRS[q.dir], hc = (q.hy + D2.y * Math.ceil(q.bumpMax)) * L.w + q.hx + D2.x * Math.ceil(q.bumpMax); stoneWob[hc] = 1; }
          }
        } else {
          q.off -= 8 * dt;
          if (q.off <= 0) { q.off = 0; q.state = 'idle'; }
        }
      }
    });
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.conf || p.shard) { p.vy += 1000 * dt; p.vx *= 0.99; p.rot += dt * 8; } else { p.vx *= 0.9; p.vy *= 0.9; if (p.star) p.rot += dt * 5; }
    }
    for (var j = rings.length - 1; j >= 0; j--) { rings[j].t += dt * 3.2; if (rings[j].t >= 1) rings.splice(j, 1); }
    for (var sw in stoneWob) { stoneWob[sw] = Math.max(0, stoneWob[sw] - dt * 2.5); }
    shake = Math.max(0, shake - dt * 40);
    flash = Math.max(0, flash - dt * 2.5);
    hintT += dt;
    if (sweep >= 0) sweep += dt * 1.6;
  }

  function rr(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    cx.beginPath();
    cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath();
  }

  function drawBoard() {
    var pad = cell * 0.05, r = cell * 0.26, m = cell * 0.09;
    function tray(dy) {
      for (var y = 0; y < L.h; y++) for (var x = 0; x < L.w; x++) {
        if (!L.mask[y * L.w + x]) continue;
        var X = ox + x * cell, Y = oy + y * cell + dy;
        rr(X - m, Y - m, cell + m * 2, cell + m * 2, r * 1.2); cx.fill();
        // заливка стыков с соседями, чтобы между клетками не было щелей
        var R = x + 1 < L.w && L.mask[y * L.w + x + 1], D = y + 1 < L.h && L.mask[(y + 1) * L.w + x];
        var r1 = r * 1.2, a0 = cell + m - r1 - 1, a1 = cell - m + r1 + 1;
        cx.fillRect(X, Y, cell, cell);
        if (R) cx.fillRect(X + a0, Y - m, a1 - a0, cell + m * 2);
        if (D) cx.fillRect(X - m, Y + a0, cell + m * 2, a1 - a0);
      }
    }
    cx.fillStyle = WORLD.shadow; tray(depth * 1.4);
    cx.fillStyle = WORLD.tray; tray(0);
    for (var y = 0; y < L.h; y++) for (var x = 0; x < L.w; x++) {
      if (!L.mask[y * L.w + x]) continue;
      var sx = ox + x * cell + pad, sy = oy + y * cell + pad, s2 = cell - pad * 2;
      cx.fillStyle = WORLD.s1; rr(sx, sy, s2, s2, r); cx.fill();
      cx.fillStyle = WORLD.s2; rr(sx, sy + s2 * 0.12, s2, s2 * 0.88, r); cx.fill();
    }
    L.stones.forEach(function (c) { drawStone(c); });
  }
  function drawStone(c) {
    var x = c % L.w, y = (c / L.w) | 0, pad = cell * 0.1, w = cell - pad * 2;
    var wb = stoneWob[c] ? Math.sin(stoneWob[c] * 30) * stoneWob[c] * cell * 0.05 : 0;
    var X = ox + x * cell + pad + wb, Y = oy + y * cell + pad;
    cx.fillStyle = 'rgba(8,60,55,0.22)'; rr(X, Y + depth * 1.6, w, w, cell * 0.3); cx.fill();
    cx.fillStyle = WORLD.stoneD; rr(X, Y + depth, w, w, cell * 0.3); cx.fill();
    cx.fillStyle = WORLD.stone; rr(X, Y, w, w, cell * 0.3); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,0.25)';
    cx.beginPath(); cx.ellipse(X + w * 0.32, Y + w * 0.3, w * 0.16, w * 0.09, -0.5, 0, 7); cx.fill();
    cx.fillStyle = 'rgba(0,0,0,0.12)';
    cx.beginPath(); cx.arc(X + w * 0.68, Y + w * 0.62, w * 0.1, 0, 7); cx.fill();
    cx.beginPath(); cx.arc(X + w * 0.42, Y + w * 0.72, w * 0.06, 0, 7); cx.fill();
  }

  function easeOutBack(t) { var c = 2.2; t = t - 1; return 1 + t * t * ((c + 1) * t + c); }

  function drawPiece(q, ghost) {
    var D = DIRS[q.dir], col = q.gold ? GOLD : COLORS[q.dir];
    var tx = q.hx - D.x * (q.len - 1), ty = q.hy - D.y * (q.len - 1);
    var x0 = Math.min(tx, q.hx), y0 = Math.min(ty, q.hy);
    var wC = Math.abs(q.hx - tx) + 1, hC = Math.abs(q.hy - ty) + 1;
    var ap = Math.max(0, q.appear);
    if (ap <= 0) return;
    var drop = (1 - easeOutBack(ap)) * cell * 2.2, alpha = Math.min(1, ap * 3);
    var off = q.off - (ghost ? ghost * 0.45 : 0);
    var bw = wC * cell, bh = hC * cell;
    var px = ox + (x0 + D.x * off) * cell, py = oy + (y0 + D.y * off) * cell - drop;
    var wob = Math.sin(q.wob * 30) * q.wob * cell * 0.07;
    var st = q.state === 'out' ? Math.min(0.16, q.vel * 0.006) : 0;
    var sa = 1 + st - q.pop * 0.06, sp = 1 - st * 0.6 + q.pop * 0.05;
    var sX = D.x ? sa : sp, sY = D.y ? sa : sp;
    var pad = cell * 0.07, r = cell * 0.26;
    var A = alpha * (ghost ? 0.25 / ghost : 1);
    cx.save();
    cx.globalAlpha = A;
    cx.translate(px + bw / 2 + (D.y ? wob : 0), py + bh / 2 + (D.x ? wob : 0));
    cx.scale(sX, sY);
    var x = -bw / 2 + pad, y = -bh / 2 + pad, w = bw - pad * 2, h = bh - pad * 2;
    if (!ghost) { cx.fillStyle = 'rgba(8,60,55,0.22)'; rr(x + cell * 0.02, y + depth * 1.7, w, h, r); cx.fill(); }
    if (q.id === hintId && q.state === 'idle') {
      var g = 0.5 + 0.5 * Math.sin(hintT * 7);
      cx.fillStyle = 'rgba(255,236,110,' + (0.5 + 0.4 * g) + ')';
      rr(x - cell * 0.1, y - cell * 0.1, w + cell * 0.2, h + depth + cell * 0.2, r * 1.3); cx.fill();
    }
    cx.fillStyle = col.dark; rr(x, y + depth, w, h, r); cx.fill();
    cx.fillStyle = col.mid; rr(x, y, w, h, r); cx.fill();
    cx.globalAlpha = A * 0.6;
    cx.fillStyle = col.top; rr(x + cell * 0.1, y + cell * 0.07, w - cell * 0.2, Math.min(h * 0.3, cell * 0.22), r * 0.6); cx.fill();
    cx.globalAlpha = A;
    if (ghost) { cx.restore(); return; }

    var hxC = (q.hx - x0 + 0.5) * cell - bw / 2, hyC = (q.hy - y0 + 0.5) * cell - bh / 2;
    var txC = (tx - x0 + 0.5) * cell - bw / 2, tyC = (ty - y0 + 0.5) * cell - bh / 2;
    var a = cell * 0.12;
    var tipX = hxC + D.x * cell * 0.34, tipY = hyC + D.y * cell * 0.34;
    cx.strokeStyle = '#ffffff'; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.lineWidth = cell * 0.085;
    if (q.len > 1) {
      cx.globalAlpha = A * 0.75;
      cx.beginPath(); cx.moveTo(txC - D.x * cell * 0.15, tyC - D.y * cell * 0.15); cx.lineTo(hxC - D.x * cell * (D.x ? 0.66 : 0.3), hyC - D.y * cell * 0.3); cx.stroke();
      cx.globalAlpha = A;
    }
    cx.beginPath();
    cx.moveTo(tipX - D.x * a + D.y * a, tipY - D.y * a + D.x * a);
    cx.lineTo(tipX, tipY);
    cx.lineTo(tipX - D.x * a - D.y * a, tipY - D.y * a - D.x * a);
    cx.stroke();
    var fx = hxC - D.x * cell * 0.08, fy = hyC - D.y * cell * 0.08 + (D.x ? -cell * 0.02 : 0);
    if (locked(q)) drawLock(fx, fy, q);
    else drawFace(fx, fy, q, col);
    if (q.key !== undefined && q.state !== 'out') drawKey(txC + cell * 0.22, tyC - cell * 0.24, q.key);
    if (q.gold && q.state !== 'out') { cx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.35 * Math.sin(hintT * 3 + q.id)) + ')'; star2(txC - cell * 0.24, tyC - cell * 0.26, cell * 0.08); }
    if (q.bomb && q.state !== 'out') drawBomb(txC + cell * 0.25, tyC + cell * 0.2, q);
    if (q.ice || q.crack > 0) drawIce(x, y, w, h + depth, r, q);
    cx.restore();
  }
  function star2(x, y, s) { cx.save(); cx.translate(x, y); star(s); cx.restore(); }
  function drawBomb(bx, by, q) {
    var s = cell * 0.23, warn = q.bomb <= 3, pul = warn ? 1 + 0.12 * Math.sin(hintT * 14) : 1 + (q.tickT || 0) * 0.15;
    q.tickT = Math.max(0, (q.tickT || 0) - 0.03);
    cx.save(); cx.translate(bx, by); cx.scale(pul, pul);
    cx.fillStyle = '#ffffff'; cx.beginPath(); cx.arc(0, 0, s * 1.18, 0, 7); cx.fill();
    cx.fillStyle = warn ? '#d92b2b' : '#2d2d36'; cx.beginPath(); cx.arc(0, 0, s, 0, 7); cx.fill();
    cx.strokeStyle = '#2d2d36'; cx.lineWidth = s * 0.25; cx.beginPath(); cx.moveTo(s * 0.5, -s * 0.7); cx.quadraticCurveTo(s * 0.9, -s * 1.3, s * 1.3, -s * 1.1); cx.stroke();
    cx.fillStyle = Math.sin(hintT * 20) > 0 ? '#ffd23f' : '#ff7a2f'; cx.beginPath(); cx.arc(s * 1.3, -s * 1.1, s * 0.28, 0, 7); cx.fill();
    cx.fillStyle = '#ffffff';
    cx.font = '800 ' + Math.round(s * 1.05) + 'px Unbounded, Arial Black, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(String(q.bomb), 0, s * 0.08);
    cx.restore();
  }

  function drawFace(fx, fy, q, col) {
    var D = DIRS[q.dir];
    var e = cell * 0.095, sep = cell * 0.14;
    var bx = fx - D.x * cell * 0.1;
    var e1 = { x: bx - sep, y: fy }, e2 = { x: bx + sep, y: fy };
    var look = { x: D.x * e * 0.45, y: D.y * e * 0.45 };
    var f = q.face;
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    [e1, e2].forEach(function (E, i) {
      if (f === 1) { // зажмурился от удара: > <
        cx.strokeStyle = col.ink; cx.lineWidth = cell * 0.05;
        var s = i ? -1 : 1;
        cx.beginPath(); cx.moveTo(E.x - e * 0.7 * s, E.y - e * 0.65); cx.lineTo(E.x + e * 0.5 * s, E.y); cx.lineTo(E.x - e * 0.7 * s, E.y + e * 0.65); cx.stroke();
        return;
      }
      if (f === 2) { // радостно уезжает: ^ ^
        cx.strokeStyle = col.ink; cx.lineWidth = cell * 0.05;
        cx.beginPath(); cx.arc(E.x, E.y + e * 0.35, e * 0.75, Math.PI * 1.15, Math.PI * 1.85); cx.stroke();
        return;
      }
      var big = f === 3 ? 1.25 : 1;
      var bl = q.blinkT > 0 && !f ? 0.15 : 1;
      cx.fillStyle = '#ffffff';
      cx.beginPath(); cx.ellipse(E.x, E.y, e * big, e * big * bl, 0, 0, 7); cx.fill();
      if (bl < 1) return;
      var pr = f === 3 ? e * 0.36 : e * 0.56;
      cx.fillStyle = col.ink;
      cx.beginPath(); cx.arc(E.x + look.x, E.y + look.y, pr, 0, 7); cx.fill();
      cx.fillStyle = '#ffffff';
      cx.beginPath(); cx.arc(E.x + look.x - pr * 0.35, E.y + look.y - pr * 0.35, pr * 0.32, 0, 7); cx.fill();
    });
    if (f === 4) { // сердится на замок
      cx.strokeStyle = col.ink; cx.lineWidth = cell * 0.04;
      cx.beginPath(); cx.moveTo(e1.x - e, e1.y - e * 1.4); cx.lineTo(e1.x + e * 0.6, e1.y - e * 0.95); cx.stroke();
      cx.beginPath(); cx.moveTo(e2.x + e, e2.y - e * 1.4); cx.lineTo(e2.x - e * 0.6, e2.y - e * 0.95); cx.stroke();
    }
  }

  function drawLock(fx, fy, q) {
    var s = cell * 0.16, c = LOCK_COL[q.lock % LOCK_COL.length];
    var sh = q.wob > 0 ? Math.sin(q.wob * 40) * cell * 0.03 : 0;
    cx.save(); cx.translate(fx + sh, fy);
    cx.strokeStyle = '#2d2d36'; cx.lineWidth = s * 0.34;
    cx.beginPath(); cx.arc(0, -s * 0.35, s * 0.55, Math.PI, 0); cx.stroke();
    cx.fillStyle = '#2d2d36'; rr(-s * 0.95, -s * 0.45, s * 1.9, s * 1.5, s * 0.35); cx.fill();
    cx.fillStyle = c; rr(-s * 0.75, -s * 0.27, s * 1.5, s * 1.14, s * 0.26); cx.fill();
    cx.fillStyle = '#2d2d36'; cx.beginPath(); cx.arc(0, s * 0.2, s * 0.2, 0, 7); cx.fill();
    cx.restore();
  }
  function drawKey(kx, ky, k) {
    var s = cell * 0.13, c = LOCK_COL[k % LOCK_COL.length];
    cx.save(); cx.translate(kx, ky); cx.rotate(-0.6);
    cx.fillStyle = '#2d2d36'; cx.beginPath(); cx.arc(-s * 0.7, 0, s * 0.85, 0, 7); cx.fill();
    rr(-s * 0.2, -s * 0.32, s * 2.1, s * 0.64, s * 0.2); cx.fill();
    rr(s * 1.2, 0, s * 0.38, s * 0.8, s * 0.1); cx.fill();
    cx.fillStyle = c; cx.beginPath(); cx.arc(-s * 0.7, 0, s * 0.58, 0, 7); cx.fill();
    rr(-s * 0.05, -s * 0.14, s * 1.85, s * 0.28, s * 0.1); cx.fill();
    cx.fillStyle = '#2d2d36'; cx.beginPath(); cx.arc(-s * 0.7, 0, s * 0.22, 0, 7); cx.fill();
    cx.restore();
  }
  function drawIce(x, y, w, h, r, q) {
    cx.save();
    cx.globalAlpha *= q.ice ? 1 : q.crack;
    cx.fillStyle = 'rgba(215,246,255,0.6)'; rr(x - 1, y - 1, w + 2, h + 2, r); cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,0.95)'; cx.lineWidth = Math.max(1.5, cell * 0.035);
    rr(x + 1.5, y + 1.5, w - 3, h - 3, r); cx.stroke();
    cx.beginPath();
    cx.moveTo(x + w * 0.16, y + h * 0.26); cx.lineTo(x + w * 0.32, y + h * 0.1);
    cx.moveTo(x + w * 0.68, y + h * 0.86); cx.lineTo(x + w * 0.86, y + h * 0.68);
    cx.stroke();
    cx.restore();
  }

  function star(s) {
    cx.beginPath();
    for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, r2 = i % 2 ? s * 0.45 : s; cx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); }
    cx.closePath(); cx.fill();
  }

  function draw() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    if (!L) return;
    var sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
    cx.save(); cx.translate(sx, sy);
    drawBoard();
    if (sweep >= 0 && sweep < 1.4) { // блик по чистому полю после победы
      cx.save();
      var gx = ox - cell * 2 + sweep * (L.w * cell + cell * 4);
      var gr = cx.createLinearGradient(gx - cell * 1.5, 0, gx + cell * 1.5, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = gr; cx.globalCompositeOperation = 'lighter';
      cx.fillRect(ox - cell, oy - cell, L.w * cell + cell * 2, L.h * cell + cell * 2);
      cx.restore();
    }
    var idle = pieces.filter(function (q) { return !q.gone && q.state !== 'out'; }).sort(function (a, b) { return a.hy - b.hy; });
    idle.forEach(function (q) { drawPiece(q); });
    pieces.forEach(function (q) { if (!q.gone && q.state === 'out') { drawPiece(q, 2); drawPiece(q, 1); drawPiece(q); } });
    rings.forEach(function (g) {
      cx.globalAlpha = 1 - g.t; cx.strokeStyle = '#ffffff'; cx.lineWidth = 3 * (1 - g.t) + 1;
      cx.beginPath(); cx.arc(g.x, g.y, cell * (0.2 + g.t * 0.5), 0, 7); cx.stroke();
    });
    parts.forEach(function (p) {
      cx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.5));
      cx.fillStyle = p.c;
      if (p.conf) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); }
      else if (p.shard) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.beginPath(); cx.moveTo(0, -p.s); cx.lineTo(p.s * 0.6, p.s); cx.lineTo(-p.s * 0.6, p.s); cx.fill(); cx.restore(); }
      else if (p.star) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); star(p.s); cx.restore(); }
      else { cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 7); cx.fill(); }
    });
    cx.globalAlpha = 1;
    cx.restore();
    if (flash > 0) {
      var vg = cx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(255,60,60,0)'); vg.addColorStop(1, 'rgba(255,60,60,' + (0.45 * flash) + ')');
      cx.fillStyle = vg; cx.fillRect(0, 0, W, H);
    }
  }

  function loop(t) {
    var dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    if (!G.paused) update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  G.clear = function () { clearTimeout(endTimer); L = null; parts = []; G.done = true; G.won = false; };
  G.remaining = function () { return alive; };
  G._state = function () { return { L: L, pieces: pieces, occ: occ, cell: cell, ox: ox, oy: oy, scan: scan, locked: locked }; };
  return G;
})();
