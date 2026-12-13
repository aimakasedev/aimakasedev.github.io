// AIまかせ開発部 #1：白い四角が1つあるだけのゲーム
// このファイルのコードは、すべて AI（Claude）が書いています。
(function (global) {
  'use strict';

  var COLORS = {
    bg: '#1d2042',
    square: '#ffffff',
    shadow: 'rgba(0, 0, 0, 0.28)',
    hint: 'rgba(255, 255, 255, 0.6)'
  };

  function Game() {
    this.time = 0;    // 経過時間（秒）
    this.height = 0;  // 跳ねている高さ（四角の大きさ＝1）
    this.speed = 0;   // 上向きの速さ
    this.squash = 0;  // ＋でつぶれる、－で伸びる
    this.taps = 0;    // タップした回数
  }

  // [動画用ここから]
  // タップされたら、上に跳ねる
  Game.prototype.tap = function () {
    this.taps += 1;
    this.speed = 3.2;
    this.squash = -0.8; // 跳ぶ瞬間は縦に伸びる
  };

  // 毎フレーム呼ばれる（dt は前のフレームからの秒数）
  Game.prototype.update = function (dt) {
    this.time += dt;
    if (this.height > 0 || this.speed > 0) {
      this.speed -= 12 * dt;  // 重力
      this.height += this.speed * dt;
      if (this.height <= 0) {
        this.height = 0;
        this.speed = 0;
        this.squash = 0.7;    // 着地でつぶれる
      }
    }
    this.squash *= Math.exp(-8 * dt); // 形を元に戻す
  };
  // [動画用ここまで]

  Game.prototype.render = function (ctx, w, h) {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    var size = Math.min(w, h) * 0.3;
    var breathe = 1 + Math.sin(this.time * 2.2) * 0.012;
    var sx = size * breathe * (1 + this.squash * 0.2);
    var sy = size * breathe * (1 - this.squash * 0.2);
    var cx = w / 2;
    var ground = h / 2 + size / 2;
    var bottom = ground - this.height * size;

    // 影（高く跳ぶほど小さく、薄くなる）
    var k = 1 / (1 + this.height * 1.5);
    ctx.fillStyle = COLORS.shadow;
    ctx.globalAlpha = 0.4 + 0.6 * k;
    ctx.beginPath();
    ctx.ellipse(cx, ground + size * 0.06, size * 0.55 * k, size * 0.08 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 白い四角
    ctx.fillStyle = COLORS.square;
    ctx.fillRect(cx - sx / 2, bottom - sy, sx, sy);

    // まだ一度もタップしていなければ、ヒントを出す
    if (this.taps === 0) {
      var blink = 0.55 + 0.45 * Math.sin(this.time * 3);
      ctx.globalAlpha = blink;
      ctx.fillStyle = COLORS.hint;
      ctx.font = '700 ' + Math.round(size * 0.16) + 'px "Noto Sans JP", "Yu Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('タップしてみて', cx, ground + size * 0.45);
      ctx.globalAlpha = 1;
    }
  };

  global.AimakaseGame = { Game: Game, COLORS: COLORS };
})(window);
