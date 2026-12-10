// Durable Object: one instance per room code.
// Handles lobby membership, game message relay, and WebRTC voice signalling.

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Room creation handshake from the Worker.
    if (url.pathname === '/init') {
      await this.state.storage.put('created', Date.now());
      await this.state.storage.setAlarm(Date.now() + 2 * 60 * 60 * 1000);
      return new Response('ok');
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }

    const created = await this.state.storage.get('created');
    if (!created) {
      return this.reject('notfound');
    }

    const name = ((url.searchParams.get('name') || '').trim() || 'Player').slice(0, 14);
    const photo = (url.searchParams.get('photo') || '').slice(0, 600);

    const players = (await this.state.storage.get('players')) || [];
    if (players.length >= 4) {
      return this.reject('full');
    }

    const id = crypto.randomUUID().slice(0, 8);
    players.push({ id, name, photo, seat: -1 });
    await this.state.storage.put('players', players);
    await this.state.storage.setAlarm(Date.now() + 2 * 60 * 60 * 1000);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ id });

    server.send(JSON.stringify({ a: 'welcome', id, players, host: players[0].id }));
    this.broadcast({ a: 'lobby', players, host: players[0].id }, server);

    return new Response(null, { status: 101, webSocket: client });
  }

  reject(reason) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    server.send(JSON.stringify({ a: reason }));
    server.close(1000, reason);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string') {
      const from = (ws.deserializeAttachment() || {}).id;
      for (const s of this.state.getWebSockets()) {
        if (s === ws) continue;
        const a = s.deserializeAttachment() || {};
        if (a.mutes && a.mutes.indexOf(from) >= 0) continue;
        try { s.send(raw); } catch {}
      }
      return;

    }
    let d;
    try {
      d = JSON.parse(raw);
    } catch {
      return;
    }
    const att = ws.deserializeAttachment() || {};
    const id = att.id;
    if (!id) return;

    if (d.a === 'mute') {
      const mutes = att.mutes || [];
      if (d.on) { if (mutes.indexOf(d.id) < 0) mutes.push(d.id); }
      else { const i = mutes.indexOf(d.id); if (i >= 0) mutes.splice(i, 1); }
      ws.serializeAttachment({ id: id, mutes: mutes });
      return;
    }

    const players = (await this.state.storage.get('players')) || [];
    const host = players[0] && players[0].id;

    if (d.a === 'act') {
      if (id === host) {
        this.broadcast({ a: 'act', o: d.o, from: id }, ws);
      } else {
        for (const s of this.state.getWebSockets()) {
          const a = s.deserializeAttachment() || {};
          if (a.id === host) {
            try { s.send(JSON.stringify({ a: 'act', o: d.o, from: id })); } catch {}
            break;
          }
        }
      }
      return;
    }

    if (d.a === 'start') {
      if (id !== host) return;
      const pl = Array.isArray(d.players) ? d.players : players;
      await this.state.storage.put('players', pl);
      this.broadcast({ a: 'start', players: pl });
      return;
    }

    if (d.a === 'rtc') {
      // Voice signalling: relay to one specific peer.
      for (const s of this.state.getWebSockets()) {
        const a = s.deserializeAttachment() || {};
        if (a.id === d.to) {
          try {
            s.send(JSON.stringify({ a: 'rtc', from: id, data: d.data }));
          } catch {}
          break;
        }
      }
      return;
    }

    if (d.a === 'ping') { try { ws.send(JSON.stringify({ a: 'pong', t: d.t })); } catch {} }
  }

  async webSocketClose(ws) {
    const att = ws.deserializeAttachment() || {};
    const id = att.id;
    if (!id) return;

    let players = (await this.state.storage.get('players')) || [];
    const gone = players.find((p) => p.id === id);
    players = players.filter((p) => p.id !== id);
    await this.state.storage.put('players', players);

    if (gone) {
      this.broadcast({
        a: 'left',
        id,
        name: gone.name,
        players,
        host: players[0] ? players[0].id : null,
      });
    }
  }

  async webSocketError(ws) {
    try {
      ws.close(1011, 'error');
    } catch {}
  }

  async alarm() {
    // Room idle for 2 hours: wipe it so the code can be reused.
    await this.state.storage.deleteAll();
  }

  broadcast(msg, except) {
    const s = JSON.stringify(msg);
    for (const ws of this.state.getWebSockets()) {
      if (ws === except) continue;
      try {
        ws.send(s);
      } catch {}
    }
  }
}
