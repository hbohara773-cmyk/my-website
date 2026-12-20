// Vortex Zone — client. Board, pieces and movement are the HB Ludo originals; dice faces/sounds are Vortex's own.
(function () {
'use strict';
const WA = '9779868506386', PACKS = [100, 200, 300, 500, 1000], ENTRIES = [10, 20, 30, 40, 50, 100, 200, 300, 500, 1000];
const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const Q = s => document.querySelector(s), E = s => esc(String(s == null ? '' : s));
const prize = (c, n) => Math.floor(c * n * 90 / 100);
// ---------- HB Ludo board data (same as the original game) ----------
const C = ['#ef3b3b', '#2fb84a', '#f7c815', '#2b86e8'], D = ['#8e1414', '#0f6a22', '#a07a00', '#0d4a99'], CN = ['Red', 'Green', 'Yellow', 'Blue'];
const T = "1,6 2,6 3,6 4,6 5,6 6,5 6,4 6,3 6,2 6,1 6,0 7,0 8,0 8,1 8,2 8,3 8,4 8,5 9,6 10,6 11,6 12,6 13,6 14,6 14,7 14,8 13,8 12,8 11,8 10,8 9,8 8,9 8,10 8,11 8,12 8,13 8,14 7,14 6,14 6,13 6,12 6,11 6,10 6,9 5,8 4,8 3,8 2,8 1,8 0,8 0,7 0,6".split(' ').map(p => p.split(',').map(Number));
const ST = [0, 13, 26, 39], BO = [[0, 0], [9, 0], [9, 9], [0, 9]], HC = (s, k) => [[1 + k, 7], [7, 1 + k], [13 - k, 7], [7, 13 - k]][s];
const F = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const abs = (s, p) => (ST[s] + p) % 52, cur = g => g.seats[g.turn];
const mv = (g, s) => [0, 1, 2, 3].filter(k => { const p = g.t[s][k]; return p < 0 ? g.roll == 6 : p + g.roll <= 56; });
const EMO = ['😀', '😂', '😎', '😡', '😭', '👍', '🔥', '🎉'], MSG = ['Hello!', 'Good luck!', 'Nice move!', 'Well played!', 'Hurry up!', 'Oops!', 'Thanks!', 'Good game!'];
const TURN = 15000;
let me = null, authP = null, V = { off: 0, busy: false, err: '', mov: [], rn: 2, t: [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]], names: [], players: [] };

// ---------- styles + home button ----------
const css = document.createElement('style');
css.textContent = `
#home .vxb{margin-top:auto;flex:none;width:100%;display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:18px;border:2px solid #8b5cff;background:linear-gradient(120deg,#160a3a,#2a1470 55%,#120834);color:#fff;font-weight:700;text-align:left;box-shadow:0 0 20px rgba(139,92,255,.55)}
#home .tour{margin-top:0}
.vxi{width:44px;height:44px;border-radius:12px;background:#5b32d6;display:grid;place-items:center;flex:none}
.vxt{display:flex;flex-direction:column;line-height:1.05}.vxt b{font-size:21px;letter-spacing:1px}.vxt small{color:#c9b3ff;font-size:12px;letter-spacing:2px}
.vxon{margin-left:auto;font-style:normal;font-size:11px;color:#2dff88;background:rgba(0,120,50,.3);padding:4px 9px;border-radius:9px;font-weight:700}
#vx .vxh{display:flex;flex-direction:column;line-height:1.05;text-align:left}#vx .vxh b{font-size:22px;letter-spacing:1px}#vx .vxh small{color:#c9b3ff;font-size:12px;letter-spacing:2px}
.vxbal{font-size:42px;font-weight:700;color:#ffd45a;text-shadow:0 0 14px #ffb800}
.vxuid{font-size:22px;letter-spacing:3px;color:#0ef;user-select:all}
.vxcp{border:1px solid #0ef;background:transparent;color:#0ef;border-radius:10px;padding:5px 10px;font-size:13px}
.vxg2{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%}
.vxe{border:2px solid #8b5cff;border-radius:16px;background:#150a3a;color:#fff;padding:12px 6px;font-size:20px;font-weight:700;box-shadow:0 0 12px rgba(139,92,255,.5);animation:vxin .45s both}
.vxe small{display:block;font-size:12px;color:#ffd45a;font-weight:500}.vxe:disabled{opacity:.35;box-shadow:none}.vxe:active{transform:scale(.97)}
.vxg2 .vxe:nth-child(2){animation-delay:.04s}.vxg2 .vxe:nth-child(3){animation-delay:.08s}.vxg2 .vxe:nth-child(4){animation-delay:.12s}.vxg2 .vxe:nth-child(5){animation-delay:.16s}.vxg2 .vxe:nth-child(6){animation-delay:.2s}
.vxs{width:100%;padding:11px;border-radius:13px;border:2px solid #0ef;background:#0d0626;color:#fff;font-size:16px}
.vxrow{display:flex;justify-content:space-between;gap:8px;padding:7px 2px;border-bottom:1px solid #0ef3;font-size:13px;text-align:left;align-items:center}
.vxrow small{color:#aaa}.vxlist{width:100%;text-align:left}
.vxspin{width:54px;height:54px;border-radius:50%;border:5px solid #ffffff22;border-top-color:#8b5cff;animation:vxr 1s linear infinite;margin:10px auto}
@keyframes vxr{to{transform:rotate(360deg)}}
@keyframes vxin{from{opacity:0;transform:translateY(16px) scale(.96)}}
/* ---- mode cards ---- */
.vxmodes{display:flex;flex-direction:column;gap:14px;width:100%}
.vxmode{position:relative;overflow:hidden;display:grid;grid-template-columns:66px 1fr;align-items:center;gap:2px 14px;text-align:left;padding:18px 16px;border-radius:24px;border:2px solid var(--c);color:#fff;background:linear-gradient(135deg,var(--a),var(--b));box-shadow:0 0 24px var(--g),inset 0 0 30px rgba(255,255,255,.04);animation:vxin .5s both;transition:transform .15s}
.vxmode:nth-child(2){animation-delay:.1s}.vxmode:active{transform:scale(.97)}
.vxmode i{grid-row:span 2;font-style:normal;font-size:38px;display:grid;place-items:center;width:66px;height:66px;border-radius:20px;background:rgba(255,255,255,.12);box-shadow:inset 0 0 14px rgba(255,255,255,.12)}
.vxmode b{font-size:21px;letter-spacing:.3px}.vxmode small{color:#eadfff;font-size:13px;opacity:.85}
.vxmode::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.18),transparent);transform:skewX(-20deg);animation:vxsh 3.6s infinite}
@keyframes vxsh{0%,55%{left:-60%}100%{left:130%}}
.m1{--c:#ff3fa4;--a:#58105f;--b:#1c0640;--g:rgba(255,63,164,.4)}
.m2{--c:#18e0ff;--a:#064a66;--b:#0a1240;--g:rgba(24,224,255,.4)}
.m3{--c:#8b5cff;--a:#3a1a8f;--b:#12073a;--g:rgba(139,92,255,.45)}
/* ---- player count picker ---- */
.vxseg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%}
.vxseg button{border:2px solid #8b5cff66;background:#120a34;color:#cbbcff;border-radius:16px;padding:10px 4px;font-size:15px;font-weight:700;transition:all .2s}
.vxseg button b{display:block;font-size:24px;color:#fff}
.vxseg button.on{border-color:#ff3fa4;background:linear-gradient(160deg,#5a1060,#25083f);color:#fff;box-shadow:0 0 16px rgba(255,63,164,.55);transform:translateY(-2px)}
/* ---- join code ---- */
.vxjoin{display:flex;gap:8px;justify-content:center;align-items:center}
.vxjoin b{font-size:34px;letter-spacing:4px;color:#ff7ac6;text-shadow:0 0 14px #ff3fa4}
.vxjoin input{width:140px;text-align:center;font-size:34px;font-weight:700;letter-spacing:6px;text-transform:uppercase;border:2px solid #0ef;background:#0d0626;color:#fff;border-radius:16px;padding:8px 4px;box-shadow:0 0 14px rgba(0,238,255,.4)}
/* ---- lobby ---- */
.vxcd{display:flex;gap:7px;justify-content:center;margin:6px 0}
.vxcd span{width:46px;height:58px;display:grid;place-items:center;font-size:30px;font-weight:700;border-radius:14px;background:#0d0626;border:2px solid #8b5cff;color:#fff;box-shadow:0 0 12px rgba(139,92,255,.55);animation:vxin .5s both}
.vxcd span.f{border-color:#ff3fa4;color:#ff7ac6;box-shadow:0 0 12px rgba(255,63,164,.55)}
.vxcd span:nth-child(2){animation-delay:.05s}.vxcd span:nth-child(3){animation-delay:.1s}.vxcd span:nth-child(4){animation-delay:.15s}.vxcd span:nth-child(5){animation-delay:.2s}.vxcd span:nth-child(6){animation-delay:.25s}
.vxslots{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%}
.vxslot{position:relative;min-height:104px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;border-radius:20px;border:2px dashed #8b5cff55;background:rgba(18,8,52,.6);color:#aaa;padding:8px;overflow:hidden}
.vxslot.on{border:2px solid #2dff88;background:linear-gradient(160deg,#0b3a26,#0d0b30);color:#fff;box-shadow:0 0 16px rgba(45,255,136,.4);animation:vxpop .4s both}
@keyframes vxpop{from{transform:scale(.8);opacity:0}}
.vxslot .av{width:46px;height:46px;font-size:22px;border-radius:50%}
.vxslot b{font-size:14px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vxslot em{position:absolute;top:6px;right:6px;font-style:normal;font-size:9px;font-weight:700;background:#ffd45a;color:#3a2600;padding:2px 6px;border-radius:7px}
.vxslot small{font-size:11px;color:#9ff}
.vxdots{display:flex;gap:5px}.vxdots i{width:8px;height:8px;border-radius:50%;background:#8b5cff;animation:vxdt 1.2s infinite}
.vxdots i:nth-child(2){animation-delay:.2s}.vxdots i:nth-child(3){animation-delay:.4s}
@keyframes vxdt{0%,80%,100%{opacity:.25;transform:scale(.7)}40%{opacity:1;transform:scale(1.1)}}
/* ---- searching ---- */
.vxradar{position:relative;width:160px;height:160px;margin:8px auto}
.vxradar i{position:absolute;inset:0;border-radius:50%;border:2px solid #18e0ff;opacity:0;animation:vxrd 2.4s infinite}
.vxradar i:nth-child(2){animation-delay:.8s}.vxradar i:nth-child(3){animation-delay:1.6s}
.vxradar b{position:absolute;inset:55px;border-radius:50%;background:radial-gradient(circle,#fff,#18e0ff 70%);box-shadow:0 0 26px #18e0ff}
@keyframes vxrd{0%{transform:scale(.3);opacity:.9}100%{transform:scale(1);opacity:0}}
.vxq4{display:flex;gap:10px;justify-content:center;margin:6px 0}
.vxq4 span{width:46px;height:46px;border-radius:50%;border:2px dashed #8b5cff66;display:grid;place-items:center;font-size:20px;transition:all .3s}
.vxq4 span.on{border:2px solid #2dff88;background:#0a3a22;box-shadow:0 0 14px #2dff88;transform:scale(1.08)}
.vxcount{font-size:46px;font-weight:700;color:#ffd45a;text-shadow:0 0 14px #ffb800;line-height:1}
/* ---- game ---- */
#vxg{gap:10px;background:radial-gradient(circle at 0 20%,rgba(255,0,170,.25),transparent 40%),radial-gradient(circle at 100% 80%,rgba(0,229,255,.25),transparent 40%),repeating-linear-gradient(0deg,rgba(0,229,255,.07) 0 1px,transparent 1px 34px),repeating-linear-gradient(90deg,rgba(255,0,170,.07) 0 1px,transparent 1px 34px),#080316}
#vxg::before{content:"";position:absolute;inset:6px;border:2px solid #0ef;border-radius:22px;box-shadow:0 0 14px #0ef,inset 0 0 22px rgba(255,0,170,.45);pointer-events:none}
#vxg>.row,#vxg>.vxpods,#vxg>#vxcv,#vxg>#vxinfo,#vxg>.vxq{position:relative}
.vxpods{width:380px;display:flex;justify-content:space-between;flex:none}
.vxpod{position:relative;display:flex;align-items:center;gap:8px;width:186px;height:72px;padding:4px 8px 4px 4px;border-radius:20px;border:2px solid var(--n);background:rgba(8,3,24,.85);transition:box-shadow .3s,opacity .4s}
.vxpod.r{flex-direction:row-reverse;text-align:right}.vxpod.on{box-shadow:0 0 18px var(--n),inset 0 0 18px var(--n)}
.vxpod.lft{opacity:.32;filter:grayscale(1)}
.vxpod .meta{flex:1;font-size:13px;line-height:1.3;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vxpod .meta small{display:block;font-size:10px;color:#ccd}
.vxpod .nm{display:flex;align-items:center;gap:5px;min-width:0}.vxpod.r .nm{flex-direction:row-reverse}
.vxpod .nm span{overflow:hidden;text-overflow:ellipsis}
.vxpod .av{width:26px;height:26px;font-size:13px;flex:none}
.vxtm{position:absolute;left:12px;right:12px;bottom:2px;height:3px;border-radius:3px;background:var(--n);transform-origin:left;transform:scaleX(0)}
.die.me{animation:vxp 1s ease-in-out infinite;cursor:pointer}
@keyframes vxp{50%{transform:scale(1.12);box-shadow:0 0 28px currentColor}}
#vxcv{width:380px;height:380px;flex:none;border-radius:16px;box-shadow:0 0 0 3px #fff3,0 0 0 6px #0ef,0 0 26px #0ef,0 0 55px rgba(255,0,170,.65)}
#vxinfo{font-size:15px;font-weight:700;text-align:center;min-height:22px}
.vxq{border:2px solid #8b5cff;background:#150a3a;color:#fff;border-radius:16px;padding:10px 22px;font-size:16px;font-weight:700;box-shadow:0 0 12px rgba(139,92,255,.5)}
#vxqo{position:absolute;inset:0;z-index:5}
#vxqp{position:absolute;left:50%;bottom:70px;transform:translateX(-50%);width:350px;z-index:6;padding:10px;border-radius:18px;background:rgba(14,6,44,.88);backdrop-filter:blur(10px);border:1px solid #8b5cff;box-shadow:0 0 18px rgba(139,92,255,.55);display:flex;flex-direction:column;gap:8px}
#vxqp .eg{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}#vxqp .mg{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#vxqp button{border:0;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;padding:7px 4px;font-size:13px}#vxqp .eg button{font-size:22px;padding:4px 0}
.vxbub{position:absolute;top:-34px;left:50%;transform:translateX(-50%);background:#fff;color:#1a0f3d;padding:4px 11px;border-radius:13px;font-size:15px;font-weight:700;white-space:nowrap;animation:vxb 2.4s forwards;z-index:7;pointer-events:none}
@keyframes vxb{0%{opacity:0;transform:translate(-50%,8px)}12%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
`;
document.head.appendChild(css);

const home = Q('#home'), app = Q('#app');
const hb = document.createElement('button');
hb.className = 'vxb';
hb.onclick = () => vx.open();
hb.innerHTML = '<span class="vxi"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 3a9 9 0 0 1 8.5 6M12 21a9 9 0 0 1-8.5-6M3.5 9A9 9 0 0 1 9 3.5M20.5 15A9 9 0 0 1 15 20.5"/></svg></span><span class="vxt"><b>VORTEX</b><small>ZONE</small></span><em class="vxon">ONLINE</em>';
home.insertBefore(hb, home.querySelector('.tour'));
for (const id of ['vx', 'vxg']) { const d = document.createElement('div'); d.id = id; d.className = 'scr'; app.appendChild(d); }

// ---------- Vortex sound engine (own sounds, soft so they never get in the way of play) ----------
let ac = null, mst = null, nb = null;
function actx() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const cp = ac.createDynamicsCompressor(); mst = ac.createGain(); mst.gain.value = .5; mst.connect(cp); cp.connect(ac.destination);
      const n = ac.sampleRate >> 1; nb = ac.createBuffer(1, n, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume();
  } catch {}
  return ac;
}
document.addEventListener('pointerdown', actx, true);
function tone(f0, f1, t0, dur, type, vol) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g); g.connect(mst); o.start(t0); o.stop(t0 + dur + .03);
}
function hiss(t0, dur, vol, f0, f1, q, type) {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; fl.type = type || 'bandpass'; fl.Q.value = q || 1;
  fl.frequency.setValueAtTime(f0, t0); if (f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(mst); s.start(t0, Math.random() * .3, dur + .02);
}
const S = {
  dice: t => { for (let j = 0; j < 9; j++) { const tt = t + j * .052 + j * j * .002; hiss(tt, .035, .1, 1800 + Math.random() * 1800, 1200, 3); if (j % 2 == 0) tone(210 + Math.random() * 60, 120, tt, .04, 'triangle', .05); } tone(190, 80, t + .56, .12, 'sine', .14); hiss(t + .56, .06, .08, 900, 500, 2); },
  open: t => { tone(300, 620, t, .14, 'sine', .12); tone(900, 1400, t + .07, .12, 'sine', .06); hiss(t, .05, .05, 2500, 2500, 2); },
  step: (t, i) => { const p = 520 + (i || 0) * 18; tone(p, p * .8, t, .05, 'triangle', .07); hiss(t, .02, .04, 2200, 2200, 2); },
  safe: t => { [1319, 1568, 2093].forEach((f, j) => tone(f, f, t + j * .085, .2, 'sine', .07)); tone(2093, 2093, t + .32, .22, 'sine', .035); },
  kill: t => { hiss(t, .4, .12, 3500, 300, 1.2); tone(480, 70, t, .38, 'sawtooth', .08); tone(110, 50, t, .18, 'sine', .16); },
  home: t => { [523, 659, 784, 1047].forEach((f, j) => tone(f, f, t + j * .09, .16, 'triangle', .08)); [1047, 1319, 1568].forEach(f => tone(f, f, t + .4, .5, 'sine', .06)); hiss(t + .4, .3, .03, 6000, 6000, 3); },
  turn: t => { tone(988, 1319, t, .14, 'sine', .06); tone(1319, 1319, t + .1, .16, 'sine', .05); },
  win: t => { [523, 659, 784, 1047, 1319].forEach((f, j) => tone(f, f, t + j * .1, .22, 'triangle', .08)); tone(1047, 1047, t + .55, .6, 'sine', .07); },
  lose: t => { [392, 330, 262].forEach((f, j) => tone(f, f * .97, t + j * .16, .25, 'sine', .07)); },
  chatin: t => tone(520, 700, t, .15, 'sine', .05),
  chatout: t => tone(660, 880, t, .15, 'sine', .05),
  join: t => { tone(660, 990, t, .12, 'sine', .07); tone(990, 1320, t + .08, .14, 'sine', .05); },
};
function sfx(n, i) { if (!actx()) return; try { S[n] && S[n](ac.currentTime, i); } catch {} }

// ---------- auth + api ----------
const fbUserNow = () => (window.firebase && firebase.apps && firebase.apps.length) ? firebase.auth().currentUser : null;
function authReady() {
  if (authP) return authP;
  authP = (async () => {
    try {
      if (typeof fbReady === 'undefined' || !fbReady) throw new Error('no firebase');
      await fbReady;
      return await new Promise(r => firebase.auth().onAuthStateChanged(u => { r(u); authChanged(); }));
    } catch { setTimeout(() => { authP = null; }, 0); return null; }
  })();
  return authP;
}
function authChanged() { if (Q('#vx').classList.contains('on') && !V.code) vx.open(); }
async function token() {
  await authReady();
  const u = fbUserNow();
  return u ? u.getIdToken() : null;
}
async function api(path, body) {
  const t = await token();
  if (!t) throw new Error('Please log in with Google');
  const r = await fetch('/vortex/api' + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('Server error ' + r.status));
  return j;
}
const wsUrl = p => (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + p;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = t => new Date(t).toLocaleDateString('en', { month: 'short', day: 'numeric' });
const hdr = (title, back) => `<div class="row"><button class="ib" onclick="${back}">←</button><h2>${title}</h2></div>`;
function need() {
  if (me) return true;
  if (fbUserNow()) { toast(V.err ? 'Server error: ' + V.err : 'Loading your wallet… try again'); vx.open(); return false; }
  openM('<h2>Log in required</h2><p>Log in with Google to use your Vortex wallet.</p><button class="btn" onclick="vx.login()">G&nbsp; Continue with Google</button><button class="btn" onclick="closeM()">Cancel</button>');
  return false;
}

// ---------- screens ----------
const vx = window.vx = {};
vx.open = async function () {
  V.view = 'hub'; authReady(); show('vx');
  if (!me) Q('#vx').innerHTML = '<div class="vxspin"></div>';
  V.err = '';
  try { me = await api('/me'); } catch (e) { me = null; V.err = fbUserNow() ? (e.message || 'Request failed') : ''; }
  hub();
};
function hub() {
  Q('#vx').innerHTML = `<div class="row"><button class="ib" onclick="show('home')">←</button><div class="vxh"><b>VORTEX</b><small>ZONE</small></div><em class="vxon">ONLINE</em></div>
<div class="card"><b style="color:#c9b3ff">WELCOME TO VORTEX ZONE</b><small>Ludo with coins · 2 to 4 players. Every dice roll is provably fair.</small></div>
${me ? `<div class="card"><small>YOUR BALANCE</small><div class="vxbal">🪙 ${E(me.balance)}</div><div class="row" style="justify-content:center"><small>Wallet UID</small><b class="vxuid">${E(me.uid)}</b><button class="vxcp" onclick="vx.copy('${E(me.uid)}')">Copy</button></div></div>` : V.err ? `<div class="card"><b style="color:#ff5577">⚠️ Could not load your wallet</b><small>${E(V.err)}</small><button class="btn" onclick="vx.open()">Retry</button></div>` : '<div class="card"><small>Log in to see your wallet and coins.</small><button class="btn" onclick="vx.login()">G&nbsp; Continue with Google</button></div>'}
${me && me.active ? '<button class="big" style="border-color:#2dff88" onclick="vx.resume()">▶ Resume your game</button>' : ''}
<button class="big" onclick="vx.get()">🪙 Get Coin</button>
<button class="big" onclick="vx.play()">🎲 Play Game</button>
<div class="row"><button class="btn" style="flex:1" onclick="vx.wd()">Withdraw</button><button class="btn" style="flex:1" onclick="vx.hist()">History</button></div>`;
}
vx.copy = t => { try { navigator.clipboard.writeText(t); toast('Copied'); } catch { toast(t); } };
vx.login = () => { closeM(); typeof google === 'function' ? google() : toast('Google login is unavailable'); };

vx.get = function () {
  if (!need()) return;
  V.view = 'sub';
  Q('#vx').innerHTML = hdr('Get Coin', 'vx.open()') + `<div class="card"><small>1 coin = Rs 1. Choose a pack, then send the order on WhatsApp.</small></div><div class="vxg2">${PACKS.map(c => `<button class="vxe" onclick="vx.buy(${c})">🪙 ${c}<small>Rs ${c}</small></button>`).join('')}</div>`;
};
// Pack tap only shows a confirm box. The order is created ONLY when the WhatsApp button is tapped.
vx.buy = function (c) {
  openM(`<h2>🪙 ${c} coins · Rs ${c}</h2><div class="card" style="gap:6px"><small>Your Wallet UID</small><b class="vxuid">${E(me.uid)}</b><button class="vxcp" onclick="vx.copy('${E(me.uid)}')">Copy UID</button></div><button class="btn" onclick="vx.order(${c})">Send order on WhatsApp</button><small>Order is created only when you tap the button above.</small><button class="btn" onclick="closeM()">Cancel</button>`);
};
vx.order = async function (c) {
  const w = window.open('', '_blank');
  try {
    const o = await api('/order', { coins: c });
    const text = `Vortex Zone coin order\nOrder: #${o.id}\nUID: ${o.uid}\nCoins: ${o.coins}\nAmount: Rs ${o.price}\nPlease send the payment details. I will pay and send the screenshot for verification.`;
    const url = `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
    closeM();
    if (w) w.location.href = url; else location.href = url;
  } catch (e) { if (w) w.close(); toast(e.message); }
};

vx.wd = function () {
  if (!need()) return;
  V.view = 'sub';
  V.wm = 'wallet';
  Q('#vx').innerHTML = hdr('Withdraw', 'vx.open()') + `<div class="card" style="text-align:left"><small>Balance: 🪙 ${E(me.balance)} · Minimum 100 coins · 1 coin = Rs 1</small><input id="wc" type="number" inputmode="numeric" placeholder="Coins to withdraw" oninput="vx.wsum()"><div class="row"><button id="wm1" class="btn" style="flex:1" onclick="vx.wmode('wallet')">Wallet</button><button id="wm2" class="btn" style="flex:1" onclick="vx.wmode('bank')">Banking</button></div><div id="wf" style="display:flex;flex-direction:column;gap:10px"></div><div id="wsum"></div><button class="btn" onclick="vx.wsend()">Request withdrawal</button></div>`;
  vx.wmode('wallet');
};
vx.wmode = function (m) {
  V.wm = m;
  Q('#wm1').style.opacity = m == 'wallet' ? 1 : .45; Q('#wm2').style.opacity = m == 'bank' ? 1 : .45;
  Q('#wf').innerHTML = m == 'wallet'
    ? '<input id="wn" maxlength="30" placeholder="Wallet name (e.g. eSewa)"><input id="wa" maxlength="20" inputmode="numeric" placeholder="Wallet number">'
    : '<select id="wb" class="vxs" onchange="vx.wsum()"><option value="nabil">Nabil Bank · charge Rs 0</option><option value="other">Other bank · charge Rs 10</option></select><input id="wbn" maxlength="40" placeholder="Bank name" style="display:none"><input id="wh" maxlength="40" placeholder="Account holder name"><input id="wa" maxlength="30" placeholder="Account number">';
  vx.wsum();
};
vx.wsum = function () {
  const c = Math.floor(+Q('#wc').value) || 0, other = V.wm == 'bank' && Q('#wb') && Q('#wb').value == 'other', fee = other ? 10 : 0;
  if (Q('#wbn')) Q('#wbn').style.display = other ? '' : 'none';
  Q('#wsum').innerHTML = c >= 100 ? `<small>Charge: Rs ${fee} · You receive: Rs ${c - fee}</small>` : '<small>Charge: Wallet Rs 0 · Nabil Bank Rs 0 · Other bank Rs 10</small>';
};
vx.wsend = async function () {
  const g = id => (Q(id) ? Q(id).value : '');
  try {
    const r = await api('/withdraw', { coins: +g('#wc'), method: V.wm, walletName: g('#wn'), bank: g('#wb'), bankName: g('#wbn'), accName: g('#wh'), accNo: g('#wa') });
    toast('Requested. You will receive Rs ' + r.net);
    vx.open();
  } catch (e) { toast(e.message); }
};

vx.hist = async function () {
  if (!need()) return;
  V.view = 'sub';
  Q('#vx').innerHTML = hdr('History', 'vx.open()') + '<div class="vxspin"></div>';
  try {
    const h = await api('/history'); V.hist = h;
    const L = { topup: 'Coins added', escrow: 'Game entry', win: 'Game win', refund: 'Refund', withdraw: 'Withdrawal', wd_refund: 'Withdrawal refund', admin: 'Admin' };
    Q('#vx').innerHTML = hdr('History', 'vx.open()') +
      `<div class="card"><b>Games</b><div class="vxlist">${h.games.length ? h.games.map((g, i) => `<div class="vxrow"><span>${fmt(g.created)} · ${g.status == 'void' ? 'Cancelled' : g.won ? 'Won +' + g.prize : 'Lost -' + g.entry}<br><small>Entry ${g.entry}</small></span>${g.status == 'done' ? `<button class="vxcp" onclick="vx.vh(${i})">Verify</button>` : ''}</div>`).join('') : '<small>No games yet</small>'}</div></div>` +
      `<div class="card"><b>Wallet activity</b><div class="vxlist">${h.ledger.length ? h.ledger.map(l => `<div class="vxrow"><span>${E(L[l.type] || l.type)}<br><small>${fmt(l.created)}</small></span><b style="color:${l.amount > 0 ? '#39ff88' : '#ff5577'}">${l.amount > 0 ? '+' : ''}${l.amount}</b></div>`).join('') : '<small>Nothing yet</small>'}</div></div>` +
      `<div class="card"><b>Orders & withdrawals</b><div class="vxlist">${h.orders.map(o => `<div class="vxrow"><span>Order #${o.id} · 🪙 ${o.coins}</span><small>${E(o.status)}</small></div>`).join('')}${h.withdrawals.map(w => `<div class="vxrow"><span>Withdraw #${w.id} · Rs ${w.net}</span><small>${E(w.status)}</small></div>`).join('') || ''}</div></div>`;
  } catch (e) { toast(e.message); vx.open(); }
};
vx.vh = async function (i) { const g = V.hist.games[i]; showVerify(await verify(g), g.hash); };

// ---------- fairness check (re-computes everything in your browser) ----------
const te = new TextEncoder(), hx = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hx(await crypto.subtle.digest('SHA-256', te.encode(s)));
async function hmac(k, m) { const key = await crypto.subtle.importKey('raw', te.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', key, te.encode(m))); }
async function rollAt(seed, cs, n) { for (let r = 0; r < 50; r++) for (const x of await hmac(seed, `${cs}:${n}:${r}`)) if (x < 252) return x % 6 + 1; return 1; }
async function verify(d) {
  const hashOk = (await sha(d.seed)) === d.hash; let bad = 0;
  for (let i = 0; i < d.rolls.length; i++) if (await rollAt(d.seed, d.cs, i) !== d.rolls[i]) bad++;
  return { hashOk, n: d.rolls.length, bad };
}
function showVerify(r, hash) {
  const ok = r.hashOk && !r.bad;
  openM(`<h2>${ok ? '✅ This game was fair' : '❌ Check failed'}</h2><p>Seed hash ${r.hashOk ? 'matches' : 'does NOT match'} the one shown before the game.</p><p>${r.n - r.bad} of ${r.n} dice rolls re-calculated correctly.</p><small style="word-break:break-all">Hash: ${E(hash)}</small><button class="btn" onclick="closeM()">Close</button>`);
}

// =====================================================================
// PLAY: Friends room or Online match
// =====================================================================
vx.play = function () {
  if (!need()) return;
  V.view = 'sub';
  Q('#vx').innerHTML = hdr('Play Game', 'vx.open()') +
    `<div class="card"><small>Balance: 🪙 ${E(me.balance)} · winner takes 90% of the pot</small></div>
<div class="vxmodes">
<button class="vxmode m1" onclick="vx.friends()"><i>🏠</i><b>Play with Friends</b><small>Private room · 2, 3 or 4 players</small></button>
<button class="vxmode m2" onclick="vx.online()"><i>🌐</i><b>Online Match</b><small>Quick matchmaking · 2 to 4 players</small></button>
</div>${me.balance < 10 ? '<div class="card"><small>You need coins to play.</small><button class="btn" onclick="vx.get()">Get Coin</button></div>' : ''}`;
};

// ---------- friends: create / join ----------
vx.friends = function () {
  if (!need()) return;
  V.view = 'sub';
  Q('#vx').innerHTML = hdr('Play with Friends', 'vx.play()') +
    `<div class="vxmodes">
<button class="vxmode m1" onclick="vx.rcreate()"><i>➕</i><b>Create Room</b><small>Pick players and coins, share the code</small></button>
<button class="vxmode m3" onclick="vx.rjoin()"><i>🔑</i><b>Join Room</b><small>Enter your friend's room code</small></button>
</div>`;
};
vx.rn = n => { V.rn = n; vx.rcreate(); };
vx.rcreate = function () {
  if (!need()) return;
  V.view = 'sub';
  const n = V.rn;
  Q('#vx').innerHTML = hdr('Create Room', 'vx.friends()') +
    `<div class="card"><small>HOW MANY PLAYERS?</small><div class="vxseg">${[2, 3, 4].map(k => `<button class="${k === n ? 'on' : ''}" onclick="vx.rn(${k})"><b>${k}</b>players</button>`).join('')}</div></div>
<div class="card"><small>Balance: 🪙 ${E(me.balance)} · every player pays the same entry, so your friends need the same coins to join</small></div>
<div class="vxg2">${ENTRIES.map(c => `<button class="vxe" ${me.balance < c ? 'disabled' : ''} onclick="vx.rmake(${c})">🪙 ${c}<small>Win ${prize(c, n)}</small></button>`).join('')}</div>`;
};
vx.rmake = function (c) {
  if (!need()) return;
  if (me.balance < c) return toast('Not enough coins');
  roomConnect(newCode(), { a: 'create', entry: c, max: V.rn }, 0);
};
vx.rjoin = function () {
  if (!need()) return;
  V.view = 'sub';
  Q('#vx').innerHTML = hdr('Join Room', 'vx.friends()') +
    `<div class="card"><small>ENTER THE ROOM CODE</small><div class="vxjoin"><b>FGN</b><input id="vjc" maxlength="3" autocomplete="off" autocapitalize="characters" placeholder="•••" oninput="this.value=this.value.toUpperCase().replace(/[^A-Z0-9]/g,'')"></div><small>The room's entry coins are taken from your wallet when you join.</small><button class="btn" onclick="vx.rgo()">Join Room</button></div>`;
  setTimeout(() => { const i = Q('#vjc'); if (i) i.focus(); }, 80);
};
vx.rgo = function () {
  const s = (Q('#vjc') ? Q('#vjc').value : '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length !== 3) return toast('Enter the 3 characters after FGN');
  roomConnect('FGN' + s, { a: 'join' }, 0);
};
const newCode = () => 'FGN' + Array.from(crypto.getRandomValues(new Uint8Array(3)), x => AL[x % AL.length]).join('');

async function roomConnect(code, first, tries) {
  const t = await token(); if (!t) return;
  V.view = 'lobby';
  Q('#vx').innerHTML = hdr('Room', 'vx.roomLeave()') + '<div class="card"><div class="vxspin"></div><small>Connecting…</small></div>';
  const ws = new WebSocket(wsUrl('/vortex/ws/room/' + code)); V.rm = ws; V.lobbyN = 0;
  ws.onopen = () => ws.send(JSON.stringify({ ...first, token: t }));
  ws.onmessage = e => {
    if (V.rm !== ws) return;
    const d = JSON.parse(e.data);
    if (d.a === 'lobby') lobby(d);
    else if (d.a === 'taken') { V.rm = null; try { ws.close(); } catch {} if (tries < 6) roomConnect(newCode(), first, tries + 1); else { toast('Could not create a room. Try again.'); vx.friends(); } }
    else if (d.a === 'matched') { V.rm = null; startGame(d.code); }
    else if (d.a === 'note') toast(d.m);
    else if (d.a === 'err') { V.rm = null; toast(d.m); first.a === 'join' ? vx.rjoin() : vx.friends(); }
    else if (d.a === 'closed') { V.rm = null; toast(d.m); me = null; vx.open(); }
  };
  ws.onclose = () => { if (V.rm === ws) { V.rm = null; toast('Disconnected from the room'); me = null; vx.open(); } };
}
function lobby(d) {
  V.view = 'lobby'; V.rmInfo = d;
  const host = d.host === d.you, n = d.players.length, ready = n >= 2;
  if (n > V.lobbyN && V.lobbyN) sfx('join');
  V.lobbyN = n;
  const slots = Array.from({ length: d.max }, (_, i) => {
    const p = d.players[i];
    return p ? `<div class="vxslot on">${av(p)}<b>${E(p.name)}</b>${p.uid === d.host ? '<em>HOST</em>' : ''}<small>${p.uid === d.you ? 'You' : 'Ready'}</small></div>`
      : '<div class="vxslot"><span class="vxdots"><i></i><i></i><i></i></span><small style="color:#aaa">Waiting…</small></div>';
  }).join('');
  Q('#vx').innerHTML = hdr('Room', 'vx.roomLeave()') +
    `<div class="card"><small>ROOM CODE · share with your friends</small><div class="vxcd">${d.code.split('').map((c, i) => `<span class="${i < 3 ? 'f' : ''}">${E(c)}</span>`).join('')}</div><div class="row" style="justify-content:center"><button class="vxcp" onclick="vx.copy('${E(d.code)}')">Copy</button><button class="vxcp" onclick="vx.rshare()">Share</button></div></div>
<div class="card"><small>Entry 🪙 ${d.entry} each · ${n}/${d.max} players</small><b style="color:#ffd45a;font-size:20px">Winner gets 🪙 ${prize(d.entry, n)}</b></div>
<div class="vxslots">${slots}</div>
${host ? `<button class="big" style="${ready ? 'border-color:#2dff88' : 'opacity:.45'}" ${ready ? '' : 'disabled'} onclick="vx.rstart()">▶ Start Game</button><small>${d.max === n ? 'Room is full, starting…' : ready ? 'You can start now, or wait for more players.' : 'Waiting for at least one friend to join.'}</small>` : '<div class="card"><div class="vxdots" style="justify-content:center"><i></i><i></i><i></i></div><small>Waiting for the host to start…</small></div>'}
<button class="btn" onclick="vx.roomLeave()">Leave Room</button>`;
}
vx.rstart = () => { if (V.rm && V.rm.readyState === 1) V.rm.send('{"a":"start"}'); };
vx.rshare = () => { const c = V.rmInfo && V.rmInfo.code, t = 'Join my HB Ludo room on Vortex Zone! Room code: ' + c; if (navigator.share) navigator.share({ text: t }).catch(() => {}); else vx.copy(c); };
vx.roomLeave = function () {
  const ws = V.rm; V.rm = null;
  if (ws) { try { ws.send('{"a":"leave"}'); setTimeout(() => ws.close(), 300); } catch {} }
  me = null; setTimeout(vx.open, 350);
};

// ---------- online matchmaking ----------
vx.online = function () {
  if (!need()) return;
  V.view = 'sub';
  Q('#vx').innerHTML = hdr('Online Match', 'vx.play()') +
    `<div class="card"><small>Balance: 🪙 ${E(me.balance)} · we find 2 to 4 players with the same entry · starts when 4 are found or after 30 seconds</small></div>
<div class="vxg2">${ENTRIES.map(c => `<button class="vxe" ${me.balance < c ? 'disabled' : ''} onclick="vx.search(${c})">🪙 ${c}<small>Win ${prize(c, 2)}–${prize(c, 4)}</small></button>`).join('')}</div>${me.balance < 10 ? '<div class="card"><small>You need coins to play.</small><button class="btn" onclick="vx.get()">Get Coin</button></div>' : ''}`;
};
vx.search = async function (entry) {
  const t = await token(); if (!t) return;
  V.view = 'search'; V.qi = null;
  Q('#vx').innerHTML = hdr('Finding players', 'vx.cancel()') +
    `<div class="card"><div class="vxradar"><i></i><i></i><i></i><b></b></div><b>Searching… Entry 🪙 ${entry}</b>
<div class="vxq4" id="vxfound">${[0, 1, 2, 3].map(() => '<span></span>').join('')}</div>
<div class="vxcount" id="vxcnt">30</div><small id="vxcm">Game starts when 4 players are found</small>
<small>Your entry is held safely and refunded if the search is cancelled.</small><button class="btn" onclick="vx.cancel()">Cancel</button></div>`;
  const ws = new WebSocket(wsUrl('/vortex/ws/queue/' + entry)); V.q = ws;
  clearInterval(V.qt); V.qt = setInterval(qTick, 250);
  ws.onopen = () => ws.send(JSON.stringify({ a: 'auth', token: t }));
  ws.onmessage = e => {
    const d = JSON.parse(e.data);
    if (d.a === 'q') { const n0 = V.qi ? V.qi.n : 0; V.qi = { n: d.n, since: d.since, win: d.win, off: d.serverNow - Date.now() }; if (d.n > n0 && n0) sfx('join'); qTick(); }
    else if (d.a === 'matched') { V.q = null; clearInterval(V.qt); startGame(d.code); }
    else if (d.a === 'err') { V.q = null; clearInterval(V.qt); toast(d.m); me = null; vx.open(); }
    else if (d.a === 'timeout') { V.q = null; clearInterval(V.qt); toast('Not enough players found. Coins refunded.'); me = null; vx.open(); }
  };
  ws.onclose = () => { if (V.q === ws) { V.q = null; clearInterval(V.qt); me = null; vx.open(); } };
};
function qTick() {
  const c = Q('#vxcnt'); if (!c) { clearInterval(V.qt); return; }
  const i = V.qi; if (!i) return;
  const left = Math.max(0, i.since + i.win - (Date.now() + i.off)), s = Math.ceil(left / 1000);
  Array.from(Q('#vxfound').children).forEach((el, k) => { el.className = k < i.n ? 'on' : ''; el.textContent = k < i.n ? '👤' : ''; });
  c.textContent = left > 0 ? s : '…';
  Q('#vxcm').textContent = i.n >= 4 ? 'Starting…' : left > 0 ? (i.n + ' player' + (i.n > 1 ? 's' : '') + ' found · starts when 4 join or the timer ends') : (i.n >= 2 ? 'Starting…' : 'Waiting for more players…');
}
vx.cancel = function () { clearInterval(V.qt); const ws = V.q; V.q = null; if (ws) { try { ws.send('{"a":"cancel"}'); setTimeout(() => ws.close(), 300); } catch {} } me = null; setTimeout(vx.open, 350); };
vx.resume = () => startGame(me.active);

// ---------- board (HB Ludo original) ----------
const AN = {}, FP = [], base = document.createElement('canvas');
function posP(s, k, p) {
  if (p < 0) { const b = BO[s]; return [b[0] + [1.9, 4.1][k % 2], b[1] + [1.7, 3.7][k >> 1]]; }
  if (p <= 50) { const c = T[abs(s, p)]; return [c[0] + .5, c[1] + .5]; }
  if (p < 56) { const c = HC(s, p - 51); return [c[0] + .5, c[1] + .5]; }
  return [[6.6, 7.5], [7.5, 6.6], [8.4, 7.5], [7.5, 8.4]][s];
}
const pos = (s, k) => posP(s, k, V.t[s][k]);
function stackSlot(n, j) {
  if (n < 2) return [0, 0, 1];
  const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), gap = .84 / cols;
  const scale = n < 5 ? .48 : n < 10 ? .34 : .26, gapY = .84 / rows;
  return [(j % cols - (cols - 1) / 2) * gap, (Math.floor(j / cols) - (rows - 1) / 2) * gapY, scale];
}
function glide(s, k, from, d, dir = 1) { AN[s + '-' + k] = { dir, from, t0: performance.now(), d }; }
function box(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.fill(); }
function shade(x, a, b, w, h, i) { const g = x.createLinearGradient(a, b, a + w, b + h); g.addColorStop(0, C[i]); g.addColorStop(1, D[i]); return g; }
function board(W) {
  base.width = base.height = W; const x = base.getContext('2d'), s = W / 15;
  x.fillStyle = '#fbfaff'; x.fillRect(0, 0, W, W); x.lineWidth = Math.max(1, s * .04); x.strokeStyle = '#9d97c4';
  for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) if ((c > 5 && c < 9) != (r > 5 && r < 9)) x.strokeRect(c * s, r * s, s, s);
  for (let i = 0; i < 4; i++) {
    [T[ST[i]], ...[0, 1, 2, 3, 4].map(k => HC(i, k))].forEach(([c, r]) => { x.fillStyle = shade(x, c * s, r * s, s, s, i); x.fillRect(c * s + 1, r * s + 1, s - 2, s - 2); });
    const [bx, by] = BO[i]; x.fillStyle = shade(x, bx * s, by * s, 6 * s, 6 * s, i); x.fillRect(bx * s, by * s, 6 * s, 6 * s);
    x.fillStyle = 'rgba(255,255,255,.18)'; box(x, (bx + .2) * s, (by + .2) * s, 5.6 * s, 2 * s, s * .5);
    x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = s * .5; x.fillStyle = '#fff'; box(x, (bx + .7) * s, (by + .55) * s, 4.6 * s, 4.6 * s, s * .8); x.shadowBlur = 0;
    for (let k = 0; k < 4; k++) {
      const a = (bx + [1.9, 4.1][k % 2]) * s, b = (by + [1.7, 3.7][k >> 1]) * s;
      x.fillStyle = shade(x, a - s * .7, b - s * .7, s * 1.4, s * 1.4, i); x.beginPath(); x.arc(a, b, s * .7, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(a, b, s * .46, 0, 7); x.fill();
    }
  }
  [[6, 6, 6, 9], [6, 6, 9, 6], [9, 6, 9, 9], [6, 9, 9, 9]].forEach((q, i) => {
    x.fillStyle = shade(x, 6 * s, 6 * s, 3 * s, 3 * s, i); x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(q[0] * s, q[1] * s); x.lineTo(q[2] * s, q[3] * s); x.lineTo(7.5 * s, 7.5 * s); x.closePath(); x.fill(); x.stroke();
  });
  x.fillStyle = '#e0a100'; x.font = `${s * .85}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  [8, 21, 34, 47].forEach(a => x.fillText('★', (T[a][0] + .5) * s, (T[a][1] + .55) * s));
}

// ---------- pieces (HB Ludo original) ----------
function pawn(x, cx, cy, r, s, hl, t) {
  x.save(); x.translate(cx, cy);
  if (hl) { const p = .5 + .5 * Math.sin(t / 140); x.save(); x.shadowColor = hl; x.shadowBlur = r * (.5 + 1.3 * p); x.strokeStyle = hl; x.lineWidth = r * (.14 + .1 * p); x.globalAlpha = .45 + .55 * p; x.beginPath(); x.arc(0, r * .1, r * (1 + .14 * p), 0, 7); x.stroke(); x.restore(); }
  x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(0, r * .72, r * .72, r * .26, 0, 0, 7); x.fill();
  const g = x.createRadialGradient(-r * .3, -r * .5, r * .05, 0, 0, r * 1.2); g.addColorStop(0, '#fff'); g.addColorStop(.3, C[s]); g.addColorStop(1, D[s]); x.fillStyle = g; x.strokeStyle = D[s]; x.lineWidth = r * .07;
  x.beginPath(); x.moveTo(-r * .68, r * .7); x.quadraticCurveTo(-r * .6, r * .2, -r * .2, -r * .15); x.lineTo(r * .2, -r * .15); x.quadraticCurveTo(r * .6, r * .2, r * .68, r * .7); x.quadraticCurveTo(0, r * .92, -r * .68, r * .7); x.fill(); x.stroke();
  x.beginPath(); x.arc(0, -r * .45, r * .36, 0, 7); x.fill(); x.stroke(); x.restore();
}
function along(an, t, a, b) {
  const u = Math.max(0, Math.min(1, (t - an.t0) / an.d));
  if (an.pts) { const n = an.pts.length - 1, g = u * n, i = Math.min(n - 1, Math.floor(g)), f = g - i, A = an.pts[i], B = an.pts[i + 1]; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, Math.sin(f * Math.PI) * .14]; }
  const v = u * u * (3 - 2 * u); return [an.from[0] + (a - an.from[0]) * v, an.from[1] + (b - an.from[1]) * v, Math.sin(u * Math.PI) * .34];
}
const mineNow = () => { const g = V.g; return !!g && g.winner == null && cur(g) === V.seat; };
const isOut = (g, s) => !!g && (g.out || []).includes(s);
function draw(x, t) {
  const g = V.g, W = 900, s = W / 15, seats = g ? g.seats.filter(i => !isOut(g, i)) : (V.players.length ? V.players.map(p => p.seat) : [0, 2]);
  x.clearRect(0, 0, W, W); x.drawImage(base, 0, 0);
  x.textBaseline = 'middle'; x.textAlign = 'center';
  for (const i of seats) {
    const [bx, by] = BO[i];
    if (g && cur(g) == i && g.winner == null) { x.strokeStyle = '#fff'; x.lineWidth = s * (.12 + .06 * Math.sin(t / 200)); x.strokeRect((bx + .12) * s, (by + .12) * s, 5.76 * s, 5.76 * s); }
    x.fillStyle = '#140a3a'; x.font = `700 ${s * .5}px Fredoka,sans-serif`; x.fillText(V.names[i] || CN[i], (bx + 3) * s, (by + 4.78) * s, 4 * s);
  }
  const L = [], grp = {};
  seats.forEach(i => [0, 1, 2, 3].forEach(k => { const p = V.t[i][k], [a, b] = posP(i, k, p), key = p < 0 ? i + 'b' + k : a + ',' + b; (grp[key] = grp[key] || []).push(L.length); L.push({ i, k, a, b, key }); }));
  const ms = g && g.rolled && mineNow() && !V.busy ? mv(g, cur(g)) : [];
  while (FP.length && t - FP[0][3] > 650) FP.shift();
  for (const [fa, fb, fs, ft] of FP) { x.globalAlpha = .5 * Math.max(0, 1 - (t - ft) / 650); x.fillStyle = D[fs]; for (const d of [-1, 1]) { x.beginPath(); x.ellipse((fa + d * .13) * s, (fb + .22 + d * .07) * s, s * .09, s * .14, 0, 0, 7); x.fill(); } }
  x.globalAlpha = 1;
  const order = [...L.keys()].sort((p, q) => !!AN[L[p].i + '-' + L[p].k] - !!AN[L[q].i + '-' + L[q].k]);
  order.forEach(n => {
    const o = L[n], gp = grp[o.key], c = gp.length, j = gp.indexOf(n), id = o.i + '-' + o.k; let an = AN[id], a = o.a, b = o.b;
    if (an && t - an.t0 >= an.d) { delete AN[id]; an = 0; }
    const [ox, oy, scale] = an ? [0, 0, 1] : stackSlot(c, j), r = s * .46 * scale;
    let h = 0;
    if (an) {
      for (const [lag, al] of [[70, .12], [35, .26]]) { const [pa, pb, ph] = along(an, t - lag, o.a, o.b); x.globalAlpha = al; pawn(x, pa * s, (pb - ph) * s - s * .05, r * .92, o.i, 0, t); }
      x.globalAlpha = 1;
      [a, b, h] = along(an, t, o.a, o.b); const k = 1 - Math.min(.5, h * 1.8);
      x.save(); x.shadowColor = an.pts ? '#000' : C[o.i]; x.shadowBlur = s * .6; x.fillStyle = 'rgba(0,0,0,' + .6 * k + ')'; x.beginPath(); x.ellipse(a * s + h * s * .5, b * s + s * .3, r * k * 1.1, r * .4 * k, 0, 0, 7); x.fill(); x.restore();
    }
    const p = V.t[o.i][o.k], glow = !an && mineNow() && !V.busy && g.rolled && o.i == cur(g) && ms.includes(o.k);
    // white glow on coloured squares, deep colour on white ones
    const px = a * s + ox * s, py = (b - h) * s + oy * s - s * .05; x.save();
    if (an && !an.pts) { const u = Math.max(0, Math.min(1, (t - an.t0) / an.d)), w = Math.sin(u * Math.PI), sq = u > .8 ? (1 - u) * 5 : u < .2 ? u * 5 : 1; x.translate(px, py + r * .8); x.rotate(an.dir * w * .24); x.scale(1 + (1 - sq) * .14, 1 - (1 - sq) * .16); x.translate(-px, -py - r * .8); }
    pawn(x, px, py, r, o.i, glow ? (p > 50 || p == 0 ? '#fff' : D[o.i]) : 0, t); x.restore();
  });
}
function startLoop() {
  const id = V.loop = (V.loop || 0) + 1; V.run = true;
  const f = t => {
    if (!V.run || V.loop !== id) return;
    requestAnimationFrame(f);
    try { draw(V.x, t); } catch {}
    const g = V.g;
    for (const s of [0, 1, 2, 3]) { const el = Q('#vxtm' + s); if (!el) continue; const on = g && g.winner == null && g.seats[g.turn] === s && g.deadline; el.style.transform = on ? `scaleX(${Math.max(0, Math.min(1, (g.deadline - (Date.now() + V.off)) / TURN))})` : 'scaleX(0)'; }
  };
  requestAnimationFrame(f);
}

// ---------- dice (HB Ludo look, one dice per player) ----------
function setDie(s, v) {
  const el = Q('#vxd' + s); if (!el) return;
  el.style.borderColor = el.style.color = C[s];
  el.innerHTML = Array.from({ length: 9 }, (_, i) => `<i class="${(F[v] || []).includes(i) ? 'p' : ''}"></i>`).join('');
}
async function rollAnim(s, v) {
  const el = Q('#vxd' + s); if (!el) return;
  el.classList.remove('me', 'spin'); void el.offsetWidth; el.classList.add('spin'); sfx('dice');
  for (let i = 0; i < 8; i++) { setDie(s, 1 + Math.random() * 6 | 0); await sleep(70); }
  setDie(s, v); await sleep(120); el.classList.remove('spin');
}
vx.roll = function (s) {
  const g = V.g;
  if (!g || V.busy || s !== V.seat || g.winner != null || cur(g) !== s || g.rolled) return;
  vsend({ a: 'roll' });
};

// ---------- movement animation (HB Ludo original, with Vortex sounds) ----------
async function moveAnim(e) {
  const { s, k } = e, from = pos(s, k);
  if (e.p0 < 0) { sfx('open'); V.t[s][k] = 0; glide(s, k, from, 280); await sleep(300); }
  else {
    V.t[s][k] = e.p0;
    for (let i = 0; i < e.r; i++) { const f = pos(s, k); V.t[s][k]++; glide(s, k, f, 150, i & 1 ? 1 : -1); FP.push([f[0], f[1], s, performance.now()]); sfx('step', i); await sleep(160); }
    const q = e.p0 + e.r;
    if (q <= 50 && [8, 21, 34, 47].includes(abs(s, q))) sfx('safe');
    if (q == 56) sfx('home');
  }
  if (e.cap && e.cap.length) {
    sfx('kill'); let long = 0;
    e.cap.forEach(([o, j, q]) => {
      const pts = []; for (let z = q; z >= 0; z--) pts.push(posP(o, j, z)); pts.push(posP(o, j, -1));
      V.t[o][j] = -1; const d = Math.min(1300, 45 * pts.length + 250); long = Math.max(long, d);
      AN[o + '-' + j] = { pts, from: pts[0], t0: performance.now(), d };
    });
    await sleep(long + 40);
  }
}
async function playEvents(evs) {
  for (const e of evs) {
    if (!V.code) return;
    if (e.e === 'roll') await rollAnim(e.s, e.v);
    else if (e.e === 'move') await moveAnim(e);
    else if (e.e === 'miss' && e.s === V.seat) toast('Time out: auto move played');
    else if (e.e === 'left' && e.s !== V.seat) { toast(E(e.name) + ' left the game'); sfx('lose'); }
  }
}

// ---------- game ----------
function startGame(code) {
  V.code = code; V.cs = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  V.g = null; V.ended = false; V.busy = false; V.mov = []; V.players = []; V.names = []; V.chain = Promise.resolve(); V.retry = 0; V.tk = '';
  V.t = [0, 1, 2, 3].map(() => [-1, -1, -1, -1]);
  for (const k in AN) delete AN[k]; FP.length = 0;
  buildGame(); show('vxg'); connect();
}
function buildGame() {
  const pod = (s, r) => `<div class="vxpod ${r ? 'r' : ''}" id="vxp${s}" style="--n:${C[s]};visibility:hidden"><div class="slot"><div class="die" id="vxd${s}" onclick="vx.roll(${s})"></div></div><div class="meta" id="vxm${s}">…</div><i class="vxtm" id="vxtm${s}"></i></div>`;
  Q('#vxg').innerHTML = `<div class="row" style="justify-content:space-between"><button class="ib" onclick="vx.leave()">✕</button><small id="vxfair" style="color:#9ff;font-size:11px"></small></div>
<div class="vxpods">${pod(0, 0)}${pod(1, 1)}</div><canvas id="vxcv" width="900" height="900"></canvas><div class="vxpods">${pod(3, 0)}${pod(2, 1)}</div><div id="vxinfo">Waiting for players…</div><button class="vxq" onclick="vx.qm()">💬 Quick Message</button>`;
  [0, 1, 2, 3].forEach(s => setDie(s, 6));
  board(900); V.x = Q('#vxcv').getContext('2d');
  Q('#vxcv').onclick = e => {
    const g = V.g; if (!g || V.busy || !V.mov.length) return;
    const r = e.target.getBoundingClientRect(), cx = (e.clientX - r.left) / r.width * 15, cy = (e.clientY - r.top) / r.height * 15;
    let best = null, bd = 1;
    for (const k of V.mov) { const [px, py] = posP(V.seat, k, V.t[V.seat][k]), d = Math.hypot(px - cx, py - cy); if (d < bd) { bd = d; best = k; } }
    if (best !== null) vsend({ a: 'move', k: best });
  };
  startLoop();
}
async function connect() {
  const t = await token(); if (!t || !V.code) return;
  const ws = new WebSocket(wsUrl('/vortex/ws/game/' + V.code)); V.ws = ws;
  ws.onopen = () => ws.send(JSON.stringify({ a: 'auth', token: t, cs: V.cs }));
  ws.onmessage = e => { const d = JSON.parse(e.data); V.chain = V.chain.then(() => onMsg(d)).catch(() => {}); };
  ws.onclose = () => { if (V.ws === ws && V.code && !V.ended && V.retry++ < 15) setTimeout(connect, 1200); };
}
function vsend(o) { try { V.ws && V.ws.readyState === 1 && V.ws.send(JSON.stringify(o)); } catch {} }
const av = p => p.photo ? `<img class="av" src="${E(p.photo)}" referrerpolicy="no-referrer">` : `<span class="av">${E((p.name || '?')[0].toUpperCase())}</span>`;

async function onMsg(d) {
  if (!V.code) return;
  if (d.a === 'welcome') {
    V.seat = d.seat; V.entry = d.entry; V.retry = 0; V.players = d.players;
    d.players.forEach(p => {
      V.names[p.seat] = p.name;
      const pe = Q('#vxp' + p.seat); if (pe) pe.style.visibility = 'visible';
      Q('#vxm' + p.seat).innerHTML = `<div class="nm">${av(p)}<span>${E(p.name)}</span></div><small>${p.seat === V.seat ? 'You' : 'Player'}</small>`;
    });
    Q('#vxfair').textContent = 'Hash ' + d.hash.slice(0, 10) + '…  Entry ' + d.entry + ' · Win ' + prize(d.entry, d.players.length);
    V.hash = d.hash;
    if (d.status === 'void') { toast('Game cancelled. Coins refunded.'); return vx.done(); }
    if (d.g) { V.g = d.g; V.t = d.g.t.map(a => a.slice()); V.off = d.serverNow - Date.now(); if (d.g.rolled) setDie(cur(d.g), d.g.roll); }
    if (d.end) { V.g = d.g; showEnd(d.end); }
    return ui();
  }
  if (d.a === 'state') {
    V.busy = true; ui();
    if (document.hidden) { for (const e of d.ev || []) { if (e.e === 'roll') setDie(e.s, e.v); else if (e.e === 'left' && e.s !== V.seat) toast(E(e.name) + ' left the game'); } }
    else await playEvents(d.ev || []);
    V.g = d.g; V.t = d.g.t.map(a => a.slice()); V.off = d.serverNow - Date.now(); V.busy = false;
    return ui();
  }
  if (d.a === 'chat') return bubble(d.seat, d.k == 'e' ? EMO[d.i] : MSG[d.i], true);
  if (d.a === 'end') { await sleep(600); return showEnd(d); }
  if (d.a === 'void') { toast(d.why || 'Game cancelled. Coins refunded.'); return vx.done(); }
  if (d.a === 'err') { toast(d.m); return vx.done(); }
}
function ui() {
  const g = V.g, info = Q('#vxinfo'); if (!info) return;
  if (!g) { info.textContent = 'Waiting for players…'; return; }
  const cs = cur(g), mine = cs === V.seat && g.winner == null;
  for (const s of g.seats) {
    const p = Q('#vxp' + s), d = Q('#vxd' + s); if (!p || !d) continue;
    const out = isOut(g, s);
    p.classList.toggle('lft', out);
    p.classList.toggle('on', !out && s === cs && g.winner == null);
    d.style.opacity = out ? .2 : s === cs ? 1 : .45;
    if (out) { const sm = p.querySelector('.meta small'); if (sm) sm.textContent = 'Left'; }
    if (!d.classList.contains('spin')) d.classList.toggle('me', !out && mine && s === V.seat && !g.rolled && !V.busy);
  }
  V.mov = mine && g.rolled && !V.busy ? mv(g, V.seat) : [];
  const tk = g.seq + ':' + cs;
  if (mine && !g.rolled && !V.busy && V.tk !== tk) { V.tk = tk; sfx('turn'); }
  info.textContent = g.winner != null ? 'Game over' : V.busy ? '' : mine ? (g.rolled ? 'Tap a glowing piece' : 'Your turn: tap the dice') : (V.names[cs] || 'Player') + "'s turn";
}
function showEnd(d) {
  if (V.ended) return; V.ended = true; V.end = d;
  const won = d.winner === V.seat, wp = V.players.find(p => p.seat === d.winner);
  const why = d.reason === 'forfeit' ? (won ? 'All other players left the game' : 'The game ended because players left') : d.reason === 'timeout' ? (won ? 'Other players ran out of time' : 'Players ran out of time') : '';
  sfx(won ? 'win' : 'lose');
  openM(`<h2>${won ? '🎉 You won!' : 'You lost'}</h2>${wp && !won ? `<small>Winner: ${E(wp.name)}</small>` : ''}${why ? `<small>${why}</small>` : ''}<div class="vxbal" style="font-size:34px;color:${won ? '#39ff88' : '#ff5577'}">${won ? '+' + d.prize : '-' + d.entry} 🪙</div><small>Entry ${d.entry} · Platform share ${d.fee}</small><button class="btn" onclick="vx.vf()">Verify fairness</button><button class="btn" onclick="vx.done()">Back to Vortex Zone</button>`);
}
vx.vf = async function () { showVerifyEnd(await verify(V.end), V.end.hash); };
function showVerifyEnd(r, hash) {
  const ok = r.hashOk && !r.bad;
  openM(`<h2>${ok ? '✅ This game was fair' : '❌ Check failed'}</h2><p>Seed hash ${r.hashOk ? 'matches' : 'does NOT match'} the one shown before the game.</p><p>${r.n - r.bad} of ${r.n} dice rolls re-calculated correctly.</p><small style="word-break:break-all">Hash: ${E(hash)}</small><button class="btn" onclick="vx.done()">Back to Vortex Zone</button>`);
}
vx.done = function () {
  closeM(); V.run = false; const ws = V.ws; V.ws = null; V.code = null; V.ended = true;
  if (ws) try { ws.close(); } catch {}
  me = null; vx.open();
};
vx.leave = function () {
  openM('<h2>Leave game?</h2><p>If you leave now you lose your entry coins. The other players will keep playing.</p><button class="btn" onclick="closeM()">Stay</button><button class="btn" onclick="closeM();vx.doLeave()">Leave</button>');
};
vx.doLeave = () => { if (V.ws && V.ws.readyState === 1) { vsend({ a: 'leave' }); setTimeout(vx.done, 300); } else vx.done(); };

// ---------- quick messages (silent popup; soft sound only when a message is sent/received) ----------
vx.qm = function () {
  if (Q('#vxqp')) return;
  const o = document.createElement('div'); o.id = 'vxqo'; o.onclick = vx.qc;
  const p = document.createElement('div'); p.id = 'vxqp';
  p.innerHTML = `<div class="eg">${EMO.map((e, i) => `<button onclick="vx.qs('e',${i})">${e}</button>`).join('')}</div><div class="mg">${MSG.map((m, i) => `<button onclick="vx.qs('m',${i})">${m}</button>`).join('')}</div>`;
  Q('#vxg').append(o, p);
};
vx.qc = function () { ['#vxqo', '#vxqp'].forEach(s => { const e = Q(s); if (e) e.remove(); }); };
vx.qs = function (k, i) { vsend({ a: 'chat', k, i }); bubble(V.seat, k == 'e' ? EMO[i] : MSG[i], false); vx.qc(); };
function bubble(seat, text, incoming) {
  const pod = Q('#vxp' + seat); if (!pod) return;
  const old = pod.querySelector('.vxbub'); if (old) old.remove();
  const b = document.createElement('div'); b.className = 'vxbub'; b.textContent = text; pod.appendChild(b);
  setTimeout(() => b.remove(), 2400); sfx(incoming ? 'chatin' : 'chatout');
}

// ---------- Android back button (same behaviour as the old game) ----------
const prevPop = window.onpopstate;
window.onpopstate = function (e) {
  if (e.state) return prevPop ? prevPop.call(this, e) : undefined;
  const sc = (Q('.scr.on') || {}).id, open = Q('#modal').classList.contains('on');
  if (sc === 'vxg') {
    if (Q('#vxqp')) vx.qc();
    else if (V.ended) vx.done();
    else if (open) closeM();
    else vx.leave();
    history.go(1); return;
  }
  if (sc === 'vx' && !open) {
    if (V.q) vx.cancel();
    else if (V.rm) vx.roomLeave();
    else if (V.view !== 'hub') vx.open();
    else show('home');
    history.go(1); return;
  }
  return prevPop ? prevPop.call(this, e) : undefined;
};
})();
