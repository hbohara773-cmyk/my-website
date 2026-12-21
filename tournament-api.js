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
    db.prepare('CREATE TABLE IF NOT EXISTS t_match(code TEXT PRIMARY KEY,tid INTEGER,round INTEGER,players TEXT,rank TEXT)')
  ]);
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
      const v = [clip(b.name, 60), b.status, int(b.start), int(b.fee), int(b.max) || 64, clip(b.prize, 500), clip(b.rules, 4000), clip(b.notice, 500), b.need_mobile ? 1 : 0, b.need_district ? 1 : 0, int(b.min_age)];
      const cols = 'name,status,start,fee,max,prize,rules,notice,need_mobile,need_district,min_age';
      if (b.id) await db.prepare('UPDATE t_list SET ' + cols.split(',').map(c => c + '=?').join(',') + ' WHERE id=?').bind(...v, int(b.id)).run();
      else await db.prepare('INSERT INTO t_list(' + cols + ') VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(...v).run();
      return J({ ok: true });
    }
    if (cmd === 'delete' && post) {
      const n = await db.prepare('SELECT COUNT(*) n FROM t_reg WHERE tid=?').bind(int(b.id)).first();
      if (n.n) return J({ error: 'Players are registered. Use Cancel instead.' }, 400);
      await db.prepare('DELETE FROM t_list WHERE id=?').bind(int(b.id)).run();
      return J({ ok: true });
    }
    if (cmd === 'round' && post) {
      const tid = int(b.id), all = (await db.prepare('SELECT * FROM t_match WHERE tid=? ORDER BY round').bind(tid).all()).results;
      const last = all.length ? all[all.length - 1].round : 0, prev = all.filter(m => m.round === last);
      if (prev.some(m => !m.rank)) return J({ error: 'Some matches are not finished' }, 400);
      if (prev.length === 1) return J({ error: 'The final is already finished' }, 400);
      const list = last ? prev.flatMap(m => JSON.parse(m.rank).slice(0, 2))
        : (await db.prepare("SELECT uid,name FROM t_reg WHERE tid=? AND status='approved'").bind(tid).all()).results;
      if (list.length < 2) return J({ error: 'At least 2 approved players are needed' }, 400);
      for (let i = list.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [list[i], list[j]] = [list[j], list[i]]; }
      const groups = Array.from({ length: Math.ceil(list.length / 4) }, () => []);
      list.forEach((p, i) => groups[i % groups.length].push(p));
      const code = () => 'T' + [...crypto.getRandomValues(new Uint8Array(8))].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('');
      await db.batch([...groups.map(g => db.prepare('INSERT INTO t_match(code,tid,round,players) VALUES(?,?,?,?)').bind(code(), tid, last + 1, JSON.stringify(g))),
        db.prepare("UPDATE t_list SET status='live' WHERE id=?").bind(tid)]);
      return J({ ok: true });
    }
    if (cmd === 'players') {
      const rows = (await db.prepare('SELECT * FROM t_reg WHERE tid=? ORDER BY created').bind(int(url.searchParams.get('id'))).all()).results;
      for (const r of rows) r.mobile = await unlock(env, r.mobile);
      return J({ rows });
    }
    if (cmd === 'player' && post && ['approved', 'pending', 'disqualified'].includes(b.status)) {
      await db.prepare('UPDATE t_reg SET status=? WHERE tid=? AND uid=?').bind(b.status, int(b.tid), String(b.uid)).run();
      return J({ ok: true });
    }
    return J({ error: 'Not found' }, 404);
  }

  if (p === 'api/list') return J({ rows: (await db.prepare("SELECT *,(SELECT COUNT(*) FROM t_reg WHERE tid=t_list.id) players FROM t_list WHERE status!='draft' ORDER BY start").all()).results });

  if (p === 'api/matches') {
    const rows = (await db.prepare('SELECT * FROM t_match WHERE tid=? ORDER BY round').bind(int(url.searchParams.get('id'))).all()).results;
    return J({ rows: rows.map(m => ({ code: m.code, round: m.round, done: !!m.rank, players: JSON.parse(m.rank || m.players).map(x => ({ uid: x.uid, name: x.name })) })) });
  }
  const u = await getUser(env, token);
  if (!u) return J({ error: 'Please log in first' }, 401);
  const email = (await env.DB.prepare('SELECT email FROM vx_users WHERE uid=?').bind(u.uid).first())?.email || '';
  if (p === 'api/me') return J({ uid: u.uid, name: u.name, email, regs: (await db.prepare('SELECT r.tid,r.status,t.name,t.status tstatus FROM t_reg r JOIN t_list t ON t.id=r.tid WHERE r.uid=?').bind(u.uid).all()).results });
  if (p === 'api/register' && post) {
    const t = await db.prepare('SELECT * FROM t_list WHERE id=?').bind(int(b.tid)).first();
    if (!t || t.status !== 'open') return J({ error: 'Registration is not open' }, 400);
    const age = int(b.age), mobile = clip(b.mobile, 15), district = clip(b.district, 40), guardian = clip(b.guardian, 60);
    const minAge = t.fee > 0 ? Math.max(18, t.min_age) : t.min_age;
    if (!b.accept) return J({ error: 'Please accept the rules' }, 400);
    if (!age || age < minAge) return J({ error: 'Age requirement: ' + minAge + '+' }, 400);
    if (age < 18 && !guardian) return J({ error: 'Parent or guardian permission is required' }, 400);
    if (t.need_mobile && !/^\+?\d{7,14}$/.test(mobile)) return J({ error: 'Enter a valid mobile number' }, 400);
    if (t.need_district && !district) return J({ error: 'Enter your district' }, 400);
    if (t.need_mobile && !env.TOUR_KEY) return J({ error: 'TOUR_KEY secret is not set' }, 503);
    const r = await db.prepare('INSERT OR IGNORE INTO t_reg SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10 WHERE (SELECT COUNT(*) FROM t_reg WHERE tid=?1)<?11')
      .bind(t.id, u.uid, u.name, email, t.need_mobile ? await lock(env, mobile) : '', t.need_district ? district : '', age, guardian, t.fee > 0 ? 'pending' : 'approved', Date.now(), t.max).run();
    return r.meta.changes ? J({ ok: true }) : J({ error: 'Already registered, or the tournament is full' }, 400);
  }
  return J({ error: 'Not found' }, 404);
}
