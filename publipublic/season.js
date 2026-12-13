// HB Ludo seasons - light version (board, pieces, dice, sounds change by season)
(function () {
  const NAMES = ['Winter', 'Spring', 'Summer', 'Rainy', 'Autumn', 'Hemanta'];
  // main colour, board tint, dice colour, dice dots, game background
  const LOOK = {
    Winter: ['#bfe6ff', '#dcefff', '#eef8ff', '#14539a', '#0b1f3d'],
    Spring: ['#ff9ecb', '#ffeaf4', '#fff0f7', '#b01e66', '#1d3320'],
    Summer: ['#ffc533', '#fff1c4', '#fff6cf', '#a34700', '#4a2408'],
    Rainy: ['#4fd1c5', '#d5eef0', '#e2fbff', '#05606e', '#0a2630'],
    Autumn: ['#ff8a1f', '#ffe6c7', '#ffedd2', '#7a2e05', '#2e1608'],
    Hemanta: ['#c9d4e3', '#e8ecf2', '#f3f1e8', '#4b4a63', '#1c2233'] };
  // sound character: wave, pitch, length, pitch slide
  const VOICE = { Winter: ['sine', 1.7, .3, 1], Spring: ['sine', 1.25, .14, 1.35], Summer: ['triangle', .85, .16, 1],
    Rainy: ['sine', 1.1, .13, .5], Autumn: ['square', .5, .09, .8], Hemanta: ['sine', .75, .35, .97] };

  // real date from our server; ?season=rainy for testing
  let clock = null, saved = 0;
  try { saved = +localStorage.getItem('hbTime') || 0; } catch (e) {}
  function sync() {
    fetch('season.js?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(r => {
      const ms = Date.parse(r.headers.get('date'));
      if (!ms) return;
      clock = ms - performance.now();
      try { localStorage.setItem('hbTime', ms - Date.now()); } catch (e) {}
    }).catch(() => {});
  }
  sync(); addEventListener('online', sync);
  const nepal = () => new Date((clock === null ? Date.now() + saved : clock + performance.now()) + 345 * 60000);
  const test = (new URLSearchParams(location.search).get('season') || '').toLowerCase();
  function seasonNow() {
    const picked = NAMES.find(n => n.toLowerCase() === test);
    if (picked) return picked;
    const d = nepal(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if (md >= 1115 || md <= 114) return 'Hemanta';
    return md <= 314 ? 'Winter' : md <= 514 ? 'Spring' : md <= 714 ? 'Summer' : md <= 914 ? 'Rainy' : 'Autumn';
  }
  const snowing = k => k === 'Winter' || (k === 'Hemanta' && (test === 'hemanta' || [11, 0].includes(nepal().getUTCMonth())));
  window.SEASON = seasonNow();

  // one small picture per season, drawn on any canvas
  function motif(c, k, px, py, r) {
    c.save(); c.translate(px, py); c.fillStyle = c.strokeStyle = LOOK[k][0]; c.lineWidth = Math.max(1, r * .22);
    const dot = (a, b, q) => { c.beginPath(); c.arc(a, b, q, 0, 7); c.fill(); };
    if (k === 'Winter') { c.strokeStyle = '#fff'; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 1.047; c.moveTo(-Math.cos(a) * r, -Math.sin(a) * r); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }
    else if (k === 'Spring' || k === 'Summer') {
      const n = k === 'Spring' ? 5 : 8;
      for (let i = 0; i < n; i++) dot(Math.cos(i * 6.283 / n) * r * .65, Math.sin(i * 6.283 / n) * r * .65, r * (k === 'Spring' ? .42 : .2));
      c.fillStyle = k === 'Spring' ? '#ffe04a' : '#ff9d00'; dot(0, 0, r * .42);
    } else if (k === 'Autumn') { c.rotate(-.7); c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r, r, 0); c.quadraticCurveTo(0, r, -r, 0); c.fill(); }
    else { c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r, r * .3, 0, r * .8); c.quadraticCurveTo(-r, r * .3, 0, -r); c.fill(); c.fillStyle = '#fff'; dot(-r * .2, r * .2, r * .18); }
    c.restore();
  }

  // ---------- board (painted once, so no lag) ----------
  const plainBoard = window.board;
  window.board = function (W) {
    plainBoard(W);
    const k = window.SEASON, c = base.getContext('2d'), s = W / 15, L = LOOK[k];
    c.save();
    c.globalCompositeOperation = 'multiply'; c.fillStyle = L[1]; c.fillRect(0, 0, W, W);
    c.globalCompositeOperation = 'source-over';
    BO.forEach(([a, b]) => [[.4, .4], [5.6, .4], [.4, 5.6], [5.6, 5.6]].forEach(([p, q]) => motif(c, k, (a + p) * s, (b + q) * s, s * .34)));
    [8, 21, 34, 47].forEach(n => motif(c, k, (T[n][0] + .8) * s, (T[n][1] + .22) * s, s * .2));
    c.strokeStyle = L[0]; c.lineWidth = s * .2; c.strokeRect(s * .1, s * .1, W - s * .2, W - s * .2);
    c.restore();
  };

  // ---------- pieces ----------
  const plainPawn = window.pawn;
  window.pawn = function (cx, cy, r, s, hl, t) {
    plainPawn(cx, cy, r, s, hl, t);
    const k = window.SEASON;
    x.save(); x.strokeStyle = LOOK[k][0]; x.lineWidth = r * .14;
    x.beginPath(); x.ellipse(cx, cy + r * .68, r * .74, r * .2, 0, 0, 3.15); x.stroke();
    if (k === 'Winter') { x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy - r * .58, r * .38, 3.14, 6.29); x.fill(); x.beginPath(); x.arc(cx, cy - r * .98, r * .12, 0, 7); x.fill(); }
    else motif(x, k, cx + r * .22, cy - r * .72, r * .26);
    x.restore();
  };

  // ---------- dice, frame and background ----------
  const game = document.getElementById('game');
  const style = document.createElement('style'); document.head.appendChild(style);
  function paint(k) {
    const [main, , die, pip, bg] = LOOK[k];
    style.textContent = `#game{background:radial-gradient(ellipse at 50% 40%,${main}33,transparent 65%),${bg}}
#game::before{border-color:${main};box-shadow:0 0 14px ${main}}
#game .die{background:linear-gradient(145deg,#fff,${die})}#game .die i.p{background:${pip}}
#game #cv{box-shadow:0 0 0 3px #fff3,0 0 0 6px ${main},0 0 18px ${main}}`;
    if (typeof base !== 'undefined') base.width = 0; // repaint the board
  }

  // ---------- light effects ----------
  const layer = () => { const e = document.createElement('canvas'); e.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:3'; game.appendChild(e); return e; };
  const still = layer(), moving = layer(), g = moving.getContext('2d');
  const bits = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), s: .7 + Math.random() * .6, p: Math.random() * 7 }));
  let key = '', last = 0, checked = 0, W = 0, H = 0, flash = 0, nextFlash = 0, slow = 0;

  function decorate(k) { // drawn only when season or size changes
    const cv = document.getElementById('cv');
    W = game.clientWidth; H = game.clientHeight;
    const now = k + W + 'x' + H + ':' + cv.offsetTop;
    if (now === key) return;
    key = now; still.width = moving.width = W; still.height = moving.height = H;
    const c = still.getContext('2d'), bx = cv.offsetLeft, by = cv.offsetTop, bw = cv.offsetWidth, bh = cv.offsetHeight;
    for (let i = 8, n = 0; i < bw; i += 18, n++) {
      if (snowing(k)) { c.fillStyle = '#eef7ff'; [by - 2, by + bh + 4].forEach(y => { c.beginPath(); c.ellipse(bx + i, y, 12, 3 + n % 3, 0, 0, 7); c.fill(); }); }
      else { motif(c, k, bx + i, by - 6, 4 + n % 3); motif(c, k, bx + i, by + bh + 7, 4 + (n + 1) % 3); }
    }
    for (let i = 0; i < 16; i++) motif(c, k, 16 + (i * 97) % (W - 32), H - 14 - (i * 37) % (H * .12), 4 + i % 4);
  }

  function frame(t) {
    requestAnimationFrame(frame);
    if (!game.classList.contains('on') || document.hidden) return hush();
    if (t - last < 50) return; // 20 pictures a second is enough
    const dt = Math.min(.1, (t - last) / 1000);
    slow = last && t - last > 90 ? Math.min(40, slow + 1) : Math.max(0, slow - .2);
    last = t;
    if (t - checked > 1000) {
      checked = t;
      const k = seasonNow();
      if (k !== window.SEASON || !style.textContent) { window.SEASON = k; paint(k); }
      decorate(k);
    }
    const k = window.SEASON;
    ambience(k, t);
    g.clearRect(0, 0, W, H);
    const wind = Math.max(0, Math.sin(t / 33000)) ** 6;
    let n = k === 'Winter' ? 36 : k === 'Rainy' ? 28 : snowing(k) ? 26 : k === 'Hemanta' ? 8 : 14;
    if (slow > 15) n = Math.ceil(n / 2); // weak phone: draw less
    g.fillStyle = '#fff'; g.strokeStyle = 'rgba(180,220,255,.65)'; g.lineWidth = 1.2;
    for (let i = 0; i < n; i++) {
      const b = bits[i];
      const vy = k === 'Rainy' ? 260 : k === 'Summer' ? -10 : k === 'Hemanta' && !snowing(k) ? 6 : 30;
      b.y = (b.y + vy * b.s * dt / H + 1) % 1;
      b.x = (b.x + (Math.sin(t / 1100 + b.p) * 12 + wind * 80) * dt / W + 1) % 1;
      const px = b.x * W, py = b.y * H;
      if (k === 'Rainy') { g.beginPath(); g.moveTo(px, py); g.lineTo(px - 2 - wind * 5, py - 10 * b.s); g.stroke(); }
      else if (snowing(k) || k === 'Hemanta') { g.globalAlpha = snowing(k) ? .85 : .3; g.beginPath(); g.arc(px, py, 2.4 * b.s, 0, 7); g.fill(); }
      else motif(g, k, px, py, (k === 'Summer' ? 2 : 5) * b.s);
    }
    g.globalAlpha = 1;
    if (k === 'Rainy') {
      if (!nextFlash) nextFlash = t + 20000;
      if (t > nextFlash) { flash = t; nextFlash = t + 45000 + Math.random() * 40000; puff(120, 2.5, .12, 'lowpass', 1); }
      if (t - flash < 200) { g.fillStyle = 'rgba(220,235,255,.18)'; g.fillRect(0, 0, W, H); }
    }
  }

  // ---------- sounds ----------
  let ac2, noise, hum, vol, filt, next = 0;
  function ready() {
    const a = audio();
    if (!a) return false;
    if (a !== ac2) {
      ac2 = a; noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      hum = a.createBufferSource(); hum.buffer = noise; hum.loop = true;
      filt = a.createBiquadFilter(); vol = a.createGain(); vol.gain.value = 0;
      hum.connect(filt).connect(vol).connect(a.destination); hum.start();
    }
    return true;
  }
  function note(f, at, len, loud, type, slide) {
    const o = ac2.createOscillator(), v = ac2.createGain(), n = ac2.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * slide, n + len);
    v.gain.setValueAtTime(loud, n); v.gain.exponentialRampToValueAtTime(.001, n + len);
    o.connect(v).connect(ac2.destination); o.start(n); o.stop(n + len + .02);
  }
  function puff(freq, len, loud, type, at) { // short noise: crunch, splash, rustle, thunder
    if (!ac2) return;
    const src = ac2.createBufferSource(), f = ac2.createBiquadFilter(), v = ac2.createGain(), n = ac2.currentTime + (at || 0);
    src.buffer = noise; f.type = type; f.frequency.value = freq;
    v.gain.setValueAtTime(loud, n); v.gain.exponentialRampToValueAtTime(.001, n + Math.min(len, 1.9));
    src.connect(f).connect(v).connect(ac2.destination); src.start(n); src.stop(n + Math.min(len, 1.9));
  }
  const hush = () => { if (vol) vol.gain.value = 0; };
  document.addEventListener('visibilitychange', () => { hush(); if (!document.hidden) sync(); });

  // every game sound (dice, move, capture, star, open, turn, home, win)
  const TUNE = { dice: [300, 420, 260], step: [640], kill: [300, 150], win: [523, 659, 784, 1047], turn: [1175, 1568], timer: [1046, 784, 1046], open: [392, 523, 784], safe: [988, 1319, 1568], home: [784, 988, 1175, 1568, 2093], out: [200, 120] };
  window.snd = function (name) {
    if (!TUNE[name] || !ready()) return;
    const k = window.SEASON, [type, pitch, len, slide] = VOICE[k];
    const loud = type === 'square' ? .07 : .17;
    TUNE[name].forEach((f, i) => note(f * pitch, i * (name === 'timer' ? .3 : .09), len, loud, type, slide));
    if (name === 'dice' || name === 'kill' || name === 'step') {
      const tex = { Winter: [3500, 'highpass'], Spring: [1800, 'bandpass'], Summer: [900, 'bandpass'], Rainy: [1200, 'lowpass'], Autumn: [2500, 'highpass'], Hemanta: [600, 'lowpass'] }[k];
      puff(tex[0], name === 'kill' ? .45 : .09, name === 'step' ? .05 : .14, tex[1]);
    }
  };

  // soft background, different in each season
  function ambience(k, t) {
    if (!ready()) return;
    const set = { Winter: ['bandpass', 420 + 220 * Math.sin(t / 2300), 6, .035], Hemanta: ['lowpass', 260, 1, .012], Spring: ['lowpass', 500, 1, 0],
      Summer: ['bandpass', 5200, 9, Math.sin(t / 70) > 0 ? .006 : .002], Rainy: ['lowpass', 2200, .7, .018], Autumn: ['lowpass', 400, 1, .006] }[k];
    filt.type = set[0]; filt.frequency.value = set[1]; filt.Q.value = set[2]; vol.gain.value = set[3];
    if (t < next) return;
    next = t + 4000 + Math.random() * 5000;
    if (k === 'Spring') for (let i = 0; i < 4; i++) note(2400 + Math.random() * 900, i * .14, .09, .025, 'sine', 1.5);
    else if (k === 'Summer') { note(900, 0, .18, .025, 'sine', 1.25); note(720, .3, .3, .025, 'sine', .9); }
    else if (k === 'Rainy') { for (let i = 0; i < 3; i++) note(1100 + Math.random() * 600, i * .27, .07, .025, 'sine', .45); next = t + 1800; }
    else if (k === 'Autumn') { for (let i = 0; i < 5; i++) puff(3200, .12, .02, 'highpass', i * .11); }
    else if (k === 'Hemanta') for (let i = 0; i < 6; i++) note(4100, i * .09, .04, .008, 'sine', 1);
  }
  requestAnimationFrame(frame);
})();
