// Vortex Zone — friends rooms, online matchmaking and 2/3/4 player game rooms (Durable Object).
// Dice are provably fair: the server commits to a secret seed (SHA-256 hash) before the game,
// every roll is HMAC-SHA256(server_seed, client_seeds:roll_number), and the seed is revealed after the game.
import { getUser, adjust, settle, voidGame, ensure, markOut, ENTRIES } from './vortex-api.js';

const ST = [0, 13, 26, 39], SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const TURN_MS = 15000, QUEUE_MS = 60000, MATCH_MS = 30000, START_MS = 30000, ROOM_MS = 600000;
const LAYOUT = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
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

// ---------- Ludo rules (same as HB Ludo, 2-4 players) ----------
const abs = (s, p) => (ST[s] + p) % 52;
const cur = g => g.seats[g.turn];
const mv = (g, s) => [0, 1, 2, 3].filter(k => { const p = g.t[s][k]; return p < 0 ? g.roll == 6 : p + g.roll <= 56; });
function nextTurn(g) { if (g.winner != null) return; do g.turn = (g.turn + 1) % g.seats.length; while (g.out.includes(cur(g))); g.rolled = false; g.sixes = 0; }
function armTurn(g, t = Date.now()) { if (g.winner != null) { g.deadline = 0; g.phase = 'done'; return; } g.phase = g.rolled ? 'move' : 'roll'; g.deadline = t + TURN_MS; }
function makeGame(first, seats) {
  const g = { seats, t: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]), turn: first, roll: 6, rolled: false, sixes: 0, winner: null, out: [], miss: [0, 0, 0, 0], seq: 0 };
  armTurn(g); return g;
}
// a player leaves (or is removed): their pieces vanish, the others carry on; last one standing wins
function dropSeat(g, seat) {
  if (g.out.includes(seat)) return;
  g.out.push(seat); g.t[seat] = [-1, -1, -1, -1];
  const rest = g.seats.filter(s => !g.out.includes(s));
  if (rest.length === 1) { g.winner = rest[0]; return; }
  if (cur(g) === seat) nextTurn(g);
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
  if (g.t[s].every(q => q == 56)) g.winner = s; // first to bring all 4 pieces home wins the pot
  else if (extra) { g.rolled = false; if (r != 6) g.sixes = 0; }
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
const pubG = g => ({ seats: g.seats, out: g.out, t: g.t, turn: g.turn, roll: g.roll, rolled: g.rolled, sixes: g.sixes, winner: g.winner, phase: g.phase, deadline: g.deadline, seq: g.seq });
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
    m = path.match(/\/room\/(FGN[A-Z0-9]{3})$/);
    if (m && ws) return this.accept({ mode: 'r', code: m[1] });
    m = path.match(/\/game\/(VX[A-Z0-9]{6})$/);
    if (m && ws) return (await this.state.storage.get('G')) ? this.accept({ mode: 'g' }) : this.reject('Game not found');
    return new Response('Not found', { status: 404 });
  }

  // ---------- game creation (called only by the queue / room, never from outside) ----------
  async init(request) {
    const st = this.state.storage;
    if (await st.get('G')) return new Response('exists', { status: 409 });
    const b = await request.json(), n = (b.players || []).length;
    if (n < 2 || n > 4) return new Response('bad players', { status: 400 });
    const seats = LAYOUT[n];
    const sd = new Uint8Array(32); crypto.getRandomValues(sd);
    const seed = hex(sd), hash = await sha(seed);
    const G = {
      code: b.code, entry: b.entry, hash, seed, status: 'live', rolls: [], cs: null, game: null, end: null, settled: false,
      players: b.players.map((p, i) => ({ uid: p.uid, name: p.name, photo: p.photo, seat: seats[i], cs: null })),
    };
    await ensure(this.env.DB);
    const q = (sql, ...a) => this.env.DB.prepare(sql).bind(...a);
    await this.env.DB.batch([
      q("INSERT INTO vx_games(id,entry,p1,p2,hash,status,created) VALUES(?,?,?,?,?,'live',?)", G.code, G.entry, G.players[0].uid, G.players[1].uid, hash, Date.now()),
      ...G.players.map(p => q('INSERT OR IGNORE INTO vx_gp(game,uid,active) VALUES(?,?,1)', G.code, p.uid)),
    ]);
    await st.put('G', G);
    await st.setAlarm(Date.now() + START_MS);
    return new Response('ok');
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    let d; try { d = JSON.parse(raw); } catch { return; }
    const att = ws.deserializeAttachment() || {};
    if (d.a === 'ping') return this.send(ws, { a: 'pong' });
    if (att.mode === 'q') return this.qMsg(ws, att, d);
    if (att.mode === 'r') return this.run(() => this.rMsg(ws, d));
    if (att.mode === 'g') return this.run(() => this.gMsg(ws, att, d));
  }
  async webSocketClose(ws) {
    const att = ws.deserializeAttachment() || {};
    if (att.mode === 'q' && att.stage === 'wait') {
      try { ws.serializeAttachment({ ...att, stage: 'cancelled' }); } catch {}
      await adjust(this.env, att.uid, att.entry, 'refund', 'q:' + att.id, 'Search cancelled');
      this.qBroadcast(); await this.qSchedule();
    } else if (att.mode === 'r' && att.stage === 'in') {
      await this.run(() => this.rLeave(ws));
    }
  }
  async webSocketError(ws) { try { ws.close(1011, 'error'); } catch {} }

  // =====================================================================
  // ONLINE MATCHMAKING (one queue per entry amount)
  // starts at once when 4 players are found, or after 30 s with 2-3 players
  // =====================================================================
  qWait() {
    return this.state.getWebSockets().map(ws => ({ ws, a: ws.deserializeAttachment() || {} }))
      .filter(x => x.a.mode === 'q' && x.a.stage === 'wait' && x.ws.readyState === 1).sort((x, y) => x.a.joined - y.a.joined);
  }
  qBroadcast() {
    const w = this.qWait(); if (!w.length) return;
    for (const x of w) this.send(x.ws, { a: 'q', n: w.length, since: w[0].a.joined, win: MATCH_MS, serverNow: Date.now() });
  }
  async qSchedule() {
    const w = this.qWait(); if (!w.length) return;
    const now = Date.now(); let nx = Infinity;
    const t30 = w[0].a.joined + MATCH_MS; if (t30 > now) nx = t30;
    for (const x of w) { const t = x.a.joined + QUEUE_MS; if (t > now && t < nx) nx = t; }
    if (nx < Infinity) await this.state.storage.setAlarm(nx + 50);
  }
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
      } finally { this.pend.delete(u.uid); }
      await this.match();
      this.qBroadcast(); await this.qSchedule();
    } else if (d.a === 'cancel' && att.stage === 'wait') {
      ws.serializeAttachment({ ...att, stage: 'cancelled' });
      await adjust(this.env, att.uid, att.entry, 'refund', 'q:' + att.id, 'Search cancelled');
      try { ws.close(1000, 'cancelled'); } catch {}
      this.qBroadcast(); await this.qSchedule();
    }
  }
  async match() {
    if (this.busy) return;
    this.busy = true;
    try {
      for (;;) {
        const w = this.qWait();
        if (w.length < 2) break;
        let grp;
        if (w.length >= 4) grp = w.slice(0, 4);
        else if (Date.now() - w[0].a.joined >= MATCH_MS) grp = w;
        else break;
        // lock the group first so a cancel can never refund someone who is being matched
        for (const q of grp) q.ws.serializeAttachment({ ...q.a, stage: 'matched' });
        const code = rndCode();
        const stub = this.env.VORTEX.get(this.env.VORTEX.idFromName('g' + code));
        let ok = false;
        try {
          const r = await stub.fetch('https://vx/init', { method: 'POST', body: JSON.stringify({ code, entry: grp[0].a.entry, players: grp.map(q => ({ uid: q.a.uid, name: q.a.name, photo: q.a.photo })) }) });
          ok = r.ok;
        } catch {}
        if (!ok) { for (const q of grp) q.ws.serializeAttachment({ ...q.a, stage: 'wait' }); break; }
        for (const q of grp) { this.send(q.ws, { a: 'matched', code }); try { q.ws.close(1000, 'matched'); } catch {} }
      }
    } finally { this.busy = false; }
  }
  async qAlarm() {
    await this.match();
    const now = Date.now();
    for (const { ws, a } of this.qWait()) {
      if (now - a.joined >= QUEUE_MS) {
        ws.serializeAttachment({ ...a, stage: 'timeout' });
        await adjust(this.env, a.uid, a.entry, 'refund', 'q:' + a.id, 'No opponent found');
        this.send(ws, { a: 'timeout' }); try { ws.close(1000, 'timeout'); } catch {}
      }
    }
    this.qBroadcast(); await this.qSchedule();
  }

  // =====================================================================
  // FRIENDS ROOM: code is FGN + 3 characters. Everybody pays the same entry when joining.
  // =====================================================================
  members() {
    return this.state.getWebSockets().map(ws => ({ ws, a: ws.deserializeAttachment() || {} }))
      .filter(x => x.a.mode === 'r' && x.a.stage === 'in').sort((x, y) => x.a.joined - y.a.joined);
  }
  lobbyView(R) {
    const ms = this.members(), players = ms.map(m => ({ uid: m.a.uid, name: m.a.name, photo: m.a.photo }));
    for (const m of ms) this.send(m.ws, { a: 'lobby', code: R.code, entry: R.entry, max: R.max, host: R.host, you: m.a.uid, players });
  }
  async rMsg(ws, d) {
    const att = ws.deserializeAttachment() || {}, st = this.state.storage;
    const fail = m => { this.send(ws, { a: 'err', m }); try { ws.close(1000, 'x'); } catch {} };
    if ((d.a === 'create' || d.a === 'join') && att.stage === 'new') {
      ws.serializeAttachment({ ...att, stage: 'authing' });
      const u = await getUser(this.env, d.token);
      if (!u) return fail('Please log in again');
      let R = await st.get('R'), entry, fresh = false;
      if (d.a === 'create') {
        if (R) { this.send(ws, { a: 'taken' }); try { ws.close(1000, 'x'); } catch {} return; }
        entry = +d.entry; const max = +d.max;
        if (!ENTRIES.includes(entry) || ![2, 3, 4].includes(max)) return fail('Bad room settings');
        R = { code: att.code, entry, max, host: u.uid, status: 'lobby', created: Date.now() }; fresh = true;
      } else {
        if (!R || R.status !== 'lobby') return fail('Room not found');
        entry = R.entry;
        if (this.members().length >= R.max) return fail('Room is full');
      }
      if (this.members().some(m => m.a.uid === u.uid)) return fail('You are already in this room');
      // the joining player must own the same entry coins as the host chose
      if (!await adjust(this.env, u.uid, -entry, 'escrow', 'rm:' + att.id, 'Room entry')) return fail('Not enough coins. This room needs 🪙 ' + entry);
      if (ws.readyState !== 1) { await adjust(this.env, u.uid, entry, 'refund', 'rm:' + att.id, 'Room left'); return; }
      if (fresh) { await st.put('R', R); await st.setAlarm(Date.now() + ROOM_MS); }
      ws.serializeAttachment({ ...att, stage: 'in', uid: u.uid, name: u.name, photo: u.photo, joined: Date.now(), entry });
      this.lobbyView(R);
      if (this.members().length >= R.max) await this.startRoom(R);
      return;
    }
    if (att.stage !== 'in') return;
    if (d.a === 'leave') { try { ws.close(1000, 'left'); } catch {} return this.rLeave(ws); }
    if (d.a === 'start') {
      const R = await st.get('R');
      if (!R || R.status !== 'lobby' || att.uid !== R.host) return;
      if (this.members().length < 2) return this.send(ws, { a: 'note', m: 'You need at least 2 players to start' });
      return this.startRoom(R);
    }
  }
  async rLeave(ws) {
    const a = ws.deserializeAttachment() || {};
    if (a.mode !== 'r' || a.stage !== 'in') return;
    ws.serializeAttachment({ ...a, stage: 'left' });
    await adjust(this.env, a.uid, a.entry, 'refund', 'rm:' + a.id, 'Room left');
    const R = await this.state.storage.get('R');
    if (!R || R.status !== 'lobby') return;
    if (a.uid === R.host) return this.closeRoom(R, 'The host closed the room. Coins refunded.');
    this.lobbyView(R);
  }
  async closeRoom(R, msg) {
    for (const { ws, a } of this.members()) {
      ws.serializeAttachment({ ...a, stage: 'closed' });
      await adjust(this.env, a.uid, a.entry, 'refund', 'rm:' + a.id, 'Room closed');
      this.send(ws, { a: 'closed', m: msg }); try { ws.close(1000, 'closed'); } catch {}
    }
    await this.state.storage.deleteAll();
  }
  async startRoom(R) {
    const ms = this.members();
    if (ms.length < 2) return;
    for (const m of ms) m.ws.serializeAttachment({ ...m.a, stage: 'matched' }); // lock: no refund on close
    const code = rndCode();
    const stub = this.env.VORTEX.get(this.env.VORTEX.idFromName('g' + code));
    let ok = false;
    try {
      const r = await stub.fetch('https://vx/init', { method: 'POST', body: JSON.stringify({ code, entry: R.entry, players: ms.map(m => ({ uid: m.a.uid, name: m.a.name, photo: m.a.photo })) }) });
      ok = r.ok;
    } catch {}
    if (!ok) {
      for (const m of ms) { m.ws.serializeAttachment({ ...m.a, stage: 'in' }); this.send(m.ws, { a: 'note', m: 'Could not start. Please try again.' }); }
      return;
    }
    for (const m of ms) { this.send(m.ws, { a: 'matched', code }); try { m.ws.close(1000, 'matched'); } catch {} }
    await this.state.storage.deleteAll();
  }
  async rAlarm() {
    const R = await this.state.storage.get('R');
    if (!R) return;
    if (R.status === 'lobby') return this.closeRoom(R, 'Room expired. Coins refunded.');
    await this.state.storage.deleteAll();
  }

  // =====================================================================
  // GAME (2, 3 or 4 players)
  // =====================================================================
  async gMsg(ws, att, d) {
    const st = this.state.storage;
    let G = await st.get('G');
    if (!G) { this.send(ws, { a: 'err', m: 'Game not found' }); try { ws.close(1000); } catch {} return; }

    if (d.a === 'auth') {
      if (att.stage === 'ok') return;
      const u = await getUser(this.env, d.token), cs = String(d.cs || '');
      const pl = u && G.players.find(p => p.uid === u.uid);
      if (!pl || !/^[A-Za-z0-9]{8,64}$/.test(cs)) { this.send(ws, { a: 'err', m: 'You are not part of this game' }); try { ws.close(1000); } catch {} return; }
      if (G.game && G.game.out.includes(pl.seat)) { this.send(ws, { a: 'err', m: 'You left this game' }); try { ws.close(1000); } catch {} return; }
      if (!pl.cs && !G.game) pl.cs = cs;
      for (const s of this.state.getWebSockets()) { if (s === ws) continue; const a = s.deserializeAttachment() || {}; if (a.mode === 'g' && a.uid === u.uid) try { s.close(1000, 'replaced'); } catch {} }
      ws.serializeAttachment({ ...att, stage: 'ok', uid: u.uid, seat: pl.seat });
      let started = false;
      if (G.status === 'live' && !G.game && G.players.every(p => p.cs)) {
        G.cs = G.players.map(p => p.cs).join(':');
        const first = (await hmac(G.seed, G.cs + ':first'))[0] % G.players.length;
        G.game = makeGame(first, G.players.map(p => p.seat));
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
      if (!G.game) return this.voidIt(G, 'A player left before the game started. Coins refunded.');
      if (G.game.winner != null || G.game.out.includes(seat)) return;
      return this.drop(G, seat, 'left', []);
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

  // a player leaves a running game: shown to everybody with the name, the rest keep playing
  async drop(G, seat, why, ev) {
    const g = G.game, pl = G.players.find(p => p.seat === seat), wasTurn = cur(g) === seat;
    ev.push({ e: 'left', s: seat, name: pl.name, why });
    dropSeat(g, seat);
    await markOut(this.env, G.code, pl.uid);
    for (const s of this.state.getWebSockets()) { const a = s.deserializeAttachment() || {}; if (a.mode === 'g' && a.uid === pl.uid) try { s.close(1000, 'left'); } catch {} }
    g.seq++;
    if (g.winner != null) return this.finish(G, why === 'left' ? 'forfeit' : 'timeout', ev);
    if (wasTurn) armTurn(g);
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

  // a player ran out of time: auto-play, and remove them after 3 missed turns in a row
  async timeout(G) {
    const g = G.game, seat = cur(g);
    g.miss[seat] = (g.miss[seat] || 0) + 1;
    const ev = [{ e: 'miss', s: seat, count: g.miss[seat] }];
    if (g.miss[seat] >= 3) return this.drop(G, seat, 'timeout', ev);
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
    const st = this.state.storage;
    if (await st.get('R')) return this.run(() => this.rAlarm());
    if (!(await st.get('G'))) return this.qAlarm();
    return this.run(async () => {
      const G = await st.get('G');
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
