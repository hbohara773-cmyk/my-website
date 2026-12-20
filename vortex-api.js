// Vortex Zone — auth, wallet, orders, withdrawals and admin API.
// Fully separate from the HB Ludo game. Coins are only ever changed here (server side).

export const PROJECT = 'harish-3117a'; // Firebase project (same as profile.js)
export const ENTRIES = [10, 20, 30, 40, 50, 100, 200, 300, 500, 1000];
export const PACKS = [100, 200, 300, 500, 1000];
export const FEE_PCT = 10;
export const MIN_WD = 100;

const H = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };

// ---------- Google (Firebase) token check ----------
const b64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
let jwks = null, jwksAt = 0;
export async function verifyToken(token) {
  try {
    const [h, p, s] = String(token || '').split('.');
    if (!s) return null;
    const dec = new TextDecoder();
    const head = JSON.parse(dec.decode(b64(h))), pl = JSON.parse(dec.decode(b64(p)));
    const t = Math.floor(Date.now() / 1000);
    if (head.alg !== 'RS256' || pl.aud !== PROJECT || pl.iss !== 'https://securetoken.google.com/' + PROJECT) return null;
    if (!pl.sub || pl.exp < t || pl.iat > t + 300) return null;
    if (!jwks || Date.now() - jwksAt > 3600000 || !jwks.find(k => k.kid === head.kid)) {
      const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
      jwks = (await r.json()).keys; jwksAt = Date.now();
    }
    const jwk = jwks.find(k => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(s), new TextEncoder().encode(h + '.' + p));
    return ok ? { sub: pl.sub, name: pl.name || '', email: pl.email || '', picture: pl.picture || '' } : null;
  } catch { return null; }
}

const okPhoto = u => /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[^\s"'<>\\]*$/i.test(u || '') ? u.slice(0, 600) : '';
const cleanName = s => String(s || 'Player').replace(/[<>&"'`\\]/g, '').trim().slice(0, 14) || 'Player';

// ---------- extra table: every player of a game (2, 3 or 4 players). Created automatically. ----------
let gpReady = false;
export async function ensure(db) {
  if (gpReady) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS vx_gp(game TEXT NOT NULL, uid TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(game,uid))').run();
  gpReady = true;
}
// a player who left a running game can no longer "resume" it
export const markOut = (env, code, uid) => env.DB.prepare('UPDATE vx_gp SET active=0 WHERE game=? AND uid=?').bind(code, uid).run().catch(() => {});

// Returns {uid,name,balance,sub,photo} (creates the wallet with a 6-digit UID on first login)
export async function getUser(env, token) {
  const id = await verifyToken(token);
  if (!id) return null;
  const q = () => env.DB.prepare('SELECT uid,name,balance FROM vx_users WHERE sub=?').bind(id.sub).first();
  let u = await q();
  if (!u) {
    for (let i = 0; i < 12 && !u; i++) {
      const uid = String(100000 + rnd(900000));
      try {
        await env.DB.prepare('INSERT INTO vx_users(uid,sub,email,name,balance,created) VALUES(?,?,?,?,0,?)')
          .bind(uid, id.sub, id.email, cleanName(id.name), Date.now()).run();
      } catch { /* uid taken or parallel create: check again */ }
      u = await q();
    }
  }
  return u ? { ...u, name: cleanName(u.name), sub: id.sub, photo: okPhoto(id.picture) } : null;
}

// ---------- coins: every change is written to the ledger in the same transaction ----------
export async function adjust(env, uid, delta, type, ref, note = '') {
  try {
    const r = await env.DB.batch([
      env.DB.prepare('INSERT INTO vx_ledger(uid,amount,type,ref,note,created,balance_after) SELECT ?1,?2,?3,?4,?5,?6,balance+?2 FROM vx_users WHERE uid=?1 AND balance+?2>=0')
        .bind(uid, delta, type, ref, note, Date.now()),
      env.DB.prepare('UPDATE vx_users SET balance=balance+?2 WHERE uid=?1 AND balance+?2>=0').bind(uid, delta),
    ]);
    return r[0].meta.changes === 1 && r[1].meta.changes === 1;
  } catch { return false; } // also blocks duplicates (unique type+ref)
}

// pot = entry x number of players, winner gets (100 - FEE_PCT)%
export async function settle(env, G, winnerUid, reason) {
  const total = G.entry * G.players.length, prize = Math.floor(total * (100 - FEE_PCT) / 100), fee = total - prize, t = Date.now();
  const st = (sql, ...b) => env.DB.prepare(sql).bind(...b);
  const guard = "EXISTS(SELECT 1 FROM vx_games WHERE id=?3 AND status='done' AND winner=?1)";
  try {
    await env.DB.batch([
      st("UPDATE vx_games SET status='done',winner=?2,seed=?3,cs=?4,rolls=?5,reason=?6,prize=?7,fee=?8,ended=?9 WHERE id=?1 AND status='live'",
        G.code, winnerUid, G.seed, G.cs || '', JSON.stringify(G.rolls || []), reason, prize, fee, t),
      st("INSERT INTO vx_ledger(uid,amount,type,ref,note,created,balance_after) SELECT ?1,?2,'win',?3,'Game win',?4,balance+?2 FROM vx_users WHERE uid=?1 AND " + guard, winnerUid, prize, G.code, t),
      st('UPDATE vx_users SET balance=balance+?2 WHERE uid=?1 AND ' + guard, winnerUid, prize, G.code),
    ]);
    return { ok: true, prize, fee };
  } catch {
    const g = await env.DB.prepare('SELECT status FROM vx_games WHERE id=?').bind(G.code).first().catch(() => null);
    return { ok: !!(g && g.status === 'done'), prize, fee };
  }
}

export async function voidGame(env, G) {
  const r = await env.DB.prepare("UPDATE vx_games SET status='void',ended=? WHERE id=? AND status='live'").bind(Date.now(), G.code).run();
  if (r.meta.changes !== 1) return false;
  for (const p of G.players) await adjust(env, p.uid, G.entry, 'refund', 'void:' + G.code + ':' + p.uid, 'Game cancelled');
  return true;
}

// ---------- profile sync (name, own photo, offline/online game history) per Google account ----------
// Works even if the wallet tables are missing. The table below is created automatically.
async function profileApi(request, env, token) {
  const id = await verifyToken(token);
  if (!id) return J({ error: 'Please log in again' }, 401);
  const db = env.DB;
  await db.prepare('CREATE TABLE IF NOT EXISTS vx_profiles(sub TEXT PRIMARY KEY, name TEXT, photo TEXT, hist TEXT, updated INTEGER)').run();
  const row = await db.prepare('SELECT name,photo,hist FROM vx_profiles WHERE sub=?').bind(id.sub).first();
  let old = [];
  try { old = JSON.parse((row && row.hist) || '[]'); } catch { old = []; }
  if (request.method !== 'POST') {
    return J({ profile: row ? { name: row.name || '', photo: row.photo || '', hist: old } : null });
  }
  const b = await request.json().catch(() => ({}));
  const name = b.name ? cleanName(b.name) : ((row && row.name) || '');
  const photo = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.photo || '') && b.photo.length <= 60000 ? b.photo : ((row && row.photo) || '');
  const seen = new Set(), all = [];
  for (const g of [...old, ...(Array.isArray(b.hist) ? b.hist : [])]) {
    if (!g || typeof g !== 'object' || Array.isArray(g)) continue;
    const k = JSON.stringify(g);
    if (k.length > 400 || seen.has(k)) continue;
    seen.add(k); all.push(g);
  }
  all.sort((x, y) => (+x.d || 0) - (+y.d || 0));
  await db.prepare('INSERT INTO vx_profiles(sub,name,photo,hist,updated) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(sub) DO UPDATE SET name=?2,photo=?3,hist=?4,updated=?5')
    .bind(id.sub, name, photo, JSON.stringify(all.slice(-300)), Date.now()).run();
  return J({ ok: true });
}

// ---------- router ----------
export async function handleVortex(request, env, url) {
  const p = url.pathname.slice(7); // strip "/vortex"
  const origin = request.headers.get('Origin');
  if (origin) { let ok = false; try { ok = new URL(origin).host === url.host; } catch {} if (!ok) return new Response('Forbidden', { status: 403 }); }
  if (!env.DB) return J({ error: 'Database is not connected' }, 503);
  if (!env.VORTEX) return J({ error: 'Vortex room service is not connected' }, 503);

  let m = p.match(/^\/ws\/queue\/(\d+)$/);
  if (m) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    if (!ENTRIES.includes(+m[1])) return J({ error: 'Bad entry' }, 400);
    return env.VORTEX.get(env.VORTEX.idFromName('q' + m[1])).fetch(request);
  }
  // friends room: code is always FGN + 3 characters
  m = p.match(/^\/ws\/room\/(FGN[A-Z0-9]{3})$/);
  if (m) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    return env.VORTEX.get(env.VORTEX.idFromName('r' + m[1])).fetch(request);
  }
  m = p.match(/^\/ws\/game\/(VX[A-Z0-9]{6})$/);
  if (m) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    return env.VORTEX.get(env.VORTEX.idFromName('g' + m[1])).fetch(request);
  }
  if (p.startsWith('/admin/')) return admin(request, env, p.slice(6));
  if (!p.startsWith('/api/')) return J({ error: 'Not found' }, 404);

  const bearer = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (p === '/api/profile') return profileApi(request, env, bearer);

  const db = env.DB, POST = request.method === 'POST';
  try { await ensure(db); } catch { return J({ error: 'Database error' }, 503); }
  const u = await getUser(env, bearer);
  if (!u) return J({ error: 'Please log in again' }, 401);
  const b = POST ? await request.json().catch(() => ({})) : {};
  const clean = (s, n) => String(s || '').replace(/[<>"'`\\]/g, '').trim().slice(0, n);

  if (p === '/api/me') {
    const act = await db.prepare("SELECT g.id FROM vx_games g JOIN vx_gp p ON p.game=g.id WHERE g.status='live' AND p.uid=?1 AND p.active=1 ORDER BY g.created DESC LIMIT 1").bind(u.uid).first();
    return J({ uid: u.uid, name: u.name, balance: u.balance, active: act ? act.id : null });
  }
  if (p === '/api/order' && POST) {
    const coins = +b.coins;
    if (!PACKS.includes(coins)) return J({ error: 'Invalid pack' }, 400);
    const c = await db.prepare("SELECT COUNT(*) n FROM vx_orders WHERE uid=? AND status='pending'").bind(u.uid).first();
    if (c.n >= 5) return J({ error: 'Too many pending orders. Wait for verification.' }, 400);
    const r = await db.prepare("INSERT INTO vx_orders(uid,coins,status,created) VALUES(?,?, 'pending',?)").bind(u.uid, coins, Date.now()).run();
    return J({ id: r.meta.last_row_id, uid: u.uid, coins, price: coins });
  }
  if (p === '/api/withdraw' && POST) {
    const coins = Math.floor(+b.coins);
    if (!(coins >= MIN_WD && coins <= 100000)) return J({ error: 'Minimum withdrawal is ' + MIN_WD + ' coins' }, 400);
    const method = b.method === 'bank' ? 'bank' : 'wallet';
    const accName = clean(b.accName, 40), accNo = clean(b.accNo, 30);
    let dest = '', fee = 0;
    if (method === 'wallet') {
      dest = clean(b.walletName, 30);
      if (!dest || !/^[0-9+ -]{6,20}$/.test(accNo)) return J({ error: 'Enter the wallet name and number' }, 400);
    } else {
      const nabil = b.bank !== 'other';
      dest = nabil ? 'Nabil Bank' : clean(b.bankName, 40); fee = nabil ? 0 : 10;
      if (!dest || accName.length < 2 || !/^[A-Za-z0-9 -]{4,30}$/.test(accNo)) return J({ error: 'Enter the bank, account name and account number' }, 400);
    }
    const c = await db.prepare("SELECT COUNT(*) n FROM vx_withdrawals WHERE uid=? AND status='pending'").bind(u.uid).first();
    if (c.n >= 3) return J({ error: 'You already have pending withdrawals' }, 400);
    const r = await db.prepare("INSERT INTO vx_withdrawals(uid,coins,fee,net,method,dest,acc_name,acc_no,status,created) VALUES(?,?,?,?,?,?,?,?, 'pending',?)")
      .bind(u.uid, coins, fee, coins - fee, method, dest, accName, accNo, Date.now()).run();
    const id = r.meta.last_row_id;
    if (!await adjust(env, u.uid, -coins, 'withdraw', 'wd:' + id, 'Withdrawal request')) {
      await db.prepare('DELETE FROM vx_withdrawals WHERE id=?').bind(id).run();
      return J({ error: 'Not enough coins' }, 400);
    }
    return J({ id, net: coins - fee, fee });
  }
  if (p === '/api/history') {
    const all = (sql, ...a) => db.prepare(sql).bind(...a).all().then(r => r.results);
    const games = (await all("SELECT id,entry,hash,seed,cs,rolls,winner,prize,status,reason,created FROM vx_games WHERE (p1=?1 OR p2=?1 OR id IN (SELECT game FROM vx_gp WHERE uid=?1)) AND status IN ('done','void') ORDER BY created DESC LIMIT 20", u.uid))
      .map(g => ({ id: g.id, entry: g.entry, hash: g.hash, seed: g.seed, cs: g.cs, rolls: JSON.parse(g.rolls || '[]'), won: g.winner === u.uid, prize: g.prize, status: g.status, reason: g.reason, created: g.created }));
    return J({
      games,
      ledger: await all('SELECT amount,type,note,balance_after,created FROM vx_ledger WHERE uid=? ORDER BY id DESC LIMIT 30', u.uid),
      orders: await all('SELECT id,coins,status,created FROM vx_orders WHERE uid=? ORDER BY id DESC LIMIT 10', u.uid),
      withdrawals: await all('SELECT id,coins,fee,net,dest,status,created FROM vx_withdrawals WHERE uid=? ORDER BY id DESC LIMIT 10', u.uid),
    });
  }
  return J({ error: 'Not found' }, 404);
}

// ---------- admin (protected by the ADMIN_KEY secret, rate limited, audited) ----------
async function safeEq(a, b) {
  const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const x = await h(a), y = await h(b); let d = 0;
  for (let i = 0; i < 32; i++) d |= x[i] ^ y[i];
  return d === 0;
}

async function admin(request, env, p) {
  const db = env.DB, ip = request.headers.get('CF-Connecting-IP') || 'unknown', t = Date.now();
  if (!env.ADMIN_KEY) return J({ error: 'ADMIN_KEY secret is not set' }, 503);
  const rl = await db.prepare('SELECT n,t FROM vx_rl WHERE k=?').bind(ip).first();
  if (rl && rl.n >= 5 && t - rl.t < 900000) return J({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
  const key = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!key || !await safeEq(key, env.ADMIN_KEY)) {
    await db.prepare('INSERT INTO vx_rl(k,n,t) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN ?2-t>900000 THEN 1 ELSE n+1 END,t=?2').bind(ip, t).run();
    return J({ error: 'Wrong key' }, 401);
  }
  if (rl) await db.prepare('DELETE FROM vx_rl WHERE k=?').bind(ip).run();

  const POST = request.method === 'POST', b = POST ? await request.json().catch(() => ({})) : {};
  const all = (sql, ...a) => db.prepare(sql).bind(...a).all().then(r => r.results);
  const audit = (action, detail) => db.prepare('INSERT INTO vx_audit(action,detail,ip,created) VALUES(?,?,?,?)').bind(action, JSON.stringify(detail), ip, Date.now()).run();

  if (p === '/summary') {
    const one = sql => db.prepare(sql).first();
    return J({
      users: (await one('SELECT COUNT(*) n FROM vx_users')).n,
      holding: (await one('SELECT COALESCE(SUM(balance),0) n FROM vx_users')).n,
      pendingOrders: (await one("SELECT COUNT(*) n FROM vx_orders WHERE status='pending'")).n,
      pendingWithdrawals: (await one("SELECT COUNT(*) n FROM vx_withdrawals WHERE status='pending'")).n,
      games: (await one("SELECT COUNT(*) n FROM vx_games WHERE status='done'")).n,
      platformFees: (await one("SELECT COALESCE(SUM(fee),0) n FROM vx_games WHERE status='done'")).n,
      liveGames: (await one("SELECT COUNT(*) n FROM vx_games WHERE status='live'")).n,
    });
  }
  if (p === '/orders') return J({ rows: await all("SELECT id,uid,coins,status,created FROM vx_orders ORDER BY (status='pending') DESC, id DESC LIMIT 60") });
  if (p === '/withdrawals') return J({ rows: await all("SELECT * FROM vx_withdrawals ORDER BY (status='pending') DESC, id DESC LIMIT 60") });
  if (p === '/user') {
    const uid = new URL(request.url).searchParams.get('uid') || '';
    const u = await db.prepare('SELECT uid,name,email,balance,created FROM vx_users WHERE uid=?').bind(uid).first();
    if (!u) return J({ error: 'No user with this UID' }, 404);
    return J({ user: u, ledger: await all('SELECT amount,type,note,balance_after,created FROM vx_ledger WHERE uid=? ORDER BY id DESC LIMIT 25', uid) });
  }
  if (!POST) return J({ error: 'Not found' }, 404);

  if (p === '/order') {
    const id = +b.id, o = await db.prepare('SELECT * FROM vx_orders WHERE id=?').bind(id).first();
    if (!o || o.status !== 'pending') return J({ error: 'Order is not pending' }, 400);
    if (b.action === 'confirm') {
      let ok = await adjust(env, o.uid, o.coins, 'topup', 'order:' + id, 'Coin purchase #' + id);
      if (!ok) ok = !!await db.prepare("SELECT 1 x FROM vx_ledger WHERE type='topup' AND ref=?").bind('order:' + id).first();
      if (!ok) return J({ error: 'Could not add coins (UID missing?)' }, 400);
      await db.prepare("UPDATE vx_orders SET status='paid',done=? WHERE id=?").bind(t, id).run();
    } else if (b.action === 'reject') {
      await db.prepare("UPDATE vx_orders SET status='rejected',done=? WHERE id=?").bind(t, id).run();
    } else return J({ error: 'Bad action' }, 400);
    await audit('order_' + b.action, { id, uid: o.uid, coins: o.coins });
    return J({ ok: true });
  }
  if (p === '/withdrawal') {
    const id = +b.id, w = await db.prepare('SELECT * FROM vx_withdrawals WHERE id=?').bind(id).first();
    if (!w || w.status !== 'pending') return J({ error: 'Withdrawal is not pending' }, 400);
    if (b.action === 'paid') {
      await db.prepare("UPDATE vx_withdrawals SET status='paid',done=? WHERE id=?").bind(t, id).run();
    } else if (b.action === 'reject') {
      await db.prepare("UPDATE vx_withdrawals SET status='rejected',done=? WHERE id=?").bind(t, id).run();
      await adjust(env, w.uid, w.coins, 'wd_refund', 'wd:' + id, 'Withdrawal rejected');
    } else return J({ error: 'Bad action' }, 400);
    await audit('withdrawal_' + b.action, { id, uid: w.uid, coins: w.coins });
    return J({ ok: true });
  }
  if (p === '/add-coin') {
    const amount = Math.trunc(+b.amount), uid = String(b.uid || ''), note = clean2(b.note);
    if (!/^\d{6}$/.test(uid) || !amount || Math.abs(amount) > 50000 || note.length < 3) return J({ error: 'Enter UID, amount and a note' }, 400);
    if (Math.abs(amount) >= 5000 && b.confirm !== true) return J({ error: 'Large amount: tick the confirm box' }, 400);
    const ok = await adjust(env, uid, amount, 'admin', 'admin:' + t + ':' + rnd(1e6), note);
    await audit('add_coin', { uid, amount, note, ok });
    return ok ? J({ ok: true }) : J({ error: 'Failed (UID missing or balance too low)' }, 400);
  }
  return J({ error: 'Not found' }, 404);
}
const clean2 = s => String(s || '').replace(/[<>"'`\\]/g, '').trim().slice(0, 80);
