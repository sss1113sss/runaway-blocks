/*
 * Генератор уровней. Каждый уровень всегда решаем:
 * блоки ставятся в порядке, обратном порядку решения. Новый блок кладётся
 * только туда, откуда его путь по стрелке до края поля свободен от уже
 * поставленных блоков. Значит, если убирать блоки от последнего к первому,
 * каждый уедет без столкновения. Тупиков не бывает: убирая блоки, мы только
 * освобождаем пути остальным.
 */
var DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }]; // вверх, вправо, вниз, влево

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

var SHAPES = {
  rect: function () { return true; },
  diamond: function (x, y, w, h) {
    var cx = (w - 1) / 2, cy = (h - 1) / 2;
    return Math.abs(x - cx) / (w / 2) + Math.abs(y - cy) / (h / 2) <= 1.08;
  },
  circle: function (x, y, w, h) {
    var cx = (w - 1) / 2, cy = (h - 1) / 2;
    var dx = (x - cx) / (w / 2), dy = (y - cy) / (h / 2);
    return dx * dx + dy * dy <= 1.02;
  },
  heart: function (x, y, w, h) {
    var X = (x + 0.5) / w * 2.4 - 1.2, Y = 1.05 - (y + 0.5) / h * 2.3;
    var a = X * X + Y * Y - 1;
    return a * a * a - X * X * Y * Y * Y <= 0.02;
  },
  plus: function (x, y, w, h) {
    var tx = w / 3.2, ty = h / 3.2;
    return Math.abs(x - (w - 1) / 2) <= tx / 2 + 0.6 || Math.abs(y - (h - 1) / 2) <= ty / 2 + 0.6;
  },
  hourglass: function (x, y, w, h) {
    var cy = (h - 1) / 2, k = Math.abs(y - cy) / (h / 2);
    return Math.abs(x - (w - 1) / 2) <= (w / 2) * (0.35 + 0.65 * k) + 0.1;
  }
};
var SHAPE_ORDER = ['rect', 'diamond', 'heart', 'circle', 'plus', 'hourglass'];

/* Каждый 5-й уровень сложный, каждый 10-й босс. */
function levelKind(n) { return n >= 10 && n % 10 === 0 ? 'boss' : n >= 5 && n % 5 === 0 ? 'hard' : 'normal'; }
function levelParams(n) {
  if (n === 1) return { w: 3, h: 4, fill: 0.6, maxLen: 1, shape: 'rect', kind: 'normal', stones: 0, bombs: 0, gold: 0 };
  var kind = levelKind(n), b = kind === 'boss' ? 2 : kind === 'hard' ? 1 : 0;
  return {
    kind: kind,
    w: Math.min(4 + Math.floor((n - 1) / 3) + b, 10),
    h: Math.min(5 + Math.floor((n - 1) / 2.5) + b, 13),
    fill: Math.min(0.62 + n * 0.012 + b * 0.04, 0.92),
    maxLen: n < 3 ? 1 : n < 7 ? 2 : n < 15 ? 3 : 4,
    shape: n <= 2 ? 'rect' : kind === 'boss' ? 'rect' : SHAPE_ORDER[(n - 1) % SHAPE_ORDER.length],
    stones: n < 4 ? 0 : Math.min(1 + Math.floor((n - 4) / 7), 4) + b,
    bombs: kind === 'boss' ? (n >= 20 ? 2 : 1) : kind === 'hard' ? (n >= 15 ? 1 : 0) : (n >= 12 && n % 3 === 0 ? 1 : 0),
    gold: n < 3 ? 0 : 0.07
  };
}

function genLevel(n) {
  var p = levelParams(n), rng = mulberry32(n * 9973 + 17);
  var w = p.w, h = p.h, fn = SHAPES[p.shape];
  var mask = [], cells = [];
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var m = fn(x, y, w, h); mask.push(m); if (m) cells.push(y * w + x);
  }
  var occ = new Array(w * h).fill(-1), pieces = [], filled = 0, stones = [];
  function inside(x, y) { return x >= 0 && y >= 0 && x < w && y < h; }
  // Камни: неподвижные препятствия. Через них нельзя проехать, поэтому блоки ставятся с учётом камней.
  for (var si = 0, guard = 0; si < p.stones && guard < 200; guard++) {
    var sc = cells[Math.floor(rng() * cells.length)], sx = sc % w, sy = (sc / w) | 0;
    if (occ[sc] !== -1 || sx === 0 || sy === 0 || sx === w - 1 || sy === h - 1) continue;
    occ[sc] = -2; stones.push(sc); si++;
  }
  var target = Math.round((cells.length - stones.length) * p.fill);
  // Из нескольких подходящих мест выбираем то, где путь по стрелке длиннее:
  // такой блок с большей вероятностью перекроют следующие, и головоломка глубже.
  var K = Math.min(1 + Math.floor(n / 2), 12);
  function candidate() {
    var c = cells[Math.floor(rng() * cells.length)];
    if (occ[c] !== -1) return null;
    var hx = c % w, hy = (c / w) | 0;
    var d = Math.floor(rng() * 4), D = DIRS[d];
    var r = rng(), len = 1;
    if (p.maxLen > 1 && r < 0.45) len = 2;
    if (p.maxLen > 2 && r < 0.2) len = 3;
    if (p.maxLen > 3 && r < 0.07) len = 4;
    var body = [];
    for (var k = 0; k < len; k++) {
      var bx = hx - D.x * k, by = hy - D.y * k;
      if (!inside(bx, by) || !mask[by * w + bx] || occ[by * w + bx] !== -1) return null;
      body.push(by * w + bx);
    }
    var fx = hx + D.x, fy = hy + D.y, ray = 0;
    while (inside(fx, fy)) { if (occ[fy * w + fx] !== -1) return null; if (mask[fy * w + fx]) ray++; fx += D.x; fy += D.y; }
    return { hx: hx, hy: hy, d: d, len: len, body: body, score: ray + rng() * 1.5 };
  }
  var fails = 0;
  while (filled < target && fails < 400) {
    var best = null;
    for (var t = 0; t < K * 6 && (!best || t < K * 3); t++) {
      var cnd = candidate();
      if (cnd && (!best || cnd.score > best.score)) best = cnd;
    }
    if (!best) { fails++; continue; }
    var id = pieces.length;
    pieces.push({ id: id, hx: best.hx, hy: best.hy, dir: best.d, len: best.len });
    best.body.forEach(function (b) { occ[b] = id; });
    filled += best.len;
  }
  // Особые блоки. Лёд: первое касание только раскалывает лёд.
  if (n >= 6) {
    var iceShare = Math.min(0.08 + (n - 6) * 0.01, 0.22);
    pieces.forEach(function (q) { if (rng() < iceShare) q.ice = 1; });
  }
  // Замок и ключ: блок с замком сдвинется только после того, как уедет блок с ключом.
  // Ключ вешаем на блок, поставленный позже (он убирается раньше), поэтому решение сохраняется.
  var pairs = n < 9 ? 0 : n < 16 ? 1 : n < 30 ? 2 : 3;
  for (var pi = 0; pi < pairs && pieces.length > 8; pi++) {
    for (var t2 = 0; t2 < 40; t2++) {
      var a = Math.floor(rng() * pieces.length * 0.5), b = a + 1 + Math.floor(rng() * (pieces.length - a - 1));
      var A = pieces[a], B = pieces[b];
      if (A.lock !== undefined || A.key !== undefined || B.lock !== undefined || B.key !== undefined || A.ice || B.ice) continue;
      A.lock = pi; B.key = pi; break;
    }
  }
  // Бомба: её нужно убрать, пока не кончились ходы. Счётчик берём из готового решения
  // (блоки убираются в порядке, обратном постановке) и добавляем запас.
  var slack = p.kind === 'boss' ? 3 : 5;
  for (var bi = 0; bi < p.bombs; bi++) {
    for (var t3 = 0; t3 < 60; t3++) {
      var idx = pieces.length - 1 - (3 + Math.floor(rng() * Math.min(9, Math.max(1, pieces.length - 4)))), Q = pieces[idx];
      if (!Q || Q.ice || Q.lock !== undefined || Q.key !== undefined || Q.bomb) continue;
      var before = 0;
      for (var j = idx + 1; j < pieces.length; j++) before += 1 + (pieces[j].ice ? 1 : 0);
      if (before < 3 || before > 16) continue;
      Q.bomb = before + 1 + slack + bi * 2; break;
    }
  }
  // Золотые блоки приносят монеты
  if (p.gold) pieces.forEach(function (q) { if (!q.ice && !q.bomb && q.lock === undefined && q.key === undefined && rng() < p.gold) q.gold = 1; });
  return { n: n, w: w, h: h, mask: mask, pieces: pieces, shape: p.shape, kind: p.kind, stones: stones };
}

/* Проверка: решаем ли уровень жадно (для тестов). */
function solveCheck(L) {
  var w = L.w, h = L.h, occ = new Array(w * h).fill(-1), alive = {};
  (L.stones || []).forEach(function (c) { occ[c] = -2; });
  L.pieces.forEach(function (p) {
    alive[p.id] = p; var D = DIRS[p.dir];
    for (var k = 0; k < p.len; k++) occ[(p.hy - D.y * k) * w + (p.hx - D.x * k)] = p.id;
  });
  var left = L.pieces.length, progress = true, keysOut = {};
  while (left && progress) {
    progress = false;
    for (var id in alive) {
      var p = alive[id], D = DIRS[p.dir], x = p.hx + D.x, y = p.hy + D.y, free = true;
      while (x >= 0 && y >= 0 && x < w && y < h) { if (occ[y * w + x] !== -1) { free = false; break; } x += D.x; y += D.y; }
      if (free && p.lock !== undefined && keysOut[p.lock] !== true) free = false;
      if (free) {
        if (p.key !== undefined) keysOut[p.key] = true;
        for (var k = 0; k < p.len; k++) occ[(p.hy - D.y * k) * w + (p.hx - D.x * k)] = -1;
        delete alive[id]; left--; progress = true;
      }
    }
  }
  return left === 0;
}
if (typeof module !== 'undefined') module.exports = { genLevel: genLevel, solveCheck: solveCheck, levelParams: levelParams, levelKind: levelKind };
