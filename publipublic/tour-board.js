(function(){
const Q=s=>document.querySelector(s),E=s=>esc(String(s==null?'':s));
const abs = (s, p) => (ST[s] + p) % 52, cur = g => g.seats[g.turn];
const mv = (g, s) => [0, 1, 2, 3].filter(k => { const p = g.t[s][k]; return p < 0 ? g.roll == 6 : p + g.roll <= 56; });
const sleep = ms => new Promise(r => setTimeout(r, ms));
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

const V={t:[],names:[],players:[],busy:false},wsUrl=p=>(location.protocol==='https:'?'wss://':'ws://')+location.host+p;
document.head.insertAdjacentHTML('beforeend','<style>#tg{gap:8px;align-items:center}#tg canvas{width:370px;height:370px;flex:none;border-radius:16px;box-shadow:0 0 0 3px #fff3,0 0 22px #0ef}#tg .tp{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}#tg .tp span{padding:5px 12px;border-radius:14px;border:2px solid;font-size:13px}#tg .tp span.on{background:#ffffff30;box-shadow:0 0 12px currentColor}#tdie{width:92px;height:92px;margin:4px auto;cursor:pointer;color:#888}#tdie.me{animation:tpulse .9s infinite}@keyframes tpulse{50%{transform:scale(1.12)}}</style>');
document.getElementById('app').insertAdjacentHTML('beforeend','<div id="tg" class="scr"></div>');
const face=(v,s)=>{const el=Q('#tdie');if(!el)return;el.style.borderColor=el.style.color=C[s];el.innerHTML=Array.from({length:9},(_,i)=>`<i class="${(F[v]||[]).includes(i)?'p':''}"></i>`).join('')};
async function rollAnim(s,v){const el=Q('#tdie');el.classList.remove('me','spin');void el.offsetWidth;el.classList.add('spin');sfx('dice');for(let i=0;i<8;i++){face(1+Math.random()*6|0,s);await sleep(70)}face(v,s);await sleep(250);el.classList.remove('spin')}
const out=o=>{try{V.ws&&V.ws.readyState===1&&V.ws.send(JSON.stringify(o))}catch(e){}};
function ui(){const g=V.g,info=Q('#tinfo');if(!info)return;if(!g){info.textContent='Waiting for players (starts within 2 minutes)';return}
const s=cur(g),mine=s===V.seat&&g.winner==null&&!V.busy;
Q('#tpl').innerHTML=V.players.map(p=>`<span class="${p.seat===s?'on':''}" style="color:${C[p.seat]}">${E(p.name)}${p.seat===V.seat?' (You)':''}${isOut(g,p.seat)?' ✓':''}</span>`).join('');
const d=Q('#tdie');d.classList.toggle('me',mine&&!g.rolled);if(!V.busy)face(g.roll,s);
V.mov=mine&&g.rolled?mv(g,s):[];info.textContent=g.winner!=null?'Match over':V.busy?'':mine?(g.rolled?'Tap a glowing piece':'Your turn: tap the dice'):(V.names[s]||'Player')+"'s turn"}
function ended(r){if(V.ended)return;V.ended=true;openM(`<h2>Match result</h2>${r.map((p,i)=>`<p>${i+1}. ${E(p.name)}</p>`).join('')}<button class="btn" id="tdone">Done</button>`);Q('#tdone').onclick=leave}
function leave(){closeM();V.code=null;V.run=false;const w=V.ws;V.ws=null;if(w)w.close();show('tour')}
async function on(d){if(!V.code)return;
if(d.a==='welcome'){V.seat=d.seat;V.players=d.players;d.players.forEach(p=>V.names[p.seat]=p.name);if(d.g){V.g=d.g;V.t=d.g.t.map(a=>a.slice())}if(d.rank)ended(d.rank);ui()}
else if(d.a==='state'){V.busy=true;ui();if(!document.hidden)for(const e of d.ev||[]){if(e.e==='roll')await rollAnim(e.s,e.v);else if(e.e==='move')await moveAnim(e);else if(e.e==='left')toast(e.name+' left the match')}V.g=d.g;V.t=d.g.t.map(a=>a.slice());V.busy=false;ui()}
else if(d.a==='end')ended(d.rank);
else if(d.a==='err'){toast(d.m);leave()}}
async function connect(){const u=firebase.auth().currentUser;if(!u||!V.code)return;const token=await u.getIdToken(),w=new WebSocket(wsUrl('/tour/ws/'+V.code));V.ws=w;
w.onopen=()=>w.send(JSON.stringify({a:'auth',token}));w.onmessage=e=>{const d=JSON.parse(e.data);V.chain=V.chain.then(()=>on(d)).catch(()=>{})};
w.onclose=()=>{if(V.ws===w&&V.code&&!V.ended)setTimeout(connect,1500)}}
window.tourPlay=code=>{closeM();Object.assign(V,{code,g:null,ended:false,busy:false,players:[],names:[],mov:[],chain:Promise.resolve(),t:[0,1,2,3].map(()=>[-1,-1,-1,-1])});for(const k in AN)delete AN[k];FP.length=0;
Q('#tg').innerHTML='<div class="row" style="justify-content:space-between;width:100%"><button class="ib" id="tx">✕</button><b>Tournament match</b><span></span></div><div class="tp" id="tpl"></div><canvas id="tcv" width="900" height="900"></canvas><div id="tinfo"></div><div id="tdie" class="die"></div>';
face(6,0);board(900);V.x=Q('#tcv').getContext('2d');
Q('#tdie').onclick=()=>{const g=V.g;if(g&&!V.busy&&cur(g)===V.seat&&!g.rolled&&g.winner==null)out({a:'roll'})};
Q('#tcv').onclick=e=>{const b=e.target.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*15,y=(e.clientY-b.top)/b.height*15;let best=null,bd=1;for(const k of V.mov||[]){const[a,c]=posP(V.seat,k,V.t[V.seat][k]),h=Math.hypot(a-x,c-y);if(h<bd){bd=h;best=k}}if(best!==null)out({a:'move',k:best})};
Q('#tx').onclick=()=>{if(V.ended||!V.g)return leave();openM('<h2>Leave match?</h2><p>Leaving counts as a loss.</p><button class="btn" onclick="closeM()">Stay</button><button class="btn" id="tl2">Leave</button>');Q('#tl2').onclick=()=>{out({a:'leave'});setTimeout(leave,300)}};
show('tg');V.run=true;const id=V.loop=(V.loop||0)+1;requestAnimationFrame(function f(t){if(!V.run||V.loop!==id)return;requestAnimationFrame(f);try{draw(V.x,t)}catch(e){}});connect()};
})();
