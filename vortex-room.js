// Vortex Zone — matchmaking + 1v1 game rooms (Durable Object).
// Dice are provably fair: the server commits to a secret seed (SHA-256 hash) before the game,
// every roll is HMAC-SHA256(server_seed, client_seeds:roll_number), and the seed is revealed after the game.
import { getUser, adjust, settle, voidGame } from './vortex-api.js';

const ST = [0, 13, 26, 39], SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const TURN_MS = 15000, QUEUE_MS = 60000, START_MS = 30000;
const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const hmac = async (k, m) => {
  const key = await crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(m)));
};
// Unbiased 1-6 from HMAC bytes (rejection sampling: bytes >= 252 are skipped)
async function rollAt(seed, cs, n) {
  for (let r = 0; r < 50; r++) {
    for (const x of await hmac(seed, `${cs}:${n}:${r}`)) if (x < 252) return x % 6 + 1;
  }
  return 1;
}

// ---------- Ludo rules (same as HB Ludo, 2 players: seats 0 and 2) ----------
const abs = (s, p) => (ST[s] + p) % 52;
const cur = g => g.seats[g.turn];
const mv = (g, s) => [0, 1, 2, 3].filter(k => { const p = g.t[s][k]; return p < 0 ? g.roll == 6 : p + g.roll <= 56; });
function nextTurn(g) { if (g.winner != null) return; do g.turn = (g.turn + 1) % g.seats.length; while (g.fin.includes(cur(g))); g.rolled = false; g.sixes = 0; }
function armTurn(g, t = Date.now()) { if (g.winner != null) { g.deadline = 0; g.phase = 'done'; return; } g.phase = g.rolled ? 'move' : 'roll'; g.deadline = t + TURN_MS; }
function makeGame(first) {
  const g = { seats: [0, 2], t: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]), turn: first, roll: 6, rolled: false, sixes: 0, winner: null, fin: [], miss: [0, 0, 0, 0], seq: 0, first };
  armTurn(g); return g;
}
function doRoll(g, v) {
  const s = cur(g);
  g.roll = v; g.rolled = true; if (v == 6) g.sixes++;
  const ms = mv(g, s);
  if (g.sixes == 3 || !ms.length) { nextTurn(g); return [{ e: 'roll', s, v }]; }
  if (new Set(ms.map(k => g.t[s][k])).size == 1) { const ev = [{ e: 'roll', s, v }]; ev.push(...doMove(g, ms[0])); return ev; }
  return [{ e: 'roll', s, v }];
}
function doMove(g, k) {
  const s = cur(g), r = g.roll, p0 = g.t[s][k];
  const at = (o, j) => { const q = g.t[o][j]; return q >= 0 && q <= 50 ? abs(o, q) : -1; };
  let lone = null;
  if (p0 >= 0 && p0 <= 50 && !SAFE.includes(abs(s, p0))) {
    const a = abs(s, p0), m = [0, 1, 2, 3].filter(j => j != k && at(s, j) == a);
    if (m.length == 1 && g.seats.some(o => o != s && [0, 1, 2, 3].filter(j => at(o, j) == a).length >= 2)) lone = m[0];
  }
  const p = g.t[s][k] = p0 < 0 ? 0 : p0 + r, cap = [];
  if (p <= 50 && !SAFE.includes(abs(s, p))) for (const o of g.seats) {
    if (o == s) continue;
    const js = [0, 1, 2, 3].filter(j => at(o, j) == abs(s, p));
    if (js.length == 1) cap.push([o, js[0], g.t[o][js[0]]]);
  }
  if (lone != null) cap.push([s, lone, g.t[s][lone]]);
  cap.forEach(([o, j]) => g.t[o][j] = -1);
  const extra = r == 6 || p == 56 || cap.some(c => c[0] != s);
  if (g.t[s].every(q => q == 56)) {
    g.fin.push(s);
    if (g.fin.length >= g.seats.length - 1) { g.seats.forEach(o => g.fin.includes(o) || g.fin.push(o)); g.winner = g.fin[0]; }
    else nextTurn(g);
  } else if (extra) { g.rolled = false; if (r != 6) g.sixes = 0; }
  else nextTurn(g);
  return [{ e: 'move', s, k, r, p0, cap, p }];
}
function chooseMove(g) {
  const s = cur(g), opts = [];
  for (const k of mv(g, s)) {
    const q = JSON.parse(JSON.stringify(g)), ev = doMove(q, k)[0], p = q.t[s][k];
    const c = ev.cap.filter(x => x[0] !== s).length, own = ev.cap.length - c;
    opts.push({ k, score: (p - Math.max(0, ev.p0)) + c * 24 - own * 40 + (p == 56 ? 1000 : 0) });
  }
  opts.sort((a, b) => b.score - a.score);
  return opts.length ? opts[0].k : null;
}
const pubG = g => ({ seats: g.seats, t: g.t, turn: g.turn, roll: g.roll, rolled: g.rolled, sixes: g.sixes, winner: g.winner, phase: g.phase, deadline: g.deadline, seq: g.seq });
const pubPlayers = G => G.players.map(p => ({ seat: p.seat, name: p.name, photo: p.photo }));
const rndCode = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return 'VX' + [...a].map(x => AL[x % AL.length]).join(''); };

export class VortexRoom {
  constructor(state, env) { this.state = state; this.env = env; this.pend = new Set(); this.q = Promise.resolve(); this.busy = false; }
  run(fn) { const p = this.q.then(fn); this.q = p.catch(() => {}); return p; }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  broadcast(o, except) { const s = JSON.stringify(o); for (const ws of this.state.getWebSockets()) { if (ws !== except) try { ws.send(s); } catch {} } }
  accept(att) {
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ ...att, id: crypto.randomUUID(), stage: 'new' });
    return new Response(null, { status: 101, webSocket: client });
  }
  reject(why) {
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    this.send(server, { a: 'err', m: why });
    try { server.close(1000, why); } catch {}
    return new Response(null, { status: 101, webSocket: client });
  }

  async fetch(request) {
    const url = new URL(request.url), path = url.pathname, ws = request.headers.get('Upgrade') === 'websocket';
    if (path === '/init' && request.method === 'POST') return this.run(() => this.init(request));
    let m = path.match(/\/queue\/(\d+)$/);
    if (m && ws) return this.accept({ mode: 'q', entry: +m[1] });
    m = path.match(/\/game\/(VX[A-Z0-9]{6})$/);
    if (m && ws) return (await this.state.storage.get('G')) ? this.accept({ mode: 'g' }) : this.reject('Game not found');
    return new Response('Not found', { status: 404 });
  }

  // ---------- game creation (called only by the queue, never from outside) ----------
  async init(request) {
    const st = this.state.storage;
    if (await st.get('G')) return new Response('exists', { status: 409 });
    const b = await request.json();
    const sd = new Uint8Array(32); crypto.getRandomValues(sd);
    const seed = hex(sd), hash = await sha(seed);
    const G = {
      code: b.code, entry: b.entry, hash, seed, status: 'live', rolls: [], cs: null, game: null, end: null, settled: false,
      players: b.players.map((p, i) => ({ uid: p.uid, name: p.name, photo: p.photo, seat: [0, 2][i], cs: null })),
    };
    await this.env.DB.prepare("INSERT INTO vx_games(id,entry,p1,p2,hash,status,created) VALUES(?,?,?,?,?,'live',?)")
      .bind(G.code, G.entry, G.players[0].uid, G.players[1].uid, hash, Date.now()).run();
    await st.put('G', G);
    await st.setAlarm(Date.now() + START_MS);
    return new Response('ok');
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 1500) return;
    let d; try { d = JSON.parse(raw); } catch { return; }
    const att = ws.deserializeAttachment() || {};
    if (d.a === 'ping') return this.send(ws, { a: 'pong' });
    if (att.mode === 'q') return this.qMsg(ws, att, d);
    if (att.mode === 'g') return this.run(() => this.gMsg(ws, att, d));
  }
  async webSocketClose(ws) {
    const att = ws.deserializeAttachment() || {};
    if (att.mode === 'q' && att.stage === 'wait') await adjust(this.env, att.uid, att.entry, 'refund', 'q:' + att.id, 'Search cancelled');
  }
  async webSocketError(ws) { try { ws.close(1011, 'error'); } catch {} }

  // ---------- matchmaking queue (one queue per entry amount) ----------
  async qMsg(ws, att, d) {
    if (d.a === 'auth' && att.stage === 'new') {
      ws.serializeAttachment({ ...att, stage: 'authing' });
      const u = await getUser(this.env, d.token);
      const fail = m => { this.send(ws, { a: 'err', m }); try { ws.close(1000, 'x'); } catch {} };
      if (!u) return fail('Please log in again');
      const waiting = this.state.getWebSockets().some(s => { const a = s.deserializeAttachment() || {}; return a.mode === 'q' && a.uid === u.uid && (a.stage === 'wait'); });
      if (waiting || this.pend.has(u.uid)) return fail('You are already searching for a match');
      this.pend.add(u.uid);
      try {
        if (!await adjust(this.env, u.uid, -att.entry, 'escrow', 'q:' + att.id, 'Game entry')) return fail('Not enough coins');
        const na = { ...att, stage: 'wait', uid: u.uid, name: u.name, photo: u.photo, joined: Date.now() };
        if (ws.readyState !== 1) { await adjust(this.env, u.uid, att.entry, 'refund', 'q:' + att.id, 'Search cancelled'); return; }
        ws.serializeAttachment(na);
        this.send(ws, { a: 'queued', entry: att.entry });
        await this.state.storage.setAlarm(Date.now() + QUEUE_MS);
      } finally { this.pend.delete(u.uid); }
      await this.match();
    } else if (d.a === 'cancel' && att.stage === 'wait') {
      ws.serializeAttachment({ ...att, stage: 'cancelled' });
      await adjust(this.env, att.uid, att.entry, 'refund', 'q:' + att.id, 'Search cancelled');
      try { ws.close(1000, 'cancelled'); } catch {}
    }
  }
  async match() {
    if (this.busy) return;
    this.busy = true;
    try {
      for (;;) {
        const w = this.state.getWebSockets().map(ws => ({ ws, a: ws.deserializeAttachment() || {} }))
          .filter(x => x.a.mode === 'q' && x.a.stage === 'wait' && x.ws.readyState === 1).sort((x, y) => x.a.joined - y.a.joined);
        if (w.length < 2) break;
        const [x, y] = w, code = rndCode();
        const stub = this.env.VORTEX.get(this.env.VORTEX.idFromName('g' + code));
        const r = await stub.fetch('https://vx/init', { method: 'POST', body: JSON.stringify({ code, entry: x.a.entry, players: [x, y].map(q => ({ uid: q.a.uid, name: q.a.name, photo: q.a.photo })) }) });
        if (!r.ok) break;
        for (const q of [x, y]) { q.ws.serializeAttachment({ ...q.a, stage: 'matched' }); this.send(q.ws, { a: 'matched', code }); try { q.ws.close(1000, 'matched'); } catch {} }
      }
    } finally { this.busy = false; }
  }

  // ---------- game messages ----------
  async gMsg(ws, att, d) {
    const st = this.state.storage;
    let G = await st.get('G');
    if (!G) { this.send(ws, { a: 'err', m: 'Game not found' }); try { ws.close(1000); } catch {} return; }

    if (d.a === 'auth') {
      if (att.stage === 'ok') return;
      const u = await getUser(this.env, d.token), cs = String(d.cs || '');
      const pl = u && G.players.find(p => p.uid === u.uid);
      if (!pl || !/^[A-Za-z0-9]{8,64}$/.test(cs)) { this.send(ws, { a: 'err', m: 'You are not part of this game' }); try { ws.close(1000); } catch {} return; }
      if (!pl.cs && !G.game) pl.cs = cs;
      for (const s of this.state.getWebSockets()) { if (s === ws) continue; const a = s.deserializeAttachment() || {}; if (a.mode === 'g' && a.uid === u.uid) try { s.close(1000, 'replaced'); } catch {} }
      ws.serializeAttachment({ ...att, stage: 'ok', uid: u.uid, seat: pl.seat });
      let started = false;
      if (G.status === 'live' && !G.game && G.players.every(p => p.cs)) {
        G.cs = G.players.map(p => p.cs).join(':');
        G.game = makeGame((await hmac(G.seed, G.cs + ':first'))[0] & 1);
        started = true;
      }
      await st.put('G', G);
      if (started) await st.setAlarm(G.game.deadline);
      this.send(ws, { a: 'welcome', code: G.code, entry: G.entry, hash: G.hash, seat: pl.seat, players: pubPlayers(G), status: G.status, g: G.game ? pubG(G.game) : null, end: G.end, serverNow: Date.now() });
      if (started) this.broadcast({ a: 'state', g: pubG(G.game), ev: [], serverNow: Date.now() });
      return;
    }
    if (att.stage !== 'ok') return;
    const seat = att.seat;

    if (d.a === 'chat') {
      const t = Date.now();
      if (att.lastChat && t - att.lastChat < 1500) return;
      if (!((d.k === 'e' || d.k === 'm') && Number.isInteger(d.i) && d.i >= 0 && d.i < 8)) return;
      ws.serializeAttachment({ ...att, lastChat: t });
      this.broadcast({ a: 'chat', seat, k: d.k, i: d.i }, ws);
      return;
    }
    if (G.status !== 'live') return;
    if (d.a === 'leave') {
      if (!G.game) return this.voidIt(G, 'left');
      G.game.winner = G.game.seats.find(s => s !== seat);
      return this.finish(G, 'forfeit', []);
    }
    if (d.a !== 'roll' && d.a !== 'move') return;
    const g = G.game;
    if (!g || g.winner != null) return;
    if (g.deadline && Date.now() >= g.deadline) return this.timeout(G);
    if (seat !== cur(g)) return;
    let ev;
    if (d.a === 'roll') {
      if (g.rolled) return;
      const v = await rollAt(G.seed, G.cs, G.rolls.length);
      G.rolls.push(v); ev = doRoll(g, v);
    } else {
      if (!g.rolled || !mv(g, seat).includes(d.k)) return;
      ev = doMove(g, d.k);
    }
    g.miss[seat] = 0; g.seq++; armTurn(g);
    await this.after(G, ev);
  }

  async after(G, ev) {
    const g = G.game;
    if (g.winner != null) return this.finish(G, 'win', ev);
    await this.state.storage.put('G', G);
    await this.state.storage.setAlarm(g.deadline);
    this.broadcast({ a: 'state', g: pubG(g), ev, serverNow: Date.now() });
  }

  async finish(G, reason, ev) {
    const g = G.game, st = this.state.storage;
    const wUid = G.players.find(p => p.seat === g.winner).uid;
    g.deadline = 0; g.phase = 'done'; g.seq++;
    const r = await settle(this.env, G, wUid, reason);
    G.status = 'done'; G.settled = r.ok;
    G.end = { winner: g.winner, reason, prize: r.prize, fee: r.fee, entry: G.entry, seed: G.seed, cs: G.cs, rolls: G.rolls, hash: G.hash };
    await st.put('G', G);
    await st.setAlarm(Date.now() + (r.ok ? 3600000 : 20000));
    this.broadcast({ a: 'state', g: pubG(g), ev, serverNow: Date.now() });
    this.broadcast({ a: 'end', ...G.end });
  }

  async voidIt(G, why) {
    await voidGame(this.env, G);
    G.status = 'void';
    await this.state.storage.put('G', G);
    this.broadcast({ a: 'void', why });
    for (const ws of this.state.getWebSockets()) try { ws.close(1000, 'void'); } catch {}
    await this.state.storage.setAlarm(Date.now() + 600000);
  }

  // a player ran out of time: auto-play, and forfeit after 3 missed turns in a row
  async timeout(G) {
    const g = G.game, seat = cur(g);
    g.miss[seat] = (g.miss[seat] || 0) + 1;
    const ev = [{ e: 'miss', s: seat, count: g.miss[seat] }];
    if (g.miss[seat] >= 3) { g.winner = g.seats.find(s => s !== seat); return this.finish(G, 'timeout', ev); }
    if (g.phase === 'roll') {
      const v = await rollAt(G.seed, G.cs, G.rolls.length);
      G.rolls.push(v); ev.push(...doRoll(g, v));
      if (g.winner == null && cur(g) === seat && g.rolled) { const k = chooseMove(g); if (k !== null) ev.push(...doMove(g, k)); }
    } else {
      const k = chooseMove(g);
      if (k !== null) ev.push(...doMove(g, k)); else nextTurn(g);
    }
    g.seq++; armTurn(g);
    await this.after(G, ev);
  }

  async alarm() {
    // queue: cancel searches that waited too long, then try matching again
    const sockets = this.state.getWebSockets();
    if (sockets.some(s => (s.deserializeAttachment() || {}).mode === 'q') || !(await this.state.storage.get('G'))) {
      let left = 0;
      for (const ws of sockets) {
        const a = ws.deserializeAttachment() || {};
        if (a.mode !== 'q' || a.stage !== 'wait') continue;
        if (Date.now() - a.joined >= QUEUE_MS) {
          ws.serializeAttachment({ ...a, stage: 'timeout' });
          await adjust(this.env, a.uid, a.entry, 'refund', 'q:' + a.id, 'No opponent found');
          this.send(ws, { a: 'timeout' }); try { ws.close(1000, 'timeout'); } catch {}
        } else left++;
      }
      await this.match();
      if (left) await this.state.storage.setAlarm(Date.now() + 5000);
      return;
    }
    return this.run(async () => {
      const st = this.state.storage, G = await st.get('G');
      if (!G) return;
      if (G.status === 'done' && !G.settled) {
        const r = await settle(this.env, G, G.players.find(p => p.seat === G.game.winner).uid, G.end.reason);
        if (r.ok) { G.settled = true; await st.put('G', G); await st.setAlarm(Date.now() + 3600000); } else await st.setAlarm(Date.now() + 20000);
        return;
      }
      if (G.status !== 'live') { await st.deleteAll(); return; }
      if (!G.game) return this.voidIt(G, 'A player did not connect in time. Coins refunded.');
      if (G.game.winner != null) return;
      if (G.game.deadline > Date.now()) { await st.setAlarm(G.game.deadline); return; }
      return this.timeout(G);
    });
  }
}
