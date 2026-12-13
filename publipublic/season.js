// HB Ludo - season system (game screen only, no text, never blocks taps)
(function () {
  // Season by Nepal date (UTC+5:45), taken from the phone clock for now
  let base = null, saved = 0;
  try { saved = +localStorage.getItem('hbTime') || 0; } catch (e) {}
  const now = () => base === null ? Date.now() + saved : base + performance.now();
  function sync() {
    fetch('season.js?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(r => {
      const ms = Date.parse(r.headers.get('date'));
      if (!ms) return;
      base = ms - performance.now();
      try { localStorage.setItem('hbTime', ms - Date.now()); } catch (e) {}
    }).catch(() => {});
  }
  sync(); addEventListener('online', sync); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  const nepal = () => new Date(now() + 345 * 60000);
  const test = (new URLSearchParams(location.search).get('season') || '').toLowerCase(); // ?season=rainy
  function seasonNow() {
    const picked = ['Winter', 'Spring', 'Summer', 'Rainy', 'Autumn', 'Hemanta'].find(n => n.toLowerCase() === test);
    if (picked) return picked;
    const d = nepal(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if (md >= 315 && md <= 514) return 'Spring';
    if (md >= 515 && md <= 714) return 'Summer';
    if (md >= 715 && md <= 914) return 'Rainy';
    if (md >= 915 && md <= 1114) return 'Autumn';
    if (md >= 1115 || md <= 114) return 'Hemanta';
    return 'Winter';
  }

  const game = document.getElementById('game');
  const cv = document.getElementById('cv');
  const c = document.createElement('canvas'); // weather layer, in front of the board
  c.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:3';
  game.appendChild(c);
  const g = c.getContext('2d');
  const rnd = (a, b) => a + Math.random() * (b - a);

  // one soft snowflake picture, reused (light on the phone)
  const flake = document.createElement('canvas'); flake.width = flake.height = 32;
  const fx = flake.getContext('2d'), fg = fx.createRadialGradient(16, 16, 0, 16, 16, 16);
  fg.addColorStop(0, 'rgba(255,255,255,1)'); fg.addColorStop(.45, 'rgba(255,255,255,.95)');
  fg.addColorStop(.7, 'rgba(175,200,235,.45)'); fg.addColorStop(1, 'rgba(175,200,235,0)');
  fx.fillStyle = fg; fx.fillRect(0, 0, 32, 32);

  // three depths: far (small, slow) to near (big, fast)
  const make = (n, size, speed, alpha) => Array.from({ length: n }, () => ({
    x: Math.random(), y: Math.random(), s: size * rnd(.75, 1.25), v: speed * rnd(.8, 1.2),
    a: alpha, p: rnd(0, 7), w: rnd(700, 1600), sway: rnd(5, 16) }));
  const layers = [make(95, 3.2, 20, .65), make(48, 5.8, 33, .9), make(14, 9.5, 50, .8)];
  const dew = [[.035,.1],[.04,.31],[.965,.24],[.035,.79],[.965,.74],[.06,.94],[.94,.93]];
  let bolt = -999, nextBolt = 0;
  let last = 0, gustStart = 0, nextGust = 0, power = 1;

  // soft fog patch with no hard edges
  function fog(x, y, rx, ry, a) {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    f.addColorStop(0, 'rgba(215,228,245,' + a + ')'); f.addColorStop(.6, 'rgba(215,228,245,' + a * .45 + ')');
    f.addColorStop(1, 'rgba(215,228,245,0)');
    g.fillStyle = f; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
  }

  // uneven snow resting on a board edge
  function drift(x0, y, w, high) {
    g.beginPath(); g.moveTo(x0, y + 1);
    for (let i = 0; i <= w; i += 4) {
      const edge = Math.min(1, i / 24, (w - i) / 24);
      const h = high * (.6 + .25 * Math.sin(i * .061) + .15 * Math.sin(i * .19 + 2));
      g.lineTo(x0 + i, y - h * edge);
    }
    g.lineTo(x0 + w, y + 1);
    g.quadraticCurveTo(x0 + w / 2, y + 4, x0, y + 1);
    const s = g.createLinearGradient(0, y - high, 0, y + 3);
    s.addColorStop(0, '#fff'); s.addColorStop(1, '#c4d8f2');
    g.fillStyle = s; g.fill();
  }

  // six-arm snow crystal picture
  const star = document.createElement('canvas'); star.width = star.height = 48;
  const sx = star.getContext('2d'); sx.translate(24, 24);
  sx.strokeStyle = '#fff'; sx.lineWidth = 2.6; sx.lineCap = 'round'; sx.shadowColor = '#7fb2ee'; sx.shadowBlur = 4;
  for (let i = 0; i < 6; i++) {
    sx.rotate(Math.PI / 3); sx.beginPath(); sx.moveTo(0, 0); sx.lineTo(0, -19);
    [8, 13].forEach(y => { sx.moveTo(-5, -y - 4); sx.lineTo(0, -y); sx.lineTo(5, -y - 4); }); sx.stroke();
  }
  const crystals = make(12, 12, 26, .9);

  // frost on the board: drawn once, then reused
  let ice = null;
  function frost(w, h) {
    if (ice && ice.key === w + 'x' + h) return ice;
    ice = document.createElement('canvas'); ice.width = w * 2; ice.height = h * 2; ice.key = w + 'x' + h;
    const i = ice.getContext('2d'); i.scale(2, 2);
    i.beginPath(); i.roundRect ? i.roundRect(0, 0, w, h, 16) : i.rect(0, 0, w, h); i.clip();
    i.fillStyle = 'rgba(110,175,255,.09)'; i.fillRect(0, 0, w, h); // cold blue light
    [[0, 0], [w, 0], [0, h], [w, h]].forEach(([x, y]) => {
      const r = w * .24, f = i.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, 'rgba(235,247,255,.85)'); f.addColorStop(.45, 'rgba(210,235,255,.35)'); f.addColorStop(1, 'rgba(210,235,255,0)');
      i.fillStyle = f; i.fillRect(0, 0, w, h);
      i.strokeStyle = 'rgba(255,255,255,.75)'; i.lineWidth = .7;
      for (let n = 0; n < 16; n++) {
        const a = Math.atan2(h / 2 - y, w / 2 - x) + rnd(-.8, .8), len = rnd(14, 46);
        const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
        i.beginPath(); i.moveTo(x, y); i.lineTo(ex, ey);
        for (let m = .35; m < 1; m += .2) {
          const px = x + (ex - x) * m, py = y + (ey - y) * m, l = len * .18 * (1 - m * .5);
          [-.9, .9].forEach(d => { i.moveTo(px, py); i.lineTo(px + Math.cos(a + d) * l, py + Math.sin(a + d) * l); });
        }
        i.stroke();
      }
    });
    [[0, 0, 0, 10, 0, 0, w, 10], [0, h, 0, h - 10, 0, h - 10, w, 10], [0, 0, 10, 0, 0, 0, 10, h], [w, 0, w - 10, 0, w - 10, 0, 10, h]]
      .forEach(([a, b, c2, d, x, y, rw, rh]) => {
        const f = i.createLinearGradient(a, b, c2, d);
        f.addColorStop(0, 'rgba(225,242,255,.7)'); f.addColorStop(1, 'rgba(225,242,255,0)');
        i.fillStyle = f; i.fillRect(x, y, rw, rh);
      });
    return ice;
  }

  // small icicles hanging under the board
  function icicles(x0, y, w) {
    for (let i = 14, n = 0; i < w - 14; i += 17, n++) {
      const len = 3 + (n * 7) % 7;
      const f = g.createLinearGradient(0, y, 0, y + len);
      f.addColorStop(0, '#fff'); f.addColorStop(1, 'rgba(150,205,255,.55)');
      g.fillStyle = f; g.beginPath(); g.moveTo(x0 + i - 2.5, y); g.lineTo(x0 + i + 2.5, y); g.lineTo(x0 + i, y + len); g.fill();
    }
  }

  // falling petals, leaves, warm dust and rain
  const things = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(.7, 1.3), p: rnd(0, 7) }));
  const colors = { Spring: ['#ffc1d9', '#fff', '#ff8fbc'], Autumn: ['#ffb300', '#f4731c', '#d9531e'], Summer: ['#ffe9a8'] };

  function leaf(px, py, size, angle, color) {
    g.save(); g.translate(px, py); g.rotate(angle); g.fillStyle = color;
    g.beginPath(); g.moveTo(-size, 0); g.quadraticCurveTo(0, -size * .75, size, 0); g.quadraticCurveTo(0, size * .75, -size, 0); g.fill(); g.restore();
  }
  function flower(px, py, r, color) {
    g.fillStyle = color;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(px + Math.cos(i * 1.256) * r, py + Math.sin(i * 1.256) * r, r * .75, 0, 7); g.fill(); }
    g.fillStyle = '#ffd42a'; g.beginPath(); g.arc(px, py, r * .7, 0, 7); g.fill();
  }

  // ---------- sound (made by code, kept soft) ----------
  let au, gain, filter, noise, nextCall = 0;
  function setupSound() {
    const a = typeof audio === 'function' && audio();
    if (!a || a === au) return !!au;
    au = a; noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = noise; src.loop = true;
    filter = a.createBiquadFilter(); gain = a.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(a.destination); src.start();
    return true;
  }
  function chirp(high) {
    for (let i = 0; i < 3; i++) {
      const o = au.createOscillator(), v = au.createGain(), n = au.currentTime + i * .16, f = high * rnd(.9, 1.15);
      o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * 1.45, n + .08);
      v.gain.setValueAtTime(.0001, n); v.gain.exponentialRampToValueAtTime(.035, n + .02); v.gain.exponentialRampToValueAtTime(.0001, n + .11);
      o.connect(v).connect(au.destination); o.start(n); o.stop(n + .12);
    }
  }
  function thunder() {
    const src = au.createBufferSource(), f = au.createBiquadFilter(), v = au.createGain(), n = au.currentTime + 1;
    src.buffer = noise; src.loop = true; f.type = 'lowpass'; f.frequency.value = 130;
    v.gain.setValueAtTime(.0001, n); v.gain.exponentialRampToValueAtTime(.5, n + .2); v.gain.exponentialRampToValueAtTime(.0001, n + 3);
    src.connect(f).connect(v).connect(au.destination); src.start(n); src.stop(n + 3.1);
  }
  function ambience(season, t, wind, heavy) {
    if (!setupSound()) return;
    const set = { Winter: ['lowpass', 500, .07], Hemanta: ['lowpass', 380, .045], Spring: ['lowpass', 600, .025],
      Summer: ['lowpass', 450, .03], Rainy: ['highpass', 1100, .035 + .04 * heavy], Autumn: ['bandpass', 2200, .03] }[season];
    filter.type = set[0]; filter.frequency.value = set[1] * (1 + wind * .4);
    gain.gain.setTargetAtTime(set[2] * (1 + wind * 1.3 + .25 * Math.sin(t / 2900)), au.currentTime, .6);
    if ((season === 'Spring' || season === 'Summer') && t > nextCall) { chirp(season === 'Spring' ? 2600 : 1900); nextCall = t + rnd(4000, 10000); }
  }
  const hush = () => { if (gain) gain.gain.setTargetAtTime(0, au.currentTime, .2); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

  // small seasonal mark on each piece (colour stays clear)
  const plain = window.pawn;
  if (plain) window.pawn = function (cx, cy, r, s, hl, t) {
    plain(cx, cy, r, s, hl, t);
    const k = window.SEASON, top = cy - r * .8;
    x.save();
    if (k === 'Winter') { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, top, r * .33, r * .17, 0, 0, 7); x.fill(); }
    else if (k === 'Spring') { x.fillStyle = '#ffd1e6'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(cx + Math.cos(i * 1.256) * r * .15, top + Math.sin(i * 1.256) * r * .15, r * .11, 0, 7); x.fill(); } }
    else if (k === 'Autumn') { x.fillStyle = '#ff9d1e'; x.beginPath(); x.ellipse(cx + r * .1, top, r * .3, r * .13, -.6, 0, 7); x.fill(); }
    else if (k === 'Summer') { x.fillStyle = '#fff6b0'; x.beginPath(); x.arc(cx - r * .12, cy - r * .57, r * .11, 0, 7); x.fill(); }
    else if (k) { x.fillStyle = 'rgba(225,245,255,.95)'; x.beginPath(); x.arc(cx + r * .14, cy - r * .5, r * .1, 0, 7); x.arc(cx - r * .2, cy + r * .4, r * .09, 0, 7); x.fill(); }
    x.restore();
  };

  function frame(t) {
    requestAnimationFrame(frame);
    if (!game.classList.contains('on')) { nextGust = 0; hush(); return; }
    if (t - last < 33) return; // 30 fps saves battery
    const dt = Math.min(.1, (t - last) / 1000); last = t;
    const W = game.clientWidth, H = game.clientHeight;
    const q = Math.min(2, window.devicePixelRatio || 1); // sharp picture
    if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) {
      c.width = Math.round(W * q); c.height = Math.round(H * q);
      c.style.width = W + 'px'; c.style.height = H + 'px';
    }
    g.setTransform(q, 0, 0, q, 0, 0);
    g.clearRect(0, 0, W, H);
    window.SEASON = seasonNow();
    const season = window.SEASON;

    // cold wind: first after 20s, then every 3-4 minutes, lasts 10s
    if (!nextGust) nextGust = t + 20000;
    if (t >= nextGust) { gustStart = t; power = rnd(.5, 1.4); nextGust = t + rnd(180000, 240000); }
    const u = (t - gustStart) / 10000;
    const wind = gustStart && u < 1 ? Math.sin(u * Math.PI) * power : 0;

    const heavy = .5 + .5 * Math.sin(t / 37000);
    ambience(season, t, wind, heavy);
    const cold = season === 'Winter' || season === 'Hemanta';
    const gr = game.getBoundingClientRect(), k = W / gr.width, r = cv.getBoundingClientRect();
    const bx = (r.left - gr.left) * k, by = (r.top - gr.top) * k, bw = r.width * k, bh = r.height * k;

    if (cold || season === 'Rainy') {
    // fog only above and below the board
    const move = k => Math.sin(t / k) * W * .25 + wind * 50;
    fog(W * .35 + move(19000), H * .07, W * .7, H * .1, .12);
    fog(W * .65 - move(27000), H * .87, W * .75, H * .15, .15);
    fog(W * .3 + move(23000), H * .96, W * .7, H * .12, .13);

    }
    if (season === 'Hemanta' || season === 'Rainy') {
    // dew drops on the frame
    dew.forEach(([a, b]) => {
      g.fillStyle = 'rgba(170,215,255,.4)'; g.beginPath(); g.ellipse(a * W, b * H, 2, 2.8, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.fillRect(a * W - 1, b * H - 1.5, 1.2, 1.2);
    });

    }
    const month = nepal().getUTCMonth();
    if (season === 'Winter' || (season === 'Hemanta' && (month === 11 || month === 0 || test === 'hemanta'))) {
    g.drawImage(frost(Math.round(bw), Math.round(bh)), bx, by, bw, bh);
    drift(bx + 8, by - 1, bw - 16, 9);
    icicles(bx, by + bh + 8, bw);
    game.querySelectorAll('.pod').forEach(el => {
      const p = el.getBoundingClientRect();
      if (p.width) drift((p.left - gr.left) * k + 12, (p.top - gr.top) * k + 1, p.width * k - 24, 5);
    });
    drift(bx + 20, by + bh + 7, bw - 40, 4);

    const amount = .85 + .15 * Math.sin(t / 47000); // sometimes less, sometimes more
    layers.forEach((layer, d) => {
      const count = Math.round(layer.length * amount);
      for (let i = 0; i < count; i++) {
        const f = layer[i];
        f.y += f.v * (1 + wind * .5) * dt / H;
        f.x += (Math.sin(t / f.w + f.p) * f.sway + wind * (40 + d * 45)) * dt / W;
        if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
        f.x = (f.x + 1) % 1;
        g.globalAlpha = f.a;
        g.drawImage(flake, f.x * W - f.s / 2, f.y * H - f.s / 2, f.s, f.s);
      }
    });
    crystals.forEach((f, i) => {
      f.y += f.v * (1 + wind * .5) * dt / H;
      f.x = (f.x + (Math.sin(t / f.w + f.p) * f.sway + wind * 80) * dt / W + 1) % 1;
      if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
      g.save(); g.globalAlpha = f.a; g.translate(f.x * W, f.y * H); g.rotate(t / (900 + i * 130) + f.p);
      g.drawImage(star, -f.s / 2, -f.s / 2, f.s, f.s); g.restore();
    });
    g.globalAlpha = 1;
      if (season === 'Winter') layers.forEach(l => l.forEach(f => {
        g.drawImage(flake, ((1.37 - f.x) % 1) * W, ((f.y + .5) % 1) * H, f.s, f.s);
      }));
      return;
    }
    if (cold) return; // November: only fog and dew

    if (season === 'Summer' || season === 'Autumn') { // warm sunlight from one corner
      const sun = g.createRadialGradient(W * .1, 0, 0, W * .1, 0, H * .65);
      const tone = season === 'Summer' ? '255,205,80,' : '255,165,45,';
      sun.addColorStop(0, 'rgba(' + tone + (.3 + .05 * Math.sin(t / 3000)) + ')'); sun.addColorStop(1, 'rgba(' + tone + '0)');
      g.fillStyle = sun; g.fillRect(0, 0, W, H);
    }

    if (season === 'Rainy') {
      const count = Math.round(40 + 50 * heavy), lean = 2 + wind * 9;
      g.strokeStyle = 'rgba(175,210,255,.6)'; g.lineWidth = 1.1; g.beginPath();
      for (let i = 0; i < count; i++) {
        const q2 = things[i];
        q2.y += 620 * q2.s * dt / H; q2.x = (q2.x + lean * 40 * dt / W) % 1;
        if (q2.y > 1) { q2.y = -.03; q2.x = Math.random(); }
        g.moveTo(q2.x * W, q2.y * H); g.lineTo(q2.x * W - lean, q2.y * H - 13 * q2.s);
      }
      g.stroke();
      g.strokeStyle = 'rgba(190,230,255,' + (.45 + .2 * Math.sin(t / 600)) + ')'; g.lineWidth = 3;
      g.strokeRect(bx - 5, by - 5, bw + 10, bh + 10); // wet shine on the rim
      if (!nextBolt) nextBolt = t + 15000;
      if (t > nextBolt) { bolt = t; nextBolt = t + rnd(35000, 80000); if (au) thunder(); }
      if (t - bolt < 260) { g.fillStyle = 'rgba(225,235,255,' + .28 * (1 - (t - bolt) / 260) + ')'; g.fillRect(0, 0, W, H); }
      return;
    }

    // petals, leaves or sunny dust
    const list = colors[season], count = season === 'Summer' ? 18 : Math.round(20 + 10 * heavy);
    for (let i = 0; i < count; i++) {
      const q2 = things[i];
      q2.y += (season === 'Summer' ? -9 : 34) * q2.s * dt / H;
      q2.x = (q2.x + (Math.sin(t / 900 + q2.p) * 22 + wind * 120) * dt / W + 1) % 1;
      q2.y = (q2.y + 1) % 1;
      g.globalAlpha = season === 'Summer' ? .5 : .9;
      leaf(q2.x * W, q2.y * H, (season === 'Summer' ? 2 : season === 'Spring' ? 4.5 : 7) * q2.s, t / 700 * q2.s + q2.p, list[i % list.length]);
    }
    g.globalAlpha = 1;

    // decoration just outside the board
    for (let i = 0, n = 0; i <= bw; i += 14, n++) {
      const sway = Math.sin(t / 700 + n) * (.25 + wind * .5);
      [by - 6, by + bh + 6].forEach((y, side) => {
        if (season === 'Autumn') { if (side) leaf(bx + i, y + (n % 3) * 2, 7, n * 2.1, list[n % 3]); return; }
        leaf(bx + i, y, 8, sway + (n % 2 ? .5 : -.5), season === 'Spring' ? '#4fc24a' : '#3c9d35');
        if (season === 'Spring' && n % 3 === 0) flower(bx + i, y, 3.2, list[n % 2 ? 0 : 2]);
      });
    }
  }
  requestAnimationFrame(frame);
})();
