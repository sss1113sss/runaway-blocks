/*
 * Слой платформы. Игра вызывает только Platform.*, а этот файл решает,
 * куда идёт вызов: Яндекс Игры (YaGames SDK), Android-приложение (Capacitor + AdMob)
 * или обычный браузер (демо-режим для проверки).
 */
var ADMOB_IDS = {
  // ТЕСТОВЫЕ id от Google. Перед выпуском в Google Play заменить на свои из AdMob.
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  testing: true
};
var LEADERBOARD = 'level'; // техническое имя таблицы лидеров в консоли Яндекс Игр

var Platform = (function () {
  var P = { name: 'web', lang: 'ru', canTop: false, adBusy: false };
  var ysdk = null, admob = null, player = null;
  var pauseCbs = [], resumeCbs = [];
  var lastScoreSent = 0, pendingScore = 0, scoreTimer = null;
  var STORE_KEY = 'strelki_save_v1';

  function firePause() { pauseCbs.forEach(function (f) { try { f(); } catch (e) {} }); }
  function fireResume() { resumeCbs.forEach(function (f) { try { f(); } catch (e) {} }); }
  P.onPause = function (f) { pauseCbs.push(f); };
  P.onResume = function (f) { resumeCbs.push(f); };

  function withTimeout(pr, ms) {
    return Promise.race([pr, new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]);
  }

  P.init = function () {
    // 1) Яндекс Игры
    if (window.YaGames && YaGames.init) {
      return withTimeout(YaGames.init(), 8000).then(function (sdk) {
        if (!sdk) return initWeb();
        ysdk = sdk; P.name = 'yandex'; P.canTop = true;
        try { P.lang = ysdk.environment.i18n.lang; } catch (e) {}
        try {
          ysdk.on('game_api_pause', firePause);
          ysdk.on('game_api_resume', fireResume);
        } catch (e) {}
        return withTimeout(ysdk.getPlayer({ scopes: false }), 4000).then(function (p) { player = p || null; })
          .catch(function () { player = null; });
      }).catch(initWeb);
    }
    // 2) Android (Capacitor + плагин @capacitor-community/admob)
    var cap = window.Capacitor;
    if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.AdMob) {
      admob = cap.Plugins.AdMob; P.name = 'android';
      P.lang = (navigator.language || 'ru');
      return admob.initialize({ initializeForTesting: ADMOB_IDS.testing }).then(function () {
        // Окно согласия на рекламу (GDPR/UMP), если требуется в стране игрока
        if (admob.requestConsentInfo) {
          return admob.requestConsentInfo().then(function (info) {
            if (info && info.isConsentFormAvailable && info.status === 'REQUIRED' && admob.showConsentForm) return admob.showConsentForm();
          }).catch(function () {});
        }
      }).catch(function () {}).then(function () { prepAndroid(); });
    }
    return initWeb();
  };
  function initWeb() { P.name = 'web'; P.lang = navigator.language || 'ru'; return Promise.resolve(); }

  function prepAndroid() {
    if (!admob) return;
    admob.prepareInterstitial({ adId: ADMOB_IDS.interstitial, isTesting: ADMOB_IDS.testing }).catch(function () {});
    admob.prepareRewardVideoAd({ adId: ADMOB_IDS.rewarded, isTesting: ADMOB_IDS.testing }).catch(function () {});
  }

  /* Игра загружена и готова (обязательно для Яндекса) */
  P.ready = function () { try { ysdk && ysdk.features.LoadingAPI && ysdk.features.LoadingAPI.ready(); } catch (e) {} };
  /* Разметка геймплея (обязательно для Яндекса) */
  var playing = false;
  P.gameplayStart = function () { if (playing) return; playing = true; try { ysdk && ysdk.features.GameplayAPI && ysdk.features.GameplayAPI.start(); } catch (e) {} };
  P.gameplayStop = function () { if (!playing) return; playing = false; try { ysdk && ysdk.features.GameplayAPI && ysdk.features.GameplayAPI.stop(); } catch (e) {} };

  function demoAd(ms) {
    return new Promise(function (res) {
      var el = document.getElementById('adDemo'), bar = el.querySelector('.bar i');
      el.classList.remove('hidden'); bar.style.width = '0';
      requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.width = '100%'; }); });
      setTimeout(function () { el.classList.add('hidden'); res(true); }, ms);
    });
  }

  /* Полноэкранная реклама (в логической паузе: между партиями) */
  P.showInterstitial = function () {
    if (P.adBusy) return Promise.resolve(false);
    P.adBusy = true;
    var done = function (v) { P.adBusy = false; fireResume(); return v; };
    firePause();
    if (ysdk) {
      return new Promise(function (res) {
        ysdk.adv.showFullscreenAdv({ callbacks: {
          onClose: function (shown) { res(!!shown); },
          onError: function () { res(false); }
        } });
      }).then(done);
    }
    if (admob) {
      return admob.showInterstitial().then(function () { return true; }).catch(function () { return false; })
        .then(function (v) { prepAndroid(); return done(v); });
    }
    return demoAd(1200).then(done);
  };

  /* Реклама за награду. Возвращает true, если награду нужно выдать. */
  P.showRewarded = function () {
    if (P.adBusy) return Promise.resolve(false);
    P.adBusy = true;
    var done = function (v) { P.adBusy = false; fireResume(); return v; };
    firePause();
    if (ysdk) {
      return new Promise(function (res) {
        var rewarded = false;
        ysdk.adv.showRewardedVideo({ callbacks: {
          onRewarded: function () { rewarded = true; },
          onClose: function () { res(rewarded); },
          onError: function () { res(false); }
        } });
      }).then(done);
    }
    if (admob) {
      return new Promise(function (res) {
        var rewarded = false, hs = [];
        function clean(v) { hs.forEach(function (h) { h.then ? h.then(function (x) { x.remove(); }) : h.remove(); }); res(v); }
        hs.push(admob.addListener('onRewardedVideoAdReward', function () { rewarded = true; }));
        hs.push(admob.addListener('onRewardedVideoAdDismissed', function () { clean(rewarded); }));
        hs.push(admob.addListener('onRewardedVideoAdFailedToShow', function () { clean(false); }));
        admob.showRewardVideoAd().then(function (item) { if (item) rewarded = true; }).catch(function () { clean(false); });
      }).then(function (v) { prepAndroid(); return done(v); });
    }
    return demoAd(1700).then(done);
  };

  /* Рекорд в таблицу лидеров (не чаще раза в секунду — ограничение Яндекса) */
  P.setScore = function (score) {
    if (!ysdk || score <= lastScoreSent) return;
    pendingScore = Math.max(pendingScore, score);
    if (scoreTimer) return;
    scoreTimer = setTimeout(function () {
      scoreTimer = null;
      var s = pendingScore;
      ysdk.isAvailableMethod('leaderboards.setScore').then(function (ok) {
        if (ok) return ysdk.leaderboards.setScore(LEADERBOARD, s).then(function () { lastScoreSent = s; });
      }).catch(function () {});
    }, 1100);
  };

  P.getTop = function () {
    if (!ysdk) return Promise.resolve(null);
    return ysdk.leaderboards.getEntries(LEADERBOARD, { quantityTop: 10, includeUser: true, quantityAround: 2 })
      .then(function (r) {
        var meRank = r.userRank;
        return r.entries.map(function (e) {
          return { rank: e.rank, name: (e.player && e.player.publicName) || '—', score: e.score, me: e.rank === meRank };
        });
      }).catch(function () { return null; });
  };

  /* Сохранения: localStorage + облако Яндекса (если игрок есть) */
  P.load = function () {
    var local = {};
    try { local = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) {}
    if (!player || !player.getData) return Promise.resolve(local);
    return withTimeout(player.getData(), 3000).then(function (cloud) {
      cloud = cloud || {};
      // берём более «продвинутое» сохранение
      return (cloud.best || 0) >= (local.best || 0) ? Object.assign({}, local, cloud) : local;
    }).catch(function () { return local; });
  };
  var saveTimer = null;
  P.save = function (data) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) {}
    if (!player || !player.setData) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { player.setData(data, false).catch(function () {}); }, 800);
  };

  return P;
})();
