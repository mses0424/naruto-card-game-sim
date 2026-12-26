/**
 * Bandai NARUTO CARD GAME — Online Multiplayer, Public Lobby, Random Matchmaking & Friends Client
 *
 * Supports THREE seamless tiers automatically:
 * 1. Dedicated WebSocket Lobby Server (server/ws-server.js — Render / Railway / Fly.io / VPS)
 * 2. Zero-Backend Internet P2P (PeerJS WebRTC — GitHub Pages / Netlify / Vercel):
 *    - Public Room Beacon Slots (ncg-bandai-pub-1 .. 6)
 *    - Random Matchmaking Queue Beacon (ncg-bandai-qm-<ruleset>)
 *    - Personal Friend Mailbox Peer (ncg-bandai-user-<PLAYER_ID>) for cross-internet friend invites!
 * 3. BroadcastChannel Local Multi-Tab Sync (instant 2-tab testing on localhost for Lobby, Quick Match & Friends)
 *
 * Match Protocol: Host-authoritative state sync with full private-zone redaction (sanitizeStateForGuest).
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  const STORAGE_PROFILE_KEY = 'NCG_PLAYER_PROFILE_V1';
  const STORAGE_FRIENDS_KEY = 'NCG_FRIENDS_V1';
  const PUBLIC_PEER_SLOTS = 6;
  const QM_BEACON_SLOTS = 8;

  // Multi-STUN WebRTC ICE config for reliable cross-IP / cross-NAT / mobile-to-PC hole punching
  const PEER_OPTIONS = {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' },
        { urls: 'stun:global.stun.twilio.com:3478' },
      ],
      sdpSemantics: 'unified-plan',
    },
  };

  function randomCode(len = 6) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function loadOrCreateProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.playerId) return parsed;
      }
    } catch {}
    const id = `NCG-${randomCode(4)}`;
    const profile = { playerId: id, nickname: `忍者-${id.slice(-4)}` };
    try { localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile)); } catch {}
    return profile;
  }

  function loadFriends() {
    try {
      const raw = localStorage.getItem(STORAGE_FRIENDS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveFriends(list) {
    try { localStorage.setItem(STORAGE_FRIENDS_KEY, JSON.stringify(list)); } catch {}
  }

  class OnlineMatchClient {
    constructor(callbacks = {}) {
      this.onStatus = callbacks.onStatus || (() => {});
      this.onPeerConnected = callbacks.onPeerConnected || (() => {});
      this.onStateSync = callbacks.onStateSync || (() => {});
      this.onRemoteAction = callbacks.onRemoteAction || (() => {});
      this.onGuestDeck = callbacks.onGuestDeck || (() => {});
      this.onChat = callbacks.onChat || (() => {});
      this.onDisconnected = callbacks.onDisconnected || (() => {});
      this.onLobbyUpdate = callbacks.onLobbyUpdate || (() => {});
      this.onQueueUpdate = callbacks.onQueueUpdate || (() => {});
      this.onFriendEvent = callbacks.onFriendEvent || (() => {});
      this.onDuelInvite = callbacks.onDuelInvite || (() => {});
      this.onFriendsChanged = callbacks.onFriendsChanged || (() => {});

      this.profile = loadOrCreateProfile();
      this.tabId = `TAB_${randomCode(8)}`;
      this.friends = loadFriends();

      // Match connection state
      this.role = null; // 'HOST' | 'GUEST' | null
      this.roomCode = null;
      this.connected = false;
      this.transport = null; // 'WS' | 'PEERJS' | 'LOCAL'
      this.opponentMeta = null;
      this.receivedInitialSync = false;

      // Lobby / Queue / Social state
      this.wsUrl = '';
      this.lobbyWs = null;
      this.lobbyWsConnected = false;
      this.lobbyBc = null;
      this.socialPeer = null;
      this._queueSeekTimer = null;
      this._peerWaitTimer = null;
      this._guestRetryTimer = null;
      this._syncRetryTimer = null;
      this._currentLeaderId = 'N-001';
      this.queuePeer = null;
      this.publicSlotPeer = null;
      this.publicSlotIndex = null;

      this.isQueuing = false;
      this.queueStartedAt = 0;
      this.queueRuleset = 'JUMP_FESTA_2027';
      this.queueDeck = null;

      this.onlineCount = 1;
      this.queueCount = 0;
      this.publicRooms = [];
      this.onlinePlayers = {};
      this.localPeersMap = {}; // playerId -> { lastSeen, nickname, status, leaderName, roomCode }
      this.localRoomsMap = {}; // roomCode -> roomMeta
      this.peerRoomsMap = {};  // slot -> roomMeta
      this.incomingFriendRequests = [];
      this.incomingDuelInvites = [];

      // Active match transports
      this.bc = null;
      this.peer = null;
      this.conn = null;

      this._heartbeatTimer = null;
      this._currentLeaderName = '';
      this._currentRoomMeta = null;
    }

    // =========================================================
    // PROFILE & FRIENDS STORAGE
    // =========================================================
    getProfile() {
      return { ...this.profile };
    }

    setNickname(name) {
      const clean = String(name || '').trim().slice(0, 20);
      if (!clean) return;
      this.profile.nickname = clean;
      try { localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(this.profile)); } catch {}
      this.announcePresence();
      this.emitLobbyUpdate();
    }

    /**
     * Bind active AuthManager account or guest session to the networking client.
     */
    applyAccountProfile({ playerId, nickname, friends } = {}) {
      const prevId = this.profile && this.profile.playerId;
      if (playerId) this.profile.playerId = String(playerId).toUpperCase();
      if (nickname) this.profile.nickname = String(nickname).trim().slice(0, 20);
      if (Array.isArray(friends)) {
        this.friends = [...friends];
      }
      try { localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(this.profile)); } catch {}
      saveFriends(this.friends);

      // Re-register personal friend mailbox Peer if account playerId changed
      if (prevId && prevId !== this.profile.playerId && this.socialPeer) {
        try { this.socialPeer.destroy(); } catch {}
        this.socialPeer = null;
        this.setupSocialPeer();
      }
      this.announcePresence();
      this.emitLobbyUpdate();
    }

    setLeaderMeta(leaderName) {
      this._currentLeaderName = leaderName || '';
      this.announcePresence();
    }

    getFriends() {
      return this.friends.map((f) => {
        const onlineInfo = this.onlinePlayers[f.playerId] || this.localPeersMap[f.playerId];
        return {
          ...f,
          online: Boolean(onlineInfo && onlineInfo.online !== false),
          status: onlineInfo ? onlineInfo.status || 'LOBBY' : 'OFFLINE',
          liveNickname: (onlineInfo && onlineInfo.nickname) || f.nickname,
          leaderName: (onlineInfo && onlineInfo.leaderName) || '',
          roomCode: (onlineInfo && onlineInfo.roomCode) || null,
        };
      });
    }

    addFriend(targetId, nickname = '') {
      const pid = String(targetId || '').trim().toUpperCase();
      if (!pid || pid === this.profile.playerId) return { ok: false, message: '請輸入有效的好友代碼（不可為自己）' };
      const existing = this.friends.find((f) => f.playerId === pid);
      if (!existing) {
        const onlineInfo = this.onlinePlayers[pid] || this.localPeersMap[pid];
        this.friends.unshift({
          playerId: pid,
          nickname: nickname || (onlineInfo && onlineInfo.nickname) || pid,
          addedAt: Date.now(),
        });
        saveFriends(this.friends);
        this.onFriendsChanged([...this.friends]);
      }

      // Send live friend request notification across WS, BroadcastChannel, and PeerJS
      this._sendSocialSignal(pid, {
        type: 'FRIEND_REQUEST',
        targetId: pid,
        fromId: this.profile.playerId,
        fromName: this.profile.nickname,
      });

      this.emitLobbyUpdate();
      return { ok: true, message: `已加入好友 ${pid} 並送出好友通知！` };
    }

    acceptFriendRequest(fromId, fromName) {
      const pid = String(fromId || '').toUpperCase();
      this.incomingFriendRequests = this.incomingFriendRequests.filter((r) => r.fromId !== pid);
      if (!this.friends.some((f) => f.playerId === pid)) {
        this.friends.unshift({ playerId: pid, nickname: fromName || pid, addedAt: Date.now() });
        saveFriends(this.friends);
        this.onFriendsChanged([...this.friends]);
      }
      this._sendSocialSignal(pid, {
        type: 'FRIEND_ACCEPT',
        targetId: pid,
        fromId: this.profile.playerId,
        fromName: this.profile.nickname,
      });
      this.emitLobbyUpdate();
    }

    declineFriendRequest(fromId) {
      const pid = String(fromId || '').toUpperCase();
      this.incomingFriendRequests = this.incomingFriendRequests.filter((r) => r.fromId !== pid);
      this.emitLobbyUpdate();
    }

    removeFriend(targetId) {
      const pid = String(targetId || '').toUpperCase();
      this.friends = this.friends.filter((f) => f.playerId !== pid);
      saveFriends(this.friends);
      this.onFriendsChanged([...this.friends]);
      this.emitLobbyUpdate();
    }

    // =========================================================
    // LOBBY LIFECYCLE (WS + BROADCASTCHANNEL + PEERJS SOCIAL)
    // =========================================================
    initLobby({ wsUrl = '' } = {}) {
      this.setupLobbyBroadcastChannel();
      this.setupSocialPeer();

      // Auto-detect WebSocket if served by server/ws-server.js (optional explicit wsUrl takes priority)
      if (wsUrl) {
        this.connectLobbyWs(wsUrl);
      } else if (
        typeof location !== 'undefined' &&
        (location.protocol === 'http:' || location.protocol === 'https:') &&
        !location.hostname.endsWith('github.io') &&
        !location.hostname.endsWith('netlify.app') &&
        !location.hostname.endsWith('vercel.app')
      ) {
        // Probe /api/health silently — if our Node WS server is hosting this page, auto-connect!
        fetch('/api/health')
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data && data.ok) {
              const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
              this.connectLobbyWs(`${proto}//${location.host}`);
            }
          })
          .catch(() => {});
      }

      if (this._heartbeatTimer) clearInterval(this._heartbeatTimer);
      this._heartbeatTimer = setInterval(() => {
        this.pruneStaleLocalPeers();
        this.announcePresence();
      }, 3000);

      this.announcePresence();
      this.refreshPublicRooms();
    }

    connectLobbyWs(wsUrl) {
      const cleanUrl = (wsUrl || '').trim();
      if (!cleanUrl) return;
      this.wsUrl = cleanUrl;
      if (this.lobbyWs) {
        try { this.lobbyWs.close(); } catch {}
        this.lobbyWs = null;
      }
      try {
        const ws = new WebSocket(cleanUrl);
        this.lobbyWs = ws;
        ws.onopen = () => {
          this.lobbyWsConnected = true;
          ws.send(
            JSON.stringify({
              type: 'IDENTIFY',
              playerId: this.profile.playerId,
              nickname: this.profile.nickname,
              leaderName: this._currentLeaderName,
            })
          );
          ws.send(JSON.stringify({ type: 'GET_LOBBY' }));
          this.emitLobbyUpdate();
        };
        ws.onmessage = (ev) => {
          let msg;
          try { msg = JSON.parse(ev.data); } catch { return; }
          this.handleLobbyWsMessage(msg);
        };
        ws.onclose = () => {
          this.lobbyWsConnected = false;
          this.emitLobbyUpdate();
        };
        ws.onerror = () => {
          this.lobbyWsConnected = false;
          this.emitLobbyUpdate();
        };
      } catch {
        this.lobbyWsConnected = false;
      }
    }

    handleLobbyWsMessage(msg) {
      if (msg.type === 'LOBBY_SNAPSHOT') {
        this.onlineCount = msg.onlineCount || 1;
        this.queueCount = msg.queueCount || 0;
        this.publicRooms = msg.publicRooms || [];
        this.onlinePlayers = msg.onlinePlayers || {};
        this.emitLobbyUpdate();
      } else if (msg.type === 'QUEUE_JOINED') {
        this.queueCount = msg.queueCount || 1;
        this.onQueueUpdate({ searching: true, queueCount: this.queueCount, transport: 'WS', message: '已進入雲端配對佇列，正在尋找對手...' });
      } else if (msg.type === 'QUEUE_LEFT') {
        this.isQueuing = false;
        this.onQueueUpdate({ searching: false, message: '已取消隨機配對' });
      } else if (msg.type === 'MATCH_FOUND') {
        this.isQueuing = false;
        this.role = msg.role;
        this.roomCode = msg.roomCode;
        this.connected = true;
        this.transport = 'WS';
        this.opponentMeta = msg.opponent || null;
        this.onQueueUpdate({ searching: false, matched: true, roomCode: msg.roomCode, opponent: msg.opponent });
        if (msg.role === 'HOST' && msg.guestDeck) this.onGuestDeck(msg.guestDeck);
        this.onStatus({ status: 'CONNECTED', roomCode: msg.roomCode, transport: 'WS', message: `隨機配對成功！對手：${(msg.opponent && msg.opponent.nickname) || '線上玩家'}` });
        this.onPeerConnected({ role: msg.role, roomCode: msg.roomCode, rulesetId: msg.rulesetId, opponent: msg.opponent });
      } else if (msg.type === 'PEER_JOINED') {
        this.connected = true;
        this.transport = 'WS';
        this.opponentMeta = msg.opponent || null;
        this.onStatus({ status: 'CONNECTED', roomCode: this.roomCode, transport: 'WS', message: `對手「${(msg.opponent && msg.opponent.nickname) || '玩家'}」已加入房間 ${this.roomCode}！` });
        if (this.role === 'HOST' && msg.deck) this.onGuestDeck(msg.deck);
        this.onPeerConnected({ role: this.role, roomCode: this.roomCode, rulesetId: msg.rulesetId, opponent: msg.opponent });
      } else if (msg.type === 'PEER_LEFT') {
        this.connected = false;
        this.onDisconnected('對手已離開房間');
      } else if (msg.type === 'FRIEND_REQUEST_INCOMING') {
        this._recordFriendRequest(msg.fromId, msg.fromName);
      } else if (msg.type === 'FRIEND_ACCEPTED') {
        this.onFriendEvent({ type: 'ACCEPTED', fromId: msg.fromId, fromName: msg.fromName });
      } else if (msg.type === 'DUEL_INVITE_INCOMING') {
        this._recordDuelInvite(msg);
      } else if (msg.type === 'DUEL_INVITE_DECLINED') {
        this.onFriendEvent({ type: 'INVITE_DECLINED', fromId: msg.fromId, fromName: msg.fromName });
      } else if (msg.type === 'ERROR') {
        this.onStatus({ status: 'ERROR', message: msg.message || '伺服器發生錯誤' });
      } else {
        this.handleIncomingMessage(msg);
      }
    }

    // ---- BroadcastChannel Global Lobby (instant 2-tab Public Lobby, Matchmaking & Friends) ----
    setupLobbyBroadcastChannel() {
      if (typeof location !== 'undefined' && location.search.includes('p2ponly=1')) return;
      if (typeof BroadcastChannel === 'undefined' || this.lobbyBc) return;
      this.lobbyBc = new BroadcastChannel('NCG_GLOBAL_LOBBY_V1');
      this.lobbyBc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || !msg.type) return;
        // Deduplicate by unique per-tab ID so 2 tabs in the same browser CAN match & play each other!
        if (msg.tabId && msg.tabId === this.tabId) return;
        if (!msg.tabId && msg.senderId === this.profile.playerId) return;

        if (msg.type === 'PRESENCE') {
          const peerKey = msg.tabId || msg.playerId;
          this.localPeersMap[peerKey] = {
            online: true,
            playerId: msg.playerId,
            nickname: msg.nickname,
            status: msg.status,
            leaderName: msg.leaderName,
            roomCode: msg.roomCode,
            lastSeen: Date.now(),
          };
          if (msg.publicRoom && msg.publicRoom.roomCode !== this.roomCode) {
            this.localRoomsMap[msg.publicRoom.roomCode] = { ...msg.publicRoom, lastSeen: Date.now() };
          }
          this.emitLobbyUpdate();
        } else if (msg.type === 'ROOM_CLOSED' && msg.roomCode) {
          delete this.localRoomsMap[msg.roomCode];
          this.emitLobbyUpdate();
        } else if (msg.type === 'QUEUE_SEEK') {
          // Local multi-tab instant Quick Match (works even when both tabs share the same browser profile!)
          if (this.isQueuing && !this.connected && (msg.rulesetId === this.queueRuleset || msg.rulesetId === 'ANY' || this.queueRuleset === 'ANY')) {
            const otherKey = msg.tabId || msg.playerId;
            if (this.tabId < otherKey) {
              const code = randomCode(6);
              const chosenRuleset = this.queueRuleset !== 'ANY' ? this.queueRuleset : msg.rulesetId;
              const hostDeck = this.queueDeck;
              this.isQueuing = false;
              this._stopQueueTimers();
              this._cleanupQueuePeer();
              this.role = 'HOST';
              this.roomCode = code;
              this.hostDeck = hostDeck;
              this.rulesetId = chosenRuleset;
              this.opponentMeta = { playerId: msg.playerId, nickname: msg.nickname, leaderId: msg.leaderId || 'N-001' };
              this.setupBroadcastChannel(code);
              this.lobbyBc.postMessage({
                type: 'QUEUE_MATCH_OFFER',
                tabId: this.tabId,
                senderId: this.profile.playerId,
                targetTabId: msg.tabId,
                targetId: msg.playerId,
                roomCode: code,
                rulesetId: chosenRuleset,
                hostName: this.profile.nickname,
                hostLeaderId: this._currentLeaderId || 'N-001',
              });
              this.onQueueUpdate({ searching: false, matched: true, roomCode: code, opponent: this.opponentMeta });
            }
          }
        } else if (
          msg.type === 'QUEUE_MATCH_OFFER' &&
          this.isQueuing &&
          (msg.targetTabId ? msg.targetTabId === this.tabId : msg.targetId === this.profile.playerId)
        ) {
          const guestDeck = this.queueDeck;
          this.isQueuing = false;
          this._stopQueueTimers();
          this._cleanupQueuePeer();
          this.opponentMeta = { playerId: msg.senderId, nickname: msg.hostName, leaderId: msg.hostLeaderId || 'N-001' };
          this.onQueueUpdate({ searching: false, matched: true, roomCode: msg.roomCode, opponent: this.opponentMeta });
          this.joinRoom(msg.roomCode, { guestDeck, rulesetId: msg.rulesetId });
        } else if (msg.type === 'FRIEND_REQUEST' && msg.targetId === this.profile.playerId) {
          this._recordFriendRequest(msg.fromId, msg.fromName);
        } else if (msg.type === 'FRIEND_ACCEPT' && msg.targetId === this.profile.playerId) {
          this.onFriendEvent({ type: 'ACCEPTED', fromId: msg.fromId, fromName: msg.fromName });
        } else if (msg.type === 'DUEL_INVITE' && msg.targetId === this.profile.playerId) {
          this._recordDuelInvite(msg);
        } else if (msg.type === 'DUEL_INVITE_DECLINE' && msg.targetId === this.profile.playerId) {
          this.onFriendEvent({ type: 'INVITE_DECLINED', fromId: msg.fromId, fromName: msg.fromName });
        }
      };
    }

    // ---- Personal Social Peer (Cross-Internet Friend Invites on Pure Static GitHub Pages!) ----
    setupSocialPeer() {
      if (typeof global.Peer !== 'function' || this.socialPeer) return;
      try {
        const peerId = `ncg-bandai-user-${this.profile.playerId}`;
        const p = new global.Peer(peerId, PEER_OPTIONS);
        this.socialPeer = p;
        p.on('connection', (conn) => {
          conn.on('data', (msg) => {
            if (!msg || !msg.type) return;
            if (msg.type === 'PING') {
              conn.send({ type: 'PONG', playerId: this.profile.playerId, nickname: this.profile.nickname, status: this._getSelfStatus(), roomCode: this.roomCode });
            } else if (msg.type === 'FRIEND_REQUEST') {
              this._recordFriendRequest(msg.fromId, msg.fromName);
            } else if (msg.type === 'FRIEND_ACCEPT') {
              this.onFriendEvent({ type: 'ACCEPTED', fromId: msg.fromId, fromName: msg.fromName });
            } else if (msg.type === 'DUEL_INVITE') {
              this._recordDuelInvite(msg);
            } else if (msg.type === 'DUEL_INVITE_DECLINE') {
              this.onFriendEvent({ type: 'INVITE_DECLINED', fromId: msg.fromId, fromName: msg.fromName });
            }
          });
        });
        p.on('error', () => {
          // Silently ignore if offline or duplicate tab
        });
      } catch {}
    }

    _sendSocialSignal(targetId, payload) {
      const pid = String(targetId || '').toUpperCase();
      if (this.lobbyWsConnected && this.lobbyWs) {
        this.lobbyWs.send(JSON.stringify(payload));
      }
      if (this.lobbyBc) {
        this.lobbyBc.postMessage({ ...payload, senderId: this.profile.playerId });
      }
      if (!this.lobbyWsConnected && this.socialPeer && !this.socialPeer.destroyed) {
        try {
          const conn = this.socialPeer.connect(`ncg-bandai-user-${pid}`, { reliable: true });
          conn.on('open', () => {
            conn.send(payload);
            setTimeout(() => { try { conn.close(); } catch {} }, 600);
          });
        } catch {}
      }
    }

    _recordFriendRequest(fromId, fromName) {
      const pid = String(fromId || '').toUpperCase();
      if (!pid || pid === this.profile.playerId) return;
      if (this.friends.some((f) => f.playerId === pid)) return;
      if (!this.incomingFriendRequests.some((r) => r.fromId === pid)) {
        this.incomingFriendRequests.unshift({ fromId: pid, fromName: fromName || pid, ts: Date.now() });
        this.onFriendEvent({ type: 'REQUEST', fromId: pid, fromName: fromName || pid });
        this.emitLobbyUpdate();
      }
    }

    _recordDuelInvite(msg) {
      const inv = {
        inviteId: msg.inviteId || `INV_${Date.now()}`,
        fromId: msg.fromId,
        fromName: msg.fromName || msg.fromId,
        leaderName: msg.leaderName || '',
        roomCode: msg.roomCode,
        rulesetId: msg.rulesetId || 'JUMP_FESTA_2027',
        ts: Date.now(),
      };
      this.incomingDuelInvites = [inv, ...this.incomingDuelInvites.filter((i) => i.roomCode !== inv.roomCode)].slice(0, 5);
      this.onDuelInvite(inv);
      this.emitLobbyUpdate();
    }

    _getSelfStatus() {
      if (this.connected) return 'PLAYING';
      if (this.isQueuing) return 'QUEUING';
      if (this.role === 'HOST' && this.roomCode) return 'WAITING';
      return 'LOBBY';
    }

    announcePresence() {
      const status = this._getSelfStatus();
      if (this.lobbyWsConnected && this.lobbyWs && this.lobbyWs.readyState === 1) {
        this.lobbyWs.send(
          JSON.stringify({
            type: 'IDENTIFY',
            playerId: this.profile.playerId,
            nickname: this.profile.nickname,
            leaderName: this._currentLeaderName,
          })
        );
      }
      if (this.lobbyBc) {
        this.lobbyBc.postMessage({
          type: 'PRESENCE',
          tabId: this.tabId,
          senderId: this.profile.playerId,
          playerId: this.profile.playerId,
          nickname: this.profile.nickname,
          status,
          leaderName: this._currentLeaderName,
          roomCode: this.roomCode,
          publicRoom: this._currentRoomMeta && this._currentRoomMeta.isPublic && !this.connected ? this._currentRoomMeta : null,
        });
      }
    }

    pruneStaleLocalPeers() {
      const now = Date.now();
      Object.keys(this.localPeersMap).forEach((pid) => {
        if (now - this.localPeersMap[pid].lastSeen > 9000) delete this.localPeersMap[pid];
      });
      Object.keys(this.localRoomsMap).forEach((code) => {
        if (now - this.localRoomsMap[code].lastSeen > 9000) delete this.localRoomsMap[code];
      });
    }

    getMergedPublicRooms() {
      const map = new Map();
      this.publicRooms.forEach((r) => map.set(r.roomCode, r));
      Object.values(this.localRoomsMap).forEach((r) => {
        if (!map.has(r.roomCode)) map.set(r.roomCode, r);
      });
      Object.values(this.peerRoomsMap).forEach((r) => {
        if (!map.has(r.roomCode)) map.set(r.roomCode, r);
      });
      if (this._currentRoomMeta && this._currentRoomMeta.isPublic && this.role === 'HOST' && !this.connected) {
        map.set(this._currentRoomMeta.roomCode, { ...this._currentRoomMeta, isSelf: true });
      }
      return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    emitLobbyUpdate() {
      const mergedRooms = this.getMergedPublicRooms();
      const localCount = 1 + Object.keys(this.localPeersMap).length;
      const onlineCount = this.lobbyWsConnected ? Math.max(this.onlineCount, localCount) : localCount;
      this.onLobbyUpdate({
        wsConnected: this.lobbyWsConnected,
        wsUrl: this.wsUrl,
        onlineCount,
        queueCount: this.queueCount,
        isQueuing: this.isQueuing,
        publicRooms: mergedRooms,
        friends: this.getFriends(),
        incomingFriendRequests: [...this.incomingFriendRequests],
        incomingDuelInvites: [...this.incomingDuelInvites],
      });
    }

    // ---- Refresh Public Rooms (WS + PeerJS Public Slot Scan) ----
    refreshPublicRooms() {
      if (this.lobbyWsConnected && this.lobbyWs && this.lobbyWs.readyState === 1) {
        this.lobbyWs.send(JSON.stringify({ type: 'GET_LOBBY' }));
      }
      this.announcePresence();

      // In zero-backend GitHub Pages mode, scan public PeerJS slots 1..6!
      if (!this.lobbyWsConnected && this.socialPeer && !this.socialPeer.destroyed) {
        this.peerRoomsMap = {};
        for (let slot = 1; slot <= PUBLIC_PEER_SLOTS; slot++) {
          if (this.publicSlotIndex === slot) continue;
          try {
            const conn = this.socialPeer.connect(`ncg-bandai-pub-${slot}`, { reliable: true });
            const timeout = setTimeout(() => { try { conn.close(); } catch {} }, 1800);
            conn.on('open', () => conn.send({ type: 'QUERY_ROOM' }));
            conn.on('data', (info) => {
              clearTimeout(timeout);
              if (info && info.type === 'ROOM_INFO' && info.room && info.room.roomCode !== this.roomCode) {
                this.peerRoomsMap[slot] = info.room;
                this.emitLobbyUpdate();
              }
              try { conn.close(); } catch {}
            });
            conn.on('error', () => clearTimeout(timeout));
          } catch {}
        }
      }
      this.emitLobbyUpdate();
    }

    _advertisePeerPublicSlot(roomMeta, slot = 1) {
      if (this.lobbyWsConnected || typeof global.Peer !== 'function' || slot > PUBLIC_PEER_SLOTS) return;
      this._cleanupPublicSlotPeer();
      try {
        const p = new global.Peer(`ncg-bandai-pub-${slot}`, PEER_OPTIONS);
        this.publicSlotPeer = p;
        p.on('open', () => {
          this.publicSlotIndex = slot;
        });
        p.on('connection', (conn) => {
          conn.on('data', (msg) => {
            if (msg && msg.type === 'QUERY_ROOM') {
              conn.send({ type: 'ROOM_INFO', room: roomMeta });
            }
          });
        });
        p.on('error', (err) => {
          if (err && err.type === 'unavailable-id' && slot < PUBLIC_PEER_SLOTS) {
            this._advertisePeerPublicSlot(roomMeta, slot + 1);
          }
        });
      } catch {}
    }

    _cleanupPublicSlotPeer() {
      if (this.publicSlotPeer) {
        try { this.publicSlotPeer.destroy(); } catch {}
        this.publicSlotPeer = null;
        this.publicSlotIndex = null;
      }
    }

    // =========================================================
    // RANDOM MATCHMAKING (WS + BROADCASTCHANNEL + PEERJS BEACON)
    // =========================================================
    startQuickMatch({ deck = null, rulesetId = 'JUMP_FESTA_2027', leaderId = 'N-001', leaderName = '', color = 'RED' } = {}) {
      this.disconnectMatch();
      this.isQueuing = true;
      this.queueStartedAt = Date.now();
      this.queueRuleset = rulesetId;
      this.queueDeck = deck;
      this._currentLeaderId = leaderId || (deck && deck.leaderId) || 'N-001';
      this._currentLeaderName = leaderName || this._currentLeaderName;

      this.onQueueUpdate({ searching: true, message: '正在連線至跨網路配對伺服器...' });
      this.emitLobbyUpdate();

      // 1. WebSocket Server Queue
      if (this.lobbyWsConnected && this.lobbyWs && this.lobbyWs.readyState === 1) {
        this.lobbyWs.send(
          JSON.stringify({
            type: 'JOIN_QUEUE',
            rulesetId,
            deck,
            leaderId: this._currentLeaderId,
            leaderName,
            color,
          })
        );
        return;
      }

      // 2. Local Multi-Tab Queue Broadcast (immediate + periodic 1s heartbeat so both tabs always pair!)
      this._stopQueueTimers();
      const sendSeek = () => {
        if (!this.isQueuing || this.connected) return;
        if (this.lobbyBc) {
          this.lobbyBc.postMessage({
            type: 'QUEUE_SEEK',
            tabId: this.tabId,
            senderId: this.profile.playerId,
            playerId: this.profile.playerId,
            nickname: this.profile.nickname,
            leaderId: this._currentLeaderId,
            rulesetId,
          });
        }
      };
      sendSeek();
      this._queueSeekTimer = setInterval(sendSeek, 1000);

      // 3. Cross-IP Internet P2P Matchmaking via PeerJS Direct Connection Promotion!
      //    Waits cleanly if PeerJS CDN script is still finishing load.
      const launchPeerQm = () => {
        if (!this.isQueuing || this.connected) return;
        if (typeof global.Peer === 'function') {
          this._joinPeerMatchmakingSlot({ deck, rulesetId, leaderId: this._currentLeaderId, leaderName, slot: 1 });
        }
      };
      if (typeof global.Peer === 'function') {
        launchPeerQm();
      } else {
        let waits = 0;
        this._peerWaitTimer = setInterval(() => {
          waits += 1;
          if (!this.isQueuing || this.connected || waits > 16) {
            clearInterval(this._peerWaitTimer);
            this._peerWaitTimer = null;
            return;
          }
          if (typeof global.Peer === 'function') {
            clearInterval(this._peerWaitTimer);
            this._peerWaitTimer = null;
            launchPeerQm();
          }
        }, 250);
      }
    }

    /**
     * Cross-IP P2P Matchmaking with DIRECT CONNECTION PROMOTION:
     * Uses a single global beacon pool (`ncg-bandai-qm-global-1..8`).
     * The moment two remote PCs establish an open WebRTC DataChannel on the beacon,
     * they DIRECTLY promote that exact already-open channel into the live match —
     * ZERO second PeerJS registration, ZERO second ICE/NAT traversal!
     */
    _joinPeerMatchmakingSlot({ deck, rulesetId, leaderId = 'N-001', leaderName = '', slot = 1 } = {}) {
      if (!this.isQueuing || this.connected || typeof global.Peer !== 'function') return;
      const beaconId = `ncg-bandai-qm-global-${slot}`;
      this._cleanupQueuePeer();

      try {
        const qp = new global.Peer(beaconId, PEER_OPTIONS);
        this.queuePeer = qp;

        qp.on('open', () => {
          if (!this.isQueuing || this.connected) {
            if (this.queuePeer === qp) this._cleanupQueuePeer();
            return;
          }
          this.onQueueUpdate({
            searching: true,
            transport: 'PEERJS',
            slot,
            message: `已連上全球跨網配對節點 #${slot}（不同電腦／不同 IP 皆可自動配對）`,
          });
        });

        qp.on('connection', (conn) => {
          conn.on('data', (data) => {
            if (!data || data.type !== 'QM_JOIN') return;
            const compatible =
              this.isQueuing &&
              !this.connected &&
              (this.queueRuleset === 'ANY' || data.rulesetId === 'ANY' || this.queueRuleset === data.rulesetId);

            if (!compatible) {
              // Already in a match or incompatible ruleset -> tell joiner to instantly try next slot!
              try {
                conn.send({ type: 'QM_BUSY' });
                setTimeout(() => { try { conn.close(); } catch {} }, 250);
              } catch {}
              return;
            }

            // MATCH FOUND! Directly promote `qp` & `conn` into the live HOST WebRTC match connection!
            const code = randomCode(6);
            const matchedRuleset =
              this.queueRuleset !== 'ANY'
                ? this.queueRuleset
                : data.rulesetId && data.rulesetId !== 'ANY'
                ? data.rulesetId
                : 'JUMP_FESTA_2027';

            this.isQueuing = false;
            this._stopQueueTimers();
            this.queuePeer = null; // Handed off cleanly to this.peer!
            this.peer = qp;
            this.conn = conn;
            this.role = 'HOST';
            this.roomCode = code;
            this.rulesetId = matchedRuleset;
            this.hostDeck = deck;
            this.connected = true;
            this.transport = 'PEERJS';
            this.opponentMeta = {
              playerId: data.playerId,
              nickname: data.nickname || '線上對手',
              leaderId: data.leaderId || 'N-012',
              leaderName: data.leaderName || '',
            };

            // Bind live match data & disconnect handlers directly onto this ALREADY-OPEN channel!
            conn.on('data', (msg) => {
              if (msg && msg.type !== 'QM_JOIN') {
                this.handleIncomingMessage(msg);
              }
            });
            conn.on('close', () => {
              if (this.conn === conn) {
                this.connected = false;
                this.onDisconnected('對手已中斷連線');
              }
            });

            // Tell Guest immediately over the exact same open WebRTC channel!
            try {
              conn.send({
                type: 'QM_START',
                roomCode: code,
                rulesetId: matchedRuleset,
                hostId: this.profile.playerId,
                hostName: this.profile.nickname,
                hostLeaderId: leaderId || (deck && deck.leaderId) || 'N-001',
                hostLeaderName: leaderName || '',
              });
            } catch {}

            this.onQueueUpdate({ searching: false, matched: true, roomCode: code, opponent: this.opponentMeta });
            this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'PEERJS', message: `跨網配對成功！對手：${this.opponentMeta.nickname}` });
            if (data.deck) this.onGuestDeck(data.deck);
            this.onPeerConnected({ role: 'HOST', roomCode: code, rulesetId: matchedRuleset, opponent: this.opponentMeta });
          });
        });

        qp.on('error', (err) => {
          if (!this.isQueuing || this.connected) return;
          if (err && err.type === 'unavailable-id') {
            // Someone is already on Slot `slot` — probe them directly over WebRTC!
            this._cleanupQueuePeer();
            const joiner = new global.Peer(PEER_OPTIONS);
            this.queuePeer = joiner;
            let resolved = false;

            const advanceToNextSlot = () => {
              if (resolved || !this.isQueuing || this.connected) return;
              resolved = true;
              const nextSlot = slot < QM_BEACON_SLOTS ? slot + 1 : 1;
              setTimeout(() => {
                this._joinPeerMatchmakingSlot({ deck, rulesetId, leaderId, leaderName, slot: nextSlot });
              }, 260);
            };

            const ghostTimeout = setTimeout(advanceToNextSlot, 4500);

            joiner.on('open', () => {
              if (!this.isQueuing || this.connected) {
                clearTimeout(ghostTimeout);
                if (this.queuePeer === joiner) this._cleanupQueuePeer();
                return;
              }
              this.onQueueUpdate({
                searching: true,
                transport: 'PEERJS',
                slot,
                message: `偵測到線上對手（節點 #${slot}），正在建立直連...`,
              });
              const conn = joiner.connect(beaconId, { reliable: true });
              conn.on('open', () => {
                conn.send({
                  type: 'QM_JOIN',
                  playerId: this.profile.playerId,
                  nickname: this.profile.nickname,
                  rulesetId,
                  deck,
                  leaderId: leaderId || (deck && deck.leaderId) || 'N-001',
                  leaderName,
                });
              });
              conn.on('data', (res) => {
                if (!res || !res.type) return;
                if (res.type === 'QM_BUSY') {
                  clearTimeout(ghostTimeout);
                  try { conn.close(); } catch {}
                  advanceToNextSlot();
                  return;
                }
                if (res.type === 'QM_START' && !resolved) {
                  // MATCH FOUND! Directly promote `joiner` & `conn` into the live GUEST WebRTC match connection!
                  resolved = true;
                  clearTimeout(ghostTimeout);
                  this.isQueuing = false;
                  this._stopQueueTimers();
                  this.queuePeer = null; // Handed off cleanly to this.peer!
                  this.peer = joiner;
                  this.conn = conn;
                  this.role = 'GUEST';
                  this.roomCode = res.roomCode;
                  this.rulesetId = res.rulesetId;
                  this.guestDeck = deck;
                  this.connected = true;
                  this.transport = 'PEERJS';
                  this.receivedInitialSync = false;
                  this.opponentMeta = {
                    playerId: res.hostId,
                    nickname: res.hostName || '房主玩家',
                    leaderId: res.hostLeaderId || 'N-001',
                    leaderName: res.hostLeaderName || '',
                  };

                  conn.on('close', () => {
                    if (this.conn === conn) {
                      this.connected = false;
                      this.onDisconnected('房主已中斷連線');
                    }
                  });

                  this.onQueueUpdate({ searching: false, matched: true, roomCode: res.roomCode, opponent: this.opponentMeta });
                  this.onStatus({ status: 'CONNECTED', roomCode: res.roomCode, transport: 'PEERJS', message: `跨網配對成功！對手：${this.opponentMeta.nickname}` });
                  this.onPeerConnected({ role: 'GUEST', roomCode: res.roomCode, rulesetId: res.rulesetId, opponent: this.opponentMeta });

                  // Backup sync request if initial STATE_SYNC packet is delayed
                  if (this._syncRetryTimer) clearInterval(this._syncRetryTimer);
                  let syncPings = 0;
                  this._syncRetryTimer = setInterval(() => {
                    syncPings += 1;
                    if (this.receivedInitialSync || !this.connected || syncPings > 5) {
                      clearInterval(this._syncRetryTimer);
                      this._syncRetryTimer = null;
                      return;
                    }
                    try { conn.send({ type: 'ACTION', action: 'REQUEST_STATE_SYNC', args: {} }); } catch {}
                  }, 800);
                  return;
                }
                // Any STATE_SYNC / CHAT arriving right behind QM_START on this same ordered channel!
                if (this.connected && this.role === 'GUEST') {
                  this.handleIncomingMessage(res);
                }
              });
              conn.on('error', () => {
                clearTimeout(ghostTimeout);
                advanceToNextSlot();
              });
            });
            joiner.on('error', () => {
              clearTimeout(ghostTimeout);
              advanceToNextSlot();
            });
          } else {
            // Network/signaling hiccup -> retry cleanly after 1.5s
            setTimeout(() => {
              if (this.isQueuing && !this.connected) {
                this._joinPeerMatchmakingSlot({ deck, rulesetId, leaderId, leaderName, slot });
              }
            }, 1500);
          }
        });
      } catch {}
    }

    _stopQueueTimers() {
      if (this._queueSeekTimer) {
        clearInterval(this._queueSeekTimer);
        this._queueSeekTimer = null;
      }
      if (this._peerWaitTimer) {
        clearInterval(this._peerWaitTimer);
        this._peerWaitTimer = null;
      }
    }

    cancelQuickMatch() {
      if (!this.isQueuing) return;
      this.isQueuing = false;
      this._stopQueueTimers();
      this._cleanupQueuePeer();
      if (this.lobbyWsConnected && this.lobbyWs && this.lobbyWs.readyState === 1) {
        this.lobbyWs.send(JSON.stringify({ type: 'LEAVE_QUEUE' }));
      }
      this.onQueueUpdate({ searching: false, message: '已取消隨機配對' });
      this.emitLobbyUpdate();
    }

    _cleanupQueuePeer() {
      if (this.queuePeer) {
        try { this.queuePeer.destroy(); } catch {}
        this.queuePeer = null;
      }
    }

    // =========================================================
    // FRIEND DUEL INVITATION
    // =========================================================
    inviteFriendToDuel(friendId, { deck = null, rulesetId = 'JUMP_FESTA_2027', leaderId = 'N-001', leaderName = '', color = 'RED' } = {}) {
      const code = this.createRoom({
        isPublic: false,
        roomName: `${this.profile.nickname} 的好友對戰`,
        hostDeck: deck,
        rulesetId,
        leaderId,
        leaderName,
        color,
      });
      this._sendSocialSignal(friendId, {
        type: 'DUEL_INVITE',
        targetId: String(friendId).toUpperCase(),
        fromId: this.profile.playerId,
        fromName: this.profile.nickname,
        leaderName,
        roomCode: code,
        rulesetId,
      });
      return code;
    }

    acceptDuelInvite(invite, { guestDeck = null } = {}) {
      this.incomingDuelInvites = this.incomingDuelInvites.filter((i) => i.roomCode !== invite.roomCode);
      this.opponentMeta = { playerId: invite.fromId, nickname: invite.fromName };
      this.joinRoom(invite.roomCode, { guestDeck, rulesetId: invite.rulesetId });
      this.emitLobbyUpdate();
    }

    declineDuelInvite(invite) {
      this.incomingDuelInvites = this.incomingDuelInvites.filter((i) => i.roomCode !== invite.roomCode);
      this._sendSocialSignal(invite.fromId, {
        type: 'DUEL_INVITE_DECLINE',
        targetId: invite.fromId,
        fromId: this.profile.playerId,
        fromName: this.profile.nickname,
      });
      this.emitLobbyUpdate();
    }

    // =========================================================
    // MATCH ROOM CREATION & JOINING
    // =========================================================
    isOnline() {
      return Boolean(this.role && this.connected);
    }

    getLocalPlayerIdx() {
      if (this.role === 'GUEST') return 1;
      return 0;
    }

    disconnectMatch() {
      if (this._currentRoomMeta && this.lobbyBc) {
        this.lobbyBc.postMessage({ type: 'ROOM_CLOSED', tabId: this.tabId, senderId: this.profile.playerId, roomCode: this._currentRoomMeta.roomCode });
      }
      this._currentRoomMeta = null;
      this._cleanupPublicSlotPeer();
      if (this._guestRetryTimer) {
        clearTimeout(this._guestRetryTimer);
        this._guestRetryTimer = null;
      }
      if (this._syncRetryTimer) {
        clearInterval(this._syncRetryTimer);
        this._syncRetryTimer = null;
      }
      this.receivedInitialSync = false;

      if (this.lobbyWsConnected && this.lobbyWs && this.roomCode) {
        try { this.lobbyWs.send(JSON.stringify({ type: 'LEAVE_ROOM' })); } catch {}
      }
      if (this.bc) {
        try { this.bc.close(); } catch {}
        this.bc = null;
      }
      if (this.conn) {
        try { this.conn.close(); } catch {}
        this.conn = null;
      }
      if (this.peer) {
        try { this.peer.destroy(); } catch {}
        this.peer = null;
      }
      this.role = null;
      this.roomCode = null;
      this.connected = false;
      this.transport = null;
      this.opponentMeta = null;
      this.onStatus({ status: 'IDLE', message: '尚未連線' });
      this.announcePresence();
      this.emitLobbyUpdate();
    }

    disconnect() {
      this.cancelQuickMatch();
      this.disconnectMatch();
    }

    createRoom({
      wsUrl = '',
      hostDeck = null,
      rulesetId = 'JUMP_FESTA_2027',
      isPublic = true,
      roomName = '',
      leaderId = 'N-001',
      leaderName = '漩渦鳴人',
      color = 'RED',
      fixedRoomCode = '',
      onHostPeerReady = null,
    } = {}) {
      this.cancelQuickMatch();
      this.disconnectMatch();
      this.role = 'HOST';
      this.roomCode = fixedRoomCode || randomCode(6);
      this.hostDeck = hostDeck;
      this.rulesetId = rulesetId;

      const meta = {
        roomCode: this.roomCode,
        roomName: (roomName || `${this.profile.nickname} 的對戰房`).trim().slice(0, 36),
        isPublic: Boolean(isPublic),
        hostId: this.profile.playerId,
        hostName: this.profile.nickname,
        leaderId,
        leaderName,
        color,
        rulesetId,
        status: 'WAITING',
        createdAt: Date.now(),
      };
      this._currentRoomMeta = meta;

      // Always open BroadcastChannel for instant local multi-tab testing
      this.setupBroadcastChannel(this.roomCode);

      if (wsUrl && wsUrl !== this.wsUrl) {
        this.connectLobbyWs(wsUrl);
      }

      if (this.lobbyWsConnected && this.lobbyWs && this.lobbyWs.readyState === 1) {
        this.transport = 'WS';
        this.lobbyWs.send(
          JSON.stringify({
            type: 'CREATE_ROOM',
            roomCode: this.roomCode,
            roomName: meta.roomName,
            isPublic: meta.isPublic,
            rulesetId,
            leaderId,
            leaderName,
            color,
          })
        );
        this.onStatus({
          status: 'WAITING',
          roomCode: this.roomCode,
          transport: 'WS',
          message: `${isPublic ? '公開' : '私人'}房間 ${this.roomCode} 已上架大廳，等待對手加入...`,
        });
      } else if (typeof global.Peer === 'function') {
        this.setupPeerHost(this.roomCode, onHostPeerReady);
        if (meta.isPublic) this._advertisePeerPublicSlot(meta, 1);
      } else {
        this.transport = 'LOCAL';
        if (typeof onHostPeerReady === 'function') onHostPeerReady();
        this.onStatus({
          status: 'WAITING',
          roomCode: this.roomCode,
          transport: 'LOCAL',
          message: `房間 ${this.roomCode} 已建立（等待對手加入；同瀏覽器另開分頁即可在大廳直接點擊加入）。`,
        });
      }

      this.announcePresence();
      this.emitLobbyUpdate();
      return this.roomCode;
    }

    joinRoom(roomCode, { wsUrl = '', guestDeck = null, rulesetId = '' } = {}) {
      const code = (roomCode || '').trim().toUpperCase();
      if (!code) return false;
      this.cancelQuickMatch();
      this.disconnectMatch();
      this.role = 'GUEST';
      this.roomCode = code;
      this.guestDeck = guestDeck;

      this.setupBroadcastChannel(code);
      setTimeout(() => {
        if (this.bc && !this.connected) {
          this.bc.postMessage({
            type: 'HELLO_GUEST',
            deck: guestDeck,
            guestMeta: { playerId: this.profile.playerId, nickname: this.profile.nickname },
          });
        }
      }, 150);

      if (wsUrl && wsUrl !== this.wsUrl) {
        this.connectLobbyWs(wsUrl);
      }

      if (this.lobbyWsConnected && this.lobbyWs && this.lobbyWs.readyState === 1) {
        this.transport = 'WS';
        this.lobbyWs.send(JSON.stringify({ type: 'JOIN_ROOM', roomCode: code, deck: guestDeck }));
        this.onStatus({ status: 'CONNECTING', roomCode: code, transport: 'WS', message: `正在加入房間 ${code}...` });
      } else if (typeof global.Peer === 'function') {
        this.setupPeerGuest(code, guestDeck, rulesetId);
      } else {
        this.transport = 'LOCAL';
        this.onStatus({ status: 'CONNECTING', roomCode: code, transport: 'LOCAL', message: `正在連線至房間 ${code}...` });
      }
      return true;
    }

    // ---- Transport 1: BroadcastChannel ----
    setupBroadcastChannel(code) {
      if (typeof location !== 'undefined' && location.search.includes('p2ponly=1')) return;
      if (typeof BroadcastChannel === 'undefined') return;
      this.bc = new BroadcastChannel(`NCG_ROOM_${code}`);
      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || !msg.type) return;
        if (this.role === 'HOST' && msg.type === 'HELLO_GUEST') {
          this.connected = true;
          this.transport = 'LOCAL';
          this.opponentMeta = msg.guestMeta || null;
          this._cleanupPublicSlotPeer();
          this.bc.postMessage({
            type: 'HELLO_ACK',
            hostMeta: { playerId: this.profile.playerId, nickname: this.profile.nickname },
            rulesetId: this.rulesetId,
          });
          this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'LOCAL', message: `對手已加入房間 ${code}！` });
          this.onGuestDeck(msg.deck);
          this.onPeerConnected({ role: 'HOST', roomCode: code, opponent: this.opponentMeta });
          this.announcePresence();
        } else if (this.role === 'GUEST' && msg.type === 'HELLO_ACK') {
          this.connected = true;
          this.transport = 'LOCAL';
          this.opponentMeta = msg.hostMeta || null;
          this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'LOCAL', message: `已連線至房間 ${code}！` });
          this.onPeerConnected({ role: 'GUEST', roomCode: code, rulesetId: msg.rulesetId, opponent: this.opponentMeta });
          this.announcePresence();
        } else {
          this.handleIncomingMessage(msg);
        }
      };
    }

    // ---- Transport 2: PeerJS WebRTC P2P ----
    setupPeerHost(code, onHostPeerReady = null) {
      const peerId = `ncg-bandai-room-${code}`;
      this.onStatus({ status: 'WAITING', roomCode: code, transport: 'PEERJS', message: `正在建立跨網路 P2P 房間 ${code}...` });
      try {
        this.peer = new global.Peer(peerId, PEER_OPTIONS);
        this.peer.on('open', () => {
          this.transport = 'PEERJS';
          this.onStatus({
            status: 'WAITING',
            roomCode: code,
            transport: 'PEERJS',
            message: `線上房間 ${code} 已就緒！複製房號／連結給好友，或等待大廳玩家加入。`,
          });
          if (typeof onHostPeerReady === 'function') onHostPeerReady();
        });
        this.peer.on('connection', (conn) => {
          this.conn = conn;
          this.connected = true;
          this.transport = 'PEERJS';
          this._cleanupPublicSlotPeer();
          conn.on('data', (data) => {
            if (data && data.type === 'HELLO_GUEST') {
              this.opponentMeta = data.guestMeta || null;
              try {
                conn.send({
                  type: 'HELLO_ACK',
                  hostMeta: { playerId: this.profile.playerId, nickname: this.profile.nickname },
                  rulesetId: this.rulesetId,
                });
              } catch {}
              this.onGuestDeck(data.deck);
              this.onPeerConnected({ role: 'HOST', roomCode: code, opponent: this.opponentMeta });
            } else {
              this.handleIncomingMessage(data);
            }
          });
          conn.on('close', () => {
            this.connected = false;
            this.onDisconnected('對手已中斷連線');
          });
          this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'PEERJS', message: `對手已連線進入房間 ${code}！` });
        });
        this.peer.on('error', () => {
          if (!this.connected) {
            this.transport = 'LOCAL';
            this.onStatus({
              status: 'WAITING',
              roomCode: code,
              transport: 'LOCAL',
              message: `房間 ${code} 已建立（同瀏覽器分頁可直接在公開大廳點加入）。`,
            });
            if (typeof onHostPeerReady === 'function') onHostPeerReady();
          }
        });
      } catch {
        this.transport = 'LOCAL';
        if (typeof onHostPeerReady === 'function') onHostPeerReady();
      }
    }

    setupPeerGuest(code, guestDeck, rulesetId) {
      this.onStatus({ status: 'CONNECTING', roomCode: code, transport: 'PEERJS', message: `正在連線至線上房間 ${code}...` });
      try {
        this.peer = new global.Peer(PEER_OPTIONS);
        let attempts = 0;
        const maxAttempts = 6;

        const tryConnect = () => {
          if (this.connected || !this.peer || this.peer.destroyed || this.role !== 'GUEST' || this.roomCode !== code) return;
          attempts += 1;
          const conn = this.peer.connect(`ncg-bandai-room-${code}`, { reliable: true });
          this.conn = conn;
          let opened = false;

          const retryWatch = setTimeout(() => {
            if (!opened && !this.connected && attempts < maxAttempts) {
              try { conn.close(); } catch {}
              tryConnect();
            }
          }, 1600);

          conn.on('open', () => {
            opened = true;
            clearTimeout(retryWatch);
            this.connected = true;
            this.transport = 'PEERJS';
            this.receivedInitialSync = false;
            conn.send({
              type: 'HELLO_GUEST',
              deck: guestDeck,
              guestMeta: { playerId: this.profile.playerId, nickname: this.profile.nickname },
            });
            this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'PEERJS', message: `已成功加入房間 ${code}，正在同步開局...` });
            this.onPeerConnected({ role: 'GUEST', roomCode: code, rulesetId });

            // Guarantee Guest receives initial STATE_SYNC even on high-latency links
            if (this._syncRetryTimer) clearInterval(this._syncRetryTimer);
            let syncPings = 0;
            this._syncRetryTimer = setInterval(() => {
              syncPings += 1;
              if (this.receivedInitialSync || !this.connected || syncPings > 5) {
                clearInterval(this._syncRetryTimer);
                this._syncRetryTimer = null;
                return;
              }
              try { conn.send({ type: 'ACTION', action: 'REQUEST_STATE_SYNC', args: {} }); } catch {}
            }, 900);
          });

          conn.on('data', (data) => {
            if (data && data.type === 'HELLO_ACK') {
              this.opponentMeta = data.hostMeta || this.opponentMeta;
              return;
            }
            this.handleIncomingMessage(data);
          });

          conn.on('close', () => {
            clearTimeout(retryWatch);
            if (opened) {
              this.connected = false;
              this.onDisconnected('房主已關閉房間');
            }
          });
        };

        this.peer.on('open', () => tryConnect());
        this.peer.on('error', (err) => {
          if (!this.connected && err && err.type === 'peer-unavailable' && attempts < maxAttempts) {
            if (this._guestRetryTimer) clearTimeout(this._guestRetryTimer);
            this._guestRetryTimer = setTimeout(tryConnect, 750);
          } else if (!this.connected) {
            this.onStatus({ status: 'WAITING', roomCode: code, transport: 'LOCAL', message: `正在嘗試連線至 ${code}...` });
          }
        });
      } catch {}
    }

    send(payload) {
      if (this.transport === 'WS' && this.lobbyWs && this.lobbyWs.readyState === 1) {
        this.lobbyWs.send(JSON.stringify(payload));
      } else if (this.transport === 'PEERJS' && this.conn && this.conn.open) {
        this.conn.send(payload);
      } else if (this.bc) {
        this.bc.postMessage(payload);
      }
    }

    /**
     * Redact private/hidden zones before transmitting state to Guest (Player 1).
     */
    sanitizeStateForGuest(state) {
      const safe = JSON.parse(
        JSON.stringify(state, (key, value) => (typeof value === 'function' ? undefined : value))
      );

      if (safe.players && safe.players[0]) {
        safe.players[0].hand = safe.players[0].hand.map((c) => ({ uid: c.uid, owner: 0, hidden: true }));
        safe.players[0].supports = safe.players[0].supports.map((s) => ({ uid: s.uid, owner: 0, hidden: true }));
      }
      if (safe.players) {
        safe.players.forEach((p, idx) => {
          p.deck = p.deck.map((c) => ({ uid: c.uid, owner: idx, hidden: true }));
        });
      }
      if (safe.pendingPrompt && safe.pendingPrompt.playerIdx === 0) {
        safe.pendingPrompt = {
          type: 'OPPONENT_THINKING',
          playerIdx: 0,
          title: '等待對手選擇效果目標中...',
        };
      }
      return safe;
    }

    broadcastState(state) {
      if (this.role !== 'HOST' || !this.connected) return;
      this.send({ type: 'STATE_SYNC', state: this.sanitizeStateForGuest(state) });
    }

    sendAction(action, args = {}) {
      if (this.role !== 'GUEST' || !this.connected) return;
      this.send({ type: 'ACTION', action, args });
    }

    sendChat(sender, text) {
      if (!this.connected) return;
      this.send({ type: 'CHAT', sender, text });
    }

    handleIncomingMessage(msg) {
      if (!msg || !msg.type) return;
      if (msg.type === 'STATE_SYNC' && this.role === 'GUEST') {
        this.receivedInitialSync = true;
        if (this._syncRetryTimer) {
          clearInterval(this._syncRetryTimer);
          this._syncRetryTimer = null;
        }
        this.onStateSync(msg.state);
      } else if (msg.type === 'ACTION' && this.role === 'HOST') {
        this.onRemoteAction(msg.action, msg.args || {});
      } else if (msg.type === 'CHAT') {
        this.onChat(msg.sender, msg.text);
      }
    }
  }

  NCG.OnlineMatchClient = OnlineMatchClient;
})(window);
