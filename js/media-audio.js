/* Yolk Strike — supplied media sounds + looping background music. Uses HTMLAudio so it also works from file://. */
(function () {
  'use strict';
  var FILES = {
    punch: 'assets/audio/punch.mp3',
    kick: 'assets/audio/kick.mp3',
    special: 'assets/audio/special.mp3',
    victory: 'assets/audio/victory.mp3',
    bgm: 'assets/audio/bgm.mp3'
  };
  var VOLS = { punch: 0.92, kick: 0.9, special: 0.95, victory: 0.9 };

  function YolkMedia() {
    this.enabled = true;
    this.bgmWanted = false;
    this.ready = false;
    this.bgm = null;
    this.bgmVolume = 0.34;
    this.els = {};
    this.failed = {};
    this.lastPlayed = {};
    this.victoryClips = [];
  }

  YolkMedia.prototype._init = function () {
    if (this.ready) return;
    this.ready = true;
    var self = this;
    ['punch', 'kick', 'special', 'victory'].forEach(function (name) {
      try {
        var a = new Audio(FILES[name]); a.preload = 'auto';
        a.addEventListener('error', function () { self.failed[name] = true; });
        self.els[name] = a;
      } catch (err) { self.failed[name] = true; }
    });
    try {
      var b = new Audio(FILES.bgm); b.preload = 'auto'; b.loop = true; b.volume = this.bgmVolume;
      b.addEventListener('error', function () { self.failed.bgm = true; });
      b.addEventListener('ended', function () {
        if (!self.enabled || !self.bgmWanted) return;
        try { b.currentTime = 0; } catch (err) {}
        self._playBgm();
      });
      this.bgm = b;
    } catch (err) { this.failed.bgm = true; }
  };

  YolkMedia.prototype._playBgm = function () {
    if (!this.bgm) return;
    try {
      this.bgm.volume = this.enabled ? this.bgmVolume : 0;
      var pr = this.bgm.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (err) {}
  };

  YolkMedia.prototype.unlock = function () {
    this._init();
    if (this.enabled && this.bgmWanted) this.ensureBgm(true);
  };

  // Recover the loop if the system/WebView paused it (backgrounding, audio focus loss, missed loop, etc.).
  YolkMedia.prototype.ensureBgm = function (force) {
    if (!this.enabled || !this.bgmWanted || !this.ready || !this.bgm) return;
    if (!this.bgm.paused && !this.bgm.ended) return;
    var now = Date.now();
    if (!force && now - (this._bgmRetryAt || 0) < 500) return;
    this._bgmRetryAt = now;
    this._playBgm();
  };

  YolkMedia.prototype.play = function (name) {
    if (!this.enabled) return;
    this._init();
    var src = this.els[name]; if (!src) return;
    var self = this;
    try {
      var node = src.cloneNode(true);
      node.volume = VOLS[name] == null ? 0.9 : VOLS[name];
      this.lastPlayed[name] = Date.now();
      if (name === 'victory') {
        this.victoryClips.push(node);
        node.addEventListener('ended', function () {
          var idx = self.victoryClips.indexOf(node);
          if (idx >= 0) self.victoryClips.splice(idx, 1);
        });
      }
      var pr = node.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (err) {}
  };

  YolkMedia.prototype.playVictory = function () {
    if (!this.enabled) return;
    this.bgmWanted = false;
    if (this.bgm) { try { this.bgm.pause(); } catch (err) {} }
    this.stopVictory();
    this.play('victory');
  };

  YolkMedia.prototype.stopVictory = function () {
    if (!this.victoryClips) this.victoryClips = [];
    for (var i = 0; i < this.victoryClips.length; i++) {
      var clip = this.victoryClips[i];
      try { clip.pause(); clip.currentTime = 0; } catch (err) {}
    }
    this.victoryClips = [];
  };

  YolkMedia.prototype.setBgm = function (on) {
    this.bgmWanted = !!on;
    this._init();
    if (on) this.stopVictory();
    if (on && this.enabled) this._playBgm();
    else if (this.bgm) { try { this.bgm.pause(); } catch (err) {} }
  };

  YolkMedia.prototype.setEnabled = function (on) {
    this.enabled = !!on;
    if (!this.ready) return;
    if (this.enabled) { if (this.bgmWanted) this._playBgm(); }
    else { this.stopVictory(); if (this.bgm) { try { this.bgm.pause(); } catch (err) {} } }
  };

  YolkMedia.prototype.debugState = function () {
    var vp = 0; for (var vi = 0; vi < this.victoryClips.length; vi++) { if (!this.victoryClips[vi].paused && !this.victoryClips[vi].ended) vp++; }
    return {
      enabled: this.enabled, bgmWanted: this.bgmWanted, failed: this.failed,
      victoryPlaying: vp, victoryCount: this.victoryClips.length,
      bgm: this.bgm ? { paused: this.bgm.paused, loop: this.bgm.loop, time: +this.bgm.currentTime.toFixed(2), duration: isFinite(this.bgm.duration) ? +this.bgm.duration.toFixed(2) : null, readyState: this.bgm.readyState } : null,
      lastPlayed: this.lastPlayed
    };
  };

  window.YolkMedia = YolkMedia;
})();
