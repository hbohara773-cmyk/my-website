// Vortex Zone — client. Separate from the HB Ludo game code.
(function () {
'use strict';
const WA = '9779868506386', PACKS = [100, 200, 300, 500, 1000], ENTRIES = [10, 20, 30, 40, 50, 100, 200, 300, 500, 1000];
const Q = s => document.querySelector(s), E = s => esc(String(s == null ? '' : s));
const COL = ['#ef3b3b', '#2fb84a', '#f7c815', '#2b86e8'], DK = ['#8e1414', '#0f6a22', '#a07a00', '#0d4a99'];
const TR = "1,6 2,6 3,6 4,6 5,6 6,5 6,4 6,3 6,2 6,1 6,0 7,0 8,0 8,1 8,2 8,3 8,4 8,5 9,6 10,6 11,6 12,6 13,6 14,6 14,7 14,8 13,8 12,8 11,8 10,8 9,8 8,9 8,10 8,11 8,12 8,13 8,14 7,14 6,14 6,13 6,12 6,11 6,10 6,9 5,8 4,8 3,8 2,8 1,8 0,8 0,7 0,6".split(' ').map(p => p.split(',').map(Number));
const ST = [0, 13, 26, 39], BO = [[0, 0], [9, 0], [9, 9], [0, 9]];
const F = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const EMO = ['😀', '😂', '😎', '😡', '😭', '👍', '🔥', '🎉'], MSG = ['Hello!', 'Good luck!', 'Nice move!', 'Well played!', 'Hurry up!', 'Oops!', 'Thanks!', 'Good game!'];
const TURN = 15000;
let me = null, authP = null, V = { off: 0, busy: false, err: '' };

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
.vxe{border:2px solid #8b5cff;border-radius:16px;background:#150a3a;color:#fff;padding:12px 6px;font-size:20px;font-weight:700;box-shadow:0 0 12px rgba(139,92,255,.5)}
.vxe small{display:block;font-size:12px;color:#ffd45a;font-weight:500}.vxe:disabled{opacity:.35;box-shadow:none}.vxe:active{transform:scale(.97)}
.vxs{width:100%;padding:11px;border-radius:13px;border:2px solid #0ef;background:#0d0626;color:#fff;font-size:16px}
.vxrow{display:flex;justify-content:space-between;gap:8px;padding:7px 2px;border-bottom:1px solid #0ef3;font-size:13px;text-align:left;align-items:center}
.vxrow small{color:#aaa}.vxlist{width:100%;text-align:left}
.vxspin{width:54px;height:54px;border-radius:50%;border:5px solid #ffffff22;border-top-color:#8b5cff;animation:vxr 1s linear infinite;margin:10px auto}
@keyframes vxr{to{transform:rotate(360deg)}}
#vxg{gap:10px}
.vxpods{width:380px;display:flex;justify-content:space-between;flex:none}
.vxpod{position:relative;display:flex;align-items:center;gap:8px;width:186px;height:72px;padding:4px 8px 4px 4px;border-radius:20px;border:2px solid var(--n);background:rgba(8,3,24,.85);transition:box-shadow .3s}
.vxpod.r{flex-direction:row-reverse;text-align:right}.vxpod.on{box-shadow:0 0 18px var(--n),inset 0 0 18px var(--n)}
.vxpod .meta{flex:1;font-size:13px;line-height:1.3;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vxpod .meta small{display:block;font-size:10px;color:#ccd}
.vxpod .av{width:30px;height:30px;font-size:15px}
.vxtm{position:absolute;left:12px;right:12px;bottom:2px;height:3px;border-radius:3px;background:var(--n);transform-origin:left;transform:scaleX(0)}
.vxd{width:54px;height:54px;flex:none;border-radius:14px;border:4px solid var(--n);display:grid;grid-template-columns:repeat(3,1fr);padding:5px;gap:2px;background:linear-gradient(145deg,#fff,#d9dcef);box-shadow:0 0 14px var(--n)}
.vxd i{border-radius:50%}.vxd i.p{background:#111}
.vxd.me{animation:vxp 1s ease-in-out infinite;cursor:pointer}
@keyframes vxp{50%{transform:scale(1.12);box-shadow:0 0 28px var(--n)}}
.vxd.t{animation:vxt .65s cubic-bezier(.3,.7,.4,1)}
@keyframes vxt{0%{transform:translateY(0) rotate(0) scale(1)}30%{transform:translateY(-18px) rotate(220deg) scale(1.18)}60%{transform:translateY(0) rotate(430deg) scale(.94)}80%{transform:translateY(-6px) rotate(540deg) scale(1.05)}100%{transform:translateY(0) rotate(720deg) scale(1)}}
#vxcv{width:380px;height:380px;flex:none;border-radius:16px;box-shadow:0 0 0 3px #fff3,0 0 0 6px #8b5cff,0 0 26px #8b5cff,0 0 55px rgba(0,229,255,.4)}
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
  authReady(); show('vx');
  if (!me) Q('#vx').innerHTML = '<div class="vxspin"></div>';
  V.err = '';
  try { me = await api('/me'); } catch (e) { me = null; V.err = fbUserNow() ? (e.message || 'Request failed') : ''; }
  hub();
};
function hub() {
  Q('#vx').innerHTML = `<div class="row"><button class="ib" onclick="show('home')">←</button><div class="vxh"><b>VORTEX</b><small>ZONE</small></div><em class="vxon">ONLINE</em></div>
<div class="card"><b style="color:#c9b3ff">WELCOME TO VORTEX ZONE</b><small>1v1 Ludo with coins. Every dice roll is provably fair.</small></div>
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

// ---------- play: choose entry, find a match ----------
vx.play = function () {
  if (!need()) return;
  Q('#vx').innerHTML = hdr('Play Game', 'vx.open()') + `<div class="card"><small>Balance: 🪙 ${E(me.balance)} · 1v1 · winner gets 90% of the pot</small></div><div class="vxg2">${ENTRIES.map(c => `<button class="vxe" ${me.balance < c ? 'disabled' : ''} onclick="vx.search(${c})">🪙 ${c}<small>Win ${Math.floor(c * 18 / 10)}</small></button>`).join('')}</div>${me.balance < 10 ? '<div class="card"><small>You need coins to play.</small><button class="btn" onclick="vx.get()">Get Coin</button></div>' : ''}`;
};
vx.search = async function (entry) {
  const t = await token(); if (!t) return;
  Q('#vx').innerHTML = hdr('Finding opponent', 'vx.cancel()') + `<div class="card"><div class="vxspin"></div><b>Searching… Entry 🪙 ${entry}</b><small>Your entry is held safely and refunded if no opponent is found.</small><button class="btn" onclick="vx.cancel()">Cancel</button></div>`;
  const ws = new WebSocket(wsUrl('/vortex/ws/queue/' + entry)); V.q = ws;
  ws.onopen = () => ws.send(JSON.stringify({ a: 'auth', token: t }));
  ws.onmessage = e => {
    const d = JSON.parse(e.data);
    if (d.a === 'matched') { V.q = null; startGame(d.code); }
    else if (d.a === 'err') { V.q = null; toast(d.m); vx.open(); }
    else if (d.a === 'timeout') { V.q = null; toast('No opponent found. Coins refunded.'); vx.open(); }
  };
  ws.onclose = () => { if (V.q === ws) { V.q = null; vx.open(); } };
};
vx.cancel = function () { const ws = V.q; V.q = null; if (ws) { try { ws.send('{"a":"cancel"}'); setTimeout(() => ws.close(), 300); } catch {} } setTimeout(vx.open, 350); };
vx.resume = () => startGame(me.active);

// ---------- board ----------
const hc = (s, i) => [[1 + i, 7], [7, 1 + i], [13 - i, 7], [7, 13 - i]][s];
function xy(s, k, p) {
  if (p < 0) { const o = BO[s]; return [o[0] + 2 + (k % 2) * 2, o[1] + 2 + (k >> 1) * 2]; }
  if (p <= 50) { const c = TR[(ST[s] + p) % 52]; return [c[0] + .5, c[1] + .5]; }
  if (p <= 55) { const c = hc(s, p - 51); return [c[0] + .5, c[1] + .5]; }
  const d = [[-.7, 0], [0, -.7], [.7, 0], [0, .7]][s];
  return [7.5 + d[0] + (d[1] ? (k - 1.5) * .22 : 0), 7.5 + d[1] + (d[0] ? (k - 1.5) * .22 : 0)];
}
function pos(s, k, p) {
  const i = Math.floor(p), f = p - i;
  if (f < .001 || i >= 56) return xy(s, k, i >= 56 ? 56 : Math.round(p));
  const a = xy(s, k, i), b = xy(s, k, i + 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); }
function star(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fillStyle = '#e0a50c'; x.fill(); }
function mkBoard() {
  const c = document.createElement('canvas'); c.width = c.height = 900;
  const x = c.getContext('2d'), u = 60;
  x.fillStyle = '#f6f5fd'; x.fillRect(0, 0, 900, 900);
  const isCell = (q, r) => !(((q < 6 || q > 8) && (r < 6 || r > 8)) || (q >= 6 && q <= 8 && r >= 6 && r <= 8));
  for (let r = 0; r < 15; r++) for (let q = 0; q < 15; q++) if (isCell(q, r)) { x.fillStyle = '#fff'; x.fillRect(q * u, r * u, u, u); }
  for (let s = 0; s < 4; s++) {
    x.fillStyle = COL[s]; const st = TR[ST[s]]; x.fillRect(st[0] * u, st[1] * u, u, u);
    for (let i = 0; i < 5; i++) { const [q, r] = hc(s, i); x.fillRect(q * u, r * u, u, u); }
  }
  x.strokeStyle = '#b9b6da'; x.lineWidth = 2;
  for (let r = 0; r < 15; r++) for (let q = 0; q < 15; q++) if (isCell(q, r)) x.strokeRect(q * u, r * u, u, u);
  [8, 21, 34, 47].forEach(i => star(x, (TR[i][0] + .5) * u, (TR[i][1] + .5) * u, 17));
  for (let s = 0; s < 4; s++) {
    const ox = BO[s][0] * u, oy = BO[s][1] * u, g = x.createLinearGradient(ox, oy, ox + 6 * u, oy + 6 * u);
    g.addColorStop(0, COL[s]); g.addColorStop(1, DK[s]); x.fillStyle = g; x.fillRect(ox, oy, 6 * u, 6 * u);
    x.fillStyle = '#eceef8'; rr(x, ox + u, oy + u, 4 * u, 4 * u, 22); x.fill();
    for (let k = 0; k < 4; k++) {
      const cx = ox + (2 + (k % 2) * 2) * u, cy = oy + (2 + (k >> 1) * 2) * u;
      x.beginPath(); x.arc(cx, cy, 25, 0, 7); x.fillStyle = COL[s]; x.fill();
      x.beginPath(); x.arc(cx, cy, 17, 0, 7); x.fillStyle = '#d7dbef'; x.fill();
    }
  }
  const tri = (a, b, s) => { x.beginPath(); x.moveTo(a[0] * u, a[1] * u); x.lineTo(b[0] * u, b[1] * u); x.lineTo(7.5 * u, 7.5 * u); x.closePath(); x.fillStyle = COL[s]; x.fill(); };
  tri([6, 6], [9, 6], 1); tri([9, 6], [9, 9], 2); tri([9, 9], [6, 9], 3); tri([6, 9], [6, 6], 0);
  return c;
}
function piece(x, px, py, s, r, mov, t) {
  x.save(); x.translate(px, py);
  x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(0, r * .7, r * .9, r * .35, 0, 0, 7); x.fill();
  if (mov) { x.strokeStyle = '#fff'; x.lineWidth = 4; x.globalAlpha = .55 + .45 * Math.sin(t / 160); x.beginPath(); x.arc(0, 0, r * 1.25 + Math.sin(t / 160) * 2, 0, 7); x.stroke(); x.globalAlpha = 1; }
  const g = x.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.25, COL[s]); g.addColorStop(1, DK[s]);
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.lineWidth = 3.5; x.strokeStyle = '#fff'; x.stroke();
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-r * .3, -r * .4, r * .28, r * .16, -.6, 0, 7); x.fill();
  x.restore();
}
const mvOf = (g, s) => [0, 1, 2, 3].filter(k => { const p = g.t[s][k]; return p < 0 ? g.roll == 6 : p + g.roll <= 56; });
function frame(t) {
  if (!V.run) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (t - (V.lt || t)) / 1000); V.lt = t;
  const x = V.x, u = 60, list = [];
  x.clearRect(0, 0, 900, 900); x.drawImage(V.board, 0, 0);
  for (const s of [0, 2]) for (let k = 0; k < 4; k++) {
    let d = V.disp[s][k]; const tg = V.tgt[s][k];
    d = d < tg ? Math.min(tg, d + dt * 9) : tg; V.disp[s][k] = d;
    const [px, py] = pos(s, k, d);
    list.push({ s, k, px, py, mov: !V.busy && V.mov.some(m => m === k) && s === V.seat });
  }
  list.sort((a, b) => a.py - b.py);
  for (const a of list) {
    const same = list.filter(b => b !== a && Math.abs(b.px - a.px) < .3 && Math.abs(b.py - a.py) < .3), idx = same.filter(b => b.s < a.s || (b.s == a.s && b.k < a.k)).length;
    const sh = same.length ? (idx - same.length / 2) * .22 : 0;
    piece(x, (a.px + sh) * u, (a.py - (same.length ? .06 * idx : 0)) * u, a.s, same.length ? 15 : 20, a.mov, t);
  }
  const g = V.g;
  for (const s of [0, 2]) { const el = Q('#vxtm' + s); if (!el) continue; const on = g && g.winner == null && g.seats[g.turn] === s && g.deadline; el.style.transform = on ? `scaleX(${Math.max(0, Math.min(1, (g.deadline - (Date.now() + V.off)) / TURN))})` : 'scaleX(0)'; }
}

// ---------- dice ----------
function setDie(s, v) {
  const el = Q('#vxd' + s); if (!el) return;
  el.innerHTML = Array.from({ length: 9 }, (_, i) => `<i class="${(F[v] || []).includes(i) ? 'p' : ''}"></i>`).join('');
}
async function rollAnim(s, v) {
  const el = Q('#vxd' + s); if (!el) return;
  el.classList.remove('me', 't'); void el.offsetWidth; el.classList.add('t');
  for (let i = 0; i < 8; i++) { setDie(s, 1 + Math.random() * 6 | 0); await sleep(70); }
  setDie(s, v); await sleep(120); el.classList.remove('t');
}
vx.roll = function (s) {
  const g = V.g;
  if (!g || V.busy || s !== V.seat || g.winner != null || g.seats[g.turn] !== s || g.rolled) return;
  vsend({ a: 'roll' });
};

// ---------- game ----------
function startGame(code) {
  V.code = code; V.cs = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  V.g = null; V.ended = false; V.busy = false; V.mov = []; V.players = []; V.chain = Promise.resolve(); V.retry = 0;
  V.tgt = [0, 1, 2, 3].map(() => [-1, -1, -1, -1]); V.disp = V.tgt.map(a => a.slice());
  buildGame(); show('vxg'); connect();
}
function buildGame() {
  const pod = (s, r) => `<div class="vxpod ${r ? 'r' : ''}" id="vxp${s}" style="--n:${COL[s]}"><div class="vxd" id="vxd${s}" onclick="vx.roll(${s})"></div><div class="meta" id="vxm${s}">…</div><i class="vxtm" id="vxtm${s}"></i></div>`;
  Q('#vxg').innerHTML = `<div class="row" style="justify-content:space-between"><button class="ib" onclick="vx.leave()">✕</button><small id="vxfair" style="color:#9ff;font-size:11px"></small></div>
<div class="vxpods">${pod(0, 0)}${pod(2, 1)}</div><canvas id="vxcv" width="900" height="900"></canvas><div id="vxinfo">Waiting for opponent…</div><button class="vxq" onclick="vx.qm()">💬 Quick Message</button>`;
  setDie(0, 6); setDie(2, 6);
  V.board = mkBoard(); V.x = Q('#vxcv').getContext('2d');
  Q('#vxcv').onclick = e => {
    const g = V.g; if (!g || V.busy || !V.mov.length) return;
    const r = e.target.getBoundingClientRect(), cx = (e.clientX - r.left) / r.width * 15, cy = (e.clientY - r.top) / r.height * 15;
    let best = null, bd = .9;
    for (const k of V.mov) { const [px, py] = pos(V.seat, k, V.disp[V.seat][k]), d = Math.hypot(px - cx, py - cy); if (d < bd) { bd = d; best = k; } }
    if (best !== null) vsend({ a: 'move', k: best });
  };
  V.run = true; V.lt = 0; requestAnimationFrame(frame);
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
    d.players.forEach(p => { Q('#vxm' + p.seat).innerHTML = `${av(p)} <span>${E(p.name)}</span><small>${p.seat === V.seat ? 'You' : 'Opponent'}</small>`; });
    Q('#vxfair').textContent = 'Hash ' + d.hash.slice(0, 10) + '…  Entry ' + d.entry + ' · Win ' + Math.floor(d.entry * 18 / 10);
    V.hash = d.hash;
    if (d.status === 'void') { toast('Game cancelled. Coins refunded.'); return vx.done(); }
    if (d.g) { V.g = d.g; V.tgt = d.g.t.map(a => a.slice()); V.disp = d.g.t.map(a => a.slice()); setDie(0, d.g.roll); setDie(2, d.g.roll); V.off = d.serverNow - Date.now(); }
    if (d.end) { V.g = d.g; showEnd(d.end); }
    return ui();
  }
  if (d.a === 'state') {
    V.busy = true; ui();
    for (const e of d.ev || []) {
      if (e.e === 'roll') await rollAnim(e.s, e.v);
      else if (e.e === 'move') {
        V.tgt[e.s][e.k] = e.p; await sleep(Math.abs(e.p - V.disp[e.s][e.k]) * 111 + 220);
        for (const c of e.cap) { V.tgt[c[0]][c[1]] = -1; V.disp[c[0]][c[1]] = -1; }
        if (e.cap.length) await sleep(200);
      } else if (e.e === 'miss' && e.s === V.seat) toast('Time out: auto move played');
    }
    V.g = d.g; V.tgt = d.g.t.map(a => a.slice()); V.off = d.serverNow - Date.now(); V.busy = false;
    if (d.g.rolled || d.g.winner != null) { setDie(0, d.g.roll); setDie(2, d.g.roll); }
    return ui();
  }
  if (d.a === 'chat') return bubble(d.seat, d.k == 'e' ? EMO[d.i] : MSG[d.i], true);
  if (d.a === 'end') { await sleep(600); return showEnd(d); }
  if (d.a === 'void') { toast('Game cancelled. Coins refunded.'); return vx.done(); }
  if (d.a === 'err') { toast(d.m); return vx.done(); }
}
function ui() {
  const g = V.g, info = Q('#vxinfo'); if (!info) return;
  if (!g) { info.textContent = 'Waiting for opponent…'; return; }
  const cs = g.seats[g.turn], mine = cs === V.seat && g.winner == null;
  for (const s of [0, 2]) { Q('#vxp' + s).classList.toggle('on', s === cs && g.winner == null); const d = Q('#vxd' + s); if (!d.classList.contains('t')) d.classList.toggle('me', mine && s === V.seat && !g.rolled && !V.busy); }
  V.mov = mine && g.rolled && !V.busy ? mvOf(g, V.seat) : [];
  info.textContent = g.winner != null ? 'Game over' : V.busy ? '' : mine ? (g.rolled ? 'Tap a glowing piece' : 'Your turn: tap the dice') : "Opponent's turn";
}
function showEnd(d) {
  if (V.ended) return; V.ended = true; V.end = d; V.run = false;
  const won = d.winner === V.seat, why = d.reason === 'forfeit' ? (won ? 'Opponent left the game' : 'You left the game') : d.reason === 'timeout' ? (won ? 'Opponent ran out of time' : 'You ran out of time') : '';
  openM(`<h2>${won ? '🎉 You won!' : 'You lost'}</h2>${why ? `<small>${why}</small>` : ''}<div class="vxbal" style="font-size:34px;color:${won ? '#39ff88' : '#ff5577'}">${won ? '+' + d.prize : '-' + d.entry} 🪙</div><small>Entry ${d.entry} · Platform share ${d.fee}</small><button class="btn" onclick="vx.vf()">Verify fairness</button><button class="btn" onclick="vx.done()">Back to Vortex Zone</button>`);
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
  openM('<h2>Leave game?</h2><p>If you leave now you lose your entry coins.</p><button class="btn" onclick="closeM()">Stay</button><button class="btn" onclick="closeM();vx.doLeave()">Leave</button>');
};
vx.doLeave = () => vsend({ a: 'leave' });

// ---------- quick messages (silent popup; soft sound only when a message is sent/received) ----------
let ac;
function blip(f1, f2) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + .12);
    g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .18);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .2);
  } catch {}
}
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
  setTimeout(() => b.remove(), 2400); incoming ? blip(520, 700) : blip(660, 880);
}
})();
