(function () {
  'use strict';

  var cv = document.getElementById('game');
  var ctx = cv.getContext('2d', { alpha: false });
  function $(id) { return document.getElementById(id); }

  var hudScore = $('score'), hudBest = $('best'), heartsEl = $('hearts');
  var overlay = $('overlay'), panelStart = $('panelStart'), panelOver = $('panelOver'), panelPause = $('panelPause');
  var startBtn = $('startBtn'), againBtn = $('againBtn'), resumeBtn = $('resumeBtn');
  var pauseBtn = $('pauseBtn'), muteBtn = $('muteBtn');
  var finalScore = $('finalScore'), finalBest = $('finalBest'), flashEl = $('flash');
  var startBest = $('startBest'), newBestEl = $('newBest');

  var W = 390, H = 844, DPR = 1, S = 1, groundY = 640;
  var state = 'menu';
  var dist = 0, speed = 0, canScore = 0, cans = 0, hearts = 3, combo = 1, best = 0, level = 1;
  var spawnTimer = 1, flashTimer = 0, roadScroll = 0, lastT = 0, clock = 0;
  var obstacles = [], pickups = [], parts = [], sky1 = [], sky2 = [], stars = [];
  var muted = false, audioCtx = null;
  var player = { x: 100, y: 640, vy: 0, onGround: true, slide: 0, inv: 0, anim: 0, slow: 0 };
  var STORE = 'cityrunner.best';

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function scoreNow() { return Math.floor(dist / 10) + canScore; }

  function fit() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = Math.max(280, window.innerWidth);
    H = Math.max(400, window.innerHeight);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    S = clamp(Math.min(W / 390, H / 844), 0.78, 1.45);
    groundY = Math.round(H * 0.76);
    player.x = Math.round(W * 0.26);
    if (state !== 'playing') { player.y = groundY; }
    buildCity();
  }

  function buildCity() {
    sky1 = []; sky2 = []; stars = [];
    var x = 0, w;
    while (x < W * 2.2) {
      w = rand(38, 84) * S;
      sky1.push({ x: x, w: w, h: rand(58, 170) * S, win: rand(0.2, 0.8) });
      x += w + rand(3, 14) * S;
    }
    x = 0;
    while (x < W * 2.2) {
      w = rand(56, 118) * S;
      sky2.push({ x: x, w: w, h: rand(96, 250) * S, win: rand(0.3, 0.9) });
      x += w + rand(6, 22) * S;
    }
    for (var i = 0; i < 70; i++) {
      stars.push({ x: Math.random() * W, y: Math.random() * groundY * 0.6, r: rand(0.5, 1.7) * S, a: rand(0.2, 0.85) });
    }
  }

  function beep(freq, dur, type, gain) {
    if (muted) return;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.value = gain || 0.05;
      o.connect(g); g.connect(audioCtx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.stop(audioCtx.currentTime + dur + 0.02);
    } catch (e) { /* audio is optional */ }
  }

  function loadBest() {
    try { best = parseInt(window.localStorage.getItem(STORE) || '0', 10) || 0; }
    catch (e) { best = 0; }
  }
  function saveBest(v) {
    best = v;
    try { window.localStorage.setItem(STORE, String(v)); } catch (e) { /* private mode */ }
  }

  function renderHearts() {
    var s = '';
    for (var i = 0; i < 3; i++) s += (i < hearts ? '♥' : '♡');
    heartsEl.textContent = s;
    heartsEl.style.color = hearts > 1 ? '#ff5a6e' : '#ff9a5a';
  }

  function flash(text) {
    flashEl.textContent = text;
    flashEl.classList.add('on');
    flashTimer = 1.1;
  }

  // ---------- player actions
  function jump() {
    if (state !== 'playing') return;
    if (!player.onGround) return;
    player.onGround = false;
    player.vy = -1080 * S;
    player.slide = 0;
    beep(520, 0.09, 'square', 0.045);
  }

  function slide() {
    if (state !== 'playing') return;
    if (!player.onGround) {
      player.vy = Math.max(player.vy, 1150 * S); // fast dive
      player.slide = 0.62;
      return;
    }
    if (player.slide < 0.2) beep(300, 0.08, 'sine', 0.04);
    player.slide = 0.62;
  }

  // ---------- world
  function spawnPattern() {
    var r = Math.random();
    var x = W + 90 * S;
    if (r < 0.34) {
      obstacles.push({ type: 'barrier', x: x, w: 40 * S, h: 58 * S });
      addCanArc(x + 20 * S, 3, 70 * S);
    } else if (r < 0.62) {
      obstacles.push({ type: 'sign', x: x, w: 56 * S });
      addCanLine(x + 10 * S, 3, groundY - 26 * S);
    } else if (r < 0.80) {
      obstacles.push({ type: 'hole', x: x, w: 64 * S });
      addCanArc(x + 32 * S, 3, 80 * S);
    } else {
      obstacles.push({ type: 'barrier', x: x, w: 38 * S, h: 52 * S });
      obstacles.push({ type: 'barrier', x: x + 150 * S, w: 38 * S, h: 52 * S });
      addCanLine(x + 95 * S, 2, groundY - 120 * S);
    }
  }

  function addCanArc(cx, n, height) {
    for (var i = 0; i < n; i++) {
      var t = (i / Math.max(1, n - 1)) - 0.5;
      pickups.push({
        x: cx + i * 44 * S,
        y: groundY - height - Math.cos(t * Math.PI) * 34 * S,
        spin: rand(0, 6.28), got: false
      });
    }
  }

  function addCanLine(x, n, y) {
    for (var i = 0; i < n; i++) {
      pickups.push({ x: x + i * 46 * S, y: y, spin: rand(0, 6.28), got: false });
    }
  }

  function obstacleRect(o) {
    if (o.type === 'barrier') return { x: o.x, y: groundY - o.h, w: o.w, h: o.h };
    if (o.type === 'sign') return { x: o.x, y: groundY - 330 * S, w: o.w, h: 330 * S - 74 * S };
    return { x: o.x, y: groundY - 16 * S, w: o.w, h: 18 * S };
  }

  function playerRect() {
    var h = player.slide > 0 ? 48 * S : 96 * S;
    var w = player.slide > 0 ? 62 * S : 40 * S;
    return { x: player.x - w * 0.5, y: player.y - h, w: w, h: h };
  }

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      parts.push({
        x: x, y: y,
        vx: rand(-190, 190) * S, vy: rand(-260, 60) * S,
        life: rand(0.3, 0.7), max: 0.7, color: color, r: rand(1.5, 4) * S
      });
    }
  }

  function hitObstacle() {
    hearts -= 1;
    player.inv = 1.5;
    player.slow = 1.1;
    combo = 1;
    renderHearts();
    burst(player.x, player.y - 50 * S, '#ff5a6e', 16);
    beep(130, 0.24, 'sawtooth', 0.08);
    if (hearts <= 0) gameOver();
  }

  function collectCan(p) {
    p.got = true;
    cans += 1;
    canScore += Math.round(10 * combo);
    combo = Math.min(5, combo + 0.25);
    burst(p.x, p.y, '#ffc94d', 7);
    beep(760 + Math.min(400, combo * 60), 0.07, 'triangle', 0.035);
  }

  function update(dt) {
    clock += dt;
    var target = (330 + Math.min(dist * 0.055, 430)) * S;
    if (player.slow > 0) { player.slow -= dt; target *= 0.74; }
    speed += (target - speed) * Math.min(1, dt * 2.2);
    var d = speed * dt;
    dist += d;
    roadScroll += d;

    if (!player.onGround) {
      player.vy += 3200 * S * dt;
      player.y += player.vy * dt;
      if (player.y >= groundY) { player.y = groundY; player.vy = 0; player.onGround = true; }
    }
    if (player.slide > 0) { player.slide -= dt; if (player.slide < 0) player.slide = 0; }
    if (player.inv > 0) player.inv -= dt;
    player.anim += dt * (1 + speed / (400 * S));

    hudScore.textContent = scoreNow();

    var lv = 1 + Math.floor(dist / (1500 * S));
    if (lv > level) { level = lv; flash('سرعة أعلى!'); beep(680, 0.14, 'square', 0.045); }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnPattern();
      spawnTimer = Math.max(0.60, 1.08 - Math.min(0.36, dist / (11000 * S)));
    }

    var i, o, p;
    for (i = obstacles.length - 1; i >= 0; i--) {
      o = obstacles[i];
      o.x -= d;
      if (o.x + o.w < -80 * S) obstacles.splice(i, 1);
    }
    for (i = pickups.length - 1; i >= 0; i--) {
      p = pickups[i];
      p.x -= d;
      p.spin += dt * 7;
      if (p.x < -60 * S || p.got) pickups.splice(i, 1);
    }

    var pr = playerRect();
    for (i = 0; i < obstacles.length; i++) {
      if (overlap(pr, obstacleRect(obstacles[i]))) {
        if (player.inv <= 0) hitObstacle();
        break;
      }
    }
    for (i = pickups.length - 1; i >= 0; i--) {
      p = pickups[i];
      if (Math.abs(p.x - (pr.x + pr.w * 0.5)) < pr.w * 0.5 + 16 * S &&
          p.y > pr.y - 16 * S && p.y < pr.y + pr.h + 16 * S) {
        collectCan(p);
      }
    }

    for (i = parts.length - 1; i >= 0; i--) {
      var q = parts[i];
      q.life -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vy += 900 * S * dt;
      if (q.life <= 0) parts.splice(i, 1);
    }

    if (flashTimer > 0) {
      flashTimer -= dt;
      if (flashTimer <= 0) flashEl.classList.remove('on');
    }
  }

  // ---------- drawing
  function drawBuildings(list, off, fill, winAlpha) {
    if (!list.length) return;
    var last = list[list.length - 1];
    var period = last.x + last.w;
    ctx.fillStyle = fill;
    for (var k = 0; k < 2; k++) {
      var shift = (off % period) + k * period;
      for (var i = 0; i < list.length; i++) {
        var b = list[i];
        var bx = b.x - shift;
        if (bx > W + 20 || bx + b.w < -20) continue;
        ctx.fillRect(bx, groundY - b.h, b.w, b.h);
      }
    }
    ctx.fillStyle = 'rgba(255,214,120,' + winAlpha + ')';
    for (k = 0; k < 2; k++) {
      var sh = (off % period) + k * period;
      for (i = 0; i < list.length; i++) {
        var c = list[i];
        var cx = c.x - sh;
        if (cx > W + 20 || cx + c.w < -20) continue;
        var cols = Math.max(1, Math.floor(c.w / (13 * S)));
        var rows = Math.max(1, Math.floor(c.h / (20 * S)));
        for (var a = 0; a < cols; a++) {
          for (var b2 = 0; b2 < rows; b2++) {
            var seed = (i * 31 + a * 17 + b2 * 7) % 10;
            if (seed > 3 + c.win * 4) continue;
            ctx.fillRect(cx + 5 * S + a * 13 * S, groundY - c.h + 8 * S + b2 * 20 * S, 5 * S, 7 * S);
          }
        }
      }
    }
  }

  function drawSky() {
    var g = ctx.createLinearGradient(0, 0, 0, groundY);
    g.addColorStop(0, '#060a1e');
    g.addColorStop(0.5, '#0f1942');
    g.addColorStop(1, '#233366');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, groundY);

    var i, s;
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(clock * 1.5 + i));
      ctx.fillStyle = '#cfe3ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    var mx = W * 0.78, my = groundY * 0.2, mr = 24 * S;
    var mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.4);
    mg.addColorStop(0, 'rgba(226,238,255,0.30)');
    mg.addColorStop(1, 'rgba(226,238,255,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, mr * 2.4, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#e8f1ff';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#0f1942';
    ctx.beginPath(); ctx.arc(mx - mr * 0.42, my - mr * 0.3, mr * 0.9, 0, 6.2832); ctx.fill();

    drawBuildings(sky1, roadScroll * 0.16, '#0a1230', 0.35);
    drawBuildings(sky2, roadScroll * 0.38, '#111b3d', 0.55);
  }

  function drawRoad() {
    var g = ctx.createLinearGradient(0, groundY, 0, H);
    g.addColorStop(0, '#1b2135');
    g.addColorStop(1, '#0a0d18');
    ctx.fillStyle = g;
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.fillStyle = '#2b3455';
    ctx.fillRect(0, groundY - 3 * S, W, 3 * S);

    var period = 78 * S, off = roadScroll % period, x;
    ctx.fillStyle = '#39456e';
    for (x = -off; x < W + period; x += period) ctx.fillRect(x, groundY + 30 * S, 36 * S, 5 * S);
    var off2 = (roadScroll * 1.35) % (period * 1.15);
    ctx.fillStyle = '#2b3557';
    for (x = -off2; x < W + period; x += period * 1.15) ctx.fillRect(x, groundY + 86 * S, 26 * S, 4 * S);

    var off3 = (roadScroll * 1.9) % 46;
    ctx.strokeStyle = 'rgba(120,150,220,0.16)';
    ctx.lineWidth = 2 * S;
    for (x = -off3; x < W + 46; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 120 * S);
      ctx.lineTo(x - 18 * S, H);
      ctx.stroke();
    }
  }

  function drawObstacle(o) {
    var r = obstacleRect(o);
    if (o.type === 'barrier') {
      ctx.fillStyle = '#3a2a12';
      ctx.fillRect(r.x + 2 * S, r.y, 5 * S, r.h);
      ctx.fillRect(r.x + r.w - 7 * S, r.y, 5 * S, r.h);
      var bands = 4, bh = r.h / bands, i;
      for (i = 0; i < bands; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ff9a3c' : '#f4f1e8';
        ctx.fillRect(r.x, r.y + i * bh, r.w, bh - 1);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(r.x, r.y, r.w, 2 * S);
    } else if (o.type === 'sign') {
      var bottom = groundY - 74 * S;
      var top = groundY - 330 * S;
      ctx.fillStyle = '#2a3763';
      ctx.fillRect(r.x + 9 * S, 0, 3 * S, top + 6 * S);
      ctx.fillRect(r.x + r.w - 12 * S, 0, 3 * S, top + 6 * S);
      var bg = ctx.createLinearGradient(r.x, top, r.x + r.w, bottom);
      bg.addColorStop(0, '#1b2659');
      bg.addColorStop(1, '#0d1533');
      ctx.fillStyle = bg;
      ctx.fillRect(r.x + 3 * S, top, r.w - 6 * S, bottom - 13 * S - top);
      ctx.strokeStyle = '#41528f';
      ctx.lineWidth = 2 * S;
      ctx.strokeRect(r.x + 3 * S, top, r.w - 6 * S, bottom - 13 * S - top);
      ctx.strokeStyle = '#2ee6c4';
      ctx.lineWidth = 3.5 * S;
      ctx.lineCap = 'round';
      for (var k = 0; k < 2; k++) {
        var cy = bottom - (66 + k * 22) * S;
        ctx.beginPath();
        ctx.moveTo(r.x + 16 * S, cy);
        ctx.lineTo(r.x + r.w / 2, cy + 14 * S);
        ctx.lineTo(r.x + r.w - 16 * S, cy);
        ctx.stroke();
      }
      for (var s2 = 0; s2 < 5; s2++) {
        ctx.fillStyle = s2 % 2 ? '#f4f1e8' : '#ff5a6e';
        ctx.fillRect(r.x + s2 * (r.w / 5), bottom - 12 * S, r.w / 5 + 0.5, 12 * S);
      }
    } else {
      ctx.fillStyle = '#05070f';
      ctx.beginPath();
      ctx.ellipse(r.x + r.w / 2, groundY + 2 * S, r.w / 2, 14 * S, 0, 0, 6.2832);
      ctx.fill();
      ctx.strokeStyle = '#ff9a3c';
      ctx.lineWidth = 3 * S;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r.x - 2 * S, groundY + 4 * S);
      ctx.lineTo(r.x + 8 * S, groundY - 4 * S);
      ctx.moveTo(r.x + r.w + 2 * S, groundY + 4 * S);
      ctx.lineTo(r.x + r.w - 8 * S, groundY - 4 * S);
      ctx.stroke();
    }
  }

  function drawCan(p) {
    var r = 13 * S;
    var sq = 0.45 + 0.55 * Math.abs(Math.cos(p.spin));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = '#ffc94d';
    ctx.beginPath(); ctx.arc(0, 0, r * 1.55, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.scale(sq, 1);
    var g = ctx.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, '#c98d17');
    g.addColorStop(0.45, '#ffd76a');
    g.addColorStop(1, '#c98d17');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-r * 0.62, -r * 1.15, r * 1.24, r * 2.3, r * 0.28) : ctx.rect(-r * 0.62, -r * 1.15, r * 1.24, r * 2.3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(-r * 0.42, -r * 1.05, r * 0.16, r * 2.1);
    ctx.fillStyle = '#0b1026';
    ctx.beginPath();
    ctx.moveTo(r * 0.16, -r * 0.85);
    ctx.lineTo(-r * 0.22, r * 0.08);
    ctx.lineTo(r * 0.02, r * 0.08);
    ctx.lineTo(-r * 0.14, r * 0.9);
    ctx.lineTo(r * 0.3, -r * 0.12);
    ctx.lineTo(r * 0.04, -r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer() {
    var sliding = player.slide > 0;
    var bob = player.onGround && !sliding ? Math.sin(player.anim * 13) * 2 * S : 0;
    var swing = Math.sin(player.anim * 13);
    ctx.save();
    ctx.translate(player.x, player.y - bob);

    var hg = ctx.createRadialGradient(0, -46 * S, 8 * S, 0, -46 * S, 62 * S);
    hg.addColorStop(0, 'rgba(4,7,18,0.42)');
    hg.addColorStop(1, 'rgba(4,7,18,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, -46 * S, 62 * S, 0, 6.2832);
    ctx.fill();

    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(0, bob + 2 * S, (sliding ? 36 : 20) * S, 6 * S, 0, 0, 6.2832);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (player.inv > 0 && Math.floor(player.inv * 12) % 2 === 0) ctx.globalAlpha = 0.45;

    if (sliding) {
      ctx.strokeStyle = '#22305c';
      ctx.lineWidth = 10 * S;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2 * S, -22 * S);
      ctx.lineTo(-22 * S, -12 * S);
      ctx.lineTo(-40 * S, -4 * S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2 * S, -22 * S);
      ctx.lineTo(-20 * S, -22 * S);
      ctx.lineTo(-38 * S, -16 * S);
      ctx.stroke();
      ctx.fillStyle = '#ffc94d';
      ctx.beginPath(); ctx.arc(-42 * S, -3 * S, 6 * S, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#2ee6c4';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-10 * S, -40 * S, 32 * S, 22 * S, 9 * S) : ctx.rect(-10 * S, -40 * S, 32 * S, 22 * S);
      ctx.fill();
      ctx.strokeStyle = '#2ee6c4';
      ctx.lineWidth = 8 * S;
      ctx.beginPath();
      ctx.moveTo(2 * S, -30 * S);
      ctx.lineTo(-14 * S, -18 * S);
      ctx.stroke();
      ctx.fillStyle = '#f2c39b';
      ctx.beginPath(); ctx.arc(28 * S, -34 * S, 11 * S, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ff5a6e';
      ctx.beginPath(); ctx.arc(28 * S, -39 * S, 11 * S, Math.PI, 0); ctx.fill();
      ctx.fillRect(28 * S, -41 * S, 15 * S, 4 * S);
    } else {
      var hipY = -34 * S, shY = -62 * S;
      ctx.strokeStyle = '#22305c';
      ctx.lineWidth = 9 * S;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(-6 * S + swing * 12 * S, -16 * S);
      ctx.lineTo(-10 * S + swing * 20 * S, -1 * S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(6 * S - swing * 12 * S, -16 * S);
      ctx.lineTo(10 * S - swing * 20 * S, -1 * S);
      ctx.stroke();

      ctx.strokeStyle = '#25c9ac';
      ctx.lineWidth = 7 * S;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2 * S, shY);
      ctx.lineTo(-8 * S - swing * 11 * S, shY + 10 * S);
      ctx.lineTo(-3 * S - swing * 16 * S, shY + 21 * S);
      ctx.stroke();
      ctx.fillStyle = '#f2c39b';
      ctx.beginPath(); ctx.arc(-3 * S - swing * 16 * S, shY + 22 * S, 4 * S, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#2ee6c4';
      ctx.beginPath();
      ctx.moveTo(2 * S, shY);
      ctx.lineTo(9 * S + swing * 11 * S, shY + 10 * S);
      ctx.lineTo(4 * S + swing * 16 * S, shY + 21 * S);
      ctx.stroke();
      ctx.fillStyle = '#f2c39b';
      ctx.beginPath(); ctx.arc(4 * S + swing * 16 * S, shY + 22 * S, 4 * S, 0, 6.2832); ctx.fill();

      ctx.fillStyle = '#ffc94d';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-12 * S, -72 * S, 24 * S, 40 * S, 9 * S) : ctx.rect(-12 * S, -72 * S, 24 * S, 40 * S);
      ctx.fill();

      ctx.fillStyle = '#f2c39b';
      ctx.beginPath(); ctx.arc(1 * S, -82 * S, 12 * S, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ff5a6e';
      ctx.beginPath(); ctx.arc(1 * S, -87 * S, 12 * S, Math.PI, 0); ctx.fill();
      ctx.fillRect(1 * S, -89 * S, 15 * S, 4 * S);
      ctx.fillStyle = '#20263d';
      ctx.beginPath(); ctx.arc(7 * S, -81 * S, 1.9 * S, 0, 6.2832); ctx.fill();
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
    drawSky();
    drawRoad();
    var i;
    for (i = 0; i < pickups.length; i++) drawCan(pickups[i]);
    for (i = 0; i < obstacles.length; i++) drawObstacle(obstacles[i]);
    drawPlayer();
    drawParts();
  }

  // ---------- game control
  function startGame() {
    dist = 0; speed = 0; canScore = 0; cans = 0; hearts = 3; combo = 1; level = 1;
    obstacles = []; pickups = []; parts = [];
    spawnTimer = 0.85; flashTimer = 0; roadScroll = 0;
    player.y = groundY; player.vy = 0; player.onGround = true;
    player.slide = 0; player.inv = 0; player.anim = 0; player.slow = 0;
    hudScore.textContent = '0';
    renderHearts();
    state = 'playing';
    overlay.hidden = true;
    panelStart.hidden = true; panelOver.hidden = true; panelPause.hidden = true;
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    beep(520, 0.1, 'square', 0.05);
  }

  function gameOver() {
    state = 'over';
    var s = scoreNow();
    var isBest = s > best;
    if (isBest) saveBest(s);
    finalScore.textContent = s;
    finalBest.textContent = best;
    startBest.textContent = best;
    hudBest.textContent = best;
    newBestEl.hidden = !isBest;
    panelStart.hidden = true; panelPause.hidden = true; panelOver.hidden = false;
    overlay.hidden = false;
    beep(190, 0.3, 'sawtooth', 0.07);
    window.setTimeout(function () { beep(140, 0.36, 'sawtooth', 0.06); }, 170);
  }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    panelStart.hidden = true; panelOver.hidden = true; panelPause.hidden = false;
    overlay.hidden = false;
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    overlay.hidden = true;
    lastT = 0;
  }

  // ---------- input
  var touchStart = null;
  cv.addEventListener('pointerdown', function (e) {
    if (state !== 'playing') return;
    touchStart = { x: e.clientX, y: e.clientY, t: Date.now() };
  });
  cv.addEventListener('pointerup', function (e) {
    if (state !== 'playing' || !touchStart) return;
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
      if (state === 'menu' || state === 'over') startGame(); else jump();
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      slide();
    } else if (k === 'p' || k === 'P' || k === 'Escape') {
      if (state === 'playing') pauseGame(); else if (state === 'paused') resumeGame();
    }
  });

  startBtn.addEventListener('click', startGame);
  againBtn.addEventListener('click', startGame);
  resumeBtn.addEventListener('click', resumeGame);
  pauseBtn.addEventListener('click', function () {
    if (state === 'playing') pauseGame(); else if (state === 'paused') resumeGame();
  });
  muteBtn.addEventListener('click', function () {
    muted = !muted;
    muteBtn.textContent = muted ? '✕' : '♪';
    muteBtn.style.opacity = muted ? '0.55' : '1';
  });
  $('jumpBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); jump(); });
  $('slideBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); slide(); });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === 'playing') pauseGame();
  });

  // ---------- loop
  function loop(t) {
    window.requestAnimationFrame(loop);
    if (!lastT) lastT = t;
    var dt = Math.min((t - lastT) / 1000, 0.05);
    lastT = t;
    if (state === 'playing') {
      update(dt);
    } else {
      clock += dt;
      player.anim += dt * 0.7;
      if (flashTimer > 0) { flashTimer -= dt; if (flashTimer <= 0) flashEl.classList.remove('on'); }
    }
    render();
  }

  loadBest();
  hudBest.textContent = best;
  startBest.textContent = best;
  renderHearts();
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { window.setTimeout(fit, 180); });
  window.requestAnimationFrame(loop);

  window.__runner = {
    start: startGame,
    state: function () { return state; },
    score: scoreNow,
    jump: jump,
    slide: slide,
    hearts: function () { return hearts; },
    cans: function () { return cans; },
    best: function () { return best; },
    pos: function () { return { y: player.y, g: groundY, slide: player.slide, air: !player.onGround }; },
    debug: function () {
      return {
        px: player.x, py: player.y, g: groundY, slide: player.slide, air: !player.onGround, s: S,
        obs: obstacles.map(function (o) { return { type: o.type, x: o.x, w: o.w }; })
      };
    }
  };

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline is best effort */ });
    });
  }
})();
