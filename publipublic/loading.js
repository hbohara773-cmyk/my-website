/* HB LUDO loading screen — self-contained (CSS + HTML inside this file) */
(function () {
  var css = `
#hbl{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;
  background:#080018;overflow:hidden;font-family:'Fredoka',system-ui,sans-serif;
  transition:opacity .6s ease,visibility .6s ease}
#hbl.out{opacity:0;visibility:hidden}
#hbl .bg{position:absolute;inset:-20%;
  background:
   radial-gradient(40% 35% at 20% 25%,rgba(255,45,117,.35),transparent 70%),
   radial-gradient(38% 34% at 80% 30%,rgba(31,214,255,.30),transparent 70%),
   radial-gradient(42% 36% at 70% 80%,rgba(139,61,255,.40),transparent 70%),
   radial-gradient(35% 30% at 25% 80%,rgba(57,255,136,.22),transparent 70%);
  animation:hblDrift 9s ease-in-out infinite alternate;filter:blur(20px)}
@keyframes hblDrift{from{transform:translate3d(-3%,-2%,0) scale(1)}to{transform:translate3d(3%,2%,0) scale(1.12)}}
#hbl .dots{position:absolute;inset:0;opacity:.5;
  background-image:radial-gradient(rgba(255,255,255,.35) 1px,transparent 1.6px);
  background-size:34px 34px;
  -webkit-mask-image:radial-gradient(circle at center,transparent 25%,#000 85%);
  mask-image:radial-gradient(circle at center,transparent 25%,#000 85%);
  animation:hblDots 20s linear infinite}
@keyframes hblDots{to{background-position:34px 34px}}
#hbl .die{position:absolute;width:34px;height:34px;border-radius:9px;
  background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);
  animation:hblFloat 6s ease-in-out infinite}
#hbl .die:nth-of-type(1){left:12%;top:18%;animation-delay:0s}
#hbl .die:nth-of-type(2){right:14%;top:24%;animation-delay:-2s;width:26px;height:26px}
#hbl .die:nth-of-type(3){left:18%;bottom:20%;animation-delay:-4s;width:28px;height:28px}
#hbl .die:nth-of-type(4){right:16%;bottom:16%;animation-delay:-1s}
@keyframes hblFloat{0%,100%{transform:translateY(0) rotate(-12deg)}50%{transform:translateY(-22px) rotate(14deg)}}
#hbl .wrap{position:relative;width:min(78vw,300px);aspect-ratio:1;display:flex;align-items:center;justify-content:center}
#hbl .ring{position:absolute;inset:0;border-radius:50%;
  background:conic-gradient(from 0deg,#ff2d75,#ffe53b,#39ff88,#1fd6ff,#8b3dff,#ff2d75);
  -webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 7px),#000 calc(100% - 6px));
  mask:radial-gradient(farthest-side,transparent calc(100% - 7px),#000 calc(100% - 6px));
  animation:hblSpin 2.4s linear infinite;filter:drop-shadow(0 0 10px rgba(139,61,255,.8))}
#hbl .ring2{position:absolute;inset:14px;border-radius:50%;border:2px dashed rgba(255,255,255,.25);
  animation:hblSpin 14s linear infinite reverse}
@keyframes hblSpin{to{transform:rotate(360deg)}}
#hbl .core{position:absolute;inset:26px;border-radius:50%;
  background:radial-gradient(circle at 50% 35%,#2c1a66,#0d0226 75%);
  box-shadow:inset 0 0 30px rgba(139,61,255,.45);
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center}
#hbl .badge{font-weight:700;font-size:15px;letter-spacing:2px;color:#080018;
  background:linear-gradient(135deg,#ffe53b,#ff9f1c);padding:2px 12px;border-radius:999px;
  box-shadow:0 0 14px rgba(255,229,59,.6)}
#hbl .logo{display:flex;font-weight:700;font-size:clamp(40px,13vw,56px);line-height:1;letter-spacing:2px}
#hbl .logo span{display:inline-block;animation:hblBounce 1.4s ease-in-out infinite;text-shadow:0 0 16px currentColor}
#hbl .logo span:nth-child(1){color:#ff2d75}
#hbl .logo span:nth-child(2){color:#39ff88;animation-delay:.15s}
#hbl .logo span:nth-child(3){color:#ffe53b;animation-delay:.3s}
#hbl .logo span:nth-child(4){color:#1fd6ff;animation-delay:.45s}
@keyframes hblBounce{0%,100%{transform:translateY(0)}40%{transform:translateY(-8px)}}
#hbl .by{font-size:13px;color:rgba(255,255,255,.75);letter-spacing:1px}
#hbl .by b{color:#ff8ad0;font-weight:700}
#hbl .ld{font-size:11px;color:rgba(255,255,255,.5);letter-spacing:3px;text-transform:uppercase}
#hbl .ld i{font-style:normal;animation:hblBlink 1.2s infinite}
#hbl .ld i:nth-child(2){animation-delay:.2s}#hbl .ld i:nth-child(3){animation-delay:.4s}
@keyframes hblBlink{0%,100%{opacity:.2}50%{opacity:1}}
`;
  css += '#hbl .core .logo span{text-shadow:0 2px 0 #0008,0 5px 0 #000a,0 0 18px currentColor}#hbl::after{content:"";position:absolute;left:20%;right:20%;bottom:12%;height:9px;border-radius:9px;background:linear-gradient(90deg,#ff2d75,#ffe53b,#39ff88,#1fd6ff) 0/0 100% no-repeat #ffffff22;box-shadow:0 0 14px #8b3dff;animation:hblBar 1.6s ease-out forwards}@keyframes hblBar{to{background-size:100% 100%}}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var el = document.createElement('div');
  el.id = 'hbl';
  el.innerHTML =
    '<div class="bg"></div><div class="dots"></div>' +
    '<div class="die"></div><div class="die"></div><div class="die"></div><div class="die"></div>' +
    '<div class="wrap"><div class="ring"></div><div class="ring2"></div>' +
    '<div class="core"><div class="badge">HB</div>' +
    '<div class="logo"><span>L</span><span>U</span><span>D</span><span>O</span></div>' +
    '<div class="by">Made By <b>Harish</b></div>' +
    '<div class="ld">Loading<i>.</i><i>.</i><i>.</i></div></div></div>';
  document.documentElement.appendChild(el);

  var start = Date.now(), MIN = 1500, hidden = false;
  function hide() {
    if (hidden) return;
    hidden = true;
    var wait = Math.max(0, MIN - (Date.now() - start));
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); st.remove(); }, 700);
    }, wait);
  }
  window.hbDone = hide;               // index.html calls this when all game scripts are loaded
  setTimeout(hide, 10000);            // safety: never get stuck
})();

/* QR / ?register: game load हुनुअघि नै दर्ता पेज देखाउने */
(function () {
  var q = new URLSearchParams(location.search);
  if (!q.has('register')) return;
  var want = q.get('register');
  var box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:100000;overflow:auto;background:#12082e;color:#fff;font-family:system-ui,sans-serif;padding:20px;box-sizing:border-box;text-align:center';
  function add(tag, text, css) {
    var e = document.createElement(tag);
    e.textContent = text; e.style.cssText = css || '';
    box.appendChild(e); return e;
  }
  add('h2', '🏆 Tournament Registration');
  var wait = add('p', 'खुल्दै छ…');
  document.documentElement.appendChild(box);
  window.hbRegReady = function () { box.remove(); };
  setTimeout(window.hbRegReady, 15000);
  fetch('/tour/api/list').then(function (r) { return r.json(); }).then(function (j) {
    var rows = j.rows || [];
    var t = rows.find(function (x) { return x.id == want; }) ||
      rows.find(function (x) { return x.status === 'open'; }) ||
      rows.find(function (x) { return x.status !== 'completed' && x.status !== 'cancelled'; });
    if (!t) { wait.textContent = 'अहिले कुनै tournament छैन'; setTimeout(window.hbRegReady, 2000); return; }
    wait.remove();
    function when(n) { return n ? new Date(n).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; }
    add('h3', t.name);
    if (t.prize_rs > 0) add('p', '💰 PRIZE POOL Rs ' + Number(t.prize_rs).toLocaleString('en-IN'), 'background:#ffc93c;color:#2a1300;font-size:22px;font-weight:700;padding:14px;border-radius:16px');
    add('p', 'Registration खुल्ने: ' + when(t.reg_open));
    add('p', 'Registration बन्द हुने: ' + when(t.reg_close));
    add('p', 'Game सुरु: ' + when(t.start));
    var b = add('button', '⏳ Register तयार हुँदै…', 'width:100%;padding:15px;font-size:17px;border:0;border-radius:14px;background:#6d45d8;color:#fff;opacity:.7');
    b.disabled = true;
    add('p', t.rules || '', 'white-space:pre-wrap;text-align:left;font-size:14px;opacity:.85');
  }).catch(function () { window.hbRegReady(); });
})();
