/**
 * Production Static + WebSocket Lobby, Random Matchmaking, Friends & Duel Server
 * for Bandai NARUTO CARD GAME Online Simulator.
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

const clients = new Map(); // playerId -> ws
const rooms = new Map();   // roomCode -> { roomCode, roomName, isPublic, rulesetId, hostWs, guestWs, hostMeta, status, createdAt }
const matchQueue = [];     // [{ ws, playerId, nickname, rulesetId, deck, leaderId, leaderName, joinedAt }]

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function safeSend(ws, obj) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(obj));
  }
}

function getPublicRoomList() {
  const list = [];
  for (const r of rooms.values()) {
    if (!r.isPublic) continue;
    if (!r.hostWs || r.hostWs.readyState !== 1) continue;
    list.push({
      roomCode: r.roomCode,
      roomName: r.roomName,
      hostId: r.hostMeta.playerId,
      hostName: r.hostMeta.nickname,
      leaderId: r.hostMeta.leaderId,
      leaderName: r.hostMeta.leaderName,
      color: r.hostMeta.color,
      rulesetId: r.rulesetId,
      status: r.guestWs ? 'PLAYING' : 'WAITING',
      createdAt: r.createdAt,
    });
  }
  return list.sort((a, b) => (a.status === 'WAITING' ? -1 : 1) - (b.status === 'WAITING' ? -1 : 1) || b.createdAt - a.createdAt);
}

function getOnlinePlayersSummary() {
  const map = {};
  for (const [pid, ws] of clients.entries()) {
    if (ws.readyState !== 1) continue;
    map[pid] = {
      online: true,
      playerId: pid,
      nickname: ws.nickname || pid,
      leaderName: ws.leaderName || '',
      status: ws.playerStatus || 'LOBBY',
      roomCode: ws.roomCode || null,
    };
  }
  return map;
}

function broadcastLobbySnapshot() {
  const payload = {
    type: 'LOBBY_SNAPSHOT',
    onlineCount: clients.size,
    queueCount: matchQueue.length,
    publicRooms: getPublicRoomList(),
    onlinePlayers: getOnlinePlayersSummary(),
  };
  for (const ws of clients.values()) {
    safeSend(ws, payload);
  }
}

function removeFromQueue(playerId) {
  const idx = matchQueue.findIndex((q) => q.playerId === playerId);
  if (idx !== -1) matchQueue.splice(idx, 1);
}

function tryMatchmake() {
  while (matchQueue.length >= 2) {
    // Match first player with another player sharing the same ruleset (or fallback to any if ruleset='ANY')
    const p1 = matchQueue[0];
    const matchIdx = matchQueue.findIndex(
      (q, i) => i > 0 && (q.rulesetId === p1.rulesetId || q.rulesetId === 'ANY' || p1.rulesetId === 'ANY')
    );
    if (matchIdx === -1) break;

    const p2 = matchQueue.splice(matchIdx, 1)[0];
    matchQueue.shift();

    if (p1.ws.readyState !== 1 || p2.ws.readyState !== 1) {
      if (p1.ws.readyState === 1) matchQueue.unshift(p1);
      if (p2.ws.readyState === 1) matchQueue.unshift(p2);
      continue;
    }

    const code = generateRoomCode();
    const chosenRuleset = p1.rulesetId !== 'ANY' ? p1.rulesetId : p2.rulesetId !== 'ANY' ? p2.rulesetId : 'JUMP_FESTA_2027';

    p1.ws.roomCode = code;
    p1.ws.role = 'HOST';
    p1.ws.playerStatus = 'PLAYING';

    p2.ws.roomCode = code;
    p2.ws.role = 'GUEST';
    p2.ws.playerStatus = 'PLAYING';

    rooms.set(code, {
      roomCode: code,
      roomName: `隨機配對：${p1.nickname} vs ${p2.nickname}`,
      isPublic: false,
      rulesetId: chosenRuleset,
      hostWs: p1.ws,
      guestWs: p2.ws,
      hostMeta: {
        playerId: p1.playerId,
        nickname: p1.nickname,
        leaderId: p1.leaderId,
        leaderName: p1.leaderName,
        color: p1.color,
      },
      status: 'PLAYING',
      createdAt: Date.now(),
    });

    safeSend(p1.ws, {
      type: 'MATCH_FOUND',
      role: 'HOST',
      roomCode: code,
      rulesetId: chosenRuleset,
      opponent: { playerId: p2.playerId, nickname: p2.nickname, leaderName: p2.leaderName },
      guestDeck: p2.deck || null,
    });
    safeSend(p2.ws, {
      type: 'MATCH_FOUND',
      role: 'GUEST',
      roomCode: code,
      rulesetId: chosenRuleset,
      opponent: { playerId: p1.playerId, nickname: p1.nickname, leaderName: p1.leaderName },
    });
  }
  broadcastLobbySnapshot();
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ ok: true, online: clients.size, rooms: rooms.size, queue: matchQueue.length }));
  }
  if (urlPath === '/api/lobby') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ onlineCount: clients.size, queueCount: matchQueue.length, publicRooms: getPublicRoomList() }));
  }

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

wss.on('connection', (ws) => {
  ws.playerId = null;
  ws.nickname = '忍者玩家';
  ws.leaderName = '';
  ws.playerStatus = 'LOBBY';
  ws.roomCode = null;
  ws.role = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'IDENTIFY') {
      const pid = String(msg.playerId || '').trim().toUpperCase();
      if (!pid) return;
      ws.playerId = pid;
      ws.nickname = String(msg.nickname || pid).slice(0, 24);
      ws.leaderName = String(msg.leaderName || '').slice(0, 32);
      clients.set(pid, ws);
      broadcastLobbySnapshot();
      return;
    }

    if (msg.type === 'GET_LOBBY') {
      safeSend(ws, {
        type: 'LOBBY_SNAPSHOT',
        onlineCount: clients.size,
        queueCount: matchQueue.length,
        publicRooms: getPublicRoomList(),
        onlinePlayers: getOnlinePlayersSummary(),
      });
      return;
    }

    // ---- PUBLIC / PRIVATE ROOMS ----
    if (msg.type === 'CREATE_ROOM' && msg.roomCode) {
      const code = String(msg.roomCode).toUpperCase();
      removeFromQueue(ws.playerId);
      if (ws.roomCode && rooms.has(ws.roomCode)) rooms.delete(ws.roomCode);

      ws.roomCode = code;
      ws.role = 'HOST';
      ws.playerStatus = 'WAITING';
      rooms.set(code, {
        roomCode: code,
        roomName: String(msg.roomName || `${ws.nickname} 的對戰房`).slice(0, 36),
        isPublic: msg.isPublic !== false,
        rulesetId: msg.rulesetId || 'JUMP_FESTA_2027',
        hostWs: ws,
        guestWs: null,
        hostMeta: {
          playerId: ws.playerId || 'HOST',
          nickname: ws.nickname,
          leaderId: msg.leaderId || 'N-001',
          leaderName: msg.leaderName || '漩渦鳴人',
          color: msg.color || 'RED',
        },
        status: 'WAITING',
        createdAt: Date.now(),
      });
      broadcastLobbySnapshot();
      return;
    }

    if (msg.type === 'LEAVE_ROOM') {
      if (ws.roomCode && rooms.has(ws.roomCode)) {
        const room = rooms.get(ws.roomCode);
        const other = ws.role === 'HOST' ? room.guestWs : room.hostWs;
        safeSend(other, { type: 'PEER_LEFT' });
        if (ws.role === 'HOST') rooms.delete(ws.roomCode);
        else room.guestWs = null;
      }
      ws.roomCode = null;
      ws.role = null;
      ws.playerStatus = 'LOBBY';
      broadcastLobbySnapshot();
      return;
    }

    if (msg.type === 'JOIN_ROOM' && msg.roomCode) {
      const code = String(msg.roomCode).toUpperCase();
      const room = rooms.get(code);
      if (!room || !room.hostWs || room.hostWs.readyState !== 1) {
        safeSend(ws, { type: 'ERROR', message: '找不到房間或房主已離線' });
        return;
      }
      if (room.guestWs && room.guestWs.readyState === 1) {
        safeSend(ws, { type: 'ERROR', message: '該房間已在對戰中（已滿員）' });
        return;
      }
      removeFromQueue(ws.playerId);
      ws.roomCode = code;
      ws.role = 'GUEST';
      ws.playerStatus = 'PLAYING';
      room.guestWs = ws;
      room.hostWs.playerStatus = 'PLAYING';
      room.status = 'PLAYING';

      safeSend(room.hostWs, {
        type: 'PEER_JOINED',
        deck: msg.deck || null,
        opponent: { playerId: ws.playerId, nickname: ws.nickname, leaderName: ws.leaderName },
      });
      safeSend(ws, {
        type: 'PEER_JOINED',
        rulesetId: room.rulesetId,
        opponent: { playerId: room.hostMeta.playerId, nickname: room.hostMeta.nickname, leaderName: room.hostMeta.leaderName },
      });
      broadcastLobbySnapshot();
      return;
    }

    // ---- RANDOM MATCHMAKING ----
    if (msg.type === 'JOIN_QUEUE') {
      if (!ws.playerId) return;
      removeFromQueue(ws.playerId);
      ws.playerStatus = 'QUEUING';
      matchQueue.push({
        ws,
        playerId: ws.playerId,
        nickname: ws.nickname,
        rulesetId: msg.rulesetId || 'JUMP_FESTA_2027',
        deck: msg.deck || null,
        leaderId: msg.leaderId || 'N-001',
        leaderName: msg.leaderName || '',
        color: msg.color || 'RED',
        joinedAt: Date.now(),
      });
      safeSend(ws, { type: 'QUEUE_JOINED', queueCount: matchQueue.length });
      tryMatchmake();
      return;
    }

    if (msg.type === 'LEAVE_QUEUE') {
      removeFromQueue(ws.playerId);
      if (ws.playerStatus === 'QUEUING') ws.playerStatus = 'LOBBY';
      safeSend(ws, { type: 'QUEUE_LEFT' });
      broadcastLobbySnapshot();
      return;
    }

    // ---- FRIENDS & DUEL INVITES ----
    if (msg.type === 'FRIEND_REQUEST' && msg.targetId) {
      const target = clients.get(String(msg.targetId).toUpperCase());
      if (target && target.readyState === 1) {
        safeSend(target, {
          type: 'FRIEND_REQUEST_INCOMING',
          fromId: ws.playerId,
          fromName: ws.nickname,
          ts: Date.now(),
        });
      }
      return;
    }

    if (msg.type === 'FRIEND_ACCEPT' && msg.targetId) {
      const target = clients.get(String(msg.targetId).toUpperCase());
      if (target && target.readyState === 1) {
        safeSend(target, {
          type: 'FRIEND_ACCEPTED',
          fromId: ws.playerId,
          fromName: ws.nickname,
        });
      }
      return;
    }

    if (msg.type === 'DUEL_INVITE' && msg.targetId && msg.roomCode) {
      const target = clients.get(String(msg.targetId).toUpperCase());
      if (target && target.readyState === 1) {
        safeSend(target, {
          type: 'DUEL_INVITE_INCOMING',
          inviteId: `INV_${Date.now()}`,
          fromId: ws.playerId,
          fromName: ws.nickname,
          leaderName: msg.leaderName || ws.leaderName,
          roomCode: String(msg.roomCode).toUpperCase(),
          rulesetId: msg.rulesetId || 'JUMP_FESTA_2027',
          ts: Date.now(),
        });
      } else {
        safeSend(ws, { type: 'ERROR', message: '對方目前離線，無法即時送達對戰邀請' });
      }
      return;
    }

    if (msg.type === 'DUEL_INVITE_DECLINE' && msg.targetId) {
      const target = clients.get(String(msg.targetId).toUpperCase());
      safeSend(target, { type: 'DUEL_INVITE_DECLINED', fromId: ws.playerId, fromName: ws.nickname });
      return;
    }

    // ---- RELAY GAME STATE / ACTIONS / CHAT ----
    const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
    if (!room) return;
    const target = ws.role === 'HOST' ? room.guestWs : room.hostWs;
    safeSend(target, msg);
  });

  ws.on('close', () => {
    if (ws.playerId) {
      removeFromQueue(ws.playerId);
      if (clients.get(ws.playerId) === ws) {
        clients.delete(ws.playerId);
      }
    }
    const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
    if (room) {
      const other = ws.role === 'HOST' ? room.guestWs : room.hostWs;
      if (other && other.readyState === 1) {
        other.playerStatus = 'LOBBY';
        safeSend(other, { type: 'PEER_LEFT' });
      }
      if (ws.role === 'HOST') {
        rooms.delete(ws.roomCode);
      } else {
        room.guestWs = null;
        room.status = 'WAITING';
      }
    }
    broadcastLobbySnapshot();
  });
});

server.listen(PORT, () => {
  console.log(`NARUTO CARD GAME Online Server (Lobby + Matchmaking + Friends) running on http://localhost:${PORT}`);
});
