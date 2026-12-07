import http from 'node:http';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || 10000);

// rooms: Map<roomId, Map<clientKey, { ws, uid, session, roomId }>>
const rooms = new Map();

function getRoom(roomId) {
  let room = rooms.get(roomId);
  if (!room) {
    room = new Map();
    rooms.set(roomId, room);
  }
  return room;
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/health' || req.url === '/') {
    let clientCount = 0;
    for (const r of rooms.values()) clientCount += r.size;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, clients: clientCount }));
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  let meta = null;

  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'join' && msg.roomId && msg.uid && msg.session) {
      if (meta) {
        const prevRoom = rooms.get(meta.roomId);
        prevRoom?.delete(meta.key);
        if (prevRoom && prevRoom.size === 0) rooms.delete(meta.roomId);
      }
      const key = `${msg.uid}:${msg.session}`;
      meta = { key, roomId: String(msg.roomId), uid: String(msg.uid), session: String(msg.session), ws };
      const room = getRoom(meta.roomId);
      // Remove any older socket for the same uid+session
      room.set(key, meta);
      ws.send(JSON.stringify({ type: 'joined', roomId: meta.roomId }));
      return;
    }

    if (!meta) return;
    const room = rooms.get(meta.roomId);
    if (!room) return;

    if (msg.type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong' }));
      return;
    }

    // Direct peer-to-peer WebRTC signalling (offer / answer)
    if (msg.type === 'signal' && msg.to && msg.toSession) {
      const target = room.get(`${msg.to}:${msg.toSession}`);
      if (target && target.ws.readyState === 1) {
        target.ws.send(
          JSON.stringify({
            type: 'signal',
            from: meta.uid,
            fromSession: meta.session,
            to: msg.to,
            toSession: msg.toSession,
            signalType: msg.signalType,
            sdp: msg.sdp,
          }),
        );
      }
      return;
    }

    // Relayed media frame fallback for peers behind strict NATs
    if (msg.type === 'frame' && (msg.slot === 'cam' || msg.slot === 'screen') && typeof msg.data === 'string') {
      if (msg.data.length > 150_000) return;
      const outbound = JSON.stringify({
        type: 'frame',
        from: meta.uid,
        fromSession: meta.session,
        slot: msg.slot,
        data: msg.data,
      });
      if (msg.to && msg.toSession) {
        const target = room.get(`${msg.to}:${msg.toSession}`);
        if (target && target.ws.readyState === 1) target.ws.send(outbound);
      } else {
        for (const peer of room.values()) {
          if (peer.uid !== meta.uid && peer.ws.readyState === 1) {
            peer.ws.send(outbound);
          }
        }
      }
    }
  });

  ws.on('close', () => {
    if (!meta) return;
    const room = rooms.get(meta.roomId);
    if (room && room.get(meta.key)?.ws === ws) {
      room.delete(meta.key);
      if (room.size === 0) rooms.delete(meta.roomId);
    }
  });
});

// Keep connections alive & clean up dead sockets
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 25_000);

wss.on('close', () => clearInterval(heartbeat));

server.listen(PORT, () => {
  console.log(`StudyVerse RTC server listening on :${PORT}`);
});
