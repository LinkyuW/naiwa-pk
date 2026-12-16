/* Yolk Strike — a tiny chip-tune synth. No samples, no downloads: everything is generated with Web Audio. */
(function () {
  'use strict';

  var TRACKS = {
    title: {
      bpm: 104, leadWave: 'triangle', leadVol: 0.075,
      lead: [72, null, 76, null, 79, null, 76, null, 74, null, 72, null, 67, null, 69, null,
             72, null, 76, null, 79, null, 81, 79, 76, null, 74, null, 72, null, null, null],
      bass: [48, null, null, 48, null, null, 55, null, 45, null, null, 45, null, null, 52, null,
             48, null, null, 48, null, null, 55, null, 43, null, null, 43, null, 47, null, null],
      arp: [60, 64, 67, 64, 60, 64, 67, 64, 57, 60, 64, 60, 57, 60, 64, 60,
            60, 64, 67, 64, 60, 64, 67, 64, 55, 59, 62, 59, 55, 59, 62, 59],
      drums: 'h..s..h.h..s..h.h..s..h.h..s.hh'
    },
    dawn: {
      bpm: 124, leadWave: 'square', leadVol: 0.045,
      lead: [76, null, 79, null, 81, 79, 76, null, 74, null, 76, null, 72, null, null, null,
             76, null, 79, null, 84, 81, 79, null, 76, 74, 72, null, 74, null, null, null],
      bass: [40, null, 40, null, 47, null, 40, null, 43, null, 43, null, 50, null, 43, null,
             40, null, 40, null, 47, null, 40, null, 45, null, 45, null, 52, null, 47, null],
      arp: [64, 67, 71, 67, 64, 67, 71, 67, 62, 67, 71, 67, 62, 67, 71, 67,
            64, 67, 71, 67, 64, 67, 71, 67, 62, 65, 69, 65, 62, 65, 69, 65],
      drums: 'k.hks.h.k.hks.h.k.hks.h.k.hks.hh'
    },
    neon: {
      bpm: 134, leadWave: 'square', leadVol: 0.044,
      lead: [69, null, 69, 72, null, 74, null, 72, 69, null, 67, null, 64, null, 67, null,
             69, null, 69, 72, null, 76, 74, null, 72, null, 74, 72, 69, null, null, null],
      bass: [38, null, 38, 50, null, 38, null, 45, 41, null, 41, 53, null, 41, null, 48,
             38, null, 38, 50, null, 38, null, 45, 43, null, 43, 55, null, 43, null, 48],
      arp: [62, 65, 69, 65, 62, 65, 69, 65, 60, 64, 67, 64, 60, 64, 67, 64,
            62, 65, 69, 65, 62, 65, 69, 65, 57, 60, 64, 60, 57, 60, 64, 60],
      drums: 'k.hkh.s.h.k.hkh.s.hhk.hkh.s.h.k.hkh.s.hh'
    },
    lava: {
      bpm: 146, leadWave: 'sawtooth', leadVol: 0.038,
      lead: [64, null, 67, 70, null, 72, 70, 67, 64, null, 62, 64, 67, null, 64, null,
             70, null, 72, 75, null, 76, 74, 72, 70, 67, 64, 62, 64, null, null, null],
      bass: [36, null, 36, 48, 36, null, 43, null, 38, null, 38, 50, 38, null, 43, null,
             36, null, 36, 48, 36, null, 43, null, 41, null, 41, 53, 41, null, 48, null],
      arp: [60, 63, 67, 63, 60, 63, 67, 63, 62, 66, 69, 66, 62, 66, 69, 66,
            60, 63, 67, 63, 60, 63, 67, 63, 57, 60, 64, 60, 57, 60, 64, 60],
      drums: 'k.hkk.s.h.k.hkk.s.hhk.hkk.s.h.k.hkk.sshh'
    }
  };

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function YolkAudio() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.trackName = null;
    this.track = null;
    this.step = 0;
    this.nextStepAt = 0;
    this.loopTimer = null;
  }

  YolkAudio.prototype.ensure = function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && this.enabled) { this.ctx.resume().catch(function () {}); }
      return this.ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return null; }
    try {
      var ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.enabled ? 0.65 : 0;
      this.master.connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.8;
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.42;
      this.musicBus.connect(this.master);
      var len = Math.floor(ctx.sampleRate * 0.7);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) { data[i] = Math.random() * 2 - 1; }
      this.noiseBuffer = buf;
      this.nextStepAt = ctx.currentTime + 0.08;
      var self = this;
      this.loopTimer = window.setInterval(function () { self.schedule(); }, 45);
      return ctx;
    } catch (err) {
      this.ctx = null;
      return null;
    }
  };

  YolkAudio.prototype.setEnabled = function (on) {
    this.enabled = !!on;
    if (!this.ctx) { return; }
    var now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.enabled ? 0.65 : 0, now, 0.025);
    if (this.enabled) {
      if (this.ctx.state === 'suspended') { this.ctx.resume().catch(function () {}); }
      this.nextStepAt = Math.max(this.nextStepAt, now + 0.06);
    }
  };

  YolkAudio.prototype.setTrack = function (name) {
    if (this.trackName === name) { return; }
    this.trackName = name;
    this.track = TRACKS[name] || null;
    this.step = 0;
    this.nextStepAt = this.ctx ? this.ctx.currentTime + 0.08 : 0;
    if (this.ctx && !this.enabled) { /* scheduler will wait until enabled */ }
  };

  YolkAudio.prototype._osc = function (freq, dur, type, vol, slideTo, when, bus, attack) {
    if (!this.ctx || !this.enabled) { return; }
    var ctx = this.ctx;
    var t = when == null ? ctx.currentTime : when;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slideTo) { osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur); }
    var atk = attack == null ? 0.006 : attack;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, dur));
    osc.connect(gain);
    gain.connect(bus || this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  };

  YolkAudio.prototype._noise = function (dur, vol, filterType, freq, q, when, bus) {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) { return; }
    var ctx = this.ctx;
    var t = when == null ? ctx.currentTime : when;
    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    var filter = ctx.createBiquadFilter();
    filter.type = filterType || 'lowpass';
    filter.frequency.setValueAtTime(freq || 1000, t);
    filter.Q.value = q || 0.8;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0002, vol), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter); filter.connect(gain); gain.connect(bus || this.sfxBus);
    src.start(t); src.stop(t + dur + 0.02);
  };

  YolkAudio.prototype.sfx = function (name) {
    if (!this.ctx) { return; }
    if (!this.enabled) { return; }
    var ctx = this.ctx, t = ctx.currentTime + 0.002;
    if (ctx.state === 'suspended') { ctx.resume().catch(function () {}); }
    switch (name) {
      case 'ui': this._osc(660, 0.055, 'triangle', 0.11, 880, t); break;
      case 'select':
        this._osc(523, 0.07, 'square', 0.07, null, t);
        this._osc(659, 0.07, 'square', 0.07, null, t + 0.06);
        this._osc(988, 0.13, 'triangle', 0.12, null, t + 0.12);
        break;
      case 'back': this._osc(330, 0.09, 'triangle', 0.1, 220, t); break;
      case 'jump': this._osc(250, 0.14, 'square', 0.085, 540, t); break;
      case 'land': this._noise(0.07, 0.09, 'lowpass', 260, 0.6, t); this._osc(95, 0.06, 'triangle', 0.09, 60, t); break;
      case 'whiff': this._noise(0.06, 0.045, 'highpass', 1500, 0.7, t); break;
      case 'hitLight':
        this._noise(0.075, 0.16, 'bandpass', 1100, 0.8, t);
        this._osc(185, 0.09, 'square', 0.13, 82, t);
        break;
      case 'hitHeavy':
        this._noise(0.14, 0.22, 'lowpass', 650, 0.7, t);
        this._osc(140, 0.16, 'sawtooth', 0.14, 44, t);
        break;
      case 'hitSpecial':
        this._noise(0.28, 0.23, 'lowpass', 900, 0.8, t);
        this._osc(220, 0.28, 'sawtooth', 0.15, 42, t);
        this._osc(660, 0.16, 'square', 0.08, 1320, t + 0.02);
        break;
      case 'block':
        this._noise(0.055, 0.1, 'highpass', 1800, 0.7, t);
        this._osc(980, 0.07, 'square', 0.075, 740, t);
        this._osc(1480, 0.06, 'triangle', 0.06, null, t + 0.015);
        break;
      case 'charge':
        this._osc(150, 0.34, 'sawtooth', 0.075, 780, t);
        this._osc(300, 0.34, 'triangle', 0.06, 1200, t + 0.02);
        break;
      case 'special':
        this._noise(0.26, 0.16, 'bandpass', 1500, 0.6, t);
        this._osc(760, 0.33, 'sawtooth', 0.13, 150, t);
        this._osc(380, 0.26, 'square', 0.08, 90, t + 0.02);
        break;
      case 'ko':
        this._noise(0.36, 0.25, 'lowpass', 480, 0.6, t);
        this._osc(180, 0.42, 'sawtooth', 0.15, 38, t);
        this._osc(523, 0.12, 'square', 0.07, 392, t + 0.06);
        this._osc(392, 0.2, 'square', 0.07, 196, t + 0.2);
        break;
      case 'tick': this._osc(880, 0.045, 'square', 0.055, null, t); break;
      case 'win':
        [523, 659, 784, 1047, 1319].forEach(function (f, i) {
          this._osc(f, i === 4 ? 0.3 : 0.13, 'square', 0.085, null, t + i * 0.095);
          this._osc(f / 2, i === 4 ? 0.3 : 0.13, 'triangle', 0.08, null, t + i * 0.095);
        }, this);
        break;
      case 'lose':
        [392, 330, 262, 196].forEach(function (f, i) {
          this._osc(f, i === 3 ? 0.36 : 0.17, 'triangle', 0.1, i === 3 ? f * 0.6 : null, t + i * 0.14);
        }, this);
        break;
      case 'pause': this._osc(440, 0.07, 'triangle', 0.075, 330, t); break;
      case 'resume': this._osc(330, 0.07, 'triangle', 0.075, 440, t); break;
      default: break;
    }
  };

  YolkAudio.prototype.schedule = function () {
    if (!this.ctx || !this.enabled || !this.track || this.ctx.state !== 'running') { return; }
    var ctx = this.ctx, tr = this.track;
    var stepDur = 60 / tr.bpm / 2;
    if (this.nextStepAt < ctx.currentTime - 0.15) { this.nextStepAt = ctx.currentTime + 0.05; }
    var safety = 0;
    while (this.nextStepAt < ctx.currentTime + 0.2 && safety < 12) {
      safety++;
      var s = this.step % 32;
      var when = this.nextStepAt;
      var lead = tr.lead[s], bass = tr.bass[s], arp = tr.arp[s];
      if (bass != null) {
        this._osc(midi(bass), stepDur * 1.75, 'triangle', 0.17, null, when, this.musicBus, 0.012);
        this._osc(midi(bass), stepDur * 0.9, 'square', 0.035, null, when, this.musicBus, 0.006);
      }
      if (arp != null) { this._osc(midi(arp), stepDur * 0.8, 'triangle', 0.055, null, when, this.musicBus, 0.008); }
      if (lead != null) {
        this._osc(midi(lead), stepDur * 1.7, tr.leadWave || 'square', tr.leadVol || 0.045, null, when, this.musicBus, 0.012);
        this._osc(midi(lead + 12), stepDur * 0.75, 'triangle', 0.022, null, when, this.musicBus, 0.008);
      }
      var d = tr.drums.charAt(s) || '.';
      if (d === 'k') { this._osc(135, 0.11, 'sine', 0.22, 42, when, this.musicBus, 0.004); }
      else if (d === 's') { this._noise(0.085, 0.095, 'bandpass', 1700, 0.6, when, this.musicBus); this._osc(185, 0.06, 'triangle', 0.04, null, when, this.musicBus, 0.004); }
      else if (d === 'h') { this._noise(0.026, 0.038, 'highpass', 6200, 0.8, when, this.musicBus); }
      this.step++;
      this.nextStepAt += stepDur;
    }
  };

  window.YolkAudio = YolkAudio;
})();
