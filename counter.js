// 訪問数とプレイ数を数えて GoatCounter に送る。
// Cookie は使わず、名前やIDなど遊ぶ人を見分ける情報も送らない。
(function () {
  'use strict';

  var ENDPOINT = 'https://aimakasedev.goatcounter.com/count';

  // 開発中の確認・動画の書き出し・他のサイトの枠の中では数えない
  function shouldCount() {
    var host = location.hostname;
    if (location.protocol !== 'https:') return false;
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return false;
    if (/\.(localhost|test)$/.test(host)) return false;
    if (navigator.webdriver) return false;
    if (window.top !== window.self) return false;
    if (document.visibilityState === 'prerender') return false;
    return true;
  }

  function buildURL(params) {
    var parts = [];
    for (var key in params) {
      if (Object.prototype.hasOwnProperty.call(params, key)) {
        parts.push(key + '=' + encodeURIComponent(params[key]));
      }
    }
    parts.push('rnd=' + Math.random().toString(36).slice(2));
    return ENDPOINT + '?' + parts.join('&');
  }

  var enabled = shouldCount();

  function send(params) {
    if (!enabled) return;
    var img = new Image();
    img.src = buildURL(params);
  }

  // ページを開いた（訪問）
  function pageview() {
    send({
      p: location.pathname,
      t: document.title,
      r: document.referrer,
      s: [screen.width, screen.height, window.devicePixelRatio || 1].join(',')
    });
  }

  // 最初のタップ（プレイ）。1回開いたら1回だけ数える
  var played = false;
  function play() {
    if (played) return;
    played = true;
    send({ p: 'play:' + location.pathname, t: 'プレイ', e: 'true' });
  }

  window.AimakaseCounter = {
    enabled: enabled,
    pageview: pageview,
    play: play,
    buildURL: buildURL
  };
})();
