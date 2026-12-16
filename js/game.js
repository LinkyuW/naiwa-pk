/* ============================================================
   NAI WA RUSH · 奶蛙快打 — game core & pixel renderer
   One stage, best of three: 奶蛙 VS 奶鼠. Canvas: 480 x 270.
   ============================================================ */
(function () {
  'use strict';

  var W = 480, H = 270, WORLD = 760, FLOOR = 220;
  var STEP = 1 / 60;
  var GRAVITY = 900, JUMP_V = 430, WALK_SPEED = 96, AIR_SPEED = 125;
  var ROUND_TIME = 60, WINS_NEEDED = 2;
  var INTRO_TIME = 1.25, READY_TIME = 0.8, KO_TIME = 2.1, FIGHT_BANNER = 0.8;

  var BACKGROUNDS = YolkStages.build();

  // ONE stage, best-of-three rounds. Everything in the game uses this single arena card.
  var AI_NORMAL = { think: .38, blockChance: .10, kickRate: .19, jumpRate: .03, specialUse: .18, comboRate: .12, retreat: .07, aggression: .32 };
  var AI_HARD = { think: .17, blockChance: .40, kickRate: .40, jumpRate: .16, specialUse: .68, comboRate: .66, retreat: .10, aggression: .74 };
  var DIFFICULTIES = {
    normal: { label: '普通', tag: 'NORMAL', ai: AI_NORMAL },
    hard: { label: '困难', tag: 'HARD', ai: AI_HARD }
  };
  var STAGE = {
    bg: 'dawn', no: 'STAGE 1', name: '晨光擂台', blurb: '一关三局，先拿两局！', music: 'dawn',
    opponent: { name: '奶鼠', sprite: 'foe', tagline: '蹦蹦跳跳的劲敌' },
    ai: AI_HARD
  };
  var STAGE_LIST = [STAGE];
  var HERO_DEF = { name: '奶蛙', sprite: 'hero' };
  var FRAME_NAMES = ['idle', 'punch_wind', 'punch_hit', 'punch_hold', 'punch_retract', 'kick_wind', 'kick_hit', 'kick_hold', 'kick_retract', 'walk1', 'walk2', 'walk3', 'walk4', 'jump_up', 'jump_apex', 'jump_fall', 'land', 'guard', 'guard2', 'crouch', 'charge_wind', 'charge', 'cast', 'hurt'];
  var SPRITE_META = {
    hero: { anchorX: 60, groundY: 96, w: 156, h: 104, hurtW: 18, hurtH: 76 },
    foe: { anchorX: 60, groundY: 96, w: 156, h: 104, hurtW: 16, hurtH: 58 }
  };

  var PUNCH_STEPS = [
    { startup: .060, active: .060, recovery: .085, damage: 6, kb: 125, lift: 0, stun: .16, energy: 6, lunge: 80, hitbox: { x: 15, w: 31, z1: 26, z2: 54 }, hitZ: 40, hitstop: .032, shake: 2, sound: 'hitLight' },
    { startup: .050, active: .062, recovery: .090, damage: 7, kb: 140, lift: 0, stun: .17, energy: 7, lunge: 90, hitbox: { x: 15, w: 34, z1: 24, z2: 56 }, hitZ: 40, hitstop: .035, shake: 2, sound: 'hitLight' },
    { startup: .085, active: .072, recovery: .180, damage: 11, kb: 270, lift: 125, stun: .27, energy: 10, lunge: 120, hitbox: { x: 15, w: 40, z1: 28, z2: 62 }, hitZ: 44, hitstop: .06, shake: 4, sound: 'hitHeavy', heavy: true }
  ];
  var KICK = { startup: .13, active: .090, recovery: .22, damage: 14, kb: 285, lift: 90, stun: .30, energy: 12, lunge: 110, hitbox: { x: 14, w: 35, z1: 14, z2: 46 }, hitZ: 30, hitstop: .06, shake: 4, sound: 'hitHeavy', heavy: true };
  var SPECIAL = { startup: .33, active: .06, recovery: .36, cost: 100 };
  var SPECIAL_BOLT = { damage: 25, kb: 360, lift: 130, stun: .40, energy: 0, hitZ: 42, hitstop: .09, shake: 7, sound: 'hitSpecial', heavy: true, isSpecial: true };

  /* ------------------------------------------------------------------ *
   *  DOM handles
   * ------------------------------------------------------------------ */
  function id(x) { return document.getElementById(x); }
  var el = {
    canvas: id('game'), stageFrame: id('stageFrame'), stageInner: id('stageInner'),
    title: id('titleScreen'), help: id('helpScreen'), pause: id('pauseScreen'), result: id('resultScreen'),
    resultCard: id('resultCard'), resultEyebrow: id('resultEyebrow'), resultTitle: id('resultTitle'), resultSub: id('resultSub'), resultStats: id('resultStats'), resultActions: id('resultActions'), resultMascot: id('resultMascot'),
    btnHelp: id('btnHelp'), btnHelpClose: id('btnHelpClose'), btnSound: id('btnSound'), btnFull: id('btnFull'), touchSound: id('touchSound'),
    btnSingle: id('btnSingle'), btnHowto: id('btnHowto'), brandHome: id('brandHome'),
    btnResume: id('btnResume'), btnRestart: id('btnRestart'), btnQuit: id('btnQuit'),
    touchDeck: id('touchDeck'), toast: id('toast')
  };
  var ctx = el.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  var audio = new window.YolkAudio();
  var media = new window.YolkMedia();
  var soundOn = true;
  try { if (window.localStorage.getItem('yolk-sound') === 'off') soundOn = false; } catch (err) {}

  var sprites = {};
  var game = {
    state: 'title', mode: 'single', stageIndex: 0, time: 0, titleTime: 0, difficulty: 'normal',
    run: null, match: null, lastResult: null,
    camera: 0, hitstop: 0, shake: 0, flash: 0, particles: [], projectiles: [], projSeq: 0,
    lastNoEnergyToast: -10, helpOpen: false, aiFrozen: false, pauseAtPose: ''
  };
  window.game = game;

  var keys = Object.create(null);
  var touchQueue = Object.create(null);
  var resetJoystick = function () {};
  var P1_CODES = { KeyA: 'left', KeyD: 'right', Space: 'up', KeyS: 'down', KeyJ: 'punch', KeyK: 'kick', KeyL: 'special' };
  var P2_CODES = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Digit1: 'punch', Digit2: 'kick', Digit3: 'special', Numpad1: 'punch', Numpad2: 'kick', Numpad3: 'special' };
  var GAME_CODES = Object.assign({}, P1_CODES, P2_CODES);

  /* ------------------------------------------------------------------ *
   *  Small utilities
   * ------------------------------------------------------------------ */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function approach(v, target, maxDelta) { if (v < target) return Math.min(v + maxDelta, target); if (v > target) return Math.max(v - maxDelta, target); return target; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function signOr(v, fallback) { return v === 0 ? fallback : (v > 0 ? 1 : -1); }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); var mm = Math.floor(sec / 60), ss = sec % 60; return (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss; }
  function seeded(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

  var toastTimer = 0;
  function showToast(msg, ms) {
    el.toast.textContent = msg; el.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.toast.classList.remove('is-visible'); }, ms || 1600);
  }

  function blankInput() { return { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false }; }
  function copyInput(dst, src) { dst.left = src.left; dst.right = src.right; dst.up = src.up; dst.down = src.down; dst.punch = src.punch; dst.kick = src.kick; dst.special = src.special; }
  function clearKeys() { for (var k in keys) { keys[k] = false; } for (var tq in touchQueue) { touchQueue[tq] = false; } document.querySelectorAll('.tbtn.is-held').forEach(function (b) { b.classList.remove('is-held'); }); resetJoystick(); }

  function primeAudio() { if (!audio.ctx) { audio.ensure(); audio.setEnabled(soundOn); } media.unlock(); }
  function updateSoundUi() {
    el.btnSound.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    var label = el.btnSound.querySelector('.chip-label'); if (label) label.textContent = soundOn ? '音效 开' : '音效 关';
    if (el.touchSound) { el.touchSound.textContent = soundOn ? '♪' : '×'; el.touchSound.setAttribute('aria-label', soundOn ? '音效开启，点击静音' : '音效关闭，点击开启'); }
  }
  function applySoundSetting() { audio.setEnabled(soundOn); media.setEnabled(soundOn); updateSoundUi(); }
  function toggleSound() {
    primeAudio(); soundOn = !soundOn; applySoundSetting();
    try { window.localStorage.setItem('yolk-sound', soundOn ? 'on' : 'off'); } catch (err) {}
    if (soundOn) { audio.sfx('ui'); }
    showToast(soundOn ? '♪ 音效已开启' : '♪ 音效已静音（按 M 可恢复）', 1300);
  }

  function updateModeUi() {
    document.body.dataset.mode = 'single';
    document.body.dataset.state = game.state;
    var touchWanted = game.state === 'playing';
    el.touchDeck.hidden = !touchWanted;
    el.touchDeck.setAttribute('aria-hidden', touchWanted ? 'false' : 'true');
  }

  function blurActive() { var a = document.activeElement; if (a && a !== document.body && typeof a.blur === 'function') a.blur(); }

  /* ------------------------------------------------------------------ *
   *  Sprite loading + boot
   * ------------------------------------------------------------------ */
  function loadSprites(cb) {
    var who = Object.keys(SPRITE_META), total = who.length * FRAME_NAMES.length, left = total, failed = false;
    who.forEach(function (key) {
      var meta = SPRITE_META[key];
      sprites[key] = { key: key, w: meta.w, h: meta.h, anchorX: meta.anchorX, groundY: meta.groundY, hurtW: meta.hurtW, hurtH: meta.hurtH, frames: {} };
      FRAME_NAMES.forEach(function (pose) {
        var img = new Image();
        img.onload = function () { sprites[key].frames[pose] = img; if (--left === 0 && !failed) cb(); };
        img.onerror = function () { failed = true; showToast('动作素材加载失败：assets/sprites/' + key + '_' + pose + '.png', 5000); };
        img.src = 'assets/sprites/' + key + '_' + pose + '.png';
      });
    });
  }

  /* ------------------------------------------------------------------ *
   *  Flow: title / stage / round / result
   * ------------------------------------------------------------------ */
  function goTitle() {
    if (el.pause) el.pause.hidden = true; el.help.hidden = true; el.result.hidden = true; el.title.hidden = false;
    game.state = 'title'; game.mode = 'single'; game.match = null; game.particles = []; game.projectiles = []; game.hitstop = 0; game.shake = 0; game.flash = 0; clearKeys();
    game.titleTime = 0; audio.setTrack(null); media.setBgm(true); updateModeUi();
  }

  function setDifficulty(key, silent) {
    if (!DIFFICULTIES[key]) key = 'normal';
    game.difficulty = key;
    var btns = document.querySelectorAll('.diff-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-difficulty') === key;
      btns[i].classList.toggle('is-active', on); btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (!silent) { primeAudio(); audio.sfx('ui'); }
  }

  function startSingleRun() {
    primeAudio();
    game.mode = 'single';
    game.run = { stageIndex: 0, totalTime: 0, totalDamage: 0, maxCombo: 0, score: 0 };
    startStage(0);
  }

  function makeFighter(side, def, x, facing, cfg) {
    var sp = sprites[def.sprite];
    var f = {
      side: side, name: def.name, spriteKey: def.sprite, sprite: sp, spriteW: sp.w, spriteH: sp.h, hurtW: sp.hurtW, hurtH: sp.hurtH,
      x: x, z: 0, vx: 0, vz: 0, facing: facing, onGround: true, airTime: 0, landTimer: 0,
      hp: 100, maxHp: 100, hpLag: 100, energy: 0,
      action: null, actionSeq: 0, hitstun: 0, blockstun: 0, guarding: false, ko: false, koClock: 0, victory: false, flash: 0,
      comboHits: 0, comboTimer: 0, anim: Math.random() * 6, walkPhase: 0, walkCycle: 0, walkDir: 1, prev: blankInput(),
      totalDamage: 0, roundDamage: 0, maxCombo: 0, ai: null, isHuman: side === 0
    };
    if (!f.isHuman) f.ai = createAI(cfg || STAGE.ai);
    return f;
  }

  function startStage(index) {
    primeAudio(); enterLandscapeOnMobile();
    var diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.normal;
    index = 0; game.stageIndex = 0; game.mode = 'single';
    var cfg = Object.assign({}, STAGE, { ai: diff.ai });
    var p1 = makeFighter(0, HERO_DEF, 160, 1, null);
    var p2 = makeFighter(1, { name: cfg.opponent.name, sprite: cfg.opponent.sprite }, 600, -1, cfg.ai);
    game.match = {
      mode: 'single', stageIndex: 0, cfg: cfg, bg: cfg.bg, music: cfg.music, label: cfg.no, place: cfg.name,
      fighters: [p1, p2], round: 1, wins: [0, 0], winsNeeded: WINS_NEEDED,
      roundTime: ROUND_TIME, lastTick: ROUND_TIME, phase: 'intro', phaseTime: 0,
      koLoser: -1, koWinner: -1, koByTime: false, history: [],
      totalTime: 0, score: 0, opponentName: cfg.opponent.name, opponentTagline: cfg.opponent.tagline, difficulty: game.difficulty, difficultyLabel: diff.label
    };
    game.projectiles = []; game.projSeq = 0; game.particles = []; game.hitstop = 0; game.shake = 0; game.flash = 0;
    el.title.hidden = true; el.help.hidden = true; el.pause.hidden = true; el.result.hidden = true;
    game.state = 'playing'; game.helpOpen = false;
    clearKeys(); blurActive();
    audio.ensure(); audio.setEnabled(soundOn); audio.setTrack(null); media.unlock(); media.setEnabled(soundOn); media.setBgm(true); audio.sfx('select');
    startRound(1, true);
    updateModeUi();
  }

  function resetFighter(f, x, facing) {
    f.x = x; f.z = 0; f.vx = 0; f.vz = 0; f.facing = facing; f.onGround = true; f.airTime = 0; f.landTimer = 0;
    f.hp = 100; f.hpLag = 100; f.energy = 0; f.action = null; f.actionSeq = 0; f.hitstun = 0; f.blockstun = 0;
    f.guarding = false; f.ko = false; f.koClock = 0; f.victory = false; f.flash = 0; f.comboHits = 0; f.comboTimer = 0;
    f.anim = Math.random() * 6; f.walkPhase = 0; f.walkCycle = 0; f.walkDir = 1; f.roundDamage = 0; f.prev = blankInput();
    f.totalDamage = 0; f.maxCombo = 0;
    if (f.ai) resetAI(f);
  }

  function startRound(n, freshStage) {
    var m = game.match;
    m.round = n; m.roundTime = ROUND_TIME; m.lastTick = ROUND_TIME;
    m.phase = 'intro'; m.phaseTime = 0; m.koLoser = -1; m.koWinner = -1; m.koByTime = false;
    resetFighter(m.fighters[0], 160, 1); resetFighter(m.fighters[1], 600, -1);
    game.projectiles = []; game.particles = []; game.hitstop = 0; game.shake = 0; game.flash = 0;
    game.camera = cameraTarget();
    clearKeys();
    if (freshStage) { m.history = []; m.wins = [0, 0]; m.totalTime = 0; }
  }

  function pauseGame(opts) {
    if (game.state !== 'playing') return;
    opts = opts || {};
    game.state = 'paused'; clearKeys(); audio.sfx('pause');
    el.title.hidden = true; el.help.hidden = true; el.result.hidden = true;
    el.pause.hidden = !!opts.silent;
    updateModeUi(); updatePauseUi();
    if (!opts.silent) el.btnResume.focus({ preventScroll: true });
  }
  function updatePauseUi() {
    var b = el.btnRestart.querySelector('b'); if (b) b.textContent = '重开本关';
  }
  function resumeGame() {
    if (game.state !== 'paused') return;
    game.state = 'playing'; el.pause.hidden = true; el.help.hidden = true; clearKeys();
    updateModeUi(); audio.sfx('resume'); media.ensureBgm(true); blurActive(); lastFrame = performance.now(); accumulator = 0;
  }

  function openHelp() {
    if (game.helpOpen) return;
    primeAudio(); audio.sfx('ui');
    game.helpOpen = true; el.help.hidden = false;
    if (game.state === 'playing') { pauseGame({ silent: true }); el.pause.hidden = true; }
    else if (game.state === 'paused') { el.pause.hidden = true; }
    el.btnHelpClose.focus({ preventScroll: true });
  }
  function closeHelp() {
    if (!game.helpOpen) return;
    game.helpOpen = false; el.help.hidden = true;
    if (game.state === 'paused') { el.pause.hidden = false; el.btnResume.focus({ preventScroll: true }); }
    else if (game.state === 'title') { el.btnSingle.focus({ preventScroll: true }); }
  }

  function goTitleFromButton() {
    if (game.state === 'playing') { pauseGame(); }
    else { goTitle(); }
  }

  /* ------------------------------------------------------------------ *
   *  Combat simulation
   * ------------------------------------------------------------------ */
  function createAI(cfg) {
    return { cfg: cfg, input: blankInput(), thinkTimer: .3, guardTimer: 0, retreatTimer: 0, chainWanted: false, chainPressed: false, lastStep: 0, seenAction: 0, seenProj: {}, jumpAttack: false, airAttackUsed: false, waitingForLand: false, moveDir: 0, moveTimer: 0 };
  }
  function resetAI(f) {
    var ai = f.ai; if (!ai) return;
    ai.input = blankInput(); ai.thinkTimer = .25 + Math.random() * .25; ai.guardTimer = 0; ai.retreatTimer = 0;
    ai.chainWanted = false; ai.chainPressed = false; ai.lastStep = 0; ai.seenAction = 0; ai.seenProj = {};
    ai.jumpAttack = false; ai.airAttackUsed = false; ai.waitingForLand = false; ai.moveDir = 0; ai.moveTimer = 0;
  }

  function humanInput(side) {
    var map = side === 0 ? P1_CODES : P2_CODES, out = blankInput();
    for (var code in map) { if (keys[code]) out[map[code]] = true; }
    // Touch taps release before the next frame can be missed; this one-shot latch survives until the next input read.
    if (side === 0) { for (var action in touchQueue) { if (touchQueue[action]) { out[action] = true; touchQueue[action] = false; } } }
    return out;
  }

  function setAIMove(inp, dir) { inp.left = dir < 0; inp.right = dir > 0; }

  function updateAI(f, opp, dt) {
    var ai = f.ai, cfg = ai.cfg, inp = ai.input, p = game.match;
    inp.left = false; inp.right = false; inp.up = false; inp.down = false; inp.punch = false; inp.kick = false; inp.special = false;
    if (!p || p.phase !== 'fight' || f.ko) { ai.moveDir = 0; ai.moveTimer = 0; return inp; }
    if (!f.onGround) { ai.waitingForLand = true; }
    else if (ai.waitingForLand) { ai.waitingForLand = false; ai.jumpAttack = false; ai.airAttackUsed = false; }

    // react to a new opponent attack
    if (opp.action && opp.action.id !== ai.seenAction) {
      ai.seenAction = opp.action.id;
      var dxo = f.x - opp.x, distO = Math.abs(dxo), facingMe = dxo * opp.facing > 0;
      if (!f.action && f.hitstun <= 0 && f.onGround && facingMe && distO < (opp.action.type === 'special' ? 150 : 94)) {
        var chance = cfg.blockChance + (opp.action.type === 'special' ? .14 : 0);
        if (Math.random() < chance) {
          var guardFor = opp.action.type === 'special' ? .36 + Math.random() * .14 : .25 + Math.random() * .12;
          ai.guardTimer = Math.max(ai.guardTimer, guardFor);
          ai.moveDir = 0; ai.moveTimer = 0;
        }
      }
    }
    // react to a new projectile
    for (var pi = 0; pi < game.projectiles.length; pi++) {
      var pr = game.projectiles[pi];
      if (pr.owner === opp.side && !ai.seenProj[pr.id]) {
        ai.seenProj[pr.id] = true;
        var toward = (f.x - pr.x) * pr.dir > 0, gapP = Math.abs(f.x - pr.x);
        if (f.onGround && f.hitstun <= 0 && toward && gapP < 220 && Math.random() < cfg.blockChance + .24) {
          ai.guardTimer = Math.max(ai.guardTimer, .3 + Math.min(.55, gapP / (pr.speed || 200)));
          ai.moveDir = 0; ai.moveTimer = 0;
        }
      }
    }
    if (ai.guardTimer > 0) {
      ai.guardTimer -= dt; inp.down = f.onGround; return inp;
    }
    if (f.hitstun > 0) { return inp; }

    var dx = opp.x - f.x, dist = Math.abs(dx), dir = dx >= 0 ? 1 : -1;
    var myPunch = f.action && f.action.type === 'punch' ? f.action : null;
    if (myPunch) {
      if (myPunch.step !== ai.lastStep) { ai.lastStep = myPunch.step; ai.chainPressed = false; }
      var ps = PUNCH_STEPS[myPunch.step];
      var open = ps.startup + ps.active - .03, close = ps.startup + ps.active + ps.recovery - .022;
      if (ai.chainWanted && !ai.chainPressed && myPunch.step < 2 && myPunch.time >= open && myPunch.time < close) {
        inp.punch = true; ai.chainPressed = true;
      }
      return inp;
    }
    if (f.action) { return inp; }
    if (ai.lastStep !== 0) { ai.lastStep = 0; ai.chainWanted = false; ai.chainPressed = false; }
    ai.chainWanted = false;

    if (!f.onGround) {
      if (ai.jumpAttack) {
        setAIMove(inp, dir);
        if (!ai.airAttackUsed && dist < 76 && f.z > 8) {
          if (Math.random() < .55) inp.punch = true; else inp.kick = true;
          ai.airAttackUsed = true;
        }
      } else if (ai.moveTimer > 0) {
        ai.moveTimer -= dt; setAIMove(inp, ai.moveDir || dir);
      }
      return inp;
    }

    if (ai.retreatTimer > 0) { ai.retreatTimer -= dt; setAIMove(inp, -dir); return inp; }
    // momentum from the previous decision: move for the whole interval, not just one tick
    if (ai.moveTimer > 0) { ai.moveTimer -= dt; if (ai.moveDir) setAIMove(inp, ai.moveDir); }

    ai.thinkTimer -= dt;
    if (ai.thinkTimer <= 0) {
      ai.thinkTimer = cfg.think * (.72 + Math.random() * .6);
      inp.left = false; inp.right = false; ai.moveDir = 0; ai.moveTimer = 0;
      var specialReady = f.energy >= 100;
      var roll = Math.random();
      if (dist > 98) {
        if (specialReady && dist < 250 && Math.random() < cfg.specialUse * .60) { inp.special = true; }
        else if (dist < 165 && Math.random() < cfg.jumpRate) { inp.up = true; ai.jumpAttack = true; ai.airAttackUsed = false; ai.moveDir = dir; ai.moveTimer = .7; setAIMove(inp, dir); return inp; }
        else { ai.moveDir = dir; ai.moveTimer = ai.thinkTimer + .06; setAIMove(inp, dir); }
      } else if (dist > 64) {
        if (specialReady && Math.random() < cfg.specialUse * .8) { inp.special = true; }
        else if (roll < cfg.aggression) {
          if (Math.random() < cfg.kickRate) { inp.kick = true; }
          else { inp.punch = true; ai.chainWanted = Math.random() < cfg.comboRate; }
        } else { ai.moveDir = dir; ai.moveTimer = ai.thinkTimer + .06; setAIMove(inp, dir); }
      } else {
        if (dist < 46 && Math.random() < cfg.retreat) { ai.retreatTimer = .24 + Math.random() * .2; setAIMove(inp, -dir); return inp; }
        if (specialReady && dist > 42 && Math.random() < cfg.specialUse * .5) { inp.special = true; }
        else if (roll < cfg.aggression) {
          if (Math.random() < cfg.kickRate) { inp.kick = true; }
          else { inp.punch = true; ai.chainWanted = Math.random() < cfg.comboRate; }
        } else if (Math.random() < .35) { ai.retreatTimer = .2 + Math.random() * .15; setAIMove(inp, -dir); }
      }
    }
    return inp;
  }

  function startAction(f, type) {
    if (f.action || f.hitstun > 0 || f.ko) return false;
    f.punchBuf = 0;
    if (type === 'special') {
      if (f.energy < SPECIAL.cost || !f.onGround) return false;
      f.energy -= SPECIAL.cost;
      f.action = { id: ++f.actionSeq, type: 'special', step: 0, time: 0, hasHit: false, spawned: false };
      f.vx *= .2; f.guarding = false; media.play('special'); return true;
    }
    if (type === 'kick') {
      f.action = { id: ++f.actionSeq, type: 'kick', step: 0, time: 0, hasHit: false, spawned: false };
      f.vx = f.onGround ? f.facing * KICK.lunge : f.vx + f.facing * KICK.lunge * .25;
      f.guarding = false; media.play('kick'); return true;
    }
    f.action = { id: ++f.actionSeq, type: 'punch', step: 0, time: 0, hasHit: false, spawned: false };
    var s = PUNCH_STEPS[0];
    f.vx = f.onGround ? f.facing * s.lunge : f.vx + f.facing * s.lunge * .22;
    f.guarding = false; media.play('punch');
    return true;
  }

  function chainPunch(f) {
    var a = f.action; if (!a || a.type !== 'punch' || a.step >= 2) return;
    f.punchBuf = 0;
    a.step++; a.time = 0; a.hasHit = false; a.spawned = false; a.id = ++f.actionSeq;
    var s = PUNCH_STEPS[a.step];
    f.vx = f.onGround ? f.facing * s.lunge : f.vx + f.facing * s.lunge * .22;
    media.play('punch');
  }

  function updateAction(f, inp, dt) {
    var a = f.action; if (!a) return;
    a.time += dt;
    if (a.type === 'punch') {
      if (inp.punch && !f.prev.punch && a.step < 2) {
        var cur = PUNCH_STEPS[a.step];
        var open = cur.startup + cur.active - .03;
        if (a.time >= open) { chainPunch(f); return; }
        // Pressed a little early: buffer it until the combo window opens.
        f.punchBuf = Math.max(f.punchBuf || 0, .20);
      }
      if ((f.punchBuf || 0) > 0) {
        f.punchBuf -= dt;
        var buffered = PUNCH_STEPS[a.step];
        if (a.step < 2 && a.time >= buffered.startup + buffered.active - .03) { chainPunch(f); return; }
      }
      var s = PUNCH_STEPS[a.step];
      if (a.time >= s.startup + s.active + s.recovery) { f.action = null; f.punchBuf = 0; }
    } else if (a.type === 'kick') {
      if (a.time >= KICK.startup + KICK.active + KICK.recovery) { f.action = null; }
    } else {
      if (!a.spawned && a.time >= SPECIAL.startup) { a.spawned = true; spawnProjectile(f); }
      if (a.time >= SPECIAL.startup + SPECIAL.active + SPECIAL.recovery) { f.action = null; }
    }
  }

  function applyPhysics(f, dt) {
    f.vz -= GRAVITY * dt; f.z += f.vz * dt; f.x += f.vx * dt;
    if (f.z <= 0) {
      if (!f.onGround) {
        var impact = Math.max(0, -f.vz);
        f.z = 0; f.vz = 0; f.onGround = true; f.airTime = 0; f.landTimer = .13;
        if (impact > 150) { audio.sfx('land'); spawnDust(f.x, f.facing, 5); }
      } else { f.z = 0; f.vz = 0; }
    } else { f.onGround = false; f.airTime += dt; }
    f.x = clamp(f.x, 26, WORLD - 26);
  }

  function updateFighter(f, inp, opp, dt) {
    f.anim += dt; f.flash = Math.max(0, f.flash - dt); f.landTimer = Math.max(0, f.landTimer - dt);
    f.blockstun = Math.max(0, f.blockstun - dt);
    if (f.comboTimer > 0) { f.comboTimer -= dt; if (f.comboTimer <= 0) f.comboHits = 0; }
    if (f.ko) { f.koClock += dt; f.vx *= Math.exp(-4.2 * dt); applyPhysics(f, dt); copyInput(f.prev, inp); return; }
    if (f.hitstun > 0) {
      f.hitstun = Math.max(0, f.hitstun - dt); f.guarding = false; f.vx *= Math.exp(-1.25 * dt);
      applyPhysics(f, dt); copyInput(f.prev, inp); return;
    }
    f.facing = signOr(opp.x - f.x, f.facing);
    if (f.action) {
      updateAction(f, inp, dt);
      f.vx *= Math.exp(-(f.onGround ? 8.5 : .35) * dt);
      applyPhysics(f, dt); copyInput(f.prev, inp); return;
    }
    var guarding = f.onGround && inp.down;
    f.guarding = guarding;
    if (guarding) {
      f.vx = approach(f.vx, 0, 2000 * dt);
    } else {
      var dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      var maxSpeed = f.onGround ? WALK_SPEED : AIR_SPEED;
      var accel = f.onGround ? 1500 : 520;
      if (dir !== 0) {
        f.vx = approach(f.vx, dir * maxSpeed, accel * dt); f.walkDir = dir;
        if (f.onGround) { f.walkPhase += dt * Math.abs(f.vx) * .135; f.walkCycle += dt * Math.abs(f.vx) * .11; }
      } else {
        f.vx *= Math.exp(-(f.onGround ? 11 : 1.2) * dt);
        if (f.onGround) { f.walkPhase = 0; f.walkCycle = 0; }
      }
      if (inp.up && !f.prev.up && f.onGround) {
        f.vz = JUMP_V; f.onGround = false; f.z = .01; f.airTime = 0; f.landTimer = 0;
        audio.sfx('jump'); spawnDust(f.x, f.facing, 4);
      } else if (inp.punch && !f.prev.punch) {
        startAction(f, 'punch');
      } else if (inp.kick && !f.prev.kick) {
        startAction(f, 'kick');
      } else if (inp.special && !f.prev.special) {
        if (!startAction(f, 'special')) {
          if (f.isHuman && game.state === 'playing' && game.time - game.lastNoEnergyToast > 1.5) {
            game.lastNoEnergyToast = game.time;
            showToast(f.onGround ? '能量还没满！先用挥拳或踢腿命中积攒能量。' : '杀招需要站在地面释放。', 1500);
          }
        }
      }
    }
    applyPhysics(f, dt); copyInput(f.prev, inp);
  }

  function spawnProjectile(f) {
    var p = { id: ++game.projSeq, owner: f.side, x: f.x + f.facing * 44, z: f.z + 42, vzBase: 42, dir: f.facing, speed: 245, vx: f.facing * 245, age: 0, life: 1.45, dead: false };
    game.projectiles.push(p); f.vx = -f.facing * 38;
    game.shake = Math.max(game.shake, 3); game.flash = Math.max(game.flash, .12);
    spawnSpecialBurst(f.x + f.facing * 44, FLOOR - p.z, f.facing);
  }

  function meleeEvent(att, def) {
    var a = att.action; if (!a || a.type === 'special' || a.hasHit) return null;
    var s = a.type === 'punch' ? PUNCH_STEPS[a.step] : KICK;
    if (a.time < s.startup || a.time >= s.startup + s.active) return null;
    var hb = s.hitbox, x1 = att.x + att.facing * hb.x, x2 = x1 + att.facing * hb.w;
    if (x2 < x1) { var tx = x1; x1 = x2; x2 = tx; }
    var z1 = att.z + hb.z1, z2 = att.z + hb.z2;
    var hx1 = def.x - def.hurtW, hx2 = def.x + def.hurtW, hz1 = def.z + 3, hz2 = def.z + def.hurtH;
    if (x2 >= hx1 && x1 <= hx2 && z2 >= hz1 && z1 <= hz2) {
      return { spec: s, contactX: clamp(def.x - att.facing * 12, x1, x2), contactZ: s.hitZ + att.z, dir: att.facing };
    }
    return null;
  }

  function applyHit(att, def, spec, opts) {
    if (!def || def.ko || !game.match || game.match.phase !== 'fight') return;
    opts = opts || {};
    var fromLeft = opts.kind === 'projectile' ? (opts.dir > 0) : (att.x < def.x);
    var dir = opts.dir != null ? opts.dir : signOr(def.x - att.x, att.facing || 1);
    var facingAttack = def.facing === (fromLeft ? -1 : 1);
    var blocked = def.guarding && def.onGround && def.hitstun <= 0 && facingAttack;
    var impactX = opts.contactX != null ? opts.contactX : def.x - dir * 14;
    var impactZ = opts.contactZ != null ? opts.contactZ : (spec.hitZ || 64);
    if (blocked) {
      var chip = Math.max(1, Math.round(spec.damage * .2));
      def.hpLag = Math.max(def.hpLag, def.hp);
      def.hp = Math.max(0, def.hp - chip);
      def.blockstun = Math.max(def.blockstun, Math.min(.27, spec.stun * .55));
      def.vx = dir * spec.kb * .34; def.vz = 0;
      def.energy = Math.min(100, def.energy + 4);
      att.energy = Math.min(100, att.energy + Math.max(1, Math.round((spec.energy || 0) * .45)));
      def.comboHits = 0; def.comboTimer = 0;
      game.hitstop = Math.max(game.hitstop, (spec.hitstop || .035) * .65);
      game.shake = Math.max(game.shake, 1.8); game.flash = Math.max(game.flash, .045);
      spawnBlockFx(impactX, FLOOR - impactZ, dir); addText('格挡!', def.x, FLOOR - def.z - (def.spriteKey === 'foe' ? 70 : 88), '#a6ecff', 10, .55);
      audio.sfx('block');
      if (def.ai) { def.ai.guardTimer = Math.max(def.ai.guardTimer, 0); }
      if (def.hp <= 0) { beginKO(def.side, att.side, { reason: 'chip' }); }
      return;
    }
    var dmg = spec.damage;
    def.hpLag = Math.max(def.hpLag, def.hp);
    def.hp = Math.max(0, def.hp - dmg);
    def.hitstun = Math.max(def.hitstun, spec.stun || .2);
    def.action = null; def.guarding = false; def.blockstun = 0; def.flash = .13;
    def.vx = dir * (spec.kb || 150);
    if (spec.lift) { def.vz = Math.max(def.vz, spec.lift); def.z = Math.max(def.z, .02); def.onGround = false; def.airTime = 0; }
    def.energy = Math.min(100, def.energy + Math.round(dmg * .35));
    att.energy = Math.min(100, att.energy + (spec.energy || 0));
    if (def.ai) { def.ai.guardTimer = 0; def.ai.chainWanted = false; def.ai.chainPressed = false; def.ai.jumpAttack = false; }
    game.hitstop = Math.max(game.hitstop, spec.hitstop || .045);
    game.shake = Math.max(game.shake, spec.shake || 3);
    game.flash = Math.max(game.flash, (spec.damage >= 20 ? .22 : .06));
    if (att.comboTimer > 0) att.comboHits += 1; else att.comboHits = 1;
    att.comboTimer = 1.15; att.maxCombo = Math.max(att.maxCombo, att.comboHits);
    att.totalDamage += dmg; att.roundDamage += dmg;
    spawnHitFx(impactX, FLOOR - impactZ, dir, spec);
    addText(String(dmg), def.x, FLOOR - def.z - (def.spriteKey === 'foe' ? 70 : 88), spec.damage >= 20 ? '#fff4b0' : '#ffe16b', spec.damage >= 20 ? 18 : (spec.damage >= 12 ? 15 : 12), .72);
    audio.sfx(spec.sound || (spec.damage >= 12 ? 'hitHeavy' : 'hitLight'));
    if (def.hp <= 0) { beginKO(def.side, att.side, { reason: 'ko' }); }
  }

  function resolveCombat() {
    var p = game.match, a = p.fighters[0], b = p.fighters[1], events = [];
    var e1 = meleeEvent(a, b); if (e1) { a.action.hasHit = true; events.push({ att: a, def: b, e: e1 }); }
    var e2 = meleeEvent(b, a); if (e2) { b.action.hasHit = true; events.push({ att: b, def: a, e: e2 }); }
    for (var i = 0; i < events.length; i++) {
      if (p.phase !== 'fight') break;
      var ev = events[i];
      applyHit(ev.att, ev.def, ev.e.spec, { kind: 'melee', dir: ev.e.dir, contactX: ev.e.contactX, contactZ: ev.e.contactZ });
    }
  }

  function updateProjectiles(dt) {
    var p = game.match; if (!p) return;
    for (var i = 0; i < game.projectiles.length; i++) {
      var pr = game.projectiles[i]; if (pr.dead) continue;
      pr.age += dt; pr.x += pr.vx * dt; pr.z = pr.vzBase + Math.sin(pr.age * 15) * 2;
      if (pr.age > pr.life || pr.x < -30 || pr.x > WORLD + 30) { pr.dead = true; spawnProjectileFizzle(pr); continue; }
      if (p.phase !== 'fight') continue;
      var def = p.fighters[1 - pr.owner]; if (def.ko) continue;
      var hx1 = def.x - def.hurtW, hx2 = def.x + def.hurtW, hz1 = def.z + 3, hz2 = def.z + def.hurtH;
      if (pr.x + 10 >= hx1 && pr.x - 10 <= hx2 && pr.z + 10 >= hz1 && pr.z - 10 <= hz2) {
        pr.dead = true;
        var att = p.fighters[pr.owner];
        spawnSpecialHit(pr.x, FLOOR - pr.z);
        applyHit(att, def, SPECIAL_BOLT, { kind: 'projectile', dir: pr.dir, contactX: pr.x, contactZ: pr.z });
      }
    }
    if (game.projectiles.length) game.projectiles = game.projectiles.filter(function (q) { return !q.dead; });
  }

  function beginKO(loserIdx, winnerIdx, opts) {
    var m = game.match; if (!m || m.phase !== 'fight') return;
    opts = opts || {};
    m.phase = 'ko'; m.phaseTime = 0; m.koLoser = loserIdx; m.koWinner = winnerIdx; m.koByTime = !!opts.timeUp;
    var l = m.fighters[loserIdx], w = winnerIdx >= 0 ? m.fighters[winnerIdx] : null;
    if (!opts.timeUp) {
      l.ko = true; l.koClock = 0; l.victory = false; l.action = null; l.hitstun = 0; l.blockstun = 0; l.guarding = false;
      var kdir = signOr(l.x - w.x, w.facing || 1);
      l.vx = kdir * 135; l.vz = Math.max(l.vz, 170); l.z = Math.max(l.z, .02); l.onGround = false; l.flash = .12;
      spawnKOBurst(l.x, FLOOR - l.z - 62, kdir);
    } else {
      if (l) { l.action = null; l.guarding = false; l.vx *= .35; l.victory = false; }
      if (w) { w.action = null; w.guarding = false; w.hitstun = 0; w.vx *= .3; }
      for (var i = 0; i < m.fighters.length; i++) { m.fighters[i].comboHits = 0; m.fighters[i].comboTimer = 0; }
    }
    if (w) { w.victory = true; w.action = null; w.hitstun = 0; w.guarding = false; w.comboHits = 0; w.comboTimer = 0; }
    game.hitstop = Math.max(game.hitstop, .095); game.shake = Math.max(game.shake, 7); game.flash = Math.max(game.flash, .48);
    audio.sfx('ko');
  }

  function timeUp() {
    var m = game.match; if (!m || m.phase !== 'fight') return;
    var a = m.fighters[0], b = m.fighters[1];
    game.projectiles = [];
    if (Math.abs(a.hp - b.hp) < .01) {
      m.phase = 'ko'; m.phaseTime = 0; m.koLoser = -1; m.koWinner = -1; m.koByTime = true; a.action = null; b.action = null; a.victory = false; b.victory = false;
      audio.sfx('ko'); game.shake = 3;
    } else {
      var w = a.hp > b.hp ? 0 : 1;
      beginKO(1 - w, w, { timeUp: true });
    }
  }

  function handleRoundOver() {
    var m = game.match; if (!m) return;
    if (m.koWinner >= 0) {
      m.wins[m.koWinner] += 1; m.history.push(m.koWinner);
      if (m.wins[m.koWinner] >= m.winsNeeded) { finishMatch(m.koWinner); return; }
    }
    startRound(m.round + 1, false);
  }

  function matchScore(p1, m) {
    return Math.max(0, Math.round(p1.totalDamage * 10 + p1.maxCombo * 150 + Math.max(0, 180 - m.totalTime) * 3));
  }

  function finishMatch(winnerIdx) {
    var m = game.match; if (!m || m.phase === 'over') return;
    m.phase = 'over'; clearKeys();
    var p1 = m.fighters[0];
    m.score = matchScore(p1, m);
    var kind = winnerIdx === 0 ? 'victory' : 'defeat';
    if (game.run) {
      game.run.totalTime += m.totalTime; game.run.totalDamage += p1.totalDamage;
      game.run.maxCombo = Math.max(game.run.maxCombo, p1.maxCombo); game.run.score += m.score;
    }
    game.lastResult = { kind: kind, winnerIdx: winnerIdx };
    game.state = 'result'; el.pause.hidden = true; el.help.hidden = true; el.title.hidden = true; el.result.hidden = false;
    audio.setTrack(null); media.setBgm(false);
    if (kind === 'victory') media.playVictory(); else audio.sfx('lose');
    buildResultUi(kind, winnerIdx);
    updateModeUi();
    var primary = el.resultActions.querySelector('[data-result-action]'); if (primary) primary.focus({ preventScroll: true });
  }

  function statCard(label, value) { return '<div class="stat"><span>' + label + '</span><b>' + value + '</b></div>'; }
  function resultButton(action, label, sub, primary) {
    return '<button type="button" class="btn ' + (primary ? 'btn-yellow' : 'btn-dark') + '" data-result-action="' + action + '"><span class="btn-copy"><b>' + label + '</b><small>' + sub + '</small></span></button>';
  }

  function buildResultUi(kind, winnerIdx) {
    var m = game.match, p1 = m.fighters[0];
    var eyebrow, title, sub, stats, actions, cls;
    if (kind === 'victory') {
      cls = 'is-champion is-win'; eyebrow = 'VICTORY / 一关三局'; title = '奶蛙赢了！';
      sub = '三局两胜，奶鼠被你的拳脚和光子球送回了观众席。<br>这一关，晨光擂台属于奶蛙！';
      stats = statCard('本场用时', fmtTime(m.totalTime)) + statCard('最高连击', p1.maxCombo + ' HIT') + statCard('总得分', String(m.score));
      actions = resultButton('retry', '再打一场', 'ENTER', true) + resultButton('title', '返回标题', 'BACK TO TITLE', false);
    } else {
      cls = 'is-lose'; eyebrow = 'DEFEATED / 就差一点'; title = '奶鼠守住了擂台…';
      sub = '「奶鼠」拿下了晨光擂台。<br>看准它的起手再反击，下一场一定赢回来！';
      stats = statCard('本场用时', fmtTime(m.totalTime)) + statCard('最高连击', p1.maxCombo + ' HIT') + statCard('造成伤害', String(p1.totalDamage));
      actions = resultButton('retry', '重新挑战', 'ENTER', true) + resultButton('title', '返回标题', 'BACK TO TITLE', false);
    }
    el.resultCard.className = 'modal-card result-card ' + cls;
    el.resultEyebrow.textContent = eyebrow; el.resultTitle.textContent = title; el.resultSub.innerHTML = sub; el.resultStats.innerHTML = stats; el.resultActions.innerHTML = actions;
    var img = el.resultMascot.querySelector('img'); if (img) img.src = kind === 'defeat' ? 'assets/foe-portrait.png' : 'assets/hero-portrait.png';
  }

  function handleResultAction(action) {
    primeAudio(); audio.sfx('select');
    if (action === 'retry' || action === 'next' || action === 'rematch' || action === 'newrun') { startStage(0); }
    else if (action === 'title') { goTitle(); }
  }

  /* ------------------------------------------------------------------ *
   *  Keyboard / touch / UI events
   * ------------------------------------------------------------------ */
  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.repeat) { if (GAME_CODES[e.code] || e.code === 'Space') e.preventDefault(); return; }
    primeAudio();
    if (e.code === 'KeyM') { toggleSound(); e.preventDefault(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (game.helpOpen) { closeHelp(); return; }
      if (game.state === 'playing') { pauseGame(); return; }
      if (game.state === 'paused') { resumeGame(); return; }
      if (game.state === 'result') { goTitle(); return; }
      return;
    }
    if (game.helpOpen) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); closeHelp(); } return; }
    if (game.state === 'title') {
      if (e.code === 'Digit1' || e.code === 'Digit2') { e.preventDefault(); setDifficulty(e.code === 'Digit1' ? 'normal' : 'hard'); return; }
      if (e.code === 'Enter') {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        e.preventDefault(); startSingleRun();
      }
      return;
    }
    if (game.state !== 'playing') { return; }
    if (e.code === 'Space') e.preventDefault();
    if (GAME_CODES[e.code]) { keys[e.code] = true; e.preventDefault(); }
  }
  function onKeyUp(e) { if (GAME_CODES[e.code]) { keys[e.code] = false; e.preventDefault(); } }

  function bindTouchDeck() {
    var touchBtns = el.touchDeck.querySelectorAll('[data-touch]');
    for (var i = 0; i < touchBtns.length; i++) {
      (function (btn) {
        var code = btn.getAttribute('data-touch');
        function down(ev) {
          ev.preventDefault(); primeAudio(); keys[code] = true; btn.classList.add('is-held');
          var action = P1_CODES[code];
          if (action === 'punch' || action === 'kick' || action === 'special' || action === 'up') touchQueue[action] = true;
          try { btn.setPointerCapture(ev.pointerId); } catch (err) {}
        }
        function up(ev) { ev.preventDefault(); keys[code] = false; btn.classList.remove('is-held'); }
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
        btn.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      })(touchBtns[i]);
    }
    var pauseBtn = el.touchDeck.querySelector('[data-touch-action="pause"]');
    if (pauseBtn) pauseBtn.addEventListener('click', function (ev) { ev.preventDefault(); if (game.state === 'playing') pauseGame(); });
    var touchSound = el.touchDeck.querySelector('#touchSound');
    if (touchSound) touchSound.addEventListener('click', function (ev) { ev.preventDefault(); toggleSound(); });

    // Left thumb: a translucent floating joystick. Tilt left/right to walk, up to jump, down to guard.
    var joyZone = el.touchDeck.querySelector('.joystick-zone'), joyKnob = el.touchDeck.querySelector('.joystick-knob');
    if (joyZone && joyKnob) {
      var joyId = null, joyRect = null;
      function joyReset() {
        if (joyId !== null) { try { joyZone.releasePointerCapture(joyId); } catch (err) {} }
        joyId = null; joyRect = null; joyZone.classList.remove('is-active');
        joyKnob.style.setProperty('--jx', '0px'); joyKnob.style.setProperty('--jy', '0px');
        keys.KeyA = false; keys.KeyD = false; keys.Space = false; keys.KeyS = false;
      }
      function joySet(ev) {
        if (joyId === null || ev.pointerId !== joyId) return;
        if (ev.cancelable) ev.preventDefault();
        if (!joyRect) joyRect = joyZone.getBoundingClientRect();
        var cx = joyRect.left + joyRect.width / 2, cy = joyRect.top + joyRect.height / 2;
        var dx = ev.clientX - cx, dy = ev.clientY - cy, max = joyRect.width * .30, len = Math.sqrt(dx * dx + dy * dy);
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        joyKnob.style.setProperty('--jx', dx.toFixed(1) + 'px'); joyKnob.style.setProperty('--jy', dy.toFixed(1) + 'px');
        var nx = dx / max, ny = dy / max, dead = .26;
        keys.KeyA = nx < -dead; keys.KeyD = nx > dead; keys.Space = ny < -dead; keys.KeyS = ny > dead;
      }
      joyZone.addEventListener('pointerdown', function (ev) {
        ev.preventDefault(); primeAudio(); joyId = ev.pointerId; joyRect = joyZone.getBoundingClientRect();
        joyZone.classList.add('is-active'); try { joyZone.setPointerCapture(ev.pointerId); } catch (err) {}
        joySet(ev);
      });
      joyZone.addEventListener('pointermove', joySet);
      joyZone.addEventListener('pointerup', function (ev) { if (ev.pointerId === joyId) joyReset(); });
      joyZone.addEventListener('pointercancel', function (ev) { if (ev.pointerId === joyId) joyReset(); });
      joyZone.addEventListener('lostpointercapture', function (ev) { if (ev.pointerId === joyId) joyReset(); });
      joyZone.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      resetJoystick = joyReset;
    }
  }

  // On phones, tapping 开始战斗 also asks for fullscreen and a landscape orientation lock.
  // Browsers that refuse (iOS Safari etc.) are caught silently; the CSS rotate gate then asks the player to turn the phone.
  function isCoarseTouch() { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }
  function enterLandscapeOnMobile() {
    if (!isCoarseTouch()) return;
    var cab = id('cabinet');
    function lockLandscape() {
      try {
        if (window.screen && screen.orientation && screen.orientation.lock) {
          var pr = screen.orientation.lock('landscape');
          if (pr && pr.catch) pr.catch(function () {});
        }
      } catch (err) {}
    }
    try {
      if (!document.fullscreenElement) {
        if (cab.requestFullscreen) {
          var r = cab.requestFullscreen();
          if (r && r.then) r.then(lockLandscape, lockLandscape); else lockLandscape();
        } else if (cab.webkitRequestFullscreen) { cab.webkitRequestFullscreen(); lockLandscape(); }
        else lockLandscape();
      } else lockLandscape();
    } catch (err) { lockLandscape(); }
  }

  var lastFrame = 0, accumulator = 0;
  /* ------------------------------------------------------------------ *
   *  Drawing primitives, HUD, banners and effects
   * ------------------------------------------------------------------ */
  var FONT_UI = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  var FONT_DISPLAY = '"Arial Black", "Impact", "Microsoft YaHei", sans-serif';

  function rect(g, c, x, y, w, h) { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function px(g, c, x, y) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
  function disc(g, cx, cy, r, c) {
    if (r < 1) { px(g, c, cx, cy); return; }
    g.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    for (var dy = -r; dy <= r; dy++) { var half = Math.floor(Math.sqrt(r * r - dy * dy)); if (half > 0) g.fillRect(cx - half, cy + dy, half * 2 + 1, 1); }
  }
  function drawText(g, str, x, y, size, color, opts) {
    opts = opts || {};
    g.save();
    g.font = (opts.weight || 900) + ' ' + size + 'px ' + (opts.font || FONT_UI);
    g.textAlign = opts.align || 'center'; g.textBaseline = opts.baseline || 'middle';
    if (opts.alpha != null) g.globalAlpha = opts.alpha;
    var tx = Math.round(x), ty = Math.round(y);
    if (opts.outline) { g.lineJoin = 'round'; g.strokeStyle = opts.outline; g.lineWidth = opts.stroke || Math.max(2, Math.round(size / 5)); g.strokeText(str, tx, ty); }
    if (opts.shadow) { g.fillStyle = opts.shadowColor || '#070a14'; g.fillText(str, tx + opts.shadow, ty + opts.shadow); }
    g.fillStyle = color; g.fillText(str, tx, ty);
    g.restore();
  }
  function drawShadow(g, cx, cy, rx, ry, alpha) {
    g.save(); g.globalAlpha = alpha; g.fillStyle = '#090713'; cx = Math.round(cx); cy = Math.round(cy);
    for (var dy = -ry; dy <= ry; dy++) {
      var t = 1 - (dy * dy) / ((ry + .25) * (ry + .25)); var hw = Math.round(rx * Math.sqrt(Math.max(0, t)));
      if (hw > 0) g.fillRect(cx - hw, cy + dy, hw * 2, 1);
    }
    g.restore();
  }
  function drawStar4(g, x, y, s, color, alpha) {
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.fillStyle = color; x = Math.round(x); y = Math.round(y);
    g.fillRect(x - Math.round(s), y - 2, Math.round(s) * 2 + 1, 4); g.fillRect(x - 2, y - Math.round(s), 4, Math.round(s) * 2 + 1);
    var q = Math.max(2, Math.round(s * .42));
    g.fillRect(x - q - 1, y - q - 1, 4, 4); g.fillRect(x + q - 2, y - q - 1, 4, 4); g.fillRect(x - q - 1, y + q - 2, 4, 4); g.fillRect(x + q - 2, y + q - 2, 4, 4);
    g.fillStyle = '#fffbe6'; g.fillRect(x - 2, y - 2, 5, 5);
    g.restore();
  }

  function hpColor(pct) { return pct > .52 ? '#8ad962' : (pct > .25 ? '#ffd23f' : '#ff5b4f'); }

  function drawHealthBar(g, x, y, w, h, pct, lag, color, flip) {
    rect(g, '#060a14', x - 1, y - 1, w + 2, h + 2);
    rect(g, '#fff0c5', x - 1, y - 1, w + 2, 1); rect(g, '#fff0c5', x - 1, y + h, w + 2, 1);
    rect(g, '#fff0c5', x - 1, y, 1, h); rect(g, '#fff0c5', x + w, y, 1, h);
    rect(g, '#10182b', x, y, w, h);
    var ix = x + 2, iy = y + 2, iw = w - 4, ih = h - 4;
    var hpW = Math.round(iw * clamp(pct, 0, 1)), lagW = Math.round(iw * clamp(lag, 0, 1));
    if (lagW > hpW) rect(g, '#fff2cd', flip ? ix + iw - lagW : ix + hpW, iy, lagW - hpW, ih);
    rect(g, color, flip ? ix + iw - hpW : ix, iy, hpW, ih);
    if (hpW > 0) {
      var hx = flip ? ix + iw - hpW : ix;
      rect(g, 'rgba(255,255,255,.28)', hx, iy, hpW, 1);
      rect(g, 'rgba(0,0,0,.20)', hx, iy + ih - 2, hpW, 2);
    }
    for (var s = 1; s < 4; s++) rect(g, 'rgba(5,9,18,.55)', ix + Math.round(iw * s / 4), iy, 1, ih);
  }

  function drawEnergyBar(g, x, y, w, h, pct, flip) {
    rect(g, '#060a14', x - 1, y - 1, w + 2, h + 2); rect(g, '#30405f', x - 1, y - 1, w + 2, 1); rect(g, '#30405f', x - 1, y + h, w + 2, 1);
    rect(g, '#0b1324', x, y, w, h);
    var ix = x + 1, iy = y + 1, iw = w - 2, ih = h - 2;
    var fw = Math.round(iw * clamp(pct, 0, 1));
    if (fw > 0) {
      var fx = flip ? ix + iw - fw : ix;
      rect(g, pct >= 1 ? '#ffe35a' : '#f2b937', fx, iy, fw, ih);
      rect(g, pct >= 1 ? '#fff8b5' : '#ffe89a', fx, iy, fw, 1);
    }
    for (var s = 1; s < 4; s++) rect(g, 'rgba(4,8,18,.7)', ix + Math.round(iw * s / 4), iy, 1, ih);
  }

  function drawPip(g, cx, cy, on, col) {
    rect(g, '#060a14', cx - 4, cy - 3, 9, 7);
    rect(g, on ? col : '#3b4966', cx - 3, cy - 2, 7, 5);
    rect(g, on ? '#fff5bd' : '#25324c', cx - 2, cy - 2, 5, 2);
    if (on) px(g, '#ffffff', cx - 1, cy - 2);
  }

  function drawHUD(g) {
    var m = game.match; if (!m) return;
    var p1 = m.fighters[0], p2 = m.fighters[1];
    // faint stepped vignette behind the HUD for legibility
    rect(g, 'rgba(5,9,18,.46)', 0, 0, W, 12); rect(g, 'rgba(5,9,18,.28)', 0, 12, W, 13); rect(g, 'rgba(5,9,18,.14)', 0, 25, W, 10);
    var bw = 170, by = 21, bh = 11, gy = 36, ew = 112, eh = 5;
    var lx = 14, rx = W - 14 - bw;
    // P1
    rect(g, '#ffd43b', lx, 6, 18, 12); rect(g, '#fff2a0', lx, 6, 18, 2); drawText(g, '1P', lx + 9, 13, 8, '#1b1620', { font: FONT_DISPLAY });
    drawText(g, p1.name, lx + 23, 13, 11, '#fff3d4', { align: 'left', shadow: 1, shadowColor: '#11121b' });
    drawHealthBar(g, lx, by, bw, bh, p1.hp / p1.maxHp, p1.hpLag / p1.maxHp, hpColor(p1.hp / p1.maxHp), false);
    drawEnergyBar(g, lx, gy, ew, eh, p1.energy / 100, false);
    for (var i = 0; i < m.winsNeeded; i++) drawPip(g, lx + ew + 14 + i * 11, gy + 3, m.wins[0] > i, '#ffd43b');
    // P2
    var p2col = '#ff8b9c';
    rect(g, p2col, W - lx - 18, 6, 18, 12); rect(g, '#ffe7c2', W - lx - 18, 6, 18, 2); drawText(g, '2P', W - lx - 9, 13, 8, '#241322', { font: FONT_DISPLAY });
    drawText(g, p2.name, W - lx - 23, 13, 11, '#fff3d4', { align: 'right', shadow: 1, shadowColor: '#11121b' });
    drawHealthBar(g, rx, by, bw, bh, p2.hp / p2.maxHp, p2.hpLag / p2.maxHp, hpColor(p2.hp / p2.maxHp), true);
    drawEnergyBar(g, W - lx - ew, gy, ew, eh, p2.energy / 100, true);
    for (var j = 0; j < m.winsNeeded; j++) drawPip(g, W - lx - ew - 14 - j * 11, gy + 3, m.wins[1] > j, p2col);
    // center clock
    var tsec = Math.max(0, Math.ceil(m.roundTime)), urgent = tsec <= 10 && m.phase === 'fight';
    rect(g, '#060a14', 218, 3, 44, 35); rect(g, '#fff0c5', 218, 3, 44, 1); rect(g, '#fff0c5', 218, 37, 44, 1); rect(g, '#fff0c5', 218, 4, 1, 33); rect(g, '#fff0c5', 261, 4, 1, 33);
    rect(g, urgent ? '#381a20' : '#10192c', 219, 4, 42, 33); rect(g, urgent ? '#ffb061' : '#3a4a69', 220, 5, 40, 1);
    var tc = urgent ? ((Math.floor(game.time * 6) % 2 === 0) ? '#ff8b64' : '#ffe57b') : '#fff3d0';
    drawText(g, (tsec < 10 ? '0' : '') + tsec, 240, 16, 19, tc, { font: FONT_DISPLAY, shadow: 1, shadowColor: '#050a14' });
    drawText(g, 'ROUND ' + m.round, 240, 30, 6.5, urgent ? '#ffc29c' : '#99a9c7', { font: FONT_DISPLAY });
    // stage caption
    drawText(g, m.label + '  ·  ' + m.place + '  ·  ' + (m.difficultyLabel || '普通'), 240, 47, 8, '#f7e6ba', { outline: '#0a0e1b', stroke: 2 });

    // combo callouts
    drawCombo(g, p1, 16, 67, '#ffe05e', false);
    drawCombo(g, p2, W - 16, 67, '#ff9fbf', true);

    // special-ready blink
    var blink = (Math.floor(game.time * 5) % 2 === 0);
    if (p1.energy >= 100) drawText(g, blink ? 'L · 必杀就绪!' : 'L · 必杀就绪!', 15, 57, 8, blink ? '#ffe676' : '#ffb84d', { align: 'left', outline: '#0a0e1b', stroke: 2 });
  }

  function drawCombo(g, f, x, y, col, alignRight) {
    if (f.comboHits < 2 || f.comboTimer <= 0) return;
    var pulse = 1 + Math.max(0, Math.min(.22, (f.comboTimer - .96) * 2));
    var n = String(f.comboHits), size = Math.round((20 + Math.min(8, f.comboHits * 1.1)) * pulse);
    g.save();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // Measure each piece separately. For P2 the whole callout is right-aligned, but the glyphs are never mirrored.
    g.font = '900 ' + size + 'px ' + FONT_DISPLAY; var numW = g.measureText(n).width;
    g.font = '900 11px ' + FONT_DISPLAY; var hitW = g.measureText('HIT!').width;
    g.font = '800 8px ' + FONT_UI; var cnW = g.measureText('连击').width;
    var startX = alignRight ? -(numW + 4 + hitW + 4 + cnW) : 0;
    g.translate(Math.round(x) + startX, Math.round(y));
    g.font = '900 ' + size + 'px ' + FONT_DISPLAY; g.lineWidth = 4; g.strokeStyle = '#090d19'; g.strokeText(n, 0, 0); g.fillStyle = col; g.fillText(n, 0, 0);
    var hx = numW + 4;
    g.font = '900 11px ' + FONT_DISPLAY; g.lineWidth = 3; g.strokeText('HIT!', hx, 3); g.fillStyle = '#fff2c7'; g.fillText('HIT!', hx, 3);
    var cx = hx + hitW + 4;
    g.font = '800 8px ' + FONT_UI; g.lineWidth = 2; g.strokeText('连击', cx, 4); g.fillStyle = '#ffd36d'; g.fillText('连击', cx, 4);
    g.restore();
  }

  function drawBanners(g) {
    var m = game.match; if (!m) return;
    var p = m.phaseTime, a = 1;
    if (m.phase === 'intro') {
      var yy = 96, hh = 64;
      rect(g, 'rgba(5,9,18,.83)', 0, yy, W, hh); rect(g, '#ffd43b', 0, yy, W, 2); rect(g, '#ffd43b', 0, yy + hh - 2, W, 2);
      rect(g, 'rgba(255,212,59,.15)', 0, yy + 2, W, 2); rect(g, 'rgba(255,212,59,.15)', 0, yy + hh - 4, W, 2);
      drawText(g, m.label + '  /  ' + m.place, 240, yy + 13, 9, '#ffbd6b', { font: FONT_UI });
      drawText(g, 'ROUND ' + m.round, 240, yy + 36, 34, '#fff2cb', { font: FONT_DISPLAY, outline: '#0a0e1b', stroke: 5, shadow: 2, shadowColor: '#a8422c' });
      var sub = '对手：' + m.opponentName + '  ·  ' + m.opponentTagline + '  ·  ' + (m.difficultyLabel || '普通') + '难度  ·  三局两胜';
      drawText(g, sub, 240, yy + 54, 9, '#ffdba2', {});
    } else if (m.phase === 'ready') {
      var sc = 1 + Math.sin(clamp(p / READY_TIME, 0, 1) * Math.PI) * .08;
      drawText(g, '准备!', 240, 133, 36 * sc, '#fff2cc', { font: FONT_UI, outline: '#0a0e1b', stroke: 6, shadow: 2, shadowColor: '#a8422c' });
      drawText(g, '第 ' + m.round + ' 回合  ·  三局两胜', 240, 157, 9, '#d3dcf0', { outline: '#0a0e1b', stroke: 2 });
    } else if (m.phase === 'fight') {
      if (p < FIGHT_BANNER) {
        var k = p < .16 ? 1 + (1 - easeOutCubic(p / .16)) * .55 : 1;
        a = p > .58 ? clamp(1 - (p - .58) / (FIGHT_BANNER - .58), 0, 1) : 1;
        drawText(g, '开打!', 240, 129, 48 * k, '#ffe15d', { font: FONT_UI, outline: '#551e26', stroke: 7, shadow: 3, shadowColor: '#130b17', alpha: a });
      }
    } else if (m.phase === 'ko') {
      var bandA = clamp(1 - (p - .72) / .3, 0, 1);
      if (bandA > 0) rect(g, 'rgba(5,9,18,' + (.46 * bandA).toFixed(3) + ')', 0, 91, W, 75);
      var fade = clamp((KO_TIME - p) / .28 + .15, 0, 1);
      if (m.koByTime) {
        var bigTime = m.koWinner < 0 ? '平 局' : 'TIME UP';
        var k2 = p < .18 ? 1 + (1 - easeOutCubic(p / .18)) * .35 : 1;
        drawText(g, bigTime, 240, 123, 39 * k2, '#ffe15d', { font: m.koWinner < 0 ? FONT_UI : FONT_DISPLAY, outline: '#541d25', stroke: 6, shadow: 3, shadowColor: '#120a16', alpha: fade });
        var ts = m.koWinner < 0 ? '不分胜负 · 加赛一回合' : m.fighters[m.koWinner].name + '  判定获胜！';
        if (p > .25) drawText(g, ts, 240, 153, 12, '#fff3d5', { outline: '#0a0e1b', stroke: 3, alpha: fade });
      } else {
        var kk = p < .2 ? 1 + (1 - easeOutCubic(p / .2)) * .65 : 1;
        drawText(g, 'K.O.', 240, 121, 54 * kk, '#ffdf58', { font: FONT_DISPLAY, outline: '#591d26', stroke: 8, shadow: 3, shadowColor: '#120a16', alpha: fade });
        if (p > .28 && m.koWinner >= 0) drawText(g, m.fighters[m.koWinner].name + '  拿下本回合！', 240, 153, 12, '#fff3d5', { outline: '#0a0e1b', stroke: 3, alpha: fade });
      }
    }
  }

  /* ---------- particle & effect system ---------- */
  function addParticle(p) { if (game.particles.length < 420) game.particles.push(p); }
  function addText(text, x, y, color, size, life) { addParticle({ type: 'text', text: text, x: x, y: y, vx: (Math.random() - .5) * 18, vy: -38, g: 55, life: life, maxLife: life, color: color, size: size }); }
  function addSquare(x, y, vx, vy, g, life, size, color) { addParticle({ type: 'sq', x: x, y: y, vx: vx, vy: vy, g: g, life: life, maxLife: life, size: size, color: color }); }
  function addStar(x, y, size, color, life, grow) { addParticle({ type: 'star', x: x, y: y, vx: 0, vy: 0, g: 0, life: life, maxLife: life, size: size, color: color, grow: grow || 0 }); }
  function addRing(x, y, r0, r1, color, life, thick) { addParticle({ type: 'ring', x: x, y: y, vx: 0, vy: 0, g: 0, life: life, maxLife: life, r: r0, r1: r1, color: color, thick: thick || 2 }); }
  function addSlash(x, y, dir, size, color, life) { addParticle({ type: 'slash', x: x, y: y, vx: dir * 24, vy: 0, g: 0, life: life, maxLife: life, dir: dir, size: size, color: color }); }

  function spawnDust(x, facing, count) {
    for (var i = 0; i < count; i++) {
      addSquare(x + (Math.random() - .5) * 26, FLOOR + 1, -facing * (8 + Math.random() * 26) + (Math.random() - .5) * 22, -8 - Math.random() * 24, 45, .25 + Math.random() * .2, 2 + Math.floor(Math.random() * 3), i % 3 === 0 ? '#fff0c2' : '#d8bb92');
    }
  }

  function spawnHitFx(x, y, dir, spec) {
    var heavy = !!spec.heavy, special = !!spec.isSpecial;
    var warm = ['#fff4b5', '#ffe15e', '#ffb646', '#ff8f49', '#ffffff'];
    addStar(x, y, heavy ? 24 : 15, '#fff6bf', heavy ? .25 : .18, special ? 46 : 30);
    addRing(x, y, heavy ? 7 : 4, heavy ? (special ? 42 : 31) : 21, special ? '#ffe069' : '#ffe7a0', .22, heavy ? 3 : 2);
    addSlash(x - dir * 8, y, dir, heavy ? 34 : 21, heavy ? '#fff5c8' : '#ffe079', .16);
    var n = special ? 24 : (heavy ? 15 : 9);
    for (var i = 0; i < n; i++) {
      var ang = (dir > 0 ? 0 : Math.PI) + (Math.random() - .5) * 2.8;
      var sp = (special ? 110 : (heavy ? 80 : 45)) + Math.random() * (special ? 190 : (heavy ? 150 : 95));
      addSquare(x + (Math.random() - .5) * 9, y + (Math.random() - .5) * 9, Math.cos(ang) * sp + dir * 24, Math.sin(ang) * sp - 30, 420, .22 + Math.random() * .3, 2 + Math.floor(Math.random() * (heavy ? 5 : 3)), warm[Math.floor(Math.random() * warm.length)]);
    }
    if (special) { for (var j = 0; j < 7; j++) addStar(x + (Math.random() - .5) * 58, y + (Math.random() - .5) * 44, 6 + Math.random() * 8, '#fff3b1', .28 + Math.random() * .2, 14); }
  }
  function spawnBlockFx(x, y, dir) {
    var cool = ['#b8f7ff', '#6fe1f3', '#ffffff', '#8ccfff'];
    addRing(x, y, 6, 26, '#8deeff', .2, 2); addStar(x, y, 12, '#d7fbff', .16, 10);
    for (var i = 0; i < 9; i++) { var ang = (dir > 0 ? 0 : Math.PI) + (Math.random() - .5) * 2.3; var sp = 45 + Math.random() * 100; addSquare(x, y, Math.cos(ang) * sp - dir * 20, Math.sin(ang) * sp - 35, 300, .2 + Math.random() * .22, 2 + Math.floor(Math.random() * 3), cool[i % cool.length]); }
  }
  function spawnSpecialBurst(x, y, dir) {
    addRing(x, y, 6, 34, '#ffe368', .28, 3); addStar(x, y, 24, '#fff4b4', .24, 30); addSlash(x, y, dir, 32, '#ffd35a', .18);
    for (var i = 0; i < 12; i++) { var ang = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 100; addSquare(x, y, Math.cos(ang) * sp - dir * 30, Math.sin(ang) * sp, 80, .25 + Math.random() * .22, 2 + Math.floor(Math.random() * 4), i % 2 ? '#fff0a6' : '#ffae49'); }
    for (var j = 0; j < 6; j++) addStar(x - dir * (8 + Math.random() * 22), y + (Math.random() - .5) * 26, 5 + Math.random() * 6, '#fff5c2', .22 + Math.random() * .16, 12);
  }
  function spawnSpecialHit(x, y) {
    addRing(x, y, 9, 48, '#ffe366', .3, 3); addRing(x, y, 4, 26, '#fff6c3', .2, 2); addStar(x, y, 30, '#fff7c6', .28, 48);
    for (var i = 0; i < 22; i++) { var ang = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 230; addSquare(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp - 30, 380, .25 + Math.random() * .35, 2 + Math.floor(Math.random() * 5), i % 3 === 0 ? '#fffbe2' : (i % 3 === 1 ? '#ffd04f' : '#ff9345')); }
  }
  function spawnProjectileFizzle(pr) {
    var y = FLOOR - pr.z, x = pr.x;
    for (var i = 0; i < 9; i++) { var ang = Math.random() * Math.PI * 2, sp = 18 + Math.random() * 60; addSquare(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, 80, .25 + Math.random() * .2, 2 + Math.floor(Math.random() * 3), i % 2 ? '#ffe47e' : '#ff9e48'); }
    addRing(x, y, 4, 16, '#ffd363', .18, 2);
  }
  function spawnKOBurst(x, y, dir) {
    addStar(x, y, 38, '#fff7c0', .42, 70); addRing(x, y, 12, 74, '#ffe064', .36, 4); addRing(x, y, 6, 48, '#fff7c3', .26, 2);
    for (var i = 0; i < 28; i++) { var ang = Math.random() * Math.PI * 2, sp = 70 + Math.random() * 235; addSquare(x, y, Math.cos(ang) * sp + dir * 30, Math.sin(ang) * sp - 50, 300, .4 + Math.random() * .45, 2 + Math.floor(Math.random() * 5), i % 3 === 0 ? '#fffbe2' : (i % 3 === 1 ? '#ffd04f' : '#ff8d49')); }
    for (var j = 0; j < 8; j++) addStar(x + (Math.random() - .5) * 120, y + (Math.random() - .5) * 84, 7 + Math.random() * 9, '#fff2a8', .45 + Math.random() * .25, 18);
  }

  function updateParticles(dt) {
    var out = [];
    for (var i = 0; i < game.particles.length; i++) {
      var p = game.particles[i]; p.life -= dt; if (p.life <= 0) continue;
      p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.vy = (p.vy || 0) + (p.g || 0) * dt;
      if (p.type === 'star') p.size = Math.max(1, p.size + (p.grow || 0) * dt);
      if (p.type === 'ring') p.r = lerp(p.r, p.r1, 1 - Math.exp(-11 * dt));
      out.push(p);
    }
    game.particles = out;
  }

  function drawParticles(g, camX) {
    for (var i = 0; i < game.particles.length; i++) {
      var p = game.particles[i], k = clamp(p.life / p.maxLife, 0, 1), x = Math.round(p.x - camX), y = Math.round(p.y);
      if (p.type === 'sq') {
        g.save(); g.globalAlpha = clamp(k * 1.8, 0, 1); rect(g, p.color, x - p.size / 2, y - p.size / 2, p.size, Math.max(1, Math.round(p.size * .8))); g.restore();
      } else if (p.type === 'star') {
        drawStar4(g, x, y, p.size, p.color, clamp(k * 1.7, 0, 1));
      } else if (p.type === 'ring') {
        g.save(); g.globalAlpha = clamp(k * 1.6, 0, 1); g.fillStyle = p.color; var r = Math.max(2, Math.round(p.r));
        for (var j = 0; j < 24; j++) { var an = j * Math.PI / 12; g.fillRect(Math.round(x + Math.cos(an) * r) - 1, Math.round(y + Math.sin(an) * r) - 1, p.thick + 1, p.thick + 1); }
        g.restore();
      } else if (p.type === 'slash') {
        g.save(); g.globalAlpha = clamp(k * 1.5, 0, 1); g.fillStyle = p.color; var r2 = p.size;
        for (var b = 0; b < 8; b++) { var a2 = -1.0 + b * .285; var rx = x + p.dir * (r2 * .25 + Math.cos(a2) * r2 * .88); var ry = y + Math.sin(a2) * r2 * .9; g.fillRect(Math.round(rx) - 2, Math.round(ry) - 2, 5, 5); if (b % 2 === 0) { g.fillStyle = '#fffbe6'; g.fillRect(Math.round(rx), Math.round(ry), 2, 2); g.fillStyle = p.color; } }
        g.restore();
      } else if (p.type === 'text') {
        var pop = p.life > p.maxLife - .08 ? 1.28 : 1;
        drawText(g, p.text, x, y, Math.round(p.size * pop), p.color, { font: FONT_DISPLAY, outline: '#0b0e1a', stroke: Math.max(2, Math.round(p.size / 6)), alpha: clamp(k * 2.2, 0, 1) });
      }
    }
  }

  function drawProjectile(g, pr, camX) {
    var x = Math.round(pr.x - camX), y = Math.round(FLOOR - pr.z);
    drawShadow(g, x, FLOOR + 2, 11, 3, .16);
    for (var i = 3; i >= 1; i--) { disc(g, x - pr.dir * i * 11, y + Math.round(Math.sin((pr.age - i * .045) * 15) * 2), 12 - i * 2, i === 1 ? 'rgba(255,161,57,.34)' : 'rgba(255,161,57,.2)'); }
    disc(g, x, y, 17, 'rgba(255,160,53,.2)'); disc(g, x, y, 14, '#ff9638'); disc(g, x, y, 11, '#ffd04c'); disc(g, x - 1, y - 1, 7, '#fff2a6'); disc(g, x - 3, y - 3, 3, '#ffffff');
    var a = pr.age * 17; for (var j = 0; j < 3; j++) { px(g, '#fff6c0', x + Math.cos(a + j * 2.1) * 17, y + Math.sin(a + j * 2.1) * 11); px(g, '#ffb74e', x + Math.cos(a + j * 2.1 + .6) * 15, y + Math.sin(a + j * 2.1 + .6) * 12); }
  }
  function drawProjectiles(g, camX) { for (var i = 0; i < game.projectiles.length; i++) drawProjectile(g, game.projectiles[i], camX); }

  /* ------------------------------------------------------------------ *
   *  Fighters: facial-preserving pixel sprites, row-shear poses, limbs & FX
   * ------------------------------------------------------------------ */
  function drawLeanSprite(g, img, w, h, lean) {
    for (var y = 0; y < h; y += 2) {
      var sh = Math.round(lean * (1 - (y + 1) / h));
      g.drawImage(img, 0, y, w, Math.min(2, h - y), -Math.round(w / 2) + sh, -h + y, w, Math.min(2, h - y));
    }
  }

  function drawArmOverlay(g, f, ext, step, active) {
    var pal = f.sprite.pal, y = -Math.round(f.spriteH * .60) + (step === 1 ? -4 : 0), big = step === 2 ? 2 : 0;
    var x0 = 14, fistX = 24 + ext;
    if (active) {
      for (var m = 0; m < 3; m++) { rect(g, pal.lo, fistX - 14 - m * 8, y - 13 - m * 2, 5 - m, 1); rect(g, pal.hi, fistX - 12 - m * 9, y + 11 + m * 2, 4 - m * .5, 1); }
      rect(g, 'rgba(255,248,191,.4)', x0 + 3, y - 7, Math.max(1, fistX - x0 - 12), 1);
    }
    rect(g, pal.outline, x0 - 1, y - 6, fistX - x0 - 4, 12);
    rect(g, pal.arm, x0, y - 5, fistX - x0 - 4, 10);
    rect(g, pal.hi, x0, y - 5, fistX - x0 - 4, 2); rect(g, pal.lo, x0, y + 3, fistX - x0 - 4, 2);
    for (var sx = x0 + 10; sx < fistX - 10; sx += 10) rect(g, pal.lo, sx, y - 2, 1, 5);
    rect(g, pal.outline, fistX - 8 - big, y - 8 - big, 17 + big * 2, 17 + big * 2);
    rect(g, pal.fist, fistX - 6 - big, y - 6 - big, 13 + big * 2, 13 + big * 2);
    rect(g, pal.fistHi, fistX - 5 - big, y - 6 - big, 10 + big, 4); rect(g, pal.fistLo, fistX - 5 - big, y + 4 + big, 10 + big, 2);
    rect(g, pal.outline, fistX + 2 + big, y - 3, 1, 8); px(g, pal.hi, fistX - 4 - big, y - 5 - big); px(g, pal.hi, fistX - 5 - big, y - 4 - big);
  }

  function drawKickOverlay(g, f, ext, active) {
    var pal = f.sprite.pal, y = -Math.round(f.spriteH * .37), x0 = 9, footX = 17 + ext;
    if (active) { for (var m = 0; m < 3; m++) { rect(g, pal.lo, footX - 10 - m * 7, y - 11 - m * 2, 5, 1); rect(g, pal.hi, footX - 8 - m * 8, y + 11 + m * 2, 4, 1); } }
    rect(g, pal.outline, x0 - 1, y - 7, footX - x0, 15);
    rect(g, pal.arm, x0, y - 6, footX - x0 - 2, 12);
    rect(g, pal.hi, x0, y - 6, footX - x0 - 2, 2); rect(g, pal.lo, x0, y + 4, footX - x0 - 2, 2);
    for (var sx = x0 + 12; sx < footX - 4; sx += 11) rect(g, pal.lo, sx, y - 2, 1, 7);
    var bx = footX - 6, by = y - 7;
    rect(g, pal.outline, bx - 1, by - 1, 21, 16);
    rect(g, pal.fist, bx + 1, by + 1, 17, 12); rect(g, pal.fistHi, bx + 2, by + 1, 14, 3); rect(g, pal.fistLo, bx + 2, by + 10, 15, 3);
    rect(g, pal.outline, bx + 14, by + 4, 1, 5); px(g, pal.hi, bx + 3, by + 2);
  }

  function drawChargeOrbLocal(g, f, r, charging) {
    var h = f.spriteH, cx = 33, cy = -Math.round(h * .58);
    g.save(); g.globalAlpha = .22; disc(g, cx, cy, r + 5, '#ffb13e'); g.globalAlpha = 1;
    disc(g, cx, cy, r, '#ff9b3d'); disc(g, cx, cy, Math.max(1, r - 3), '#ffd64d'); disc(g, cx - 1, cy - 1, Math.max(1, Math.round(r * .46)), '#fff8c3');
    if (r > 3) {
      var a = game.time * 9;
      for (var i = 0; i < 5; i++) { var an = a + i * 1.256; px(g, '#fff2a6', cx + Math.cos(an) * (r + 6), cy + Math.sin(an) * (r + 6)); px(g, '#ffb048', cx + Math.cos(an + .3) * (r + 8), cy + Math.sin(an + .3) * (r + 8)); }
      if (charging) { px(g, '#ffffff', cx - 2, cy - 2); px(g, '#ffffff', cx + 1, cy - 1); }
    }
    g.restore();
  }

  function drawGuardFx(g, f, hit) {
    var c1 = hit ? '#ecfdff' : '#93ebfa', c2 = hit ? '#ffffff' : '#4fc3df';
    g.save(); g.globalAlpha = hit ? .95 : .72;
    for (var i = 0; i < 10; i++) {
      var a = -1.02 + i * .225, rx = Math.cos(a) * 25 + 6, ry = -62 + Math.sin(a) * 43;
      rect(g, c1, rx - 2, ry - 2, 5, 5); if (i % 2 === 0) rect(g, c2, rx - 1, ry - 1, 3, 3); else px(g, '#ffffff', rx, ry - 1);
    }
    if (hit) { for (var j = 0; j < 5; j++) { var an = -1 + j * .5; rect(g, '#fff6bc', Math.cos(an) * 34 + 6 - 1, -62 + Math.sin(an) * 52 - 1, 3, 3); } }
    g.restore();
  }

  function drawFighterBody(g, f, sx, sy, t, flashPass) {
    var sp = f.sprite, w = f.spriteW, h = f.spriteH;
    if (f.ko) {
      var ang = easeOutCubic(clamp((f.koClock - .10) / .5, 0, 1)) * Math.PI * .47;
      g.save(); g.translate(sx, sy - 1); g.scale(f.facing, 1); g.rotate(-ang); g.translate(0, -(w / 2) * Math.sin(ang) - (1 - Math.cos(ang)) * 5);
      g.drawImage(sp.img, -Math.round(w / 2), -h); g.restore(); return;
    }
    var a = f.action, type = a ? a.type : null, at = a ? a.time : 0;
    var bob = 0, lean = 0, scaleY = 1, rot = 0, extraUp = 0;
    var armExt = -1, armStep = 0, armActive = false, kickExt = -1, kickActive = false, orbR = 0, charging = false;
    if (f.victory) {
      bob = -Math.round(Math.abs(Math.sin(f.anim * 7)) * 4);
    } else if (type === 'punch') {
      var si = a.step, s = PUNCH_STEPS[si], st = s.startup, ae = s.startup + s.active;
      if (at < st) {
        var p0 = clamp(at / st, 0, 1); lean = -2;
        if (p0 > .58) { armExt = 5 + Math.round(5 * p0); armStep = si; }
      } else if (at < ae) {
        lean = 4 + si + (si === 2 ? 2 : 0); armExt = [24, 29, 36][si] + (si === 2 ? 2 : 0); armStep = si; armActive = true;
      } else {
        var pr = clamp((at - ae) / s.recovery, 0, 1), rr = easeOutCubic(pr);
        lean = Math.round((3 + si + (si === 2 ? 2 : 0)) * (1 - rr)); armStep = si;
        armExt = Math.round(lerp([24, 29, 36][si] + (si === 2 ? 2 : 0), 5, rr)); if (armExt < 7) armExt = -1;
      }
    } else if (type === 'kick') {
      var kst = KICK.startup, kae = KICK.startup + KICK.active;
      if (at < kst) { lean = -2 - Math.round(clamp(at / kst, 0, 1) * 2); }
      else if (at < kae) { lean = -6; extraUp = 3; kickExt = 34; kickActive = true; }
      else {
        var kr = clamp((at - kae) / KICK.recovery, 0, 1), kr2 = easeOutCubic(kr);
        lean = Math.round(-5 * (1 - kr2)); extraUp = Math.round(3 * (1 - kr2)); kickExt = Math.round(lerp(34, 5, kr2)); kickActive = kr < .45; if (kickExt < 8) kickExt = -1;
      }
    } else if (type === 'special') {
      if (at < SPECIAL.startup) {
        var cprog = clamp(at / SPECIAL.startup, 0, 1); lean = -1; bob = Math.round(Math.sin(f.anim * 42) * .7);
        orbR = Math.max(1, Math.round(lerp(2, 12, easeOutCubic(clamp((cprog - .08) / .92, 0, 1))))); charging = true;
      } else if (at < SPECIAL.startup + SPECIAL.active + SPECIAL.recovery * .55) {
        lean = 4; armExt = 14; armStep = 0; armActive = at < SPECIAL.startup + SPECIAL.active;
      } else { lean = 1; }
    } else if (f.hitstun > 0) {
      lean = -Math.round(4 + Math.min(4, f.hitstun * 22));
    } else if (f.guarding && f.onGround) {
      scaleY = .93; lean = 1;
    } else if (!f.onGround) {
      rot = clamp(f.vz / 310 * .055, -.075, .075);
    } else if (f.landTimer > 0) {
      scaleY = 1 - .065 * clamp(f.landTimer / .13, 0, 1);
    } else if (Math.abs(f.vx) > 12) {
      bob = Math.round(Math.sin(f.walkPhase) * 1.25);
      lean = Math.round(signOr(f.vx * f.facing, 1) * Math.min(1, Math.abs(f.vx) / WALK_SPEED) * 1.4);
    } else {
      bob = Math.round(Math.sin(f.anim * 2.8 + f.side * 1.7) * 1);
    }
    var feetY = sy + bob - extraUp;
    g.save(); g.translate(sx, feetY); g.scale(f.facing, 1);
    if (Math.abs(rot) > .0005) g.rotate(rot);
    if (scaleY !== 1) g.scale(1, scaleY);
    if (Math.abs(lean) >= 1) drawLeanSprite(g, sp.img, w, h, lean); else g.drawImage(sp.img, -Math.round(w / 2), -h);
    if (armExt >= 0) drawArmOverlay(g, f, armExt, armStep, armActive);
    if (kickExt >= 0) drawKickOverlay(g, f, kickExt, kickActive);
    if (orbR > 0) drawChargeOrbLocal(g, f, orbR, charging);
    if (!flashPass && (f.guarding || f.blockstun > 0)) drawGuardFx(g, f, f.blockstun > 0);
    g.restore();
  }

  function drawFighter(g, f, camX, t, flashPass) {
    var sx = Math.round(f.x - camX), sy = Math.round(FLOOR - f.z), sp = f.sprite;
    if (flashPass) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.82, f.flash / .13 * .82); drawFighterBody(g, f, sx, sy, t, true); g.restore(); return;
    }
    var sr = (f.ko ? 34 : 25) * (1 - Math.min(.5, f.z / 180));
    drawShadow(g, sx, FLOOR + 2, sr, f.ko ? 4 : 5, (f.ko ? .26 : .32) * (1 - Math.min(.7, f.z / 220)));
    drawFighterBody(g, f, sx, sy, t, false);
    if (f.flash > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.82, f.flash / .13 * .82); drawFighterBody(g, f, sx, sy, t, true); g.restore(); }
    if (f.victory && !f.ko && game.match && game.match.phase === 'ko') {
      for (var i = 0; i < 3; i++) { var an = t * 2.2 + i * 2.1 + f.side; var al = .35 + .35 * Math.sin(t * 5 + i * 1.7); if (al > 0) drawStar4(g, sx + Math.cos(an) * 30, sy - f.spriteH - 9 + Math.sin(an * 1.3) * 6, 3 + i, '#ffe36c', al); }
    }
  }

  /* ------------------------------------------------------------------ *
   *  Reference-sheet action renderer (24 extracted frames per fighter)
   *  Poses are taken directly from the supplied 奶蛙 / 奶鼠 sheets.
   * ------------------------------------------------------------------ */
  function fighterPose(f) {
    if (f.ko) return 'hurt';
    if (f.victory) return 'jump_apex';
    if (f.hitstun > 0) return 'hurt';
    var a = f.action, at = a ? a.time : 0;
    if (a) {
      if (a.type === 'punch') {
        var ps = PUNCH_STEPS[a.step], pae = ps.startup + ps.active, ptotal = pae + ps.recovery;
        if (at < ps.startup) return 'punch_wind';
        if (at < pae) {
          if (f.spriteKey === 'foe') return a.step === 0 ? 'punch_hit' : 'punch_hit_alt';
          return a.step === 2 ? 'punch_hold' : 'punch_hit';
        }
        if (at < pae + ps.recovery * .52) return f.spriteKey === 'foe' && a.step > 0 ? 'punch_hit_alt' : 'punch_hold';
        if (at < ptotal - .022) return 'punch_retract';
        return 'idle';
      }
      if (a.type === 'kick') {
        var kae = KICK.startup + KICK.active, ktotal = kae + KICK.recovery;
        if (at < KICK.startup) return 'kick_wind';
        if (at < kae) return 'kick_hit';
        if (at < kae + KICK.recovery * .52) return 'kick_hold';
        if (at < ktotal - .025) return 'kick_retract';
        return 'idle';
      }
      if (a.type === 'special') {
        var sst = SPECIAL.startup, sae = sst + SPECIAL.active;
        if (at < sst * .36) return 'charge_wind';
        if (at < sst) return 'charge';
        if (at < sae + SPECIAL.recovery * .8) return 'cast';
        return 'idle';
      }
    }
    if (f.onGround && (f.guarding || f.blockstun > 0)) return f.blockstun > 0 ? 'guard2' : 'guard';
    if (f.landTimer > 0) return 'land';
    if (!f.onGround) {
      if (f.vz > 95) return 'jump_up';
      if (f.vz < -95) return 'jump_fall';
      return 'jump_apex';
    }
    if (Math.abs(f.vx) > 14) return 'walk' + ((Math.floor(Math.abs(f.walkCycle)) % 4) + 1);
    return 'idle';
  }

  function drawGuardShieldLocal(g, f, hit) {
    var c1 = hit ? '#f0fdff' : '#9ceeff', c2 = hit ? '#ffffff' : '#53c8e4';
    var midY = f.spriteKey === 'foe' ? -34 : -44;
    g.save(); g.globalAlpha = hit ? .96 : .76;
    for (var i = 0; i < 10; i++) {
      var a = -1.0 + i * .222;
      var rx = 30 + Math.cos(a) * 10, ry = midY + Math.sin(a) * 29;
      rect(g, c1, rx - 2, ry - 2, 5, 5);
      if (i % 2 === 0) rect(g, c2, rx - 1, ry - 1, 3, 3); else px(g, '#ffffff', rx, ry - 1);
    }
    if (hit) { for (var j = 0; j < 5; j++) { var an = -1 + j * .5; rect(g, '#fff6bc', 34 + Math.cos(an) * 18, midY + Math.sin(an) * 37, 3, 3); } }
    g.restore();
  }

  function drawFighterFrame(g, f, sx, sy) {
    var pose = fighterPose(f);
    var img = f.sprite.frames[pose] || f.sprite.frames.idle;
    var ax = f.sprite.anchorX, gy = f.sprite.groundY;
    if (!img) return;
    if (f.ko) {
      var ang = easeOutCubic(clamp((f.koClock - .10) / .48, 0, 1)) * Math.PI * .47;
      var lift = Math.round((f.spriteKey === 'foe' ? 22 : 25) * Math.sin(ang));
      g.save(); g.translate(sx, sy - 2); g.scale(f.facing, 1); g.rotate(-ang); g.translate(0, -lift);
      g.drawImage(img, -ax, -gy + 2);
      g.restore(); return;
    }
    var bob = 0;
    if (f.victory) bob = -Math.round(Math.abs(Math.sin(f.anim * 7)) * 4);
    else if (pose === 'idle') bob = Math.round(Math.sin(f.anim * 2.8 + f.side * 1.7) * 1);
    g.save(); g.translate(sx, sy + bob); g.scale(f.facing, 1);
    g.drawImage(img, -ax, -gy);
    if (f.onGround && (f.guarding || f.blockstun > 0)) drawGuardShieldLocal(g, f, f.blockstun > 0);
    g.restore();
  }

  function drawFighter(g, f, camX, t) {
    var sx = Math.round(f.x - camX), sy = Math.round(FLOOR - f.z);
    var baseR = f.ko ? 32 : (f.spriteKey === 'hero' ? 21 : 20);
    var sr = baseR * (1 - Math.min(.55, f.z / 160));
    drawShadow(g, sx, FLOOR + 2, sr, 4, (f.ko ? .28 : .34) * (1 - Math.min(.7, f.z / 200)));
    drawFighterFrame(g, f, sx, sy);
    if (f.flash > 0) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.8, f.flash / .13 * .8);
      drawFighterFrame(g, f, sx, sy); g.restore();
    }
    if (f.victory && !f.ko && game.match && game.match.phase === 'ko') {
      var top = sy - (f.spriteKey === 'foe' ? 68 : 84) - 8;
      for (var i = 0; i < 3; i++) {
        var an = t * 2.2 + i * 2.1 + f.side, al = .35 + .35 * Math.sin(t * 5 + i * 1.7);
        if (al > 0) drawStar4(g, sx + Math.cos(an) * 29, top + Math.sin(an * 1.3) * 6, 3 + i, '#ffe36c', al);
      }
    }
  }

  function drawProjectile(g, pr, camX) {
    var x = Math.round(pr.x - camX), y = Math.round(FLOOR - pr.z);
    drawShadow(g, x, FLOOR + 2, 10, 3, .14);
    for (var i = 3; i >= 1; i--) {
      disc(g, x - pr.dir * i * 12, y + Math.round(Math.sin((pr.age - i * .045) * 15) * 2), 12 - i * 2, i === 1 ? 'rgba(156,233,82,.36)' : 'rgba(156,233,82,.2)');
    }
    disc(g, x, y, 18, 'rgba(170,235,92,.22)');
    disc(g, x, y, 14, '#88da4d'); disc(g, x, y, 11, '#c8ee61'); disc(g, x - 1, y - 1, 7, '#f6ffc4'); disc(g, x - 3, y - 3, 3, '#ffffff');
    var a = pr.age * 17;
    for (var j = 0; j < 3; j++) {
      var ang = a + j * 2.1;
      px(g, '#f6ffc0', x + Math.cos(ang) * 17, y + Math.sin(ang) * 11);
      px(g, '#b7eb54', x + Math.cos(ang + .55) * 15, y + Math.sin(ang + .55) * 12);
      px(g, '#efffb5', x - pr.dir * 10 + Math.cos(ang * 1.3) * 6, y + Math.sin(ang * 1.3) * 8);
    }
  }

  function spawnSpecialBurst(x, y, dir) {
    addRing(x, y, 6, 33, '#dcf36c', .26, 3); addStar(x, y, 22, '#faffc2', .22, 28); addSlash(x, y, dir, 31, '#c6f15c', .18);
    var cs = ['#f7ffd3', '#d7f46e', '#a6e35a', '#72c644'];
    for (var i = 0; i < 13; i++) { var ang = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 100; addSquare(x, y, Math.cos(ang) * sp - dir * 30, Math.sin(ang) * sp, 80, .25 + Math.random() * .22, 2 + Math.floor(Math.random() * 4), cs[i % cs.length]); }
    for (var j = 0; j < 6; j++) addStar(x - dir * (7 + Math.random() * 22), y + (Math.random() - .5) * 26, 5 + Math.random() * 6, '#f5ffc7', .22 + Math.random() * .16, 12);
  }
  function spawnSpecialHit(x, y) {
    addRing(x, y, 9, 48, '#dcf36c', .3, 3); addRing(x, y, 4, 26, '#f8ffd1', .2, 2); addStar(x, y, 30, '#f8ffd0', .28, 48);
    var cs = ['#f7ffd3', '#d9f56a', '#a6e35a', '#6dc746'];
    for (var i = 0; i < 22; i++) { var ang = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 230; addSquare(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp - 30, 350, .25 + Math.random() * .35, 2 + Math.floor(Math.random() * 5), cs[i % cs.length]); }
  }

  /* ------------------------------------------------------------------ *
   *  Title scene
   * ------------------------------------------------------------------ */
  var TITLE_SPARKS = [[300, 91, 4, 1.4, 0], [436, 104, 5, 1.8, 1], [443, 188, 4, 2.2, 2], [311, 207, 3, 1.9, 3], [342, 65, 3, .9, 4], [431, 234, 3, 2.7, 5], [295, 147, 3, 2.3, 6]];

  function renderTitle(now) {
    var t = game.time, cam = Math.round(60 + Math.sin(t * .22) * 8);
    YolkStages.drawBackdrop(ctx, BACKGROUNDS.dawn, cam);
    var hero = sprites.hero, foe = sprites.foe;
    if (!hero || !foe || !hero.frames.idle || !foe.frames.idle) return;
    // block-print halo behind the face-off
    for (var i = 3; i >= 1; i--) disc(ctx, 367, 158, 64 + i * 18, 'rgba(255,208,86,.045)');
    for (var r = 0; r < 18; r++) { var an = r * Math.PI * 2 / 18 + .12; var rr = 108 + (r % 3) * 8; rect(ctx, 'rgba(255,222,116,.14)', 367 + Math.cos(an) * rr - 1, 158 + Math.sin(an) * rr * .72 - 1, r % 2 ? 5 : 3, r % 2 ? 2 : 5); }
    drawShadow(ctx, 329, 249, 25, 4, .30);
    drawShadow(ctx, 404, 250, 40, 5, .36);
    var fbob = Math.round(Math.sin(t * 2.3 + 1.4) * 1.0);
    ctx.save(); ctx.translate(329, 248); ctx.scale(1.42, 1.42); ctx.drawImage(foe.frames.idle, -foe.anchorX, -foe.groundY + fbob); ctx.restore();
    var bob = Math.round(Math.sin(t * 2.3) * 1.1);
    ctx.save(); ctx.translate(404, 249); ctx.scale(-1.72, 1.72); ctx.drawImage(hero.frames.idle, -hero.anchorX, -hero.groundY + bob); ctx.restore();
    for (var s = 0; s < TITLE_SPARKS.length; s++) {
      var q = TITLE_SPARKS[s], al = Math.sin(t * q[3] + q[4] * 1.7);
      if (al > .1) drawStar4(ctx, q[0], q[1] + Math.sin(t * 1.2 + s) * 3, q[2], '#ffe992', (al - .1) * .78);
    }
    // tiny golden platform rings under both fighters
    for (var k = 0; k < 16; k++) { var a2 = k * Math.PI / 8 + t * .15; rect(ctx, 'rgba(255,218,105,.34)', 399 + Math.cos(a2) * 53, 251 + Math.sin(a2) * 6, 2, 1); }
    for (var k2 = 0; k2 < 10; k2++) { var a3 = k2 * Math.PI / 5 - t * .2; rect(ctx, 'rgba(255,232,142,.28)', 329 + Math.cos(a3) * 31, 251 + Math.sin(a3) * 4, 2, 1); }
    YolkStages.drawBackdrop; // backdrop already drawn above
    YolkStages.atmosphere(ctx, 'dawn', cam, t);
  }

  /* ------------------------------------------------------------------ *
   *  Game scene
   * ------------------------------------------------------------------ */
  function renderGame(now) {
    var m = game.match; if (!m) { renderTitle(now); return; }
    ctx.fillStyle = '#070c18'; ctx.fillRect(0, 0, W, H);
    var cam = Math.round(game.camera);
    var shx = game.shake > .2 ? Math.round((Math.random() * 2 - 1) * game.shake) : 0, shy = game.shake > .2 ? Math.round((Math.random() * 2 - 1) * game.shake) : 0;
    ctx.save(); ctx.translate(shx, shy);
    YolkStages.drawBackdrop(ctx, BACKGROUNDS[m.bg], cam);
    drawFighter(ctx, m.fighters[0], cam, game.time, false);
    drawFighter(ctx, m.fighters[1], cam, game.time, false);
    drawProjectiles(ctx, cam);
    drawParticles(ctx, cam);
    YolkStages.atmosphere(ctx, m.bg, cam, game.time);
    ctx.restore();
    if (game.flash > 0) { rect(ctx, 'rgba(255,247,224,' + Math.min(.55, game.flash).toFixed(3) + ')', 0, 0, W, H); }
    drawHUD(ctx);
    drawBanners(ctx);
  }

  function render(now) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    if (game.state === 'title' || !game.match) renderTitle(now); else renderGame(now);
  }

  /* ------------------------------------------------------------------ *
   *  Per-frame simulation and camera
   * ------------------------------------------------------------------ */
  function cameraTarget() {
    var m = game.match; if (!m) return 0;
    var a = m.fighters[0], b = m.fighters[1];
    var minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x), mid = (a.x + b.x) / 2;
    var lo = Math.max(0, maxX - 452), hi = Math.min(WORLD - W, minX - 28);
    if (lo <= hi) return clamp(mid - W / 2, lo, hi);
    return clamp(mid - W / 2, 0, WORLD - W);
  }

  function updateCamera(dt) {
    var target = cameraTarget();
    game.camera += (target - game.camera) * (1 - Math.exp(-7.5 * dt));
    game.camera = clamp(game.camera, 0, WORLD - W);
  }

  function separateFighters() {
    var m = game.match, a = m.fighters[0], b = m.fighters[1]; if (a.ko || b.ko) return;
    for (var pass = 0; pass < 2; pass++) {
      var dx = b.x - a.x; if (Math.abs(dx) >= 28 || Math.abs(a.z - b.z) >= 48) break;
      var dir = dx >= 0 ? 1 : -1, push = (28 - Math.abs(dx)) / 2;
      a.x -= dir * push; b.x += dir * push;
      a.x = clamp(a.x, 26, WORLD - 26); b.x = clamp(b.x, 26, WORLD - 26);
    }
  }

  function updateIdlePhase(dt) {
    var m = game.match, blank = blankInput();
    updateFighter(m.fighters[0], blank, m.fighters[1], dt);
    updateFighter(m.fighters[1], blank, m.fighters[0], dt);
  }

  function stepPlaying(dt) {
    var m = game.match; if (!m) return;
    game.shake = Math.max(0, game.shake - 24 * dt); game.flash = Math.max(0, game.flash - 2.5 * dt);
    for (var i = 0; i < m.fighters.length; i++) { m.fighters[i].hpLag = Math.max(m.fighters[i].hp, m.fighters[i].hpLag - 25 * dt); }
    if (game.hitstop > 0) { game.hitstop -= dt; updateParticles(dt); updateCamera(dt); return; }
    m.phaseTime += dt;
    if (m.phase === 'intro') {
      updateIdlePhase(dt); updateParticles(dt); updateCamera(dt);
      if (m.phaseTime >= INTRO_TIME) { m.phase = 'ready'; m.phaseTime = 0; audio.sfx('ui'); }
      return;
    }
    if (m.phase === 'ready') {
      updateIdlePhase(dt); updateParticles(dt); updateCamera(dt);
      if (m.phaseTime >= READY_TIME) { m.phase = 'fight'; m.phaseTime = 0; audio.sfx('select'); }
      return;
    }
    if (m.phase === 'fight') {
      m.totalTime += dt; m.roundTime = Math.max(0, m.roundTime - dt);
      var a = m.fighters[0], b = m.fighters[1];
      var in1 = humanInput(0);
      var in2 = b.isHuman ? humanInput(1) : (game.aiFrozen ? blankInput() : updateAI(b, a, dt));
      updateFighter(a, in1, b, dt); updateFighter(b, in2, a, dt);
      separateFighters(); resolveCombat();
      if (m.phase === 'fight') updateProjectiles(dt);
      if (m.phase === 'fight' && game.pauseAtPose && fighterPose(a) === game.pauseAtPose) { game.state = 'paused'; game.pauseAtPose = ''; return; }
      var sec = Math.ceil(m.roundTime);
      if (sec !== m.lastTick) { if (sec > 0 && sec <= 10) audio.sfx('tick'); m.lastTick = sec; }
      if (m.phase === 'fight' && m.roundTime <= 0) timeUp();
      updateParticles(dt); updateCamera(dt); return;
    }
    if (m.phase === 'ko') {
      var b1 = blankInput(), b2 = blankInput();
      updateFighter(m.fighters[0], b1, m.fighters[1], dt); updateFighter(m.fighters[1], b2, m.fighters[0], dt);
      updateParticles(dt); updateCamera(dt);
      if (m.phaseTime >= KO_TIME) handleRoundOver();
      return;
    }
  }

  function frame(now) {
    window.requestAnimationFrame(frame);
    var raw = (now - lastFrame) / 1000; if (!isFinite(raw) || raw < 0) raw = 0; lastFrame = now;
    var dt = Math.min(raw, .08); game.time += dt;
    if (game.state === 'playing' && !document.hidden) media.ensureBgm();
    if (game.state === 'playing') {
      accumulator += dt; var steps = 0;
      while (accumulator >= STEP && steps < 6) {
        stepPlaying(STEP); accumulator -= STEP; steps++;
        if (game.state !== 'playing') { accumulator = 0; break; }
      }
      if (accumulator > STEP * 4) accumulator = 0;
    } else { accumulator = 0; }
    render(now);
  }

  /* ------------------------------------------------------------------ *
   *  Full-screen helper + public debug hook (also used by our smoke tests)
   * ------------------------------------------------------------------ */
  function updateFullButton() {
    var active = !!document.fullscreenElement; var label = el.btnFull.querySelector('.chip-label'); if (label) label.textContent = active ? '退出全屏' : '全屏';
    var mark = el.btnFull.querySelector('.chip-mark'); if (mark) mark.textContent = active ? '▣' : '▣';
  }
  function toggleFullscreen() {
    var cab = id('cabinet');
    if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); }
    else if (cab && cab.requestFullscreen) { cab.requestFullscreen().catch(function () { showToast('浏览器没有允许进入全屏。', 1500); }); }
    else { showToast('当前浏览器不支持全屏。', 1500); }
  }

  window.YolkStrike = {
    startSingleRun: startSingleRun, goTitle: goTitle,
    pauseGame: pauseGame, resumeGame: resumeGame,
    mediaState: function () { return media.debugState(); },
    getState: function () {
      var m = game.match;
      return {
        state: game.state, mode: game.mode, stageIndex: game.stageIndex, time: game.time, difficulty: game.difficulty, difficultyLabel: (DIFFICULTIES[game.difficulty] || DIFFICULTIES.normal).label,
        phase: m ? m.phase : null, phaseTime: m ? +m.phaseTime.toFixed(2) : 0, round: m ? m.round : 0,
        wins: m ? m.wins.slice() : [], roundTime: m ? +m.roundTime.toFixed(2) : 0,
        camera: +game.camera.toFixed(1),
        fighters: m ? m.fighters.map(function (f) { return { name: f.name, x: +f.x.toFixed(1), z: +f.z.toFixed(1), hp: +f.hp.toFixed(1), energy: +f.energy.toFixed(1), action: f.action ? f.action.type + ':' + f.action.step : null, actionTime: f.action ? +f.action.time.toFixed(3) : 0, pose: fighterPose(f), facing: f.facing, guarding: f.guarding, hitstun: +f.hitstun.toFixed(2), ko: f.ko, victory: f.victory, comboTimer: +f.comboTimer.toFixed(2), comboHits: f.comboHits, maxCombo: f.maxCombo, totalDamage: f.totalDamage }; }) : [],
        result: game.lastResult
      };
    },
    _debug: {
      setEnergy: function (side, value) { var m = game.match; if (m) m.fighters[side].energy = clamp(value, 0, 100); },
      setHp: function (side, value) { var m = game.match; if (m) m.fighters[side].hp = clamp(value, 0, 100); },
      winRound: function (side) { var m = game.match; if (m && m.phase === 'fight') beginKO(1 - side, side, { reason: 'debug' }); },
      forceMatch: function (side) { var m = game.match; if (m && m.phase === 'fight') finishMatch(side); },
      skipIntro: function () { var m = game.match; if (m && (m.phase === 'intro' || m.phase === 'ready')) { m.phase = 'fight'; m.phaseTime = 0; } },
      forceTime: function (value) { var m = game.match; if (m) m.roundTime = Math.max(0, value); },
      freezeAI: function (v) { game.aiFrozen = !!v; },
      pauseAtPose: function (pose) { game.pauseAtPose = pose || ''; },
      mediaObject: function () { return media; }
      ,setDifficulty: function (key) { setDifficulty(key, true); }
    }
  };
  if (window.console && console.debug) { /* debug hook ready: window.YolkStrike */ }

  function boot() {
    updateSoundUi(); audio.setEnabled(soundOn); audio.setTrack(null); media.setEnabled(soundOn); media.setBgm(true);
    if (el.btnSound) el.btnSound.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', function () { clearKeys(); if (game.state === 'playing' && !game.helpOpen) pauseGame(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { clearKeys(); if (game.state === 'playing' && !game.helpOpen) pauseGame(); } else { media.ensureBgm(true); } });
    window.addEventListener('focus', function () { media.ensureBgm(true); });
    window.addEventListener('pageshow', function () { media.ensureBgm(true); });
    document.addEventListener('pointerdown', function () { primeAudio(); }, { passive: true });
    el.btnSingle.addEventListener('click', function () { primeAudio(); audio.sfx('select'); startSingleRun(); });
    el.btnHowto.addEventListener('click', function () { audio.sfx('ui'); openHelp(); });
    var diffBtns = document.querySelectorAll('.diff-btn');
    for (var di = 0; di < diffBtns.length; di++) { (function (b) { b.addEventListener('click', function () { setDifficulty(b.getAttribute('data-difficulty')); }); })(diffBtns[di]); }
    setDifficulty(game.difficulty, true);
    el.btnHelp.addEventListener('click', function () { openHelp(); }); el.btnHelpClose.addEventListener('click', function () { audio.sfx('back'); closeHelp(); });
    el.btnSound.addEventListener('click', function () { toggleSound(); });
    el.btnFull.addEventListener('click', function () { audio.sfx('ui'); toggleFullscreen(); });
    el.brandHome.addEventListener('click', function () { primeAudio(); audio.sfx('ui'); goTitleFromButton(); });
    el.btnResume.addEventListener('click', function () { resumeGame(); });
    el.btnRestart.addEventListener('click', function () { audio.sfx('select'); startStage(game.stageIndex); });
    el.btnQuit.addEventListener('click', function () { audio.sfx('back'); goTitle(); });
    el.resultActions.addEventListener('click', function (ev) { var b = ev.target.closest('[data-result-action]'); if (b) handleResultAction(b.getAttribute('data-result-action')); });
    el.resultActions.addEventListener('keydown', function (ev) { if (ev.code === 'Enter' || ev.code === 'Space') { ev.stopPropagation(); } });
    document.addEventListener('fullscreenchange', updateFullButton);
    bindTouchDeck();
    updateModeUi(); updateSoundUi();
    lastFrame = performance.now();
    window.requestAnimationFrame(frame);
  }

  loadSprites(boot);
})();
