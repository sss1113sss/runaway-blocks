/* Звук без файлов: всё синтезируется через Web Audio. */
var Sfx = (function () {
  var A = { sound: true, music: true };
  var ctx = null, master = null, musicGain = null, sfxGain = null, musicTimer = null, step = 0, suspendedByGame = false;
  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    } catch (e) { ctx = null; return false; }
    return true;
  }
  A.unlock = function () { if (!ensure()) return; if (ctx.state === 'suspended' && !suspendedByGame) ctx.resume().catch(function(){}); };
  A.pauseAll = function () { suspendedByGame = true; if (ctx && ctx.state === 'running') ctx.suspend().catch(function(){}); };
  A.resumeAll = function () { suspendedByGame = false; if (ctx && ctx.state === 'suspended') ctx.resume().catch(function(){}); };

  function tone(f, t0, dur, type, vol, slide) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.4, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(sfxGain); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var noiseBuf = null;
  function whoosh(t, dur, f0, f1, vol) {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(sfxGain); src.start(t); src.stop(t + dur + 0.05);
  }
  var steps = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  A.go = function (len, combo) {
    if (!A.sound || !ensure()) return; var t = ctx.currentTime;
    whoosh(t, 0.28, 600, 2600, 0.5);
    var f = 523 * Math.pow(2, steps[Math.min((combo || 1) - 1, steps.length - 1)] / 12);
    tone(f, t, 0.14, 'triangle', 0.26, 1.06); tone(f * 2, t + 0.03, 0.1, 'sine', 0.1);
  };
  A.out = function () {};
  A.hit = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; tone(160, t, 0.16, 'square', 0.16, 0.5); tone(90, t + 0.02, 0.24, 'sine', 0.4, 0.6); whoosh(t, 0.12, 300, 200, 0.3); };
  A.ice = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; whoosh(t, 0.18, 5000, 3000, 0.45); tone(1800, t, 0.08, 'triangle', 0.15, 1.3); tone(2600, t + 0.04, 0.08, 'triangle', 0.1); };
  A.locked = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; tone(260, t, 0.06, 'square', 0.12); tone(240, t + 0.08, 0.06, 'square', 0.12); };
  A.unlocked = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; [0, 7, 12, 19].forEach(function (s, i) { tone(880 * Math.pow(2, s / 12), t + 0.12 + i * 0.05, 0.16, 'sine', 0.18); }); };
  A.tickWarn = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; tone(1200, t, 0.05, 'square', 0.08); };
  A.boom = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; whoosh(t, 0.6, 900, 80, 0.9); tone(70, t, 0.5, 'sine', 0.6, 0.4); };
  A.coin = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; tone(1320, t, 0.08, 'square', 0.1); tone(1760, t + 0.06, 0.14, 'square', 0.1); };
  A.chest = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; [0, 4, 7, 12, 16, 19, 24].forEach(function (s, i) { tone(392 * Math.pow(2, s / 12), t + i * 0.06, 0.25, 'triangle', 0.25); }); };
  A.lose = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; [7, 4, 0, -5].forEach(function (s, i) { tone(392 * Math.pow(2, s / 12), t + i * 0.14, 0.26, 'triangle', 0.3); }); };
  A.win = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; [0, 4, 7, 12, 16].forEach(function (s, i) { tone(523 * Math.pow(2, s / 12), t + i * 0.08, 0.3, 'triangle', 0.3); }); };
  A.hint = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; [0, 7, 12].forEach(function (s, i) { tone(784 * Math.pow(2, s / 12), t + i * 0.05, 0.18, 'sine', 0.2); }); };
  A.click = function () { if (!A.sound || !ensure()) return; tone(700, ctx.currentTime, 0.05, 'sine', 0.2); };

  // Лёгкая фоновая мелодия: пентатоника, 8 тактов по кругу
  var mel = [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 9, 12, 9, 7, 4, 7, 9, 7, 4, 2, 0, 2, 4, 2, 0, -3, 0, 2, 4, 0];
  var bass = [-12, -12, -8, -8, -10, -10, -5, -5];
  function musicTick() {
    if (!ctx || !A.music || ctx.state !== 'running') return;
    var t = ctx.currentTime + 0.05, n = mel[step % mel.length];
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 392 * Math.pow(2, n / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.3);
    if (step % 4 === 0) {
      var b = ctx.createOscillator(), bg = ctx.createGain();
      b.type = 'sine'; b.frequency.value = 196 * Math.pow(2, bass[(step / 4 | 0) % bass.length] / 12);
      bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.7, t + 0.03); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      b.connect(bg); bg.connect(musicGain); b.start(t); b.stop(t + 1);
    }
    step++;
  }
  A.startMusic = function () { if (musicTimer || !ensure()) return; musicTimer = setInterval(musicTick, 240); };
  return A;
})();
