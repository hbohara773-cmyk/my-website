// Tournament match room (no coins). Rules are copied from the Vortex board.
import { getUser } from './vortex-api.js';
const ST = [0, 13, 26, 39], SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const TURN_MS = 15000, JOIN_MS = 300000, QUEUE_MS = 60000, MATCH_MS = 30000, START_MS = 30000, ROOM_MS = 600000;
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
function armTurn(g, t = Date.now()) { if (g.winner != null) { g.deadline = 0; g.phase = 'done'; return; } g.phase = g.rolled ? 'move' : 'roll'; g.deadline = t + (g.rolled ? 10000 : TURN_MS); }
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
// Fair start: with no token out, after 5 turns without a 6 the next roll is a 6
function openRule(g,s,v){const home=g.t[s].some(p=>p<0)&&g.t[s].every(p=>p<0||p>=56);g.dry=g.dry||{};if(home&&v!=6&&(g.dry[s]||0)>=5)v=6;g.dry[s]=home&&v!=6?(g.dry[s]||0)+1:0;return v}
function doRoll(g, v) {
  const s = cur(g);
  v = openRule(g, s, v);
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

export class TourRoom {
  constructor(state, env) { this.state = state; this.env = env; this.q = Promise.resolve(); }
  run(fn) { const p = this.q.then(fn); this.q = p.catch(() => {}); return p; }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  no(ws, m) { this.send(ws, { a: 'err', m }); try { ws.close(1000); } catch {} }
  broadcast(o) { for (const ws of this.state.getWebSockets()) if ((ws.deserializeAttachment() || {}).stage === 'ok') this.send(ws, o); }
  async fetch(request) {
    const code = new URL(request.url).pathname.split('/').pop(), st = this.state.storage;
    if (new URL(request.url).pathname.startsWith('/state/')) { const G = await st.get('G'); return Response.json(G && G.game ? pubG(G.game) : null); }
    const open = new URL(request.url).pathname.startsWith('/open/'); // server बाट मात्र (cron)
    if (!open && request.headers.get('Upgrade') !== 'websocket') return new Response('Not found', { status: 404 });
    await this.run(async () => {
      if (await st.get('G')) return;
      const m = await this.env.TDB.prepare('SELECT * FROM t_match WHERE code=? AND rank IS NULL').bind(code).first();
      if (!m) return;
      const list = JSON.parse(m.players), seats = LAYOUT[list.length];
      const sd = crypto.getRandomValues(new Uint8Array(32));
      await st.put('G', { code, tid: m.tid, round: m.round, seed: hex(sd), rolls: [], cs: code, players: list.map((p, i) => ({ uid: p.uid, name: p.name, seat: seats[i] })) });
    });
    if (open) {
      await this.run(async () => {
        const G = await st.get('G');
        if (G && !G.game && !G.final && !(await st.getAlarm())) await st.setAlarm(Date.now() + JOIN_MS);
      });
      return new Response('ok');
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ stage: 'new' });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    let d; try { d = JSON.parse(raw); } catch { return; }
    if (d.a === 'ping') return this.send(ws, { a: 'pong' });
    return this.run(async () => {
      if (!(await this.state.storage.get('G'))) return this.no(ws, 'Match not available');
      return this.gMsg(ws, ws.deserializeAttachment() || {}, d);
    });
  }
  async gMsg(ws, att, d) {
    const st = this.state.storage;
    let G = await st.get('G');
    if (!G) { this.send(ws, { a: 'err', m: 'Game not found' }); try { ws.close(1000); } catch {} return; }

    if (d.a === 'auth') {
      if (att.stage === 'ok') return;
      const u = await getUser(this.env, d.token), pl = u && G.players.find(p => p.uid === u.uid);
      if (!pl) return this.no(ws, 'You are not in this match');
      if (G.game && G.game.left.includes(pl.seat)) return this.no(ws, 'You left this match');
      for (const s of this.state.getWebSockets()) { if (s === ws) continue; const x = s.deserializeAttachment() || {}; if (x.uid === u.uid) try { s.close(1000, 'replaced'); } catch {} }
      ws.serializeAttachment({ stage: 'ok', uid: u.uid, seat: pl.seat });
      pl.here = true;
      const started = !G.game && G.players.every(p => p.here);
      if (started) await this.begin(G); else await st.put('G', G);
      if (!G.game) {
        const at = await st.getAlarm(), soon = Date.now() + 120000;
        if (!at || at > soon) await st.setAlarm(soon);
      }
      this.send(ws, { a: 'welcome', seat: pl.seat, players: pubPlayers(G), g: G.game ? pubG(G.game) : null, rank: G.final || null, serverNow: Date.now() });
      if (started) this.broadcast({ a: 'state', g: pubG(G.game), ev: [], serverNow: Date.now() });
      return;
    }
    if (att.stage !== 'ok') return;
    const seat = att.seat;

    if (G.final) return;
    if (d.a === 'leave') {
      if (!G.game) return;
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
    g.left.push(seat);
    await this.env.TDB.prepare('INSERT INTO t_note(uid,text,created) VALUES(?,?,?)').bind(pl.uid, why === 'left' ? 'You left the tournament match. It counts as a loss.' : 'You were removed from the match after 3 missed turns.', Date.now()).run();
    for (const s of this.state.getWebSockets()) { const a = s.deserializeAttachment() || {}; if (a.mode === 'g' && a.uid === pl.uid) try { s.close(1000, 'left'); } catch {} }
    g.seq++;
    if (g.winner != null) return this.after(G, ev);
    if (wasTurn) armTurn(g);
    await this.after(G, ev);
  }

  async after(G, ev) {
    const g = G.game;
    // keep playing until every position (1st, 2nd, 3rd, 4th) is decided
    if (g.winner != null) {
      const w = g.winner, home = g.t[w].every(q => q == 56) && !g.rank.includes(w);
      if (home) { g.rank.push(w); g.out.push(w); }
      const rest = g.seats.filter(s => !g.out.includes(s));
      if (rest.length > 1) { g.winner = null; if (cur(g) === w) nextTurn(g); armTurn(g); }
      else {
        g.rank.push(...rest); g.winner = g.rank[0] ?? w; g.deadline = 0; g.phase = 'done';
        const order = [...g.rank, ...[...g.left].reverse()];
        G.final = order.map(s => { const p = G.players.find(x => x.seat === s); return { uid: p.uid, name: p.name }; });
      }
    }
    await this.state.storage.put('G', G);
    if (G.final) {
      await this.env.TDB.prepare('UPDATE t_match SET rank=? WHERE code=?').bind(JSON.stringify(G.final), G.code).run();
      const t = await this.env.TDB.prepare('SELECT COUNT(*) n, SUM(rank IS NULL) open FROM t_match WHERE tid=?1 AND round=?2').bind(G.tid, G.round).first();
      const L = await this.env.TDB.prepare('SELECT start,live_at,checkin FROM t_list WHERE id=?').bind(G.tid).first();
      const over = G.round > 1 || (L && Date.now() >= (L.live_at || L.start) + (L.checkin || 10) * 60000);
      if (t.n === 1 && over) await this.env.TDB.prepare("UPDATE t_list SET status='completed' WHERE id=?").bind(G.tid).run();
      if (t.n === 1 && over) await this.env.TDB.prepare("INSERT INTO t_note(uid,text,created) SELECT r.uid,l.name||': results are out. Open Tournament to see the final positions.',? FROM t_reg r JOIN t_list l ON l.id=r.tid WHERE r.tid=?").bind(Date.now(), G.tid).run();
      await this.state.storage.deleteAlarm();
    } else await this.state.storage.setAlarm(g.deadline);
    this.broadcast({ a: 'state', g: pubG(g), ev, serverNow: Date.now() });
    if (G.final) this.broadcast({ a: 'end', rank: G.final });
  }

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


  async begin(G) {
    G.game = { ...makeGame(0, G.players.map(p => p.seat)), rank: [], left: [] };
    await this.state.storage.put('G', G);
    await this.state.storage.setAlarm(G.game.deadline);
  }
  async alarm() {
    return this.run(async () => {
      const G = await this.state.storage.get('G');
      if (!G || G.final) return;
      if (!G.game && !G.players.some(p => p.here)) {
        G.final = [];
        await this.state.storage.put('G', G);
        await this.env.TDB.prepare('UPDATE t_match SET rank=? WHERE code=? AND rank IS NULL').bind('[]', G.code).run();
        return;
      }
      if (!G.game) { await this.begin(G); return this.broadcast({ a: 'state', g: pubG(G.game), ev: [], serverNow: Date.now() }); }
      if (G.game.deadline > Date.now()) return this.state.storage.setAlarm(G.game.deadline);
      return this.timeout(G);
    });
  }
}
