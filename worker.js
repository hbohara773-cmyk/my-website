// HB Ludo — Worker entry point.
// Serves the static site from ./publipublic and routes room traffic to Durable Objects.

export { Room } from './room.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function newCode() {
  let s = 'HB';
  for (let i = 0; i < 4; i++) {
    s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return s;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === 'http:') {
      return Response.redirect('https://' + url.host + url.pathname + url.search + url.hash, 301);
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
          return new Response(JSON.stringify({ error: String(err && err.message || err || 'Room initialization failed') }), {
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

    // Join a room over WebSocket: /ws/HBXXXX
    if(url.pathname==='/match'&&request.headers.get('Upgrade')==='websocket'){
      const stub=env.ROOM.get(env.ROOM.idFromName('global-matchmaker'));
      return stub.fetch(request);
    }

    const m = url.pathname.match(/^\/ws\/([A-Za-z0-9]{6})$/);
    if (m) {
      const code = m[1].toUpperCase();
      const stub = env.ROOM.get(env.ROOM.idFromName(code));
      return stub.fetch(request);
    }

    // Everything else is the static site.
    return env.ASSETS.fetch(request);
  },
};
