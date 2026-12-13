// AIまかせ開発部：BGM と効果音（外部の音源は使わず、すべてコードで鳴らす）
(function (global) {
  'use strict';

  var BPM = 112;
  var STEP = 60 / BPM / 2; // 8分音符1つぶんの秒数

  // メロディ（MIDI の音の番号。0 は休み）。8分音符×8 が1小節、4小節でループ
  var MELODY = [
    72, 0, 76, 79, 81, 79, 76, 0,   // C
    81, 0, 79, 76, 72, 0, 76, 0,    // Am
    77, 0, 76, 77, 81, 0, 79, 77,   // F
    76, 0, 74, 0, 71, 74, 79, 0     // G
  ];
  var ROOTS = [48, 45, 41, 43];     // ベースの根音（C, A, F, G）
  var LOOP_STEPS = MELODY.length;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function tone(ctx, dest, type, freq, t, dur, vol) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  var noiseCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function noiseBuffer(ctx) {
    var buf = noiseCache && noiseCache.get(ctx);
    if (buf) return buf;
    buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
    var d = buf.getChannelData(0);
    var seed = 12345; // 毎回同じ音になるよう、決まった乱数を使う
    for (var i = 0; i < d.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      d[i] = seed / 0x3fffffff - 1;
    }
    if (noiseCache) noiseCache.set(ctx, buf);
    return buf;
  }

  function hat(ctx, dest, t, vol) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(hp).connect(g).connect(dest);
    src.start(t);
    src.stop(t + 0.06);
  }

  function kick(ctx, dest, t, vol) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  // BGM の i 番目の8分音符を、時刻 t に鳴らす
  function scheduleStep(ctx, dest, i, t) {
    var step = i % LOOP_STEPS;
    var bar = Math.floor(step / 8);
    var inBar = step % 8;
    var m = MELODY[step];
    if (m) tone(ctx, dest, 'square', mtof(m), t, STEP * 0.85, 0.07);
    var bass = ROOTS[bar] + (inBar % 2 ? 12 : 0);
    tone(ctx, dest, 'triangle', mtof(bass), t, STEP * 0.9, 0.22);
    if (inBar % 2) hat(ctx, dest, t, 0.05);
    if (inBar === 0 || inBar === 4) kick(ctx, dest, t, 0.35);
  }

  // start 秒から end 秒までの BGM をまとめて予約する（動画づくり用）
  function scheduleBGM(ctx, dest, start, end) {
    for (var i = 0; start + i * STEP < end; i++) {
      scheduleStep(ctx, dest, i, start + i * STEP);
    }
  }

  // タップの効果音（ピコッ）
  function tapSound(ctx, dest, t) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(1040, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  // ゲームの中で鳴らすための再生係
  function LivePlayer() {
    this.ctx = null;
    this.master = null;
    this.timer = null;
    this.muted = false;
  }

  LivePlayer.prototype.start = function () {
    if (!this.ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      var self = this;
      var next = this.ctx.currentTime + 0.1;
      var i = 0;
      this.timer = setInterval(function () {
        while (next < self.ctx.currentTime + 0.2) {
          scheduleStep(self.ctx, self.master, i, next);
          i += 1;
          next += STEP;
        }
      }, 50);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  };

  LivePlayer.prototype.tap = function () {
    if (this.ctx) tapSound(this.ctx, this.master, this.ctx.currentTime);
  };

  LivePlayer.prototype.setMuted = function (muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  };

  global.AimakaseAudio = {
    BPM: BPM,
    STEP: STEP,
    scheduleBGM: scheduleBGM,
    tapSound: tapSound,
    LivePlayer: LivePlayer
  };
})(window);
