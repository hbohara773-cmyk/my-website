// HB Ludo — Worker entry point.
// Serves the static site from ./publipublic and routes room traffic to Durable Objects.

export { Room } from './room.js';
export { VortexRoom } from './vortex-room.js';
export { TourRoom } from './tour-room.js';
import { handleVortex } from './vortex-api.js';
import { handleTour, tick, stops } from './tournament-api.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function newCode() {
  let s = 'HB';
  for (let i = 0; i < 4; i++) {
    s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return s;
}

// Block requests that come from a different website (browsers always send Origin on POST/WebSocket).
function badOrigin(request, url) {
  const o = request.headers.get('Origin');
  if (!o) return false;
  try { return new URL(o).host !== url.host; } catch { return true; }
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(tick(env)); },
  async fetch(request, env) {
    const url = new URL(request.url);
    // Emergency Control: stops NEW friends rooms / online matches only
    const kind = url.pathname === '/api/room' && request.method === 'POST' ? 'friends' : url.pathname === '/match' ? 'online' : '';
    if (kind && env.TDB) {
      const st = await stops(env.TDB).catch(() => ({}));
      if (st[kind]) return Response.json({ error: st.msg }, { status: 503 });
    }
    if (url.protocol === 'http:') {
      return Response.redirect('https://' + url.host + url.pathname + url.search + url.hash, 301);
    }

    // Vortex Zone (separate module; any failure here never touches the old game)
    if (url.pathname.startsWith('/vortex/')) {
      try { return await handleVortex(request, env, url); }
      catch (err) {
        console.error('Vortex error', err);
        return new Response(JSON.stringify({ error: 'Vortex Zone is unavailable: ' + (err && err.message ? err.message : String(err)) }), {
          status: 500, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        });
      }
    }

    const tm = url.pathname.match(/^\/tour\/ws\/(T[A-Z0-9]{8})$/);
    if (tm) {
      if (badOrigin(request, url)) return new Response('Forbidden', { status: 403 });
      return env.TOUR.get(env.TOUR.idFromName(tm[1])).fetch(request);
    }
    if (url.pathname.startsWith('/tour/')) {
      try { return await handleTour(request, env, url); }
      catch (err) {
        console.error('Tournament error', err);
        return new Response(JSON.stringify({ error: 'Tournament is unavailable' }), { status: 500, headers: { 'content-type': 'application/json' } });
      }
    }

    if (url.pathname == '/api/status') {
      return new Response(JSON.stringify({
        ok: true,
        roomBinding: Boolean(env.ROOM),
        assetBinding: Boolean(env.ASSETS),
      }), {
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      });
    }

    // Create a room: returns { code }
    if (url.pathname === '/api/room' && request.method === 'POST') {
      if (badOrigin(request, url)) return new Response('Forbidden', { status: 403 });
      if (!env.ROOM) {
        return new Response(JSON.stringify({ error: 'Room service binding is unavailable' }), {
          status: 503,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        });
      }
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const code = newCode();
          const stub = env.ROOM.get(env.ROOM.idFromName(code));
          const res = await stub.fetch('https://room/init', { method: 'POST' });
          if (res.ok) {
            return new Response(JSON.stringify({ code }), {
              headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
            });
          }
        } catch (err) {
          console.error('Room initialization failed', err);
          return new Response(JSON.stringify({ error: 'Room initialization failed' }), {
            status: 500,
            headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
          });
        }
      }
      return new Response(JSON.stringify({ error: 'could not create room' }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      });
    }

    // Room info for the invite page: GET /api/room/HBXXXX
    const info = url.pathname.match(/^\/api\/room\/([A-Za-z0-9]{6})$/);
    if (info && request.method === 'GET') {
      if (!env.ROOM) {
        return new Response(JSON.stringify({ state: 'notfound' }), {
          status: 503,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        });
      }
      try {
        const stub = env.ROOM.get(env.ROOM.idFromName(info[1].toUpperCase()));
        const r = await stub.fetch('https://room/info');
        return new Response(r.body, {
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        });
      } catch (err) {
        return new Response(JSON.stringify({ state: 'notfound' }), {
          status: 500,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        });
      }
    }

    // Join a room over WebSocket: /ws/HBXXXX
    if(url.pathname==='/match'&&request.headers.get('Upgrade')==='websocket'){
      if (badOrigin(request, url)) return new Response('Forbidden', { status: 403 });
      const stub=env.ROOM.get(env.ROOM.idFromName('global-matchmaker'));
      return stub.fetch(request);
    }

    const m = url.pathname.match(/^\/ws\/([A-Za-z0-9]{6})$/);
    if (m) {
      if (badOrigin(request, url)) return new Response('Forbidden', { status: 403 });
      const code = m[1].toUpperCase();
      const stub = env.ROOM.get(env.ROOM.idFromName(code));
      return stub.fetch(request);
    }

    // Invite link (/?join=HBXXXX): WhatsApp/Messenger preview
    const jc = (url.searchParams.get('join') || '').toUpperCase();
    if (url.pathname === '/' && /^HB[A-Z0-9]{4}$/.test(jc)) {
      let desc = 'Room ' + jc + ' · Tap to join';
      try {
        const stub = env.ROOM.get(env.ROOM.idFromName(jc));
        const j = await (await stub.fetch('https://room/info')).json();
        if (j.expiresAt) {
          const t = new Date(j.expiresAt).toLocaleTimeString('en-US', {
            timeZone: 'Asia/Kathmandu', hour: 'numeric', minute: '2-digit',
          });
          desc = '⏳ Room closes at ' + t + ' (Nepal time) · 👉 Tap to JOIN';
        }
      } catch (e) {}

      const res = await env.ASSETS.fetch(new Request(url.origin + '/'));
      const meta =
        '<meta property="og:title" content="🎲 HB LUDO">' +
        '<meta property="og:description" content="' + desc + '">' +
        '<meta property="og:image" content="' + url.origin + '/hb-ludo-app-icon-512.png">' +
        '<meta property="og:type" content="website">';
      const out = new HTMLRewriter()
        .on('meta[property^="og:"]', { element(e) { e.remove(); } })
        .on('head', { element(e) { e.append(meta, { html: true }); } })
        .transform(res);
      const headers = new Headers(out.headers);
      headers.set('cache-control', 'no-store');
      return new Response(out.body, { status: out.status, headers });
    }

    // Everything else is the static site.
    return env.ASSETS.fetch(request);
  },
};
