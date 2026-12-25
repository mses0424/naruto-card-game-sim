/**
 * Production Static + WebSocket Room Relay Server for NARUTO CARD GAME Online
 * Deploy directly to Render, Railway, Fly.io, or any Node.js VPS!
 * Usage: npm install && npm start
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8765;
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, rel);

  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not Found');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map(); // roomCode -> { host: ws, guest: ws }

wss.on('connection', (ws) => {
  ws.roomCode = null;
  ws.role = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'CREATE_ROOM' && msg.roomCode) {
      const code = String(msg.roomCode).toUpperCase();
      ws.roomCode = code;
      ws.role = 'HOST';
      rooms.set(code, { host: ws, guest: null });
      return;
    }

    if (msg.type === 'JOIN_ROOM' && msg.roomCode) {
      const code = String(msg.roomCode).toUpperCase();
      const room = rooms.get(code);
      if (!room || !room.host || room.host.readyState !== 1) {
        ws.send(JSON.stringify({ type: 'ERROR', message: '找不到房間或房主已離線' }));
        return;
      }
      ws.roomCode = code;
      ws.role = 'GUEST';
      room.guest = ws;
      room.host.send(JSON.stringify({ type: 'PEER_JOINED', deck: msg.deck || null }));
      ws.send(JSON.stringify({ type: 'PEER_JOINED' }));
      return;
    }

    // Relay STATE_SYNC / ACTION between host and guest
    const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
    if (!room) return;
    const target = ws.role === 'HOST' ? room.guest : room.host;
    if (target && target.readyState === 1) {
      target.send(JSON.stringify(msg));
    }
  });

  ws.on('close', () => {
    const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
    if (!room) return;
    const other = ws.role === 'HOST' ? room.guest : room.host;
    if (other && other.readyState === 1) {
      other.send(JSON.stringify({ type: 'PEER_LEFT' }));
    }
    if (ws.role === 'HOST') {
      rooms.delete(ws.roomCode);
    } else {
      room.guest = null;
    }
  });
});

server.listen(PORT, () => {
  console.log(`NARUTO CARD GAME Online Server running on http://localhost:${PORT}`);
});
