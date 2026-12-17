(function () {
  'use strict';

  // ---------------------------------------------------------------- constants
  var LEVELS = [
    { name: 'الشارع الأول', dist: 300, cans: 12, speed: 0.95, dens: 0.92, theme: 'night', reward: 30 },
    { name: 'نفق المدينة', dist: 400, cans: 18, speed: 1.02, dens: 1.00, theme: 'tunnel', reward: 40 },
    { name: 'الجسر', dist: 500, cans: 22, speed: 1.14, dens: 1.14, theme: 'sunset', reward: 50 },
    { name: 'الميناء', dist: 600, cans: 26, speed: 1.21, dens: 1.20, theme: 'harbor', reward: 60 },
    { name: 'السوق', dist: 700, cans: 30, speed: 1.28, dens: 1.26, theme: 'market', reward: 70 },
    { name: 'الأبراج', dist: 800, cans: 34, speed: 1.36, dens: 1.32, theme: 'towers', reward: 85 },
    { name: 'المطار', dist: 900, cans: 38, speed: 1.44, dens: 1.38, theme: 'airport', reward: 100 },
    { name: 'قمة المدينة', dist: 1000, cans: 42, speed: 1.54, dens: 1.45, theme: 'summit', reward: 130 }
  ];

  var THEMES = {
    night:   { sky: ['#060a1e', '#0f1942', '#233366'], b1: '#0a1230', b2: '#111b3d', road: ['#1b2135', '#0a0d18'], accent: '#2ee6c4', win: '255,214,120' },
    tunnel:  { sky: ['#0a0f1c', '#141b2e', '#1d2438'], b1: '#0d1424', b2: '#18213a', road: ['#1a1e2b', '#080a12'], accent: '#7fd0ff', win: '150,210,255' },
    sunset:  { sky: ['#2a1245', '#8a3b6b', '#ff9a5c'], b1: '#33194d', b2: '#4a2059', road: ['#2a2233', '#120e19'], accent: '#ffb347', win: '255,200,120' },
    harbor:  { sky: ['#041b2b', '#0a3a52', '#0f5b6b'], b1: '#062a3c', b2: '#0a3d4f', road: ['#16232f', '#080e15'], accent: '#39d6c8', win: '160,240,230' },
    market:  { sky: ['#1a0f22', '#3d1a3a', '#6b2f45'], b1: '#24132b', b2: '#331a33', road: ['#241b28', '#0d0a11'], accent: '#ffb020', win: '255,190,90' },
    towers:  { sky: ['#0b0722', '#1e1450', '#3a2a7a'], b1: '#120c2e', b2: '#1d1547', road: ['#1a1730', '#08060f'], accent: '#b388ff', win: '210,180,255' },
    airport: { sky: ['#101a2e', '#2b3a63', '#7b8fc0'], b1: '#16203a', b2: '#22304f', road: ['#1c2233', '#0a0e17'], accent: '#9fe8ff', win: '230,240,255' },
    summit:  { sky: ['#2b1b06', '#7a4a10', '#ffd166'], b1: '#2f2109', b2: '#4a3410', road: ['#241d12', '#0d0a06'], accent: '#ffd166', win: '255,225,150' }
  };

  var CHARS = [
    { id: 'sally', name: 'سالي', price: 0, perk: 'متوازنة', icon: '🏃',
      colors: { jacket: '#ffc94d', cap: '#ff5a6e', pants: '#22305c', arm: '#2ee6c4' },
      mods: { speed: 1.00, jump: 1.00, magnet: 1.00, hearts: 3 } },
    { id: 'captain', name: 'الكابتن', price: 150, perk: 'قلب زيادة', icon: '🛡️',
      colors: { jacket: '#4f8cff', cap: '#f59e0b', pants: '#1b2544', arm: '#8fd0ff' },
      mods: { speed: 0.97, jump: 1.00, magnet: 1.00, hearts: 4 } },
    { id: 'noor', name: 'نور', price: 300, perk: 'مغناطيس أقوى', icon: '🧲',
      colors: { jacket: '#ff8fd0', cap: '#ffffff', pants: '#3b2148', arm: '#ffd166' },
      mods: { speed: 1.00, jump: 1.00, magnet: 2.30, hearts: 3 } },
    { id: 'shadow', name: 'ظل', price: 500, perk: 'قفزة وسرعة أعلى', icon: '⚡',
      colors: { jacket: '#8b7cff', cap: '#1a1030', pants: '#141026', arm: '#b388ff' },
      mods: { speed: 1.07, jump: 1.18, magnet: 1.00, hearts: 3 } }
  ];

  var POWERS = {
    shield: { color: '#4f8cff', label: 'درع', icon: '🛡' },
    magnet: { color: '#ff8fd0', label: 'مغناطيس', icon: '🧲' },
    x2: { color: '#ffc94d', label: 'نقاط ×٢', icon: '×٢' }
  };

  var SAVE_KEY = 'cityrunner.v2';

  // ---------------------------------------------------------------- dom
  function $(id) { return document.getElementById(id); }
  var cv = $('game'), ctx = cv.getContext('2d', { alpha: false });

  var el = {
    hud: $('hud'), score: $('score'), hearts: $('hearts'), levelName: $('levelName'),
    cansHud: $('cansHud'), coinHud: $('coinHud'), barFill: $('progressFill'), barText: $('progressText'),
    combo: $('combo'), flash: $('flash'), toast: $('toast'), hitFlash: $('hitFlash'),
    controls: $('controls'), screens: $('screens'),
    home: $('screenHome'), levels: $('screenLevels'), chars: $('screenChars'),
    pause: $('screenPause'), complete: $('screenComplete'), fail: $('screenFail'),
    homeCoins: $('homeCoins'), charsCoins: $('charsCoins'), homeProgress: $('homeProgress'),
    levelsGrid: $('levelsGrid'), charsGrid: $('charsGrid'),
    starRow: $('starRow'), completeLines: $('completeLines'), failLines: $('failLines'),
    completeTitle: $('completeTitle'), failTitle: $('failTitle')
  };

  // ---------------------------------------------------------------- save state
  var S = { coins: 0, unlocked: 1, stars: {}, best: {}, char: 'sally', muted: false, last: 0, owned: {} };

  function loadSave() {
    try {
      var raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          S.coins = Math.max(0, o.coins | 0);
          S.unlocked = Math.min(LEVELS.length, Math.max(1, o.unlocked | 0));
          S.stars = o.stars || {};
          S.best = o.best || {};
          S.char = o.char || 'sally';
          S.muted = !!o.muted;
          S.last = o.last | 0;
          S.owned = o.owned || {};
        }
      }
    } catch (e) { /* first run or private mode */ }
    if (!CHARS.some(function (c) { return c.id === S.char; })) S.char = 'sally';
  }

  function saveSave() {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }

  function charById(id) {
    for (var i = 0; i < CHARS.length; i++) if (CHARS[i].id === id) return CHARS[i];
    return CHARS[0];
  }
  function starsFor(i) { return S.stars[i] | 0; }
  function totalStars() {
    var t = 0, k;
    for (k in S.stars) if (Object.prototype.hasOwnProperty.call(S.stars, k)) t += S.stars[k] | 0;
    return t;
  }

  // ---------------------------------------------------------------- audio
  var audio = null;

  function ensureAudio() {
    if (audio) { if (audio.state === 'suspended') audio.resume(); return audio; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audio = new AC();
    } catch (e) { audio = null; }
    return audio;
  }

  function tone(freq, dur, type, gain, delay, slideTo) {
    if (S.muted) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      var t0 = a.currentTime + (delay || 0);
      var o = a.createOscillator(), g = a.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(gain || 0.05, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(a.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  function noise(dur, gain) {
    if (S.muted) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      var len = Math.floor(a.sampleRate * dur);
      var buf = a.createBuffer(1, len, a.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = a.createBufferSource(), g = a.createGain();
      src.buffer = buf;
      g.gain.value = gain || 0.08;
      src.connect(g); g.connect(a.destination);
      src.start();
    } catch (e) { /* ignore */ }
  }

  function sfx(kind, n) {
    if (kind === 'jump') tone(520, 0.09, 'square', 0.045, 0, 760);
    else if (kind === 'slide') tone(300, 0.10, 'sine', 0.05, 0, 180);
    else if (kind === 'coin') tone(720 + Math.min(600, (n || 0) * 55), 0.07, 'triangle', 0.045);
    else if (kind === 'hit') { noise(0.25, 0.10); tone(120, 0.22, 'sawtooth', 0.07, 0, 70); }
    else if (kind === 'power') { tone(660, 0.10, 'triangle', 0.05); tone(990, 0.12, 'triangle', 0.05, 0.09); }
    else if (kind === 'level') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.055, i * 0.11); }); }
    else if (kind === 'fail') { tone(300, 0.20, 'sawtooth', 0.06, 0, 160); tone(160, 0.34, 'sawtooth', 0.06, 0.18, 90); }
    else if (kind === 'unlock') { [784, 988, 1319].forEach(function (f, i) { tone(f, 0.14, 'square', 0.045, i * 0.09); }); }
    else if (kind === 'near') tone(880, 0.09, 'triangle', 0.05);
  }

  // ---------------------------------------------------------------- helpers
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function fmt(n) { return String(Math.round(n)); }
  function arNum(n) { return String(n); }

  // ---------------------------------------------------------------- runtime
  var W = 390, H = 844, DPR = 1, SC = 1, groundY = 640;
  var mode = 'home';               // home | playing | paused | complete | fail
  var obstacles = [], pickups = [], powers = [], parts = [], sky1 = [], sky2 = [], stars = [], lamps = [];
  var roadScroll = 0, clock = 0, shake = 0, spawnTimer = 0, powerTimer = 7, flashTimer = 0, nearFlashed = false;
  var player = { x: 100, y: 640, vy: 0, onGround: true, slide: 0, inv: 0, anim: 0, slow: 0 };

  var run = {
    level: 0, dist: 0, meters: 0, cans: 0, hearts: 3, canScore: 0, combo: 1,
    shield: 0, magnet: 0, x2: 0, jumps: 0, coins: 0, hits: 0, startedAt: 0
  };

  function level() { return LEVELS[run.level] || LEVELS[0]; }
  function theme() { return THEMES[level().theme] || THEMES.night; }
  function hero() { return charById(S.char); }
  function scoreNow() { return Math.floor(run.dist / 10) + run.canScore; }

  function fit() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = Math.max(280, window.innerWidth);
    H = Math.max(400, window.innerHeight);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    SC = clamp(Math.min(W / 390, H / 844), 0.78, 1.5);
    groundY = Math.round(H * 0.76);
    player.x = Math.round(W * 0.26);
    if (mode !== 'playing') player.y = groundY;
    buildCity();
  }

  function buildCity() {
    sky1 = []; sky2 = []; stars = []; lamps = [];
    var x = 0, w;
    while (x < W * 2.2) {
      w = rand(38, 84) * SC;
      sky1.push({ x: x, w: w, h: rand(58, 170) * SC, win: rand(0.2, 0.8) });
      x += w + rand(3, 14) * SC;
    }
    x = 0;
    while (x < W * 2.2) {
      w = rand(56, 118) * SC;
      sky2.push({ x: x, w: w, h: rand(96, 250) * SC, win: rand(0.3, 0.9) });
      x += w + rand(6, 22) * SC;
    }
    for (var i = 0; i < 70; i++) {
      stars.push({ x: Math.random() * W, y: Math.random() * groundY * 0.6, r: rand(0.5, 1.7) * SC, a: rand(0.2, 0.85) });
    }
    for (var j = 0; j < 6; j++) lamps.push({ x: j * (W / 4.5) });
  }

  // ---------------------------------------------------------------- player actions
  function jump() {
    if (mode !== 'playing' || !player.onGround) return;
    player.onGround = false;
    player.vy = -1080 * SC * hero().mods.jump;
    player.slide = 0;
    run.jumps++;
    sfx('jump');
  }

  function slide() {
    if (mode !== 'playing') return;
    if (!player.onGround) { player.vy = Math.max(player.vy, 1150 * SC); player.slide = 0.62; return; }
    if (player.slide < 0.2) sfx('slide');
    player.slide = 0.62;
  }

  // ---------------------------------------------------------------- spawning
  function addCanArc(cx, n, height) {
    for (var i = 0; i < n; i++) {
      var t = (i / Math.max(1, n - 1)) - 0.5;
      pickups.push({ x: cx + i * 44 * SC, y: groundY - height - Math.cos(t * Math.PI) * 34 * SC, spin: rand(0, 6.28), got: false });
    }
  }
  function addCanLine(x, n, y) {
    for (var i = 0; i < n; i++) pickups.push({ x: x + i * 46 * SC, y: y, spin: rand(0, 6.28), got: false });
  }

  function spawnPattern() {
    var r = Math.random(), x = W + 90 * SC;
    if (r < 0.34) {
      obstacles.push({ type: 'barrier', x: x, w: 40 * SC, h: 58 * SC });
      addCanArc(x + 20 * SC, 3, 70 * SC);
    } else if (r < 0.62) {
      obstacles.push({ type: 'sign', x: x, w: 56 * SC });
      addCanLine(x + 10 * SC, 3, groundY - 26 * SC);
    } else if (r < 0.80) {
      obstacles.push({ type: 'hole', x: x, w: 64 * SC });
      addCanArc(x + 32 * SC, 3, 80 * SC);
    } else {
      obstacles.push({ type: 'barrier', x: x, w: 38 * SC, h: 52 * SC });
      obstacles.push({ type: 'barrier', x: x + 150 * SC, w: 38 * SC, h: 52 * SC });
      addCanLine(x + 95 * SC, 2, groundY - 120 * SC);
    }
  }

  function spawnPower() {
    var keys = ['shield', 'magnet', 'x2'];
    var k = keys[Math.floor(Math.random() * keys.length)];
    powers.push({ type: k, x: W + 60 * SC, y: groundY - rand(90, 150) * SC, spin: 0, got: false });
  }

  function obstacleRect(o) {
    if (o.type === 'barrier') return { x: o.x, y: groundY - o.h, w: o.w, h: o.h };
    if (o.type === 'sign') return { x: o.x, y: groundY - 330 * SC, w: o.w, h: 330 * SC - 74 * SC };
    return { x: o.x, y: groundY - 16 * SC, w: o.w, h: 18 * SC };
  }

  function playerRect() {
    var h = player.slide > 0 ? 48 * SC : 96 * SC;
    var w = player.slide > 0 ? 62 * SC : 40 * SC;
    return { x: player.x - w * 0.5, y: player.y - h, w: w, h: h };
  }

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function burst(x, y, color, n, spread) {
    for (var i = 0; i < n; i++) {
      parts.push({
        x: x, y: y, vx: rand(-(spread || 190), spread || 190) * SC, vy: rand(-260, 60) * SC,
        life: rand(0.3, 0.75), max: 0.75, color: color, r: rand(1.5, 4) * SC
      });
    }
  }

  // ---------------------------------------------------------------- run events
  function hitObstacle() {
    if (run.shield > 0) {
      run.shield = 0;
      player.inv = 1.0;
      burst(player.x, player.y - 50 * SC, '#4f8cff', 18);
      sfx('power');
      showToast('الدرع صد الخبطة!');
      return;
    }
    run.hearts -= 1;
    run.hits++;
    player.inv = 1.5;
    player.slow = 1.1;
    run.combo = 1;
    shake = 14 * SC;
    el.hitFlash.classList.add('on');
    window.setTimeout(function () { el.hitFlash.classList.remove('on'); }, 90);
    burst(player.x, player.y - 50 * SC, '#ff5a6e', 16);
    sfx('hit');
    renderHearts();
    if (run.hearts <= 0) endRun(false);
  }

  function collectCan(p) {
    p.got = true;
    run.cans += 1;
    var gain = Math.round(10 * run.combo * (run.x2 > 0 ? 2 : 1));
    run.canScore += gain;
    run.combo = Math.min(5, run.combo + 0.25);
    burst(p.x, p.y, '#ffc94d', 7);
    sfx('coin', run.combo);
    if (run.combo >= 2) {
      el.combo.hidden = false;
      el.combo.textContent = 'سلسلة ×' + arNum(Math.round(run.combo));
    }
  }

  function collectPower(p) {
    p.got = true;
    if (p.type === 'shield') { run.shield = 1; showToast('درع! الخبطة الجاية مش هتحسب'); }
    if (p.type === 'magnet') { run.magnet = 7; showToast('مغناطيس ٧ ثواني'); }
    if (p.type === 'x2') { run.x2 = 7; showToast('نقاط مضاعفة ٧ ثواني'); }
    burst(p.x, p.y, POWERS[p.type].color, 14);
    sfx('power');
  }

  function showToast(text) {
    el.toast.textContent = text;
    el.toast.hidden = false;
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(function () { el.toast.hidden = true; }, 1900);
  }

  function flash(text) {
    el.flash.textContent = text;
    el.flash.classList.add('on');
    flashTimer = 1.1;
  }

  function renderHearts() {
    var maxH = hero().mods.hearts;
    var s = '';
    for (var i = 0; i < maxH; i++) s += (i < run.hearts ? '♥' : '♡');
    el.hearts.textContent = s;
    el.hearts.style.color = run.hearts > 1 ? '#ff5a6e' : '#ff9a5a';
  }

  // ---------------------------------------------------------------- update
  function update(dt) {
    clock += dt;
    var lv = level(), ch = hero();
    var ramp = 1 + Math.min(0.35, run.meters / (lv.dist * 2.2));
    var target = 330 * lv.speed * ch.mods.speed * ramp * SC;
    if (player.slow > 0) { player.slow -= dt; target *= 0.74; }
    run.speed = (run.speed || 0) + (target - (run.speed || 0)) * Math.min(1, dt * 2.2);
    var d = run.speed * dt;
    run.dist += d;
    run.meters = Math.floor(run.dist / 10);
    roadScroll += d;

    if (!player.onGround) {
      player.vy += 3200 * SC * dt;
      player.y += player.vy * dt;
      if (player.y >= groundY) { player.y = groundY; player.vy = 0; player.onGround = true; }
    }
    if (player.slide > 0) { player.slide -= dt; if (player.slide < 0) player.slide = 0; }
    if (player.inv > 0) player.inv -= dt;
    if (run.magnet > 0) run.magnet -= dt;
    if (run.x2 > 0) run.x2 -= dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 46);
    player.anim += dt * (1 + run.speed / (400 * SC));

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      var lastX = -Infinity;
      for (i = 0; i < obstacles.length; i++) {
        var ox = obstacles[i].x + obstacles[i].w;
        if (ox > lastX) lastX = ox;
      }
      var minGap = Math.max(270 * SC, run.speed * 0.78);
      if (lastX > -Infinity && (W + 90 * SC) - lastX < minGap) {
        spawnTimer = 0.12;
      } else {
        spawnPattern();
        spawnTimer = Math.max(0.62, (1.14 - Math.min(0.36, run.dist / (11000 * SC))) / lv.dens);
      }
    }
    powerTimer -= dt;
    if (powerTimer <= 0) { spawnPower(); powerTimer = rand(9, 15); }

    var i, o, p;
    for (i = obstacles.length - 1; i >= 0; i--) {
      o = obstacles[i];
      o.x -= d;
      if (o.x + o.w < -80 * SC) obstacles.splice(i, 1);
    }
    for (i = pickups.length - 1; i >= 0; i--) {
      p = pickups[i];
      p.x -= d;
      p.spin += dt * 7;
      if (p.x < -60 * SC || p.got) pickups.splice(i, 1);
    }
    for (i = powers.length - 1; i >= 0; i--) {
      p = powers[i];
      p.x -= d;
      p.spin += dt * 3;
      if (p.x < -60 * SC || p.got) powers.splice(i, 1);
    }

    var pr = playerRect();
    var magnetR = 120 * SC * ch.mods.magnet * (run.magnet > 0 ? 2.2 : 1);
    for (i = 0; i < obstacles.length; i++) {
      if (overlap(pr, obstacleRect(obstacles[i]))) {
        if (player.inv <= 0) { hitObstacle(); break; }
      }
    }
    for (i = pickups.length - 1; i >= 0; i--) {
      p = pickups[i];
      var dx = p.x - (pr.x + pr.w * 0.5), dy = p.y - (pr.y + pr.h * 0.5);
      if (run.magnet > 0 && dx * dx + dy * dy < magnetR * magnetR) {
        p.x -= Math.min(320 * SC * dt, dx * 0.9);
        p.y -= dy * Math.min(1, dt * 6);
      }
      if (Math.abs(dx) < pr.w * 0.5 + 16 * SC && p.y > pr.y - 16 * SC && p.y < pr.y + pr.h + 16 * SC) {
        collectCan(p);
      }
    }
    for (i = powers.length - 1; i >= 0; i--) {
      p = powers[i];
      if (Math.abs(p.x - (pr.x + pr.w * 0.5)) < pr.w * 0.5 + 22 * SC && p.y > pr.y - 22 * SC && p.y < pr.y + pr.h + 22 * SC) {
        collectPower(p);
      }
    }

    for (i = parts.length - 1; i >= 0; i--) {
      var q = parts[i];
      q.life -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vy += 900 * SC * dt;
      if (q.life <= 0) parts.splice(i, 1);
    }

    if (flashTimer > 0) {
      flashTimer -= dt;
      if (flashTimer <= 0) el.flash.classList.remove('on');
    }

    el.score.textContent = scoreNow();
    el.cansHud.textContent = run.cans;
    el.coinHud.textContent = run.coins;
    var pct = clamp(run.meters / lv.dist, 0, 1);
    el.barFill.style.width = (pct * 100).toFixed(1) + '%';
    el.barText.textContent = arNum(Math.min(run.meters, lv.dist)) + ' / ' + arNum(lv.dist) + ' م';
    if (!nearFlashed && pct >= 0.9) { nearFlashed = true; flash('فاضل شوية!'); sfx('near'); }
    if (run.meters >= lv.dist) endRun(true);
  }

  // ---------------------------------------------------------------- level lifecycle
  function startLevel(index) {
    run.level = clamp(index | 0, 0, LEVELS.length - 1);
    var ch = hero();
    run.dist = 0; run.meters = 0; run.cans = 0; run.canScore = 0; run.combo = 1;
    run.hearts = ch.mods.hearts; run.shield = 0; run.magnet = 0; run.x2 = 0;
    run.jumps = 0; run.coins = 0; run.hits = 0; run.speed = 0; run.startedAt = Date.now();
    obstacles = []; pickups = []; powers = []; parts = [];
    spawnTimer = 0.9; powerTimer = rand(6, 9); nearFlashed = false; shake = 0;
    player.y = groundY; player.vy = 0; player.onGround = true; player.slide = 0;
    player.inv = 0; player.anim = 0; player.slow = 0;
    el.levelName.textContent = 'المستوى ' + arNum(run.level + 1) + ' · ' + level().name;
    el.score.textContent = '0';
    el.combo.hidden = true;
    el.barFill.style.width = '0%';
    renderHearts();
    mode = 'playing';
    showScreen(null);
    el.hud.hidden = false;
    el.controls.hidden = false;
    ensureAudio();
  }

  function starsEarned() {
    var lv = level(), st = 1;
    if (run.cans >= lv.cans) st = 2;
    if (st === 2 && run.hearts >= hero().mods.hearts - 1) st = 3;
    return st;
  }

  function endRun(success) {
    if (mode !== 'playing') return;
    var lv = level(), idx = run.level;
    if (success) {
      var st = starsEarned();
      if (st > starsFor(idx)) S.stars[idx] = st;
      var coins = lv.reward + st * 15 + Math.floor(run.cans / 2);
      run.coins = coins;
      S.coins += coins;
      var bestKey = 'l' + idx;
      if (!S.best[bestKey] || scoreNow() > S.best[bestKey]) S.best[bestKey] = scoreNow();
      var unlockedNew = false;
      if (idx + 1 >= S.unlocked && idx + 1 < LEVELS.length) { S.unlocked = idx + 2; unlockedNew = true; }
      S.last = idx;
      saveSave();
      mode = 'complete';
      el.hud.hidden = true;
      el.controls.hidden = true;
      el.completeTitle.textContent = 'المستوى ' + arNum(idx + 1) + ' خلص!';
      el.starRow.innerHTML = '';
      for (var i = 0; i < 3; i++) {
        var sp = document.createElement('span');
        sp.textContent = '★';
        if (i < st) sp.className = 'on';
        el.starRow.appendChild(sp);
      }
      el.completeLines.innerHTML =
        'النقاط: <b>' + fmt(scoreNow()) + '</b><br>' +
        'علب: <b>' + fmt(run.cans) + '</b> من ' + fmt(lv.cans) + '<br>' +
        'مكسبك: <b>' + fmt(coins) + '</b> عملة' +
        (unlockedNew ? '<br><b>فتحت المستوى الجاي!</b>' : '');
      $('nextBtn').hidden = (idx + 1 >= LEVELS.length);
      $('nextBtn').textContent = 'المستوى الجاي';
      showScreen('complete');
      sfx('level');
      if (unlockedNew) window.setTimeout(function () { sfx('unlock'); }, 500);
      refreshHome();
    } else {
      run.coins = Math.floor(run.cans / 3);
      S.coins += run.coins;
      saveSave();
      mode = 'fail';
      el.hud.hidden = true;
      el.controls.hidden = true;
      el.failTitle.textContent = 'خسرت الجولة';
      el.failLines.innerHTML =
        'وصلت <b>' + fmt(run.meters) + '</b> من ' + fmt(lv.dist) + ' م<br>' +
        'جمعت <b>' + fmt(run.cans) + '</b> علبة<br>' +
        'مكسبك: <b>' + fmt(run.coins) + '</b> عملة';
      showScreen('fail');
      sfx('fail');
      refreshHome();
    }
  }

  // ---------------------------------------------------------------- drawing
  function drawBuildings(list, off, fill, winAlpha) {
    if (!list.length) return;
    var last = list[list.length - 1], period = last.x + last.w;
    var th = theme();
    ctx.fillStyle = fill;
    var k, i, b, bx;
    for (k = 0; k < 2; k++) {
      var shift = (off % period) + k * period;
      for (i = 0; i < list.length; i++) {
        b = list[i];
        bx = b.x - shift;
        if (bx > W + 20 || bx + b.w < -20) continue;
        ctx.fillRect(bx, groundY - b.h, b.w, b.h);
      }
    }
    ctx.fillStyle = 'rgba(' + th.win + ',' + winAlpha + ')';
    for (k = 0; k < 2; k++) {
      var sh = (off % period) + k * period;
      for (i = 0; i < list.length; i++) {
        var c = list[i];
        var cx = c.x - sh;
        if (cx > W + 20 || cx + c.w < -20) continue;
        var cols = Math.max(1, Math.floor(c.w / (13 * SC)));
        var rows = Math.max(1, Math.floor(c.h / (20 * SC)));
        for (var a = 0; a < cols; a++) {
          for (var b2 = 0; b2 < rows; b2++) {
            var seed = (i * 31 + a * 17 + b2 * 7) % 10;
            if (seed > 3 + c.win * 4) continue;
            ctx.fillRect(cx + 5 * SC + a * 13 * SC, groundY - c.h + 8 * SC + b2 * 20 * SC, 5 * SC, 7 * SC);
          }
        }
      }
    }
  }

  function drawSky() {
    var th = theme();
    var g = ctx.createLinearGradient(0, 0, 0, groundY);
    g.addColorStop(0, th.sky[0]);
    g.addColorStop(0.5, th.sky[1]);
    g.addColorStop(1, th.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, groundY);

    var i, s;
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      ctx.globalAlpha = s.a * (0.65 + 0.35 * Math.sin(clock * 1.5 + i));
      ctx.fillStyle = '#dce8ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    var mx = W * 0.78, my = groundY * 0.2, mr = 24 * SC;
    var mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.4);
    mg.addColorStop(0, 'rgba(230,240,255,0.28)');
    mg.addColorStop(1, 'rgba(230,240,255,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, mr * 2.4, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#eef5ff';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.2832); ctx.fill();
    ctx.fillStyle = th.sky[1];
    ctx.beginPath(); ctx.arc(mx - mr * 0.42, my - mr * 0.3, mr * 0.9, 0, 6.2832); ctx.fill();

    drawBuildings(sky1, roadScroll * 0.16, th.b1, 0.35);
    drawBuildings(sky2, roadScroll * 0.38, th.b2, 0.55);

    var period = W / 3;
    var off = (roadScroll * 0.55) % period;
    for (i = -1; i < 5; i++) {
      var lx = i * period - off + 40 * SC;
      if (lx < -30 || lx > W + 30) continue;
      ctx.fillStyle = 'rgba(255,220,150,0.10)';
      ctx.beginPath();
      ctx.moveTo(lx - 4 * SC, groundY);
      ctx.lineTo(lx + 4 * SC, groundY);
      ctx.lineTo(lx + 26 * SC, groundY - 120 * SC);
      ctx.lineTo(lx - 26 * SC, groundY - 120 * SC);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2b3557';
      ctx.fillRect(lx - 2 * SC, groundY - 120 * SC, 4 * SC, 120 * SC);
      ctx.fillStyle = 'rgba(255,226,160,0.85)';
      ctx.beginPath(); ctx.arc(lx, groundY - 120 * SC, 5 * SC, 0, 6.2832); ctx.fill();
    }
  }

  function drawRoad() {
    var th = theme();
    var g = ctx.createLinearGradient(0, groundY, 0, H);
    g.addColorStop(0, th.road[0]);
    g.addColorStop(1, th.road[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(0, groundY - 3 * SC, W, 3 * SC);

    var period = 78 * SC, off = roadScroll % period, x;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (x = -off; x < W + period; x += period) ctx.fillRect(x, groundY + 30 * SC, 36 * SC, 5 * SC);
    var off2 = (roadScroll * 1.35) % (period * 1.15);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (x = -off2; x < W + period; x += period * 1.15) ctx.fillRect(x, groundY + 86 * SC, 26 * SC, 4 * SC);

    if (run.speed > 430 * SC && mode === 'playing') {
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2 * SC;
      for (var i = 0; i < 7; i++) {
        var yy = groundY + 16 * SC + ((i * 61 + (roadScroll * 0.9) % 400) % (H - groundY - 20 * SC));
        var xx = W - ((i * 137 + roadScroll * 1.6) % (W + 200));
        ctx.beginPath();
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx + 60 * SC, yy);
        ctx.stroke();
      }
    }
  }

  function drawObstacle(o) {
    var r = obstacleRect(o), th = theme();
    if (o.type === 'barrier') {
      ctx.fillStyle = '#3a2a12';
      ctx.fillRect(r.x + 2 * SC, r.y, 5 * SC, r.h);
      ctx.fillRect(r.x + r.w - 7 * SC, r.y, 5 * SC, r.h);
      var bands = 4, bh = r.h / bands, i;
      for (i = 0; i < bands; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ff9a3c' : '#f4f1e8';
        ctx.fillRect(r.x, r.y + i * bh, r.w, bh - 1);
      }
    } else if (o.type === 'sign') {
      var bottom = groundY - 74 * SC, top = groundY - 330 * SC;
      ctx.fillStyle = '#2a3763';
      ctx.fillRect(r.x + 9 * SC, 0, 3 * SC, top + 6 * SC);
      ctx.fillRect(r.x + r.w - 12 * SC, 0, 3 * SC, top + 6 * SC);
      var bg = ctx.createLinearGradient(r.x, top, r.x + r.w, bottom);
      bg.addColorStop(0, '#1b2659');
      bg.addColorStop(1, '#0d1533');
      ctx.fillStyle = bg;
      ctx.fillRect(r.x + 3 * SC, top, r.w - 6 * SC, bottom - 13 * SC - top);
      ctx.strokeStyle = '#41528f';
      ctx.lineWidth = 2 * SC;
      ctx.strokeRect(r.x + 3 * SC, top, r.w - 6 * SC, bottom - 13 * SC - top);
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 3.5 * SC;
      ctx.lineCap = 'round';
      for (var k = 0; k < 2; k++) {
        var cy = bottom - (66 + k * 22) * SC;
        ctx.beginPath();
        ctx.moveTo(r.x + 16 * SC, cy);
        ctx.lineTo(r.x + r.w / 2, cy + 14 * SC);
        ctx.lineTo(r.x + r.w - 16 * SC, cy);
        ctx.stroke();
      }
      for (var s2 = 0; s2 < 5; s2++) {
        ctx.fillStyle = s2 % 2 ? '#f4f1e8' : '#ff5a6e';
        ctx.fillRect(r.x + s2 * (r.w / 5), bottom - 12 * SC, r.w / 5 + 0.5, 12 * SC);
      }
    } else {
      ctx.fillStyle = '#05070f';
      ctx.beginPath();
      ctx.ellipse(r.x + r.w / 2, groundY + 2 * SC, r.w / 2, 14 * SC, 0, 0, 6.2832);
      ctx.fill();
      ctx.strokeStyle = '#ff9a3c';
      ctx.lineWidth = 3 * SC;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r.x - 2 * SC, groundY + 4 * SC);
      ctx.lineTo(r.x + 8 * SC, groundY - 4 * SC);
      ctx.moveTo(r.x + r.w + 2 * SC, groundY + 4 * SC);
      ctx.lineTo(r.x + r.w - 8 * SC, groundY - 4 * SC);
      ctx.stroke();
    }
  }

  function drawCan(p) {
    var r = 13 * SC, sq = 0.45 + 0.55 * Math.abs(Math.cos(p.spin));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = '#ffc94d';
    ctx.beginPath(); ctx.arc(0, 0, r * 1.55, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.scale(sq, 1);
    var g = ctx.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, '#c98d17'); g.addColorStop(0.45, '#ffd76a'); g.addColorStop(1, '#c98d17');
    ctx.fillStyle = g;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-r * 0.62, -r * 1.15, r * 1.24, r * 2.3, r * 0.28);
    else ctx.rect(-r * 0.62, -r * 1.15, r * 1.24, r * 2.3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(-r * 0.42, -r * 1.05, r * 0.16, r * 2.1);
    ctx.fillStyle = '#0b1026';
    ctx.beginPath();
    ctx.moveTo(r * 0.16, -r * 0.85); ctx.lineTo(-r * 0.22, r * 0.08);
    ctx.lineTo(r * 0.02, r * 0.08); ctx.lineTo(-r * 0.14, r * 0.9);
    ctx.lineTo(r * 0.3, -r * 0.12); ctx.lineTo(r * 0.04, -r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPower(p) {
    var cfg = POWERS[p.type], r = 17 * SC;
    var pulse = 1 + 0.12 * Math.sin(p.spin * 3);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = cfg.color;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.9 * pulse, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = cfg.color;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#08101f';
    ctx.font = 'bold ' + Math.round(15 * SC) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.type === 'x2' ? '×٢' : (p.type === 'shield' ? 'د' : 'م'), 0, 1 * SC);
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  function drawPlayer() {
    var ch = hero(), c = ch.colors;
    var sliding = player.slide > 0;
    var bob = player.onGround && !sliding ? Math.sin(player.anim * 13) * 2 * SC : 0;
    var swing = Math.sin(player.anim * 13);
    ctx.save();
    ctx.translate(player.x, player.y - bob);

    var hg = ctx.createRadialGradient(0, -46 * SC, 8 * SC, 0, -46 * SC, 62 * SC);
    hg.addColorStop(0, 'rgba(4,7,18,0.42)');
    hg.addColorStop(1, 'rgba(4,7,18,0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(0, -46 * SC, 62 * SC, 0, 6.2832); ctx.fill();

    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(0, bob + 2 * SC, (sliding ? 36 : 20) * SC, 6 * SC, 0, 0, 6.2832);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (run.shield > 0) {
      ctx.strokeStyle = 'rgba(79,140,255,0.85)';
      ctx.lineWidth = 3 * SC;
      ctx.beginPath();
      ctx.arc(0, -48 * SC, 44 * SC, 0, 6.2832);
      ctx.stroke();
    }
    if (player.inv > 0 && Math.floor(player.inv * 12) % 2 === 0) ctx.globalAlpha = 0.45;

    if (sliding) {
      ctx.strokeStyle = c.pants;
      ctx.lineWidth = 10 * SC;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-2 * SC, -22 * SC); ctx.lineTo(-22 * SC, -12 * SC); ctx.lineTo(-40 * SC, -4 * SC); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2 * SC, -22 * SC); ctx.lineTo(-20 * SC, -22 * SC); ctx.lineTo(-38 * SC, -16 * SC); ctx.stroke();
      ctx.fillStyle = c.jacket;
      ctx.beginPath(); ctx.arc(-42 * SC, -3 * SC, 6 * SC, 0, 6.2832); ctx.fill();
      ctx.fillStyle = c.arm;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(-10 * SC, -40 * SC, 32 * SC, 22 * SC, 9 * SC); ctx.fill(); }
      else ctx.fillRect(-10 * SC, -40 * SC, 32 * SC, 22 * SC);
      ctx.strokeStyle = c.arm;
      ctx.lineWidth = 8 * SC;
      ctx.beginPath(); ctx.moveTo(2 * SC, -30 * SC); ctx.lineTo(-14 * SC, -18 * SC); ctx.stroke();
      ctx.fillStyle = '#f2c39b';
      ctx.beginPath(); ctx.arc(28 * SC, -34 * SC, 11 * SC, 0, 6.2832); ctx.fill();
      ctx.fillStyle = c.cap;
      ctx.beginPath(); ctx.arc(28 * SC, -39 * SC, 11 * SC, Math.PI, 0); ctx.fill();
      ctx.fillRect(28 * SC, -41 * SC, 15 * SC, 4 * SC);
    } else {
      var hipY = -34 * SC, shY = -62 * SC;
      ctx.strokeStyle = c.pants;
      ctx.lineWidth = 9 * SC;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(-6 * SC + swing * 12 * SC, -16 * SC); ctx.lineTo(-10 * SC + swing * 20 * SC, -1 * SC); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(6 * SC - swing * 12 * SC, -16 * SC); ctx.lineTo(10 * SC - swing * 20 * SC, -1 * SC); ctx.stroke();
      ctx.strokeStyle = c.arm;
      ctx.lineWidth = 7 * SC;
      ctx.beginPath(); ctx.moveTo(-2 * SC, shY); ctx.lineTo(-8 * SC - swing * 11 * SC, shY + 10 * SC); ctx.lineTo(-3 * SC - swing * 16 * SC, shY + 21 * SC); ctx.stroke();
      ctx.fillStyle = '#f2c39b';
      ctx.beginPath(); ctx.arc(-3 * SC - swing * 16 * SC, shY + 22 * SC, 4 * SC, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = c.arm;
      ctx.beginPath(); ctx.moveTo(2 * SC, shY); ctx.lineTo(9 * SC + swing * 11 * SC, shY + 10 * SC); ctx.lineTo(4 * SC + swing * 16 * SC, shY + 21 * SC); ctx.stroke();
      ctx.fillStyle = '#f2c39b';
      ctx.beginPath(); ctx.arc(4 * SC + swing * 16 * SC, shY + 22 * SC, 4 * SC, 0, 6.2832); ctx.fill();
      ctx.fillStyle = c.jacket;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(-12 * SC, -72 * SC, 24 * SC, 40 * SC, 9 * SC); ctx.fill(); }
      else ctx.fillRect(-12 * SC, -72 * SC, 24 * SC, 40 * SC);
      ctx.fillStyle = '#f2c39b';
      ctx.beginPath(); ctx.arc(1 * SC, -82 * SC, 12 * SC, 0, 6.2832); ctx.fill();
      ctx.fillStyle = c.cap;
      ctx.beginPath(); ctx.arc(1 * SC, -87 * SC, 12 * SC, Math.PI, 0); ctx.fill();
      ctx.fillRect(1 * SC, -89 * SC, 15 * SC, 4 * SC);
      ctx.fillStyle = '#20263d';
      ctx.beginPath(); ctx.arc(7 * SC, -81 * SC, 1.9 * SC, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawParts() {
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake) * 0.4, rand(-shake, shake) * 0.4);
    drawSky();
    drawRoad();
    var i;
    for (i = 0; i < pickups.length; i++) drawCan(pickups[i]);
    for (i = 0; i < powers.length; i++) drawPower(powers[i]);
    for (i = 0; i < obstacles.length; i++) drawObstacle(obstacles[i]);
    if (mode !== 'home') drawPlayer();
    drawParts();
    ctx.restore();
  }

  // ---------------------------------------------------------------- screens & ui
  var SCREENS = {
    home: el.home, levels: el.levels, chars: el.chars,
    pause: el.pause, complete: el.complete, fail: el.fail
  };

  function showScreen(name) {
    el.toast.hidden = true;
    var k;
    for (k in SCREENS) if (Object.prototype.hasOwnProperty.call(SCREENS, k)) SCREENS[k].hidden = (k !== name);
    el.screens.hidden = !name;
  }

  function playIndex() {
    var i = clamp(S.last, 0, S.unlocked - 1);
    if (starsFor(i) > 0 && i + 1 < S.unlocked) i = i + 1;
    return clamp(i, 0, S.unlocked - 1);
  }

  function refreshHome() {
    el.homeCoins.textContent = S.coins;
    el.charsCoins.textContent = S.coins;
    el.homeProgress.textContent = arNum(S.unlocked) + ' من ' + arNum(LEVELS.length) + ' مستوى مفتوح · ' + arNum(totalStars()) + ' نجمة';
    $('playBtn').textContent = 'العب · المستوى ' + arNum(playIndex() + 1);
    var mb = $('muteBtn');
    mb.textContent = S.muted ? '✕' : '♪';
    mb.style.opacity = S.muted ? '0.5' : '1';
  }

  function buildLevels() {
    el.levelsGrid.innerHTML = '';
    LEVELS.forEach(function (lv, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lvl' + (i >= S.unlocked ? ' locked' : '') + (i === playIndex() ? ' now' : '');
      var st = starsFor(i);
      var starTxt = '';
      for (var s = 0; s < 3; s++) starTxt += (s < st ? '★' : '☆');
      b.innerHTML = '<div class="n">مستوى ' + arNum(i + 1) + (i >= S.unlocked ? ' · مقفول' : '') + '</div>' +
        '<div class="t">' + lv.name + '</div>' +
        '<div class="goal">' + arNum(lv.dist) + ' م · ' + arNum(lv.cans) + ' علبة</div>' +
        '<div class="s">' + starTxt + '</div>';
      b.addEventListener('click', function () {
        if (i >= S.unlocked) { showToast('المستوى ده مقفول — خلّص اللي قبله'); return; }
        startLevel(i);
      });
      el.levelsGrid.appendChild(b);
    });
  }

  function buildChars() {
    el.charsGrid.innerHTML = '';
    CHARS.forEach(function (c) {
      var owned = c.price === 0 || !!(S.owned && S.owned[c.id]);
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'chr' + (S.char === c.id ? ' sel' : '') + (owned ? '' : ' locked');
      d.innerHTML = '<div class="av" style="background:' + c.colors.jacket + '33;border:1px solid ' + c.colors.jacket + ';color:' + c.colors.jacket + ';font-weight:800;font-size:22px">' + c.name.charAt(0) + '</div>' +
        '<div class="nm">' + c.name + '</div>' +
        '<div class="hint">' + c.perk + '</div>' +
        '<div class="pr">' + (owned ? (S.char === c.id ? 'مختارة' : 'متاحة') : '◉ ' + c.price) + '</div>';
      d.addEventListener('click', function () {
        if (owned) {
          S.char = c.id; saveSave(); buildChars(); refreshHome();
          showToast('اخترت ' + c.name);
          sfx('power');
          return;
        }
        if (S.coins >= c.price) {
          S.coins -= c.price;
          S.owned = S.owned || {};
          S.owned[c.id] = true;
          S.char = c.id;
          saveSave(); buildChars(); refreshHome();
          showToast('فتحت ' + c.name + '!');
          sfx('unlock');
        } else {
          showToast('محتاج ' + arNum(c.price - S.coins) + ' عملة كمان');
        }
      });
      el.charsGrid.appendChild(d);
    });
  }

  function pauseGame() {
    if (mode !== 'playing') return;
    mode = 'paused';
    showScreen('pause');
  }
  function resumeGame() {
    if (mode !== 'paused') return;
    mode = 'playing';
    showScreen(null);
    lastT = 0;
  }

  // ---------------------------------------------------------------- input
  var touchStart = null;
  cv.addEventListener('pointerdown', function (e) {
    if (mode !== 'playing') return;
    touchStart = { x: e.clientX, y: e.clientY, t: Date.now() };
  });
  cv.addEventListener('pointerup', function (e) {
    if (mode !== 'playing' || !touchStart) return;
    var dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
    var held = Date.now() - touchStart.t;
    touchStart = null;
    if (Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx)) { slide(); return; }
    if (Math.abs(dx) < 30 && Math.abs(dy) < 30 && held < 420) jump();
  });
  cv.addEventListener('pointercancel', function () { touchStart = null; });

  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (e.code === 'Space' || e.code === 'ArrowUp' || k === ' ') {
      e.preventDefault();
      if (mode === 'playing') jump();
      else if (mode === 'complete') nextLevel();
      else if (mode === 'fail') startLevel(run.level);
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      slide();
    } else if (k === 'p' || k === 'P' || k === 'Escape') {
      if (mode === 'playing') pauseGame(); else if (mode === 'paused') resumeGame();
    }
  });

  function nextLevel() {
    if (run.level + 1 < LEVELS.length) startLevel(run.level + 1);
    else { showScreen('home'); buildLevels(); refreshHome(); }
  }

  $('playBtn').addEventListener('click', function () { startLevel(playIndex()); });
  $('levelsBtn').addEventListener('click', function () { buildLevels(); showScreen('levels'); });
  $('charsBtn').addEventListener('click', function () { buildChars(); showScreen('chars'); });
  $('pauseBtn').addEventListener('click', function () { if (mode === 'playing') pauseGame(); });
  $('resumeBtn').addEventListener('click', resumeGame);
  $('restartBtn').addEventListener('click', function () { startLevel(run.level); });
  $('quitBtn').addEventListener('click', function () { mode = 'home'; buildLevels(); showScreen('home'); refreshHome(); });
  $('nextBtn').addEventListener('click', nextLevel);
  $('againBtn').addEventListener('click', function () { startLevel(run.level); });
  $('retryBtn').addEventListener('click', function () { startLevel(run.level); });
  $('failLevelsBtn').addEventListener('click', function () { buildLevels(); showScreen('levels'); });
  $('muteBtn').addEventListener('click', function () {
    S.muted = !S.muted; saveSave(); refreshHome();
    if (!S.muted) sfx('coin', 1);
  });
  Array.prototype.forEach.call(document.querySelectorAll('.closeBtn'), function (b) {
    b.addEventListener('click', function () { showScreen('home'); refreshHome(); });
  });
  $('jumpBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); jump(); });
  $('slideBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); slide(); });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && mode === 'playing') pauseGame();
  });

  // ---------------------------------------------------------------- loop
  var lastT = 0;
  function loop(t) {
    window.requestAnimationFrame(loop);
    if (!lastT) lastT = t;
    var dt = Math.min((t - lastT) / 1000, 0.05);
    lastT = t;
    if (mode === 'playing') update(dt);
    else {
      clock += dt;
      player.anim += dt * 0.7;
      if (flashTimer > 0) { flashTimer -= dt; if (flashTimer <= 0) el.flash.classList.remove('on'); }
    }
    render();
  }

  // ---------------------------------------------------------------- boot
  loadSave();
  fit();
  refreshHome();
  showScreen('home');
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { window.setTimeout(fit, 180); });
  window.requestAnimationFrame(loop);

  window.__runner = {
    state: function () { return mode; },
    jump: jump,
    slide: slide,
    start: startLevel,
    level: function () { return run.level; },
    meters: function () { return run.meters; },
    score: scoreNow,
    cans: function () { return run.cans; },
    hearts: function () { return run.hearts; },
    coins: function () { return S.coins; },
    save: function () { return { coins: S.coins, unlocked: S.unlocked, stars: S.stars, char: S.char }; },
    debug: function () {
      return {
        px: player.x, py: player.y, g: groundY, slide: player.slide, air: !player.onGround, s: SC,
        goal: level().dist, meters: run.meters,
        obs: obstacles.map(function (o) { return { type: o.type, x: o.x, w: o.w }; })
      };
    }
  };

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline is best effort */ });
    });
  }
})();
