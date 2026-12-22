// HB Ludo Tournament API (separate database: TDB). Does not touch coins.
import { getUser } from './vortex-api.js';

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const STATUS = ['draft', 'upcoming', 'open', 'live', 'paused', 'completed', 'cancelled'];
const enc = new TextEncoder();
const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
let ready = false;
async function setup(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS t_list(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,status TEXT,start INTEGER,fee INTEGER,max INTEGER,prize TEXT,rules TEXT,notice TEXT,need_mobile INTEGER,need_district INTEGER,min_age INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS t_reg(tid INTEGER,uid TEXT,name TEXT,email TEXT,mobile TEXT,district TEXT,age INTEGER,guardian TEXT,status TEXT,created INTEGER,PRIMARY KEY(tid,uid))'),
    db.prepare('CREATE TABLE IF NOT EXISTS t_note(id INTEGER PRIMARY KEY AUTOINCREMENT,uid TEXT,text TEXT,created INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS t_match(code TEXT PRIMARY KEY,tid INTEGER,round INTEGER,players TEXT,rank TEXT)')
  ]);
  await db.batch(['CREATE TABLE IF NOT EXISTS t_set(k TEXT PRIMARY KEY,v TEXT)', 'CREATE TABLE IF NOT EXISTS t_log(text TEXT,created INTEGER)', 'CREATE TABLE IF NOT EXISTS t_round(tid INTEGER,round INTEGER,PRIMARY KEY(tid,round))'].map(q => db.prepare(q)));
  for (const c of ['t_list ADD COLUMN reg_open INTEGER DEFAULT 0', 't_list ADD COLUMN reg_close INTEGER DEFAULT 0', 't_list ADD COLUMN checkin INTEGER DEFAULT 0', 't_list ADD COLUMN live_at INTEGER DEFAULT 0', 't_list ADD COLUMN auto INTEGER DEFAULT 0', "t_list ADD COLUMN points TEXT DEFAULT '10,7,4,1'", 't_list ADD COLUMN prize_rs INTEGER DEFAULT 0', 't_reg ADD COLUMN checked INTEGER DEFAULT 0'])
    await db.prepare('ALTER TABLE ' + c).run().catch(() => {});
  ready = true;
}
// phone numbers are stored encrypted (AES-GCM, secret TOUR_KEY)
const aes = async env => crypto.subtle.importKey('raw', await sha(env.TOUR_KEY), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function lock(env, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(env), enc.encode(text)));
  return btoa(String.fromCharCode(...iv, ...c));
}
async function unlock(env, s) {
  if (!s) return '';
  try {
    const b = Uint8Array.from(atob(s), c => c.charCodeAt(0));
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await aes(env), b.slice(12)));
  } catch { return '(cannot read)'; }
}
const note = (db, uid, text) => db.prepare('INSERT INTO t_note(uid,text,created) VALUES(?,?,?)').bind(uid, text, Date.now());
// same message to every registered (not disqualified) player of a tournament
const noteAll = (db, tid, text) => db.prepare("INSERT INTO t_note(uid,text,created) SELECT uid,?,? FROM t_reg WHERE tid=? AND status!='disqualified'").bind(text, Date.now(), tid);
const STOPS = ['offline', 'friends', 'online', 'reg', 'checkin', 'match'];
export async function stops(db) { await setup(db); const r = await db.prepare("SELECT v FROM t_set WHERE k='stop'").first(); return r ? JSON.parse(r.v) : {}; }
async function makeRound(db, tid) {
  if ((await stops(db)).match) return 'Match starting is stopped by Emergency Control';
  const t = await db.prepare('SELECT * FROM t_list WHERE id=?').bind(tid).first();
  const all = (await db.prepare('SELECT * FROM t_match WHERE tid=? ORDER BY round').bind(tid).all()).results;
  const last = all.length ? all[all.length - 1].round : 0, prev = all.filter(m => m.round === last);
  if (prev.some(m => !m.rank)) return 'Some matches are not finished';
  if (prev.length === 1) return 'The final is already finished';
  const list = last ? prev.flatMap(m => JSON.parse(m.rank).slice(0, 2))
    : (await db.prepare("SELECT uid,name FROM t_reg WHERE tid=? AND status='approved'" + (t.checkin ? ' AND checked=1' : '')).bind(tid).all()).results;
  if (list.length < 2 && last) return 'The final is already finished';
  if (list.length < 2) return 'At least 2 approved (and checked-in) players are needed';
  for (let i = list.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  const groups = Array.from({ length: Math.ceil(list.length / 4) }, () => []);
  list.forEach((p, i) => groups[i % groups.length].push(p));
  const code = () => 'T' + [...crypto.getRandomValues(new Uint8Array(8))].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
  // the primary key stops the same round from being created twice
  const lockRound = await db.prepare('INSERT OR IGNORE INTO t_round VALUES(?,?)').bind(tid, last + 1).run();
  if (!lockRound.meta.changes) return 'This round already exists';
  await db.batch([...groups.map(g => db.prepare('INSERT INTO t_match(code,tid,round,players) VALUES(?,?,?,?)').bind(code(), tid, last + 1, JSON.stringify(g))),
    db.prepare("UPDATE t_list SET status='live' WHERE id=?").bind(tid),
    ...list.map(p => note(db, p.uid, 'Your round ' + (last + 1) + ' match is ready. Open Tournament and tap Play my match.'))]);
}
// 10-minute lobby: 4 players start at once; 2-3 start after the wait (90s first wave, then 2 min)
const span = t => (t.checkin || 10) * 60000;
const newCode = () => 'T' + [...crypto.getRandomValues(new Uint8Array(8))].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
async function lobby(db, t) {
  if ((await stops(db)).match) return;
  for (let i = 0; i < 50; i++) {
    const now = Date.now(), closed = now >= (t.live_at || t.start) + span(t);
    const w = (await db.prepare('SELECT checked FROM t_reg WHERE tid=? AND checked>1 ORDER BY checked').bind(t.id).all()).results;
    const made = (await db.prepare('SELECT COUNT(*) n FROM t_match WHERE tid=? AND round=1').bind(t.id).first()).n;
    const bye = closed && w.length === 1 && made > 0;
    if (!bye && !(w.length >= 4 || (w.length >= 2 && (closed || now - w[0].checked >= (made ? 120000 : 90000))))) return;
    const g = (await db.prepare('UPDATE t_reg SET checked=1 WHERE rowid IN (SELECT rowid FROM t_reg WHERE tid=? AND checked>1 ORDER BY checked LIMIT 4) RETURNING uid,name').bind(t.id).all()).results;
    if (!g.length || (g.length < 2 && !bye)) { for (const p of g) await db.prepare('UPDATE t_reg SET checked=? WHERE tid=? AND uid=?').bind(w[0].checked, t.id, p.uid).run(); return; }
    await db.batch([db.prepare('INSERT OR IGNORE INTO t_round VALUES(?,1)').bind(t.id),
      db.prepare('INSERT INTO t_match(code,tid,round,players,rank) VALUES(?,?,1,?,?)').bind(newCode(), t.id, JSON.stringify(g), bye ? JSON.stringify(g) : null),
      ...g.map(p => note(db, p.uid, bye ? t.name + ': no opponent this wave, you move to the next round.' : 'Your match is ready. Open Tournament and play now.'))]);
  }
}
// कोही नआए पनि म्याच अड्किन नदिन: बाँकी म्याचको room खोलेर timer चालु गर्ने
async function openMatches(env, tid) {
  if (!env.TOUR || (await stops(env.TDB)).match) return;
  const rows = (await env.TDB.prepare('SELECT code FROM t_match WHERE tid=? AND rank IS NULL').bind(tid).all()).results;
  await Promise.all(rows.map(m => env.TOUR.get(env.TOUR.idFromName(m.code)).fetch('https://room/open/' + m.code).catch(e => console.error('open match', e))));
}
// server-side schedule: runs every minute (cron) and when the tournament list is opened
export async function tick(env) {
  const db = env.TDB; if (!db) return;
  await setup(db);
  const now = Date.now(), rows = (await db.prepare("SELECT * FROM t_list WHERE start>0 AND status IN ('upcoming','open','live')").all()).results;
  for (const t of rows) {
    if (t.status !== 'live') {
      if (now >= t.start && now < t.start + span(t)) {
        const r = await db.prepare("UPDATE t_list SET status='live',live_at=? WHERE id=? AND status IN ('upcoming','open')").bind(now, t.id).run();
        if (r.meta.changes) await noteAll(db, t.id, t.name + ' is live!' + (t.checkin ? ' Join within ' + t.checkin + ' minutes.' : ' Join within 10 minutes.')).run();
      } else if (t.status === 'upcoming' && t.reg_open && now >= t.reg_open && (!t.reg_close || now < t.reg_close))
        await db.prepare("UPDATE t_list SET status='open' WHERE id=?").bind(t.id).run();
      else if (t.status === 'open' && t.reg_close && now >= t.reg_close)
        await db.prepare("UPDATE t_list SET status='upcoming' WHERE id=?").bind(t.id).run();
    } else {
      await lobby(db, t);
      await openMatches(env, t.id);
      if (now < (t.live_at || t.start) + span(t)) continue;
      const err = await makeRound(db, t.id);
      const status = err && err.startsWith('At least') ? 'cancelled' : err && err.startsWith('The final') ? 'completed' : '';
      if (status) await db.prepare('UPDATE t_list SET status=? WHERE id=?').bind(status, t.id).run();
    }
  }
}
const clip = (v, n) => String(v || '').trim().slice(0, n);
const int = v => Math.max(0, Math.floor(Number(v) || 0));

export async function handleTour(request, env, url) {
  if (!env.TDB) return J({ error: 'Tournament database is not connected' }, 503);
  const db = env.TDB, p = url.pathname.slice(6), post = request.method === 'POST';
  const origin = request.headers.get('Origin');
  if (post && origin && new URL(origin).host !== url.host) return J({ error: 'Forbidden' }, 403);
  await setup(db);
  const b = post ? await request.json().catch(() => ({})) : {};
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');

  if (p.startsWith('admin/')) {
    // same ADMIN_KEY and same attempt limit as the old admin panel
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown', t = Date.now();
    const rl = await env.DB.prepare('SELECT n,t FROM vx_rl WHERE k=?').bind(ip).first();
    if (rl && rl.n >= 5 && t - rl.t < 900000) return J({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
    const a = await sha(token), k = await sha(env.ADMIN_KEY || '');
    if (!env.ADMIN_KEY || !a.every((x, i) => x === k[i])) {
      await env.DB.prepare('INSERT INTO vx_rl(k,n,t) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN ?2-t>900000 THEN 1 ELSE n+1 END,t=?2').bind(ip, t).run();
      return J({ error: 'Wrong key' }, 401);
    }
    const cmd = p.slice(6);
    if (cmd === 'list') return J({ rows: (await db.prepare('SELECT *,(SELECT COUNT(*) FROM t_reg WHERE tid=t_list.id) players FROM t_list ORDER BY id DESC').all()).results });
    if (cmd === 'save' && post) {
      if (!clip(b.name, 60) || !STATUS.includes(b.status)) return J({ error: 'Name and status are required' }, 400);
      const v = [clip(b.name, 60), b.status, int(b.start), int(b.fee), int(b.max) || 64, clip(b.prize, 500), clip(b.rules, 4000), clip(b.notice, 500), b.need_mobile ? 1 : 0, b.need_district ? 1 : 0, int(b.min_age), int(b.reg_open), int(b.reg_close), int(b.checkin), b.auto ? 1 : 0, clip(b.points, 60) || '10,7,4,1', int(b.prize_rs)];
      const cols = 'name,status,start,fee,max,prize,rules,notice,need_mobile,need_district,min_age,reg_open,reg_close,checkin,auto,points,prize_rs';
      if (b.id) await db.prepare('UPDATE t_list SET ' + cols.split(',').map(c => c + '=?').join(',') + ' WHERE id=?').bind(...v, int(b.id)).run();
      else await db.prepare('INSERT INTO t_list(' + cols + ') VALUES(' + v.map(() => '?').join(',') + ')').bind(...v).run();
      return J({ ok: true });
    }
    if (cmd === 'delete' && post) {
      const n = await db.prepare('SELECT COUNT(*) n FROM t_reg WHERE tid=?').bind(int(b.id)).first();
      if (n.n >= 100) return J({ error: '100 or more players are registered. Use Cancel instead.' }, 400);
      const tn = (await db.prepare('SELECT name FROM t_list WHERE id=?').bind(int(b.id)).first())?.name;
      if (!tn) return J({ error: 'Not found' }, 404);
      await db.batch([...['t_reg', 't_match'].map(x => db.prepare('DELETE FROM ' + x + ' WHERE tid=?').bind(int(b.id))),
        db.prepare('DELETE FROM t_note WHERE instr(text,?)=1').bind(tn + ':'), db.prepare('DELETE FROM t_list WHERE id=?').bind(int(b.id))]);
      return J({ ok: true });
    }
    if (cmd === 'round' && post) { const err = await makeRound(db, int(b.id)); return err ? J({ error: err }, 400) : J({ ok: true }); }
    if (cmd === 'emergency') {
      if (post) {
        const v = { msg: clip(b.msg, 300) || 'HB LUDO is temporarily unavailable. Please try again later.' };
        for (const k of STOPS) v[k] = !!b[k];
        await db.batch([db.prepare("INSERT OR REPLACE INTO t_set VALUES('stop',?)").bind(JSON.stringify(v)), db.prepare('INSERT INTO t_log VALUES(?,?)').bind('Emergency: ' + (STOPS.filter(k => v[k]).join(', ') || 'all open'), Date.now())]);
      }
      return J({ stop: await stops(db), log: (await db.prepare('SELECT * FROM t_log ORDER BY created DESC LIMIT 30').all()).results });
    }
    if (cmd === 'live') {
      const ms = (await db.prepare('SELECT m.code,m.round,m.players,l.name FROM t_match m JOIN t_list l ON l.id=m.tid WHERE m.rank IS NULL LIMIT 40').all()).results;
      return J({ rows: await Promise.all(ms.map(async m => {
        const r = await env.TOUR.get(env.TOUR.idFromName(m.code)).fetch('https://room/state/' + m.code);
        return { ...m, players: JSON.parse(m.players), state: await r.json() };
      })) });
    }
    if (cmd === 'notify' && post) {
      if (!clip(b.text, 300)) return J({ error: 'Write a message' }, 400);
      await noteAll(db, int(b.id), clip(b.text, 300)).run();
      return J({ ok: true });
    }
    if (cmd === 'players') {
      const rows = (await db.prepare('SELECT * FROM t_reg WHERE tid=? ORDER BY created').bind(int(url.searchParams.get('id'))).all()).results;
      for (const r of rows) r.mobile = await unlock(env, r.mobile);
      return J({ rows });
    }
    if (cmd === 'player' && post && ['approved', 'pending', 'disqualified'].includes(b.status)) {
      await db.prepare('UPDATE t_reg SET status=? WHERE tid=? AND uid=?').bind(b.status, int(b.tid), String(b.uid)).run();
      const tn = (await db.prepare('SELECT name FROM t_list WHERE id=?').bind(int(b.tid)).first())?.name || 'Tournament';
      await note(db, String(b.uid), tn + ': your registration is now ' + b.status + '.').run();
      return J({ ok: true });
    }
    return J({ error: 'Not found' }, 404);
  }

  if (p === 'api/status') return J(await stops(db));
  if (p === 'api/list') await tick(env);
  if (p === 'api/list') return J({ rows: (await db.prepare("SELECT *,(SELECT COUNT(*) FROM t_reg WHERE tid=t_list.id) players FROM t_list WHERE status!='draft' ORDER BY start").all()).results });

  if (p === 'api/matches') {
    const rows = (await db.prepare('SELECT * FROM t_match WHERE tid=? ORDER BY round').bind(int(url.searchParams.get('id'))).all()).results;
    return J({ rows: rows.map(m => ({ code: m.code, round: m.round, done: !!m.rank, players: JSON.parse(m.rank || m.players).map(x => ({ uid: x.uid, name: x.name })) })) });
  }
  if (p === 'api/players') return J({ rows: (await db.prepare("SELECT uid,name,status,checked FROM t_reg WHERE tid=? ORDER BY created,rowid").bind(int(url.searchParams.get('id'))).all()).results });
  const u = await getUser(env, token);
  if (!u) return J({ error: 'Please log in first' }, 401);
  const email = (await env.DB.prepare('SELECT email FROM vx_users WHERE uid=?').bind(u.uid).first())?.email || '';
  if (p === 'api/me') return J({ uid: u.uid, name: u.name, email, regs: (await db.prepare('SELECT r.tid,r.status,t.name,t.status tstatus FROM t_reg r JOIN t_list t ON t.id=r.tid WHERE r.uid=?').bind(u.uid).all()).results });
  if (p === 'api/notes') {
    const a = (await db.prepare('SELECT text,created FROM t_note WHERE uid=? ORDER BY id DESC LIMIT 30').bind(u.uid).all()).results;
    // coin updates are only read from the wallet ledger, never changed
    const c = (await env.DB.prepare("SELECT amount,created FROM vx_ledger WHERE uid=? AND type IN ('topup','admin','wd_refund') ORDER BY created DESC LIMIT 10").bind(u.uid).all()).results;
    const soon = (await db.prepare("SELECT l.name,l.start FROM t_reg r JOIN t_list l ON l.id=r.tid WHERE r.uid=? AND r.status='approved' AND l.status IN ('open','upcoming','live') AND l.start-600000<=? AND l.start>?").bind(u.uid, Date.now(), Date.now() - 3600000).all()).results;
    a.push(...soon.map(x => ({ text: x.name + ': the tournament is about to start. Be ready!', created: x.start - 600000 })));
    return J({ rows: [...a, ...c.map(x => ({ text: (x.amount > 0 ? x.amount + ' coins added to' : -x.amount + ' coins removed from') + ' your wallet.', created: x.created }))].sort((x, y) => y.created - x.created).slice(0, 30) });
  }
  if (p === 'api/checkin' && post) {
    const st = await stops(db); if (st.checkin) return J({ error: st.msg }, 503);
    const t = await db.prepare("SELECT * FROM t_list WHERE id=? AND status='live'").bind(int(b.tid)).first();
    if (!t) return J({ error: 'The tournament is not live' }, 400);
    const r = await db.prepare("SELECT status,checked FROM t_reg WHERE tid=? AND uid=?").bind(t.id, u.uid).first();
    if (!r || r.status !== 'approved') return J({ error: 'You are not approved for this tournament' }, 400);
    const left = (t.live_at || t.start) + span(t) - Date.now();
    if (!r.checked) {
      if (left <= 0) return J({ error: 'You are late. Joining is closed.' }, 400);
      await db.prepare('UPDATE t_reg SET checked=? WHERE tid=? AND uid=?').bind(Date.now(), t.id, u.uid).run();
    }
    await lobby(db, t);
    const m = await db.prepare('SELECT code FROM t_match WHERE tid=? AND rank IS NULL AND instr(players,?)>0').bind(t.id, '"uid":"' + u.uid + '"').first();
    const w = await db.prepare('SELECT COUNT(*) n, MIN(checked) f, (SELECT COUNT(*) FROM t_match WHERE tid=?1) made FROM t_reg WHERE tid=?1 AND checked>1').bind(t.id).first();
    return J({ code: m && m.code, waiting: w.n, next: w.f ? Math.max(0, Math.ceil((w.f + (w.made ? 120000 : 90000) - Date.now()) / 1000)) : 0 });
  }
  if (p === 'api/profile') {
    const rows = (await db.prepare('SELECT mobile,district,age,guardian FROM t_reg WHERE uid=? ORDER BY created DESC').bind(u.uid).all()).results;
    const pick = k => rows.map(r => r[k]).find(Boolean) || '';
    return J({ mobile: await unlock(env, pick('mobile')), district: pick('district'), age: pick('age'), guardian: pick('guardian') });
  }
  if (p === 'api/register' && post) {
    const t = await db.prepare('SELECT * FROM t_list WHERE id=?').bind(int(b.tid)).first();
    if ((await stops(db)).reg) return J({ error: (await stops(db)).msg }, 503);
    if (!t || t.status !== 'open' || (t.reg_close && Date.now() >= t.reg_close)) return J({ error: 'Registration is not open' }, 400);
    const age = int(b.age), mobile = clip(b.mobile, 15), district = clip(b.district, 160), guardian = clip(b.guardian, 60);
    const minAge = t.fee > 0 ? Math.max(18, t.min_age) : t.min_age;
    if (!b.accept) return J({ error: 'Please accept the rules' }, 400);
    if (!age || age < minAge) return J({ error: 'Age requirement: ' + minAge + '+' }, 400);
    if (age < 18 && !guardian) return J({ error: 'Parent or guardian permission is required' }, 400);
    if (t.need_mobile && !/^\+?\d{7,14}$/.test(mobile)) return J({ error: 'Enter a valid mobile number' }, 400);
    if (t.need_district && !district) return J({ error: 'Select your address' }, 400);
    if (t.need_mobile && !env.TOUR_KEY) return J({ error: 'TOUR_KEY secret is not set' }, 503);
    const r = await db.prepare('INSERT OR IGNORE INTO t_reg(tid,uid,name,email,mobile,district,age,guardian,status,created) SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10 WHERE (SELECT COUNT(*) FROM t_reg WHERE tid=?1)<?11')
      .bind(t.id, u.uid, u.name, email, t.need_mobile ? await lock(env, mobile) : '', t.need_district ? district : '', age, guardian, t.fee > 0 ? 'pending' : 'approved', Date.now(), t.max).run();
    if (r.meta.changes) await note(db, u.uid, t.name + ': registration successful' + (t.fee > 0 ? '. Waiting for payment approval.' : ' and approved.')).run();
    return r.meta.changes ? J({ ok: true }) : J({ error: 'Already registered, or the tournament is full' }, 400);
  }
  return J({ error: 'Not found' }, 404);
}
