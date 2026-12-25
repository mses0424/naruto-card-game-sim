/**
 * Bandai NARUTO CARD GAME — Online Multiplayer Room & Sync Client
 * Supports three seamless transports so anyone can play online immediately:
 * 1. Custom WebSocket Server (when deployed with server/ws-server.js)
 * 2. Internet P2P WebRTC via PeerJS (zero-backend static hosting like Vercel/GitHub Pages/Netlify)
 * 3. BroadcastChannel Local Multi-Tab Sync (instant 2-tab online testing on localhost)
 *
 * Protocol: Host-authoritative state sync!
 * - Host = Player 0 (runs NarutoGameEngine, broadcasts full sanitized state snapshots)
 * - Guest = Player 1 (sends player actions -> Host executes -> Host broadcasts updated state)
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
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

      this.role = null; // 'HOST' | 'GUEST' | null
      this.roomCode = null;
      this.connected = false;
      this.transport = null; // 'WS' | 'PEERJS' | 'LOCAL'

      this.bc = null;
      this.ws = null;
      this.peer = null;
      this.conn = null;
    }

    isOnline() {
      return Boolean(this.role && this.connected);
    }

    getLocalPlayerIdx() {
      if (this.role === 'GUEST') return 1;
      return 0;
    }

    disconnect() {
      if (this.bc) {
        try { this.bc.close(); } catch {}
        this.bc = null;
      }
      if (this.ws) {
        try { this.ws.close(); } catch {}
        this.ws = null;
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
      this.onStatus({ status: 'IDLE', message: '尚未連線' });
    }

    /**
     * Create a new online room as Host (Player 0).
     */
    createRoom({ wsUrl = '', hostDeck = null, rulesetId = 'JUMP_FESTA_2027' } = {}) {
      this.disconnect();
      this.role = 'HOST';
      this.roomCode = generateRoomCode();
      this.hostDeck = hostDeck;
      this.rulesetId = rulesetId;

      // Always open BroadcastChannel for instant local multi-tab testing
      this.setupBroadcastChannel(this.roomCode);

      if (wsUrl) {
        this.connectWebSocket(wsUrl, 'HOST', this.roomCode);
      } else if (typeof global.Peer === 'function') {
        this.setupPeerHost(this.roomCode);
      } else {
        this.transport = 'LOCAL';
        this.onStatus({
          status: 'WAITING',
          roomCode: this.roomCode,
          transport: 'LOCAL',
          message: `房間 ${this.roomCode} 已建立（等待對手加入；同瀏覽器另開分頁輸入房號即可即時連線，或連網載入 PeerJS 支援跨裝置對戰）`,
        });
      }
      return this.roomCode;
    }

    /**
     * Join an existing online room as Guest (Player 1).
     */
    joinRoom(roomCode, { wsUrl = '', guestDeck = null } = {}) {
      const code = (roomCode || '').trim().toUpperCase();
      if (!code) return false;
      this.disconnect();
      this.role = 'GUEST';
      this.roomCode = code;
      this.guestDeck = guestDeck;

      this.setupBroadcastChannel(code);
      // Announce join over BroadcastChannel immediately (for local multi-tab test)
      setTimeout(() => {
        if (this.bc && !this.connected) {
          this.bc.postMessage({ type: 'HELLO_GUEST', deck: guestDeck });
        }
      }, 150);

      if (wsUrl) {
        this.connectWebSocket(wsUrl, 'GUEST', code);
      } else if (typeof global.Peer === 'function') {
        this.setupPeerGuest(code, guestDeck);
      } else {
        this.transport = 'LOCAL';
        this.onStatus({
          status: 'CONNECTING',
          roomCode: code,
          transport: 'LOCAL',
          message: `正在透過本機頻道連線至房間 ${code}...`,
        });
      }
      return true;
    }

    // ---- Transport 1: BroadcastChannel (Zero-latency local multi-tab) ----
    setupBroadcastChannel(code) {
      if (typeof BroadcastChannel === 'undefined') return;
      this.bc = new BroadcastChannel(`NCG_ROOM_${code}`);
      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || !msg.type) return;
        if (this.role === 'HOST' && msg.type === 'HELLO_GUEST') {
          this.connected = true;
          this.transport = 'LOCAL';
          this.bc.postMessage({ type: 'HELLO_ACK' });
          this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'LOCAL', message: `對手已加入房間 ${code}！` });
          this.onGuestDeck(msg.deck);
          this.onPeerConnected({ role: 'HOST', roomCode: code });
        } else if (this.role === 'GUEST' && msg.type === 'HELLO_ACK') {
          this.connected = true;
          this.transport = 'LOCAL';
          this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'LOCAL', message: `已連線至房間 ${code}！` });
          this.onPeerConnected({ role: 'GUEST', roomCode: code });
        } else {
          this.handleIncomingMessage(msg);
        }
      };
    }

    // ---- Transport 2: PeerJS WebRTC P2P (Cross-internet zero-backend) ----
    setupPeerHost(code) {
      const peerId = `ncg-bandai-room-${code}`;
      this.onStatus({
        status: 'WAITING',
        roomCode: code,
        transport: 'PEERJS',
        message: `正在建立跨網路 P2P 房間 ${code}...`,
      });
      try {
        this.peer = new global.Peer(peerId);
        this.peer.on('open', () => {
          this.transport = 'PEERJS';
          this.onStatus({
            status: 'WAITING',
            roomCode: code,
            transport: 'PEERJS',
            message: `線上房間 ${code} 已就緒！複製房號或邀請連結給對手即可開戰。`,
          });
        });
        this.peer.on('connection', (conn) => {
          this.conn = conn;
          this.connected = true;
          this.transport = 'PEERJS';
          conn.on('data', (data) => {
            if (data && data.type === 'HELLO_GUEST') {
              this.onGuestDeck(data.deck);
              this.onPeerConnected({ role: 'HOST', roomCode: code });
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
          // Graceful fallback to BroadcastChannel if offline
          if (!this.connected) {
            this.transport = 'LOCAL';
            this.onStatus({
              status: 'WAITING',
              roomCode: code,
              transport: 'LOCAL',
              message: `房間 ${code} 已建立（目前為本機/離線模式；同裝置另開分頁輸入房號即可測試連線）。`,
            });
          }
        });
      } catch {
        this.transport = 'LOCAL';
      }
    }

    setupPeerGuest(code, guestDeck) {
      this.onStatus({ status: 'CONNECTING', roomCode: code, transport: 'PEERJS', message: `正在連線至線上房間 ${code}...` });
      try {
        this.peer = new global.Peer();
        this.peer.on('open', () => {
          const conn = this.peer.connect(`ncg-bandai-room-${code}`, { reliable: true });
          this.conn = conn;
          conn.on('open', () => {
            this.connected = true;
            this.transport = 'PEERJS';
            conn.send({ type: 'HELLO_GUEST', deck: guestDeck });
            this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'PEERJS', message: `已成功加入房間 ${code}！` });
            this.onPeerConnected({ role: 'GUEST', roomCode: code });
          });
          conn.on('data', (data) => this.handleIncomingMessage(data));
          conn.on('close', () => {
            this.connected = false;
            this.onDisconnected('房主已關閉房間');
          });
        });
        this.peer.on('error', () => {
          if (!this.connected) {
            this.onStatus({ status: 'WAITING', roomCode: code, transport: 'LOCAL', message: `正在嘗試本機頻道連線至 ${code}...` });
          }
        });
      } catch {}
    }

    // ---- Transport 3: Custom WebSocket Relay Server (server/ws-server.js) ----
    connectWebSocket(wsUrl, role, code) {
      try {
        this.ws = new WebSocket(wsUrl);
        this.ws.onopen = () => {
          this.transport = 'WS';
          this.ws.send(JSON.stringify({ type: role === 'HOST' ? 'CREATE_ROOM' : 'JOIN_ROOM', roomCode: code, deck: this.guestDeck }));
          this.onStatus({
            status: role === 'HOST' ? 'WAITING' : 'CONNECTING',
            roomCode: code,
            transport: 'WS',
            message: role === 'HOST' ? `伺服器房間 ${code} 已建立，等待對手加入...` : `正在加入伺服器房間 ${code}...`,
          });
        };
        this.ws.onmessage = (ev) => {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'PEER_JOINED') {
            this.connected = true;
            this.onStatus({ status: 'CONNECTED', roomCode: code, transport: 'WS', message: `雙方已於伺服器房間 ${code} 連線成功！` });
            if (this.role === 'HOST' && msg.deck) this.onGuestDeck(msg.deck);
            this.onPeerConnected({ role: this.role, roomCode: code });
          } else if (msg.type === 'PEER_LEFT') {
            this.connected = false;
            this.onDisconnected('對手已離開房間');
          } else {
            this.handleIncomingMessage(msg);
          }
        };
        this.ws.onerror = () => {
          this.onStatus({ status: 'ERROR', message: `無法連線至 WebSocket 伺服器：${wsUrl}` });
        };
      } catch {}
    }

    send(payload) {
      if (this.transport === 'WS' && this.ws && this.ws.readyState === 1) {
        this.ws.send(JSON.stringify(payload));
      } else if (this.transport === 'PEERJS' && this.conn && this.conn.open) {
        this.conn.send(payload);
      } else if (this.bc) {
        this.bc.postMessage(payload);
      }
    }

    /**
     * Redact private/hidden zones before transmitting state to Guest (Player 1).
     * Guarantees Guest cannot inspect Host's hand, Host's face-down set supports,
     * or either player's unrevealed deck cards even via network DevTools!
     */
    sanitizeStateForGuest(state) {
      const safe = JSON.parse(
        JSON.stringify(state, (key, value) => (typeof value === 'function' ? undefined : value))
      );

      // Redact Host (Player 0) private hand & face-down set supports
      if (safe.players && safe.players[0]) {
        safe.players[0].hand = safe.players[0].hand.map((c) => ({
          uid: c.uid,
          owner: 0,
          hidden: true,
        }));
        safe.players[0].supports = safe.players[0].supports.map((s) => ({
          uid: s.uid,
          owner: 0,
          hidden: true,
        }));
      }

      // Redact both players' unrevealed deck order
      if (safe.players) {
        safe.players.forEach((p, idx) => {
          p.deck = p.deck.map((c) => ({ uid: c.uid, owner: idx, hidden: true }));
        });
      }

      // Hide Host's private Scry / Hand prompts from Guest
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
      const sanitized = this.sanitizeStateForGuest(state);
      this.send({ type: 'STATE_SYNC', state: sanitized });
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
