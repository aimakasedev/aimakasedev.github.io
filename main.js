// 画面とタップをゲームにつなぐ
(function () {
  'use strict';
  var canvas = document.getElementById('screen');
  var ctx = canvas.getContext('2d');
  var game = new AimakaseGame.Game();
  var audio = new AimakaseAudio.LivePlayer();
  var soundButton = document.getElementById('sound');
  var counter = window.AimakaseCounter;
  var w = 0, h = 0;

  counter.pageview();

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    audio.start();   // ブラウザの決まりで、音は最初のタップのあとから鳴らせる
    game.tap();
    audio.tap();
    counter.play();
  });

  soundButton.addEventListener('click', function () {
    audio.setMuted(!audio.muted);
    soundButton.textContent = audio.muted ? '音：OFF' : '音：ON';
  });

  var last = performance.now();
  function loop(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    game.update(dt);
    game.render(ctx, w, h);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
