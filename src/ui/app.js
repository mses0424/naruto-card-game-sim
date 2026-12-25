/**
 * Bandai NARUTO CARD GAME — Warm Bright Horizontal 3-Column Simulator
 * Layout:
 * - Left Column: Opponent Hand Strip | Middle Chat & Battle Dialog | Scrollable Player Hand
 * - Center Column: Dual Playmats (Top Opponent Mat + Center Strip + Bottom Player Mat)
 *     Each Playmat has 3 exact rows:
 *       Row 1 (Frontline): Character Area (UNLIMITED cards)
 *       Row 2 (L -> R): Set Support Area (5 slots max) | Leader Card | Main Deck (card back)
 *       Row 3 (L -> R): Basic Chakra Cards (5x C-001) | Summon Card (1x S-001) | Trash Pile (clickable)
 * - Right Column: Clean Blank Canvas showing FULL card image when mouse hovers any card
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  const STORAGE_DECKS_KEY = 'ncg_saved_decks_v1';
  const STORAGE_LANG_KEY = 'ncg_card_lang_v1';

  function loadSavedDecks() {
    try {
      const raw = localStorage.getItem(STORAGE_DECKS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function persistSavedDecks(decks) {
    try {
      localStorage.setItem(STORAGE_DECKS_KEY, JSON.stringify(decks));
    } catch {}
  }

  const appState = {
    activeTab: 'hub',
    rulesetId: 'JUMP_FESTA_2027',
    cardLang: (function () {
      try {
        return localStorage.getItem(STORAGE_LANG_KEY) || 'en';
      } catch {
        return 'en';
      }
    })(),
    mode: 'VS_AI',
    p0DeckId: 'DEMO_RED_NARUTO',
    p1DeckId: 'DEMO_BLUE_SASUKE',
    savedDecks: loadSavedDecks(),

    // Online multiplayer, lobby, matchmaking & friends state
    onlineStatus: { status: 'IDLE', roomCode: '', message: '尚未連線。可直接按「隨機配對」、從公開大廳點房間加入，或建立自己的房間。' },
    joinRoomInput: '',
    roomNameInput: '',
    roomIsPublic: true,
    wsServerUrl: '',
    guestReceivedDeck: null,
    queueState: { searching: false, message: '' },
    queueElapsedSec: 0,
    queueRulesetMode: 'SAME', // 'SAME' | 'ANY'
    lobbyData: {
      wsConnected: false,
      onlineCount: 1,
      queueCount: 0,
      isQueuing: false,
      publicRooms: [],
      friends: [],
      incomingFriendRequests: [],
      incomingDuelInvites: [],
    },
    friendIdInput: '',
    friendNickInput: '',
    friendToastMsg: '',

    // Interactive arena state
    selectedHandUid: null,
    selectedAttacker: null,
    pendingLeaderTarget: false,
    pendingExSummon: null,
    pendingSupportTarget: null,
    pendingConfirm: null,    // Bottom-right dock confirmation ({ type, playerIdx, title, confirmLabel, payload })
    lastPlayedVfxSeq: 0,
    hoveredCard: null,       // Shown in Right Blank Area ONLY while hovering or pinned
    pinnedCard: null,        // Pinned when user clicks a hand card
    viewingTrashOwner: null,
    chatMessages: [],        // Player chat messages merged with battle events

    // Gallery filters
    galleryColor: 'ALL',
    galleryType: 'ALL',
    galleryQuery: '',
    gallerySelectedId: 'N-001',

    // Deck builder state
    builderDeckName: '我的鳴人牌組',
    builderLeaderId: 'N-001',
    builderCounts: {
      'N-002': 3, 'N-003': 3, 'N-004': 3, 'N-005': 3, 'N-006': 3,
      'N-007': 3, 'N-008': 3, 'N-009': 3, 'N-010': 3, 'N-011': 3,
    },
    builderSearch: '',
  };

  let engine = null;
  let ai = null;
  let net = null;
  let queueTickTimer = null;

  function showSocialNotice(text) {
    appState.friendToastMsg = text;
    renderSocialToasts();
    setTimeout(() => {
      if (appState.friendToastMsg === text) {
        appState.friendToastMsg = '';
        renderSocialToasts();
      }
    }, 4500);
  }

  function startQueueTimer() {
    if (queueTickTimer) clearInterval(queueTickTimer);
    appState.queueElapsedSec = 0;
    queueTickTimer = setInterval(() => {
      if (!appState.queueState.searching) {
        clearInterval(queueTickTimer);
        queueTickTimer = null;
        return;
      }
      appState.queueElapsedSec += 1;
      const el = document.getElementById('qm-timer-text');
      if (el) el.textContent = `已等待 ${appState.queueElapsedSec} 秒`;
    }, 1000);
  }

  function init() {
    engine = new NCG.NarutoGameEngine({
      onStateChange: (state) => {
        if (net && net.role === 'HOST' && net.connected) {
          net.broadcastState(state);
        }
        renderArena();
        if (ai && state.mode === 'VS_AI') {
          ai.scheduleNextStep(650);
        }
      },
      onVfx: (ev) => {
        if (ev && ev._seq) appState.lastPlayedVfxSeq = Math.max(appState.lastPlayedVfxSeq, ev._seq);
        if (appState.activeTab === 'arena' && typeof NCG.playBattleAnim === 'function' && engine && engine.state) {
          const { topIdx, bottomIdx } = getPerspectivePlayers();
          const activeHandIdx = appState.mode === 'SANDBOX_2P' ? engine.state.activePlayer : bottomIdx;
          NCG.playBattleAnim(ev, { activeHandIdx, topIdx });
        }
      },
    });

    ai = new NCG.ShinobiAI(engine, 1);

    net = new NCG.OnlineMatchClient({
      onStatus: (info) => {
        appState.onlineStatus = info;
        safeUpdateHub();
      },
      onGuestDeck: (deck) => {
        appState.guestReceivedDeck = deck;
      },
      onPeerConnected: ({ role, rulesetId }) => {
        if (rulesetId && NCG.RULESETS[rulesetId]) {
          appState.rulesetId = rulesetId;
          const sel = document.getElementById('ruleset-select');
          if (sel) sel.value = rulesetId;
        }
        appState.mode = 'ONLINE_PVP';
        appState.queueState = { searching: false, message: '' };
        if (role === 'HOST') startOnlineHostMatch();
        switchTab('arena');
        renderSocialToasts();
      },
      onStateSync: (remoteState) => {
        engine.state = remoteState;
        clearInteractiveModes();
        renderArena();
        if (appState.activeTab === 'arena' && remoteState && Array.isArray(remoteState.lastVfxEvents) && typeof NCG.playBattleAnim === 'function') {
          const { topIdx, bottomIdx } = getPerspectivePlayers();
          remoteState.lastVfxEvents.forEach((ev) => {
            if (ev && ev._seq > appState.lastPlayedVfxSeq) {
              appState.lastPlayedVfxSeq = ev._seq;
              NCG.playBattleAnim(ev, { activeHandIdx: bottomIdx, topIdx });
            }
          });
        }
      },
      onRemoteAction: (action, args) => {
        executeRemoteGuestAction(action, args);
      },
      onChat: (sender, text) => {
        appState.chatMessages.push({ sender, text, isChat: true });
        renderLeftChat();
      },
      onDisconnected: (reason) => {
        appState.onlineStatus = { status: 'IDLE', roomCode: '', message: reason };
        safeUpdateHub();
        renderArena();
      },
      onLobbyUpdate: (data) => {
        appState.lobbyData = data;
        safeUpdateHub();
        renderSocialToasts();
      },
      onQueueUpdate: (q) => {
        appState.queueState = q;
        if (q.searching) {
          startQueueTimer();
        } else if (queueTickTimer) {
          clearInterval(queueTickTimer);
          queueTickTimer = null;
        }
        if (q.matched) {
          showSocialNotice(`⚡ 隨機配對成功！正在進入房間 ${q.roomCode}...`);
        }
        safeUpdateHub();
      },
      onFriendEvent: (ev) => {
        if (ev.type === 'REQUEST') showSocialNotice(`🤝 「${ev.fromName}」(${ev.fromId}) 想加你為好友！`);
        if (ev.type === 'ACCEPTED') showSocialNotice(`✅ 「${ev.fromName}」已接受你的好友邀請！`);
        if (ev.type === 'INVITE_DECLINED') showSocialNotice(`📩 「${ev.fromName}」暫時婉拒了對戰邀請。`);
      },
      onDuelInvite: (inv) => {
        showSocialNotice(`⚔️ 好友「${inv.fromName}」向你發起對戰邀請！`);
        renderSocialToasts();
      },
    });

    const params = new URLSearchParams(window.location.search);
    const inviteRoom = params.get('room');
    if (inviteRoom) appState.joinRoomInput = inviteRoom.toUpperCase();

    const initDeck = getDeckConfig(appState.p0DeckId);
    const initLeader = NCG.getCard(initDeck.leaderId, appState.rulesetId, appState.cardLang);
    net.setLeaderMeta(initLeader ? initLeader.nameZh : '');
    net.initLobby({ wsUrl: appState.wsServerUrl });

    bindTopControls();
    startLocalMatch('VS_AI', false);
    renderHub();
    renderSocialToasts();
    renderGallery();
    renderDeckBuilder();
    renderRulesTab();
  }

  function safeUpdateHub() {
    if (appState.activeTab !== 'hub') return;
    const active = document.activeElement;
    const isTypingInHub =
      active &&
      active.closest &&
      active.closest('#view-hub') &&
      (active.tagName === 'INPUT' || active.tagName === 'SELECT' || active.tagName === 'TEXTAREA');
    if (isTypingInHub) {
      renderHubDynamicPanels();
    } else {
      renderHub();
    }
  }

  function renderSocialToasts() {
    const root = document.getElementById('social-toast-root');
    if (!root || !net) return;
    const invites = appState.lobbyData.incomingDuelInvites || [];
    const reqs = appState.lobbyData.incomingFriendRequests || [];
    const items = [];

    invites.forEach((inv) => {
      items.push(`
        <div class="social-toast invite">
          <div class="social-toast-body">
            <strong>⚔️ 好友對戰邀請</strong>
            <span>「${inv.fromName}」(${inv.fromId}) 邀請你對戰！${inv.leaderName ? ` · 領袖：${inv.leaderName}` : ''}</span>
          </div>
          <div class="social-toast-actions">
            <button class="btn btn-primary" data-accept-invite="${inv.roomCode}">接受開戰</button>
            <button class="btn" data-decline-invite="${inv.roomCode}">婉拒</button>
          </div>
        </div>
      `);
    });

    reqs.forEach((r) => {
      items.push(`
        <div class="social-toast request">
          <div class="social-toast-body">
            <strong>🤝 新好友申請</strong>
            <span>「${r.fromName}」(${r.fromId}) 想加你為好友</span>
          </div>
          <div class="social-toast-actions">
            <button class="btn btn-green" data-accept-friend="${r.fromId}" data-accept-name="${r.fromName}">接受</button>
            <button class="btn" data-decline-friend="${r.fromId}">忽略</button>
          </div>
        </div>
      `);
    });

    if (appState.friendToastMsg) {
      items.push(`<div class="social-toast info"><span>${appState.friendToastMsg}</span></div>`);
    }

    root.innerHTML = items.join('');

    root.querySelectorAll('[data-accept-invite]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inv = (appState.lobbyData.incomingDuelInvites || []).find((i) => i.roomCode === btn.dataset.acceptInvite);
        if (inv) net.acceptDuelInvite(inv, { guestDeck: getDeckConfig(appState.p0DeckId) });
      });
    });
    root.querySelectorAll('[data-decline-invite]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inv = (appState.lobbyData.incomingDuelInvites || []).find((i) => i.roomCode === btn.dataset.declineInvite);
        if (inv) net.declineDuelInvite(inv);
      });
    });
    root.querySelectorAll('[data-accept-friend]').forEach((btn) => {
      btn.addEventListener('click', () => {
        net.acceptFriendRequest(btn.dataset.acceptFriend, btn.dataset.acceptName);
        showSocialNotice(`✅ 已與「${btn.dataset.acceptName}」成為好友！`);
      });
    });
    root.querySelectorAll('[data-decline-friend]').forEach((btn) => {
      btn.addEventListener('click', () => net.declineFriendRequest(btn.dataset.declineFriend));
    });
  }

  function bindTopControls() {
    document.getElementById('brand-home').addEventListener('click', () => switchTab('hub'));

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        if (tab === 'solo') {
          startSoloPractice();
          return;
        }
        switchTab(tab);
      });
    });

    document.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === appState.cardLang);
      btn.addEventListener('click', () => setCardLang(btn.dataset.lang));
    });

    document.getElementById('ruleset-select').addEventListener('change', (e) => {
      appState.rulesetId = e.target.value;
      renderHub();
      renderGallery();
      renderDeckBuilder();
      if (appState.mode !== 'ONLINE_PVP') startLocalMatch(appState.mode, false);
    });
  }

  function setCardLang(lang) {
    appState.cardLang = lang === 'en' ? 'en' : 'jp';
    try { localStorage.setItem(STORAGE_LANG_KEY, appState.cardLang); } catch {}
    document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === appState.cardLang));
    if (appState.hoveredCard) appState.hoveredCard = NCG.getCard(appState.hoveredCard.id, appState.rulesetId, appState.cardLang);
    if (appState.pinnedCard) appState.pinnedCard = NCG.getCard(appState.pinnedCard.id, appState.rulesetId, appState.cardLang);
    renderHub();
    renderArena();
    renderGallery();
    renderDeckBuilder();
  }

  function switchTab(tabId) {
    appState.activeTab = tabId;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('.view-section').forEach((sec) => sec.classList.toggle('active', sec.id === `view-${tabId}`));
    if (tabId === 'hub') renderHub();
    if (tabId === 'arena') renderArena();
    if (tabId === 'gallery') renderGallery();
    if (tabId === 'deckbuilder') renderDeckBuilder();
  }

  function getAllDeckOptions() {
    return [...appState.savedDecks, ...Object.values(NCG.PRESET_DECKS)];
  }

  function getDeckConfig(id) {
    return getAllDeckOptions().find((d) => d.id === id) || NCG.PRESET_DECKS.DEMO_RED_NARUTO;
  }

  function clearInteractiveModes() {
    appState.selectedAttacker = null;
    appState.pendingLeaderTarget = false;
    appState.pendingExSummon = null;
    appState.pendingSupportTarget = null;
    appState.pendingConfirm = null;
  }

  function startLocalMatch(mode = 'VS_AI', goToArena = true) {
    if (net && net.role) net.disconnect();
    appState.mode = mode;
    clearInteractiveModes();
    appState.selectedHandUid = null;
    appState.hoveredCard = null;
    appState.pinnedCard = null;
    appState.viewingTrashOwner = null;
    appState.chatMessages = [];
    if (ai) ai.stop();
    const p0Deck = getDeckConfig(appState.p0DeckId);
    const p1Deck = getDeckConfig(appState.p1DeckId);
    engine.startMatch({
      rulesetId: appState.rulesetId,
      cardLang: appState.cardLang,
      p0Deck,
      p1Deck,
      mode,
      firstPlayer: 0,
    });
    if (goToArena) switchTab('arena');
  }

  function startSoloPractice() {
    startLocalMatch('SANDBOX_2P', true);
  }

  function startOnlineHostMatch() {
    clearInteractiveModes();
    appState.selectedHandUid = null;
    appState.hoveredCard = null;
    appState.pinnedCard = null;
    appState.viewingTrashOwner = null;
    appState.chatMessages = [];
    if (ai) ai.stop();
    const p0Deck = getDeckConfig(appState.p0DeckId);
    const p1Deck = appState.guestReceivedDeck || getDeckConfig(appState.p1DeckId);
    engine.startMatch({
      rulesetId: appState.rulesetId,
      cardLang: appState.cardLang,
      p0Deck,
      p1Deck,
      mode: 'ONLINE_PVP',
      firstPlayer: Math.random() < 0.5 ? 0 : 1,
    });
    net.broadcastState(engine.state);
  }

  function dispatchAction(action, args = {}) {
    if (appState.mode === 'ONLINE_PVP' && net && net.role === 'GUEST') {
      net.sendAction(action, args);
      return;
    }
    executeActionOnEngine(action, args);
  }

  function executeRemoteGuestAction(action, args) {
    executeActionOnEngine(action, { ...args, playerIdx: 1 });
  }

  function executeActionOnEngine(action, args) {
    const pi = args.playerIdx !== undefined ? args.playerIdx : 0;
    switch (action) {
      case 'MULLIGAN': engine.performMulligan(pi, args.redraw); break;
      case 'NORMAL_SUMMON': engine.normalSummon(pi, args.cardUid); break;
      case 'EX_SUMMON': engine.exSummon(pi, args.cardUid, args.sacrificeUids); break;
      case 'SET_SUPPORT': engine.setSupport(pi, args.cardUid); break;
      case 'ACTIVATE_SUPPORT': engine.activateSupport(pi, args.supportUid, args.opts || {}); break;
      case 'PASS_CHAIN': engine.passChainPriority(pi); break;
      case 'LEADER_SKILL': engine.activateLeaderAbility(pi, args.target || null); break;
      case 'LEADER_RECOVER': engine.performLeaderRecovery(pi); break;
      case 'CHAR_ABILITY': engine.activateCharacterAbility(pi, args.unitUid); break;
      case 'ATTACK': engine.declareAttack(pi, args.attack); break;
      case 'END_TURN': engine.requestEndTurn(); break;
      case 'RESOLVE_PROMPT': engine.resolvePrompt(args.answer); break;
      case 'CONCEDE': engine.setWinner(1 - pi, `${engine.pName(pi)} 宣告投降`); engine.notify(); break;
    }
  }

  function getPerspectivePlayers() {
    if (appState.mode === 'ONLINE_PVP' && net && net.role === 'GUEST') {
      return { bottomIdx: 1, topIdx: 0 };
    }
    return { bottomIdx: 0, topIdx: 1 };
  }

  function canPlayerControl(playerIdx) {
    if (appState.mode === 'SANDBOX_2P') return true;
    if (appState.mode === 'ONLINE_PVP') return net && net.getLocalPlayerIdx() === playerIdx;
    return playerIdx === 0;
  }

  // Hover Preview helper — Right blank space displays full card ONLY when hovering or pinned
  function setHoverCard(def) {
    appState.hoveredCard = def || null;
    renderRightPreview();
  }

  function bindCardHover(el, def) {
    if (!el || !def) return;
    el.addEventListener('mouseenter', () => setHoverCard(def));
    el.addEventListener('mouseleave', () => setHoverCard(null));
  }

  // =========================================================
  // =========================================================
  // VIEW 1: ORIGINAL BRIGHT WARM-SKIN HOME HUB (PUBLIC LOBBY + QUICK MATCH + FRIENDS)
  // =========================================================
  function renderHubDynamicPanels() {
    const lobby = appState.lobbyData || {};
    const statsEl = document.getElementById('lobby-live-stats');
    if (statsEl) {
      statsEl.innerHTML = `
        <span class="live-pill ${lobby.wsConnected ? 'ws' : 'p2p'}">
          <span class="dot"></span>
          ${lobby.wsConnected ? '雲端大廳伺服器已連線' : 'P2P / 本機大廳運作中'}
        </span>
        <span class="live-pill">在線玩家：${lobby.onlineCount || 1} 人</span>
        <span class="live-pill">公開房間：${(lobby.publicRooms || []).length} 間</span>
      `;
    }

    const roomsEl = document.getElementById('public-rooms-list');
    if (roomsEl) {
      const rooms = lobby.publicRooms || [];
      if (rooms.length === 0) {
        roomsEl.innerHTML = `<div class="empty-lobby-box">目前大廳尚無公開房間。點擊上方「建立房間」成為房主，或直接使用「⚡ 隨機配對」快速開戰！</div>`;
      } else {
        roomsEl.innerHTML = rooms
          .map((r) => {
            const rLeader = NCG.getCard(r.leaderId || 'N-001', r.rulesetId || appState.rulesetId, appState.cardLang);
            const isWaiting = r.status !== 'PLAYING';
            const rulesLabel = r.rulesetId === 'GEN_CON_2026' ? 'Gen Con 2026' : 'JF 2027';
            const isFriend = (lobby.friends || []).some((f) => f.playerId === r.hostId);
            return `
              <div class="public-room-row ${r.isSelf ? 'self-room' : ''}">
                <div class="pub-room-left">
                  <div class="pub-room-avatar">${rLeader ? `<img src="${rLeader.image}" alt="${rLeader.nameZh}" />` : ''}</div>
                  <div class="pub-room-info">
                    <div class="pub-room-title">
                      <strong>${r.roomName || `${r.hostName} 的房間`}</strong>
                      <span class="room-tag ${isWaiting ? 'wait' : 'busy'}">${isWaiting ? '等待對手' : '對戰中'}</span>
                      <span class="room-tag rule">${rulesLabel}</span>
                    </div>
                    <div class="pub-room-sub">
                      房主：${r.hostName} (${r.hostId}) · 領袖：${r.leaderName || (rLeader && rLeader.nameZh) || '領袖'} · 房號 <code>${r.roomCode}</code>
                    </div>
                  </div>
                </div>
                <div class="pub-room-actions">
                  ${
                    !r.isSelf && r.hostId && !isFriend
                      ? `<button class="btn" data-pub-add-friend="${r.hostId}" data-pub-host-name="${r.hostName}" title="加房主為好友">+ 好友</button>`
                      : ''
                  }
                  ${
                    r.isSelf
                      ? `<span style="font-size:11.5px;color:var(--accent);font-weight:700;">你的房間</span>`
                      : isWaiting
                      ? `<button class="btn btn-primary" data-pub-join="${r.roomCode}">加入對戰</button>`
                      : `<button class="btn" disabled>進行中</button>`
                  }
                </div>
              </div>
            `;
          })
          .join('');

        roomsEl.querySelectorAll('[data-pub-join]').forEach((btn) => {
          btn.addEventListener('click', () => {
            net.joinRoom(btn.dataset.pubJoin, { wsUrl: appState.wsServerUrl, guestDeck: getDeckConfig(appState.p0DeckId) });
            renderHub();
          });
        });
        roomsEl.querySelectorAll('[data-pub-add-friend]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const res = net.addFriend(btn.dataset.pubAddFriend, btn.dataset.pubHostName);
            showSocialNotice(res.message);
          });
        });
      }
    }

    const friendsEl = document.getElementById('friends-list-box');
    if (friendsEl) {
      const friends = lobby.friends || [];
      const reqs = lobby.incomingFriendRequests || [];
      const statusTextMap = {
        LOBBY: '🟢 在線大廳',
        QUEUING: '⏳ 配對中',
        WAITING: '🟡 等待開戰',
        PLAYING: '⚔️ 對戰中',
        OFFLINE: '⚫ 離線',
      };

      const reqHtml =
        reqs.length > 0
          ? `<div class="friend-req-box">
               <div class="friend-req-title">待確認好友申請 (${reqs.length})</div>
               ${reqs
                 .map(
                   (r) => `
                   <div class="friend-row">
                     <div>
                       <strong>${r.fromName}</strong>
                       <span class="friend-id-tag">${r.fromId}</span>
                     </div>
                     <div style="display:flex;gap:5px;">
                       <button class="btn btn-green" data-f-accept="${r.fromId}" data-f-name="${r.fromName}">接受</button>
                       <button class="btn" data-f-decline="${r.fromId}">忽略</button>
                     </div>
                   </div>`
                 )
                 .join('')}
             </div>`
          : '';

      const listHtml =
        friends.length === 0
          ? `<div class="empty-lobby-box">還沒有好友。把你的好友代碼複製給朋友，或在上方輸入對方的代碼（如 <code>NCG-A7K2</code>）即可加入並一鍵邀請對戰！</div>`
          : friends
              .map(
                (f) => `
                <div class="friend-row">
                  <div class="friend-info">
                    <div class="friend-name-line">
                      <strong>${f.liveNickname || f.nickname}</strong>
                      <span class="friend-id-tag">${f.playerId}</span>
                    </div>
                    <div class="friend-status-line ${f.online ? 'online' : 'offline'}">
                      ${statusTextMap[f.status] || '⚫ 離線'}${f.leaderName ? ` · ${f.leaderName}` : ''}
                    </div>
                  </div>
                  <div class="friend-actions">
                    ${
                      f.status === 'WAITING' && f.roomCode
                        ? `<button class="btn btn-green" data-f-join="${f.roomCode}">加入房間</button>`
                        : `<button class="btn btn-primary" data-f-invite="${f.playerId}">邀請對戰</button>`
                    }
                    <button class="btn" data-f-remove="${f.playerId}" title="移除好友">✕</button>
                  </div>
                </div>`
              )
              .join('');

      friendsEl.innerHTML = reqHtml + listHtml;

      friendsEl.querySelectorAll('[data-f-accept]').forEach((btn) => {
        btn.addEventListener('click', () => {
          net.acceptFriendRequest(btn.dataset.fAccept, btn.dataset.fName);
          showSocialNotice(`✅ 已加入好友「${btn.dataset.fName}」！`);
        });
      });
      friendsEl.querySelectorAll('[data-f-decline]').forEach((btn) => {
        btn.addEventListener('click', () => net.declineFriendRequest(btn.dataset.fDecline));
      });
      friendsEl.querySelectorAll('[data-f-join]').forEach((btn) => {
        btn.addEventListener('click', () => {
          net.joinRoom(btn.dataset.fJoin, { wsUrl: appState.wsServerUrl, guestDeck: getDeckConfig(appState.p0DeckId) });
          renderHub();
        });
      });
      friendsEl.querySelectorAll('[data-f-invite]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const equipped = getDeckConfig(appState.p0DeckId);
          const lDef = NCG.getCard(equipped.leaderId, appState.rulesetId, appState.cardLang);
          const code = net.inviteFriendToDuel(btn.dataset.fInvite, {
            deck: equipped,
            rulesetId: appState.rulesetId,
            leaderId: lDef.id,
            leaderName: lDef.nameZh,
            color: lDef.color,
          });
          showSocialNotice(`⚔️ 已建立好友對戰房 ${code} 並向 ${btn.dataset.fInvite} 送出邀請！`);
          renderHub();
        });
      });
      friendsEl.querySelectorAll('[data-f-remove]').forEach((btn) => {
        btn.addEventListener('click', () => net.removeFriend(btn.dataset.fRemove));
      });
    }
  }

  function renderHub() {
    const el = document.getElementById('view-hub');
    const allDecks = getAllDeckOptions();
    const equipped = getDeckConfig(appState.p0DeckId);
    const leaderDef = NCG.getCard(equipped.leaderId, appState.rulesetId, appState.cardLang);
    const profile = net ? net.getProfile() : { playerId: 'NCG-0000', nickname: '忍者玩家' };
    const inviteUrl = appState.onlineStatus.roomCode
      ? `${window.location.origin}${window.location.pathname}?room=${appState.onlineStatus.roomCode}`
      : '';
    const searching = Boolean(appState.queueState && appState.queueState.searching);

    el.innerHTML = `
      <div class="hub-shell">
        <div class="hub-welcome">
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div>
              <h2>火影忍者卡牌遊戲 · 線上對戰大廳</h2>
              <p>支援隨機配對、公開對戰大廳、好友系統與直接邀請、自我雙手練習、AI 實戰及 JP／EN 官方卡圖。</p>
            </div>
            <div class="profile-bar">
              <span class="profile-badge">我的好友代碼：<strong id="my-friend-id">${profile.playerId}</strong></span>
              <button class="btn" id="btn-copy-my-id" style="padding:4px 9px;">複製代碼</button>
              <input class="text-input profile-nick-input" id="input-player-nick" value="${profile.nickname}" placeholder="設定玩家暱稱" maxlength="20" />
              <button class="btn btn-warm" id="btn-save-nick" style="padding:4px 10px;">更新暱稱</button>
            </div>
            <div id="lobby-live-stats" class="lobby-live-stats"></div>
          </div>

          <div class="hub-deck-picker">
            <div class="equipped-thumb">
              <img src="${leaderDef.image}" alt="${leaderDef.nameZh}" />
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <span style="font-size:11px;color:var(--muted);font-weight:700;">目前出戰牌組</span>
              <select id="hub-p0-deck" class="select-ctrl">
                ${allDecks.map((d) => `<option value="${d.id}" ${d.id === appState.p0DeckId ? 'selected' : ''}>我方：${d.name}</option>`).join('')}
              </select>
              <select id="hub-p1-deck" class="select-ctrl">
                ${allDecks.map((d) => `<option value="${d.id}" ${d.id === appState.p1DeckId ? 'selected' : ''}>對手(練習)：${d.name}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="hub-two-col">
          <!-- LEFT: QUICK MATCH + PUBLIC LOBBY + LOCAL PRACTICE -->
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div class="warm-panel quickmatch-panel">
              <div class="warm-panel-title" style="display:flex;justify-content:space-between;align-items:center;">
                <span>⚡ 隨機配對對戰（Quick Match）</span>
                <select id="qm-rule-mode" class="select-ctrl" style="font-size:11.5px;padding:3px 8px;">
                  <option value="SAME" ${appState.queueRulesetMode === 'SAME' ? 'selected' : ''}>配對相同規則 (${appState.rulesetId === 'GEN_CON_2026' ? 'Gen Con' : 'JF 2027'})</option>
                  <option value="ANY" ${appState.queueRulesetMode === 'ANY' ? 'selected' : ''}>不限規則（最快配對）</option>
                </select>
              </div>
              ${
                searching
                  ? `<div class="qm-searching-box">
                       <div>
                         <strong style="color:#8c3d15;">🔍 正在配對線上忍界對手...</strong>
                         <div style="font-size:12px;color:var(--muted);margin-top:3px;">
                           ${appState.queueState.message || '尋找中'} · <span id="qm-timer-text">已等待 ${appState.queueElapsedSec} 秒</span>
                         </div>
                       </div>
                       <button class="btn btn-danger" id="btn-cancel-qm">取消配對</button>
                     </div>`
                  : `<div class="play-option-row" style="background:linear-gradient(135deg,#fff7ed,#fdebd8);border-color:var(--border-strong);">
                       <div>
                         <h4>一鍵自動配對線上玩家</h4>
                         <p>使用目前裝備的「${equipped.name}」自動尋找其他線上的忍界玩家立即開局（支援 GitHub Pages P2P 與 WebSocket 伺服器）。</p>
                       </div>
                       <button class="btn btn-primary" id="btn-start-qm" style="padding:9px 16px;font-size:13px;">開始隨機配對</button>
                     </div>`
              }

              <div class="play-option-row">
                <div>
                  <h4>自我對戰（自己跟自己）</h4>
                  <p>同時操控上下兩邊桌墊與連鎖，最適合練習規則與測試牌組。</p>
                </div>
                <button class="btn btn-warm" id="hub-start-solo">開始自我對戰</button>
              </div>

              <div class="play-option-row">
                <div>
                  <h4>單人練習（對戰 AI）</h4>
                  <p>由電腦操作上方桌墊對手牌組，隨時演練。</p>
                </div>
                <button class="btn" id="hub-start-ai">開始對戰 AI</button>
              </div>

              <div class="hub-quick-links">
                <button class="quick-tile" id="hub-open-gallery">
                  <strong>卡牌圖鑑</strong>
                  <span>31 張官方卡（JP / EN）</span>
                </button>
                <button class="quick-tile" id="hub-open-db">
                  <strong>組牌組</strong>
                  <span>自訂並儲存多副牌組</span>
                </button>
                <button class="quick-tile" id="hub-open-rules">
                  <strong>規則說明</strong>
                  <span>最新官方完整規則</span>
                </button>
              </div>
            </div>

            <!-- PUBLIC ROOM LOBBY -->
            <div class="warm-panel">
              <div class="warm-panel-title" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span>🌐 公開對戰大廳（Public Lobby）</span>
                <button class="btn" id="btn-refresh-lobby" style="padding:4px 10px;">重新整理大廳</button>
              </div>

              <div class="room-block">
                <div class="create-room-row">
                  <input class="text-input" id="lobby-room-name" placeholder="房間標題（選填，例如：新手切磋歡迎）" value="${appState.roomNameInput}" maxlength="32" />
                  <label class="pub-toggle-label">
                    <input type="checkbox" id="lobby-room-public" ${appState.roomIsPublic ? 'checked' : ''} />
                    <span>公開顯示於大廳</span>
                  </label>
                  <button class="btn btn-primary" id="lobby-btn-create">建立房間</button>
                  ${net && net.role ? `<button class="btn btn-danger" id="lobby-btn-leave">關閉房間</button>` : ''}
                </div>
                ${
                  appState.onlineStatus.roomCode && net && net.role === 'HOST'
                    ? `<div class="room-code-box">
                         <span>房號：${appState.onlineStatus.roomCode}</span>
                         <button class="btn" id="btn-copy-code">複製房號</button>
                         <button class="btn btn-primary" id="btn-copy-link">複製邀請連結</button>
                       </div>`
                    : ''
                }
                <div style="font-size:12px;color:var(--muted);">${appState.onlineStatus.message}</div>
              </div>

              <div id="public-rooms-list" class="public-rooms-list"></div>

              <div class="room-block" style="margin-top:2px;">
                <div class="room-input-row">
                  <input class="text-input" id="lobby-join-code" placeholder="或直接輸入 6 碼房號加入（例如 ABC123）" value="${appState.joinRoomInput}" />
                  <button class="btn btn-dark" id="lobby-btn-join">房號加入</button>
                </div>
                <details style="font-size:11.5px;color:var(--muted);">
                  <summary style="cursor:pointer;">進階：連線自架大廳 WebSocket 伺服器（選填）</summary>
                  <div style="display:flex;gap:6px;margin-top:6px;">
                    <input class="text-input" id="lobby-ws-url" style="flex:1;" placeholder="例如 wss://your-naruto-server.onrender.com" value="${appState.wsServerUrl}" />
                    <button class="btn" id="btn-connect-ws">連線</button>
                  </div>
                </details>
              </div>
            </div>
          </div>

          <!-- RIGHT: FRIENDS SYSTEM -->
          <div class="warm-panel">
            <div class="warm-panel-title">🤝 好友名單與直接挑戰</div>
            <div class="room-block">
              <h4>加入新好友</h4>
              <div style="display:flex;flex-direction:column;gap:6px;">
                <div class="room-input-row">
                  <input class="text-input" id="friend-add-id" placeholder="輸入對方好友代碼（例如 NCG-A7K2）" value="${appState.friendIdInput}" />
                  <button class="btn btn-primary" id="btn-add-friend">+ 加好友</button>
                </div>
                <input class="text-input" id="friend-add-nick" placeholder="好友備註名稱（選填）" value="${appState.friendNickInput}" />
              </div>
            </div>
            <div id="friends-list-box" class="friends-list-box"></div>
          </div>
        </div>
      </div>
    `;

    renderHubDynamicPanels();

    // Bind Profile & Deck events
    document.getElementById('btn-copy-my-id').addEventListener('click', (e) => {
      navigator.clipboard && navigator.clipboard.writeText(profile.playerId);
      e.target.textContent = '已複製！';
      setTimeout(() => { if (e.target) e.target.textContent = '複製代碼'; }, 1500);
    });
    document.getElementById('btn-save-nick').addEventListener('click', () => {
      const val = document.getElementById('input-player-nick').value.trim();
      if (val) {
        net.setNickname(val);
        showSocialNotice(`已更新玩家暱稱為「${val}」！`);
      }
    });

    document.getElementById('hub-p0-deck').addEventListener('change', (e) => {
      appState.p0DeckId = e.target.value;
      const d = getDeckConfig(appState.p0DeckId);
      const l = NCG.getCard(d.leaderId, appState.rulesetId, appState.cardLang);
      net.setLeaderMeta(l ? l.nameZh : '');
      renderHub();
    });
    document.getElementById('hub-p1-deck').addEventListener('change', (e) => { appState.p1DeckId = e.target.value; renderHub(); });

    // Bind Quick Match events
    document.getElementById('qm-rule-mode').addEventListener('change', (e) => { appState.queueRulesetMode = e.target.value; });
    const startQmBtn = document.getElementById('btn-start-qm');
    if (startQmBtn) {
      startQmBtn.addEventListener('click', () => {
        const deck = getDeckConfig(appState.p0DeckId);
        const lDef = NCG.getCard(deck.leaderId, appState.rulesetId, appState.cardLang);
        net.startQuickMatch({
          deck,
          rulesetId: appState.queueRulesetMode === 'ANY' ? 'ANY' : appState.rulesetId,
          leaderId: lDef.id,
          leaderName: lDef.nameZh,
          color: lDef.color,
        });
        renderHub();
      });
    }
    const cancelQmBtn = document.getElementById('btn-cancel-qm');
    if (cancelQmBtn) {
      cancelQmBtn.addEventListener('click', () => {
        net.cancelQuickMatch();
        renderHub();
      });
    }

    // Bind Practice & Quick Links
    document.getElementById('hub-open-db').addEventListener('click', () => switchTab('deckbuilder'));
    document.getElementById('hub-open-gallery').addEventListener('click', () => switchTab('gallery'));
    document.getElementById('hub-open-rules').addEventListener('click', () => switchTab('rules'));
    document.getElementById('hub-start-ai').addEventListener('click', () => startLocalMatch('VS_AI', true));
    document.getElementById('hub-start-solo').addEventListener('click', () => startSoloPractice());

    // Bind Public Lobby & Room creation
    document.getElementById('btn-refresh-lobby').addEventListener('click', () => {
      net.refreshPublicRooms();
      showSocialNotice('已重新整理公開大廳列表');
    });
    document.getElementById('lobby-room-name').addEventListener('input', (e) => { appState.roomNameInput = e.target.value; });
    document.getElementById('lobby-room-public').addEventListener('change', (e) => { appState.roomIsPublic = e.target.checked; });

    document.getElementById('lobby-btn-create').addEventListener('click', () => {
      const wsInput = document.getElementById('lobby-ws-url');
      if (wsInput) appState.wsServerUrl = wsInput.value.trim();
      const deck = getDeckConfig(appState.p0DeckId);
      const lDef = NCG.getCard(deck.leaderId, appState.rulesetId, appState.cardLang);
      net.createRoom({
        wsUrl: appState.wsServerUrl,
        hostDeck: deck,
        rulesetId: appState.rulesetId,
        isPublic: appState.roomIsPublic,
        roomName: appState.roomNameInput,
        leaderId: lDef.id,
        leaderName: lDef.nameZh,
        color: lDef.color,
      });
      renderHub();
    });

    const leaveBtn = document.getElementById('lobby-btn-leave');
    if (leaveBtn) leaveBtn.addEventListener('click', () => { net.disconnect(); renderHub(); });

    const copyCodeBtn = document.getElementById('btn-copy-code');
    if (copyCodeBtn) copyCodeBtn.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(appState.onlineStatus.roomCode); copyCodeBtn.textContent = '已複製！'; });
    const copyLinkBtn = document.getElementById('btn-copy-link');
    if (copyLinkBtn) copyLinkBtn.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(inviteUrl); copyLinkBtn.textContent = '已複製連結！'; });

    document.getElementById('lobby-join-code').addEventListener('input', (e) => { appState.joinRoomInput = e.target.value.toUpperCase(); });
    document.getElementById('lobby-btn-join').addEventListener('click', () => {
      const code = document.getElementById('lobby-join-code').value.trim().toUpperCase();
      const wsInput = document.getElementById('lobby-ws-url');
      if (wsInput) appState.wsServerUrl = wsInput.value.trim();
      if (!code) return;
      appState.joinRoomInput = code;
      net.joinRoom(code, { wsUrl: appState.wsServerUrl, guestDeck: getDeckConfig(appState.p0DeckId) });
      renderHub();
    });

    const connectWsBtn = document.getElementById('btn-connect-ws');
    if (connectWsBtn) {
      connectWsBtn.addEventListener('click', () => {
        const val = document.getElementById('lobby-ws-url').value.trim();
        appState.wsServerUrl = val;
        if (val) {
          net.connectLobbyWs(val);
          showSocialNotice(`正在連線至大廳伺服器：${val}`);
        }
      });
    }

    // Bind Add Friend
    document.getElementById('friend-add-id').addEventListener('input', (e) => { appState.friendIdInput = e.target.value.toUpperCase(); });
    document.getElementById('friend-add-nick').addEventListener('input', (e) => { appState.friendNickInput = e.target.value; });
    document.getElementById('btn-add-friend').addEventListener('click', () => {
      const idVal = document.getElementById('friend-add-id').value.trim().toUpperCase();
      const nickVal = document.getElementById('friend-add-nick').value.trim();
      const res = net.addFriend(idVal, nickVal);
      showSocialNotice(res.message);
      if (res.ok) {
        appState.friendIdInput = '';
        appState.friendNickInput = '';
        renderHub();
      }
    });
  }

  // =========================================================
  // VIEW 2: 3-COLUMN HORIZONTAL ARENA
  // =========================================================
  function renderArena() {
    const s = engine.state;
    if (!s) return;

    const { topIdx, bottomIdx } = getPerspectivePlayers();
    const activeHandIdx = appState.mode === 'SANDBOX_2P' ? s.activePlayer : bottomIdx;
    const otherHandIdx = 1 - activeHandIdx;

    renderLeftOppHand(s.players[otherHandIdx]);
    renderLeftChat();
    renderLeftPlayerHand(activeHandIdx);

    const arenaRoot = document.getElementById('arena-root');
    if (arenaRoot) {
      const isTargeting = Boolean(
        appState.selectedAttacker ||
        appState.pendingLeaderTarget ||
        appState.pendingExSummon ||
        appState.pendingSupportTarget ||
        (s.pendingPrompt &&
          canPlayerControl(s.pendingPrompt.playerIdx) &&
          (s.pendingPrompt.type === 'CHOOSE_TARGET_UNIT' || s.pendingPrompt.type === 'CHOOSE_TARGET_LEADER_OR_UNIT'))
      );
      arenaRoot.classList.toggle('is-targeting-mode', isTargeting);
    }

    renderPlaymat('opponent-half', s.players[topIdx], true);
    renderCenterStrip();
    renderPlaymat('player-half', s.players[bottomIdx], false);

    renderRightPreview();
    renderOverlays();
  }

  // ---- LEFT TOP: Opponent Hand (Card Backs) ----
  function renderLeftOppHand(oppPlayer) {
    const el = document.getElementById('left-opp-hand');
    el.innerHTML = `
      <div class="left-section-head">
        <strong>${oppPlayer.name} 手牌</strong>
        <span>${oppPlayer.hand.length} 張</span>
      </div>
      <div class="opp-hand-strip">
        ${
          oppPlayer.hand.length > 0
            ? oppPlayer.hand
                .map(
                  () =>
                    `<div class="opp-hand-back"><img src="assets/cards/card_back_main.jpg" alt="Card Back" /></div>`
                )
                .join('')
            : `<span style="font-size:11px;color:var(--muted);">手牌 0 張</span>`
        }
      </div>
    `;
  }

  // ---- LEFT MIDDLE: Chat & Battle Dialog ----
  function renderLeftChat() {
    const el = document.getElementById('left-chat-box');
    const s = engine.state;
    if (!s) return;

    // Combine latest battle logs (reversed to oldest->newest) + player chat messages
    const recentLogs = [...s.logs].slice(0, 18).reverse();
    const combined = [
      ...recentLogs.map((l) => ({ sender: `[T${l.turn}]`, text: l.text, isChat: false })),
      ...appState.chatMessages.slice(-20),
    ];

    el.innerHTML = `
      <div class="left-section-head">
        <strong>對戰對話框</strong>
        <span>${appState.mode === 'ONLINE_PVP' ? '線上即時對話' : '對戰紀錄／備註'}</span>
      </div>
      <div class="chat-messages" id="chat-messages-scroll">
        ${combined
          .map(
            (m) =>
              `<div class="chat-msg ${m.isChat ? 'is-player-chat' : ''}">
                 <span class="chat-sender">${m.sender}</span>${m.text}
               </div>`
          )
          .join('')}
      </div>
      <div class="chat-input-bar">
        <input id="chat-input" type="text" placeholder="輸入訊息..." autocomplete="off" />
        <button class="btn btn-primary" id="chat-send-btn">送出</button>
      </div>
    `;

    const scrollBox = document.getElementById('chat-messages-scroll');
    if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;

    const sendChat = () => {
      const inp = document.getElementById('chat-input');
      const txt = inp ? inp.value.trim() : '';
      if (!txt) return;
      const localIdx = appState.mode === 'ONLINE_PVP' && net ? net.getLocalPlayerIdx() : s.activePlayer;
      const sender = engine.pName(localIdx);
      appState.chatMessages.push({ sender: `${sender}:`, text: txt, isChat: true });
      if (appState.mode === 'ONLINE_PVP' && net && net.connected) {
        net.sendChat(`${sender}:`, txt);
      }
      renderLeftChat();
    };

    document.getElementById('chat-send-btn').addEventListener('click', sendChat);
    document.getElementById('chat-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendChat();
    });
  }

  // ---- LEFT BOTTOM: Single-Row Overlapping Horizontal Player Hand (No vertical scroll!) ----
  function renderLeftPlayerHand(playerIdx) {
    const s = engine.state;
    const p = s.players[playerIdx];
    const tray = document.getElementById('hand-tray');
    const lang = appState.cardLang;
    const canAct =
      canPlayerControl(playerIdx) &&
      s.phase === NCG.PHASES.MAIN &&
      s.activePlayer === playerIdx &&
      !s.chain &&
      !s.battle &&
      !s.pendingPrompt;

    const handActivatableIds = new Set(
      canAct
        ? engine
            .getActivatableSupports(playerIdx, 'MAIN')
            .filter((x) => x.sourceZone === 'hand')
            .map((x) => x.uid)
        : []
    );

    // Ensure selectedHandUid still exists in current hand
    let pickedCard = p.hand.find((c) => c.uid === appState.selectedHandUid) || null;
    if (!pickedCard && appState.selectedHandUid) {
      appState.selectedHandUid = null;
    }

    // Dynamic horizontal overlap so 5~10+ cards all fit neatly in a single horizontal row!
    const count = p.hand.length;
    const overlapPx = count <= 4 ? 6 : count <= 6 ? -18 : count <= 8 ? -32 : -44;

    let actionBarHtml = `<div class="hand-action-bar empty">點選上方任一張手牌進行操作（登場／覆蓋／發動）</div>`;
    if (pickedCard) {
      const isEx = pickedCard.def.type === 'EX_CHARACTER';
      const canNorm = canAct && engine.canNormalSummon(playerIdx, pickedCard.uid);
      const canEx = canAct && engine.canExSummon(playerIdx, pickedCard.uid);
      const canSet = canAct && engine.canSetSupport(playerIdx, pickedCard.uid);
      const canPlaySupFromHand = handActivatableIds.has(pickedCard.uid);
      actionBarHtml = `
        <div class="hand-action-bar active">
          <span class="hand-picked-name" title="${pickedCard.def.nameZh}">${pickedCard.def.nameZh}</span>
          <div class="hand-action-btns">
            ${
              isEx
                ? `<button class="btn btn-primary" data-ex-summon="${pickedCard.uid}" ${canEx ? '' : 'disabled'}>EX登場</button>`
                : `<button class="btn btn-green" data-norm-summon="${pickedCard.uid}" ${canNorm ? '' : 'disabled'}>登場</button>`
            }
            ${
              pickedCard.def.support
                ? `<button class="btn btn-blue" data-set-support="${pickedCard.uid}" ${canSet ? '' : 'disabled'}>覆蓋</button>`
                : ''
            }
            ${
              canPlaySupFromHand
                ? `<button class="btn btn-cyan" data-hand-support="${pickedCard.uid}">發動</button>`
                : ''
            }
          </div>
        </div>
      `;
    }

    tray.innerHTML = `
      <div class="left-section-head">
        <strong>${p.name} 手牌</strong>
        <span>${p.hand.length} 張</span>
      </div>
      <div class="hand-fan-row" id="hand-scroll-grid" style="--hand-gap:${overlapPx}px;">
        ${p.hand
          .map((card, i) => {
            const isEx = card.def.type === 'EX_CHARACTER';
            const canNorm = canAct && engine.canNormalSummon(playerIdx, card.uid);
            const canEx = canAct && engine.canExSummon(playerIdx, card.uid);
            const canPlaySupFromHand = handActivatableIds.has(card.uid);
            const isPicked = appState.selectedHandUid === card.uid;

            return `
              <div class="hand-fan-card ${isPicked ? 'is-picked' : ''}" data-hand-uid="${card.uid}" style="z-index:${isPicked ? 50 : i + 1};">
                ${NCG.renderCardHtml(card.def, {
                  compact: false,
                  cardLang: lang,
                  selected: isPicked,
                  selectable: canNorm || canEx || canPlaySupFromHand,
                })}
              </div>
            `;
          })
          .join('')}
      </div>
      ${actionBarHtml}
    `;

    tray.querySelectorAll('[data-hand-uid]').forEach((wrap) => {
      const c = p.hand.find((x) => x.uid === wrap.dataset.handUid);
      if (!c) return;
      bindCardHover(wrap, c.def);
      wrap.addEventListener('click', () => {
        const already = appState.selectedHandUid === c.uid;
        appState.selectedHandUid = already ? null : c.uid;
        appState.pinnedCard = already ? null : c.def;
        renderLeftPlayerHand(playerIdx);
        renderRightPreview();
      });
    });

    tray.querySelectorAll('[data-norm-summon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = p.hand.find((c) => c.uid === btn.dataset.normSummon);
        if (!card) return;
        clearInteractiveModes();
        appState.pinnedCard = card.def;
        appState.pendingConfirm = {
          type: 'NORMAL_SUMMON',
          playerIdx,
          title: `確認將《${card.def.nameZh}》登場（橫置登場卡）？`,
          confirmLabel: '確認登場',
          payload: { cardUid: card.uid },
        };
        renderCenterStrip();
        renderRightPreview();
      });
    });

    tray.querySelectorAll('[data-set-support]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = p.hand.find((c) => c.uid === btn.dataset.setSupport);
        if (!card) return;
        clearInteractiveModes();
        appState.pinnedCard = card.def;
        appState.pendingConfirm = {
          type: 'SET_SUPPORT',
          playerIdx,
          title: `確認將《${card.def.nameZh}》面朝下覆蓋於支援區？`,
          confirmLabel: '確認覆蓋',
          payload: { cardUid: card.uid },
        };
        renderCenterStrip();
        renderRightPreview();
      });
    });

    tray.querySelectorAll('[data-hand-support]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = p.hand.find((c) => c.uid === btn.dataset.handSupport);
        if (!card) return;
        clearInteractiveModes();
        appState.pinnedCard = card.def;
        appState.pendingConfirm = {
          type: 'HAND_SUPPORT',
          playerIdx,
          title: `確認發動手牌支援【${card.def.support.nameZh}】（消耗 ${card.def.support.cost} 查克拉）？`,
          confirmLabel: '確認發動',
          payload: { card },
        };
        renderCenterStrip();
        renderRightPreview();
      });
    });

    tray.querySelectorAll('[data-ex-summon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        clearInteractiveModes();
        appState.selectedHandUid = null;
        appState.pinnedCard = null;
        const card = p.hand.find((c) => c.uid === btn.dataset.exSummon);
        if (!card) return;
        const req = NCG.getExSummonRequirements(engine, playerIdx, card.def);
        appState.pendingExSummon = {
          playerIdx,
          cardUid: card.uid,
          def: card.def,
          requiredCount: req.requiredCount,
          hint: req.hint,
          selectedUids: [],
        };
        renderArena();
      });
    });
  }

  // ---- CENTER: Individual Playmat (Top Opponent Mat / Bottom Player Mat) ----
  // Bottom Mat Row Order (Top -> Bottom):
  //   Row 1: Character Area (UNLIMITED cards)
  //   Row 2 (L -> R): Set Supports (5 max) | Leader Card | Deck (Card Back)
  //   Row 3 (L -> R): Basic Chakra Cards (5x C-001) | Summon Card (1x S-001) | Trash Pile
  // Top Mat mirrors vertical order so Row 1 (Characters) faces the center line!
  function renderPlaymat(containerId, player, isTop) {
    const el = document.getElementById(containerId);
    const s = engine.state;
    const isMyTurn = s.activePlayer === player.idx && s.phase === NCG.PHASES.MAIN;
    const canControl = canPlayerControl(player.idx);
    const lang = appState.cardLang;
    const activeChakra = engine.getActiveChakraCount(player.idx);

    // 1. Character Row (UNLIMITED!)
    const charItemsHtml =
      player.characters.length > 0
        ? player.characters
            .map((unit) => {
              const effPow = engine.getEffectivePow(unit);
              const effDmg = engine.getEffectiveDmg(unit);
              const hasRush = engine.hasRush(unit);
              const canAtk = canControl && engine.canUnitAttack(player.idx, unit);
              const isSelectedAtk =
                appState.selectedAttacker &&
                appState.selectedAttacker.kind === 'CHARACTER' &&
                appState.selectedAttacker.uid === unit.uid;

              let isSelectable = false;
              let isSelected = isSelectedAtk;
              let targetLabel = '';
              if (appState.selectedAttacker && appState.selectedAttacker.playerIdx !== player.idx && unit.rested) {
                isSelectable = true;
                targetLabel = '⚔️ 攻擊目標';
              }
              if (appState.pendingLeaderTarget) {
                isSelectable = true;
                targetLabel = '🎯 +3 POW';
              }
              if (appState.pendingExSummon && player.idx === appState.pendingExSummon.playerIdx) {
                isSelectable = true;
                if (appState.pendingExSummon.selectedUids.includes(unit.uid)) {
                  isSelected = true;
                  targetLabel = '✓ 已選獻祭';
                } else {
                  targetLabel = '🎯 選為獻祭';
                }
              }
              if (appState.pendingSupportTarget) {
                const mode = appState.pendingSupportTarget.mode;
                if (mode === 'ONE_CHAR' || (mode === 'ONE_NON_EX' && unit.def.type === 'CHARACTER') || (mode === 'TWO_RESTED' && unit.rested)) {
                  isSelectable = true;
                  targetLabel = '🎯 選擇目標';
                }
                if (appState.pendingSupportTarget.selectedUids.includes(unit.uid)) {
                  isSelected = true;
                  targetLabel = '✓ 已選擇';
                }
              }
              if (
                s.pendingPrompt &&
                canPlayerControl(s.pendingPrompt.playerIdx) &&
                (s.pendingPrompt.type === 'CHOOSE_TARGET_UNIT' || s.pendingPrompt.type === 'CHOOSE_TARGET_LEADER_OR_UNIT') &&
                s.pendingPrompt.validUids.includes(unit.uid)
              ) {
                isSelectable = true;
                targetLabel = '🎯 選擇目標';
              }
              const canInoSkill = canControl && engine.canActivateCharacterAbility(player.idx, unit.uid);

              return `
                <div class="char-unit-cell" data-unit-uid="${unit.uid}" data-owner="${player.idx}">
                  ${NCG.renderCardHtml(unit.def, {
                    compact: true,
                    cardLang: lang,
                    unitState: unit,
                    effectivePow: effPow,
                    effectiveDmg: effDmg,
                    hasRush,
                    clickableAttack: canAtk && !appState.selectedAttacker,
                    selectable: isSelectable,
                    selected: isSelected,
                    targetLabel,
                  })}
                  ${
                    canInoSkill
                      ? `<button class="btn btn-primary" style="width:100%;margin-top:2px;padding:2px;font-size:9.5px;" data-char-ability="${unit.uid}">豬鹿蝶</button>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')
        : `<span class="char-empty-hint">角色區（不限張數）</span>`;

    const charRowHtml = `
      <div class="char-row-unlimited">
        <span class="char-row-label">角色區</span>
        ${charItemsHtml}
      </div>
    `;

    // 2. Row 2 (L -> R): 5 Set Supports | Leader Card | Deck (Official Card Back)
    const context = s.battle ? 'ATTACK' : s.phase === NCG.PHASES.LAST_CHANCE ? 'LAST_CHANCE' : 'MAIN';
    const activatableSupportIds = new Set(
      canControl && (!s.chain || s.chain.priorityPlayer === player.idx)
        ? engine
            .getActivatableSupports(player.idx, context)
            .filter((x) => x.sourceZone === 'supports')
            .map((x) => x.uid)
        : []
    );

    const setSupportCellsHtml = Array.from({ length: 5 }, (_, idx) => {
      const sup = player.supports[idx];
      if (!sup) {
        return `<div class="slot-cell empty-slot"><span class="slot-cell-label">覆蓋 ${idx + 1}</span></div>`;
      }
      const canAct = canControl && !sup.hidden && activatableSupportIds.has(sup.uid);
      // STRICT PRIVACY: Pure face-down card back fills entire slot; hover reveals ONLY to owner.
      return `
        <div class="slot-cell filled-slot" data-support-uid="${sup.uid}" data-owner="${player.idx}">
          <div class="slot-card-frame">
            ${NCG.renderCardHtml(sup.def || { id: 'HIDDEN' }, {
              compact: true,
              faceDown: true,
              selectable: canAct,
              badgeText: '',
            })}
          </div>
        </div>
      `;
    }).join('');

    const canLeaderAtk = canControl && engine.canLeaderAttack(player.idx);
    const isLeaderSelectedAtk =
      appState.selectedAttacker &&
      appState.selectedAttacker.kind === 'LEADER' &&
      appState.selectedAttacker.playerIdx === player.idx;
    const isLeaderAtkTarget = Boolean(appState.selectedAttacker && appState.selectedAttacker.playerIdx !== player.idx);
    const isLeaderPromptTarget = Boolean(
      s.pendingPrompt &&
        canPlayerControl(s.pendingPrompt.playerIdx) &&
        s.pendingPrompt.type === 'CHOOSE_TARGET_LEADER_OR_UNIT' &&
        s.pendingPrompt.validUids.includes(player.leader.uid)
    );
    const isLeaderValidTarget = isLeaderAtkTarget || isLeaderPromptTarget;
    const leaderTargetLabel = isLeaderAtkTarget ? '⚔️ 攻擊領袖' : isLeaderPromptTarget ? '🎯 選擇目標' : '';
    const canLeaderSkill = canControl && engine.canActivateLeaderAbility(player.idx);
    const canRecover = canControl && engine.canLeaderRecover(player.idx);

    const leaderCellHtml = `
      <div class="slot-cell filled-slot leader-slot">
        <div class="slot-card-frame" data-leader-owner="${player.idx}">
          ${NCG.renderCardHtml(player.leader.def, {
            compact: true,
            cardLang: lang,
            unitState: player.leader,
            clickableAttack: canLeaderAtk && !appState.selectedAttacker,
            selectable: isLeaderValidTarget,
            selected: isLeaderSelectedAtk,
            targetLabel: leaderTargetLabel,
          })}
        </div>
        ${
          canControl
            ? `<div class="leader-inline-btns">
                 <button class="btn btn-primary" data-leader-skill="${player.idx}" ${canLeaderSkill ? '' : 'disabled'} title="領袖技能">技能</button>
                 <button class="btn" data-leader-recover="${player.idx}" ${canRecover ? '' : 'disabled'} title="橫置領袖將全部查克拉翻回正面">回復</button>
               </div>`
            : ''
        }
      </div>
    `;

    const deckCellHtml = `
      <div class="slot-cell filled-slot">
        <div class="pile-box" data-deck-owner="${player.idx}" title="主牌組（剩餘 ${player.deck.length} 張）">
          <img src="assets/cards/card_back_main.jpg" alt="Deck Card Back" />
          <span class="pile-count-badge">${player.deck.length}</span>
        </div>
      </div>
    `;

    const row2Html = `<div class="mat-7col-row">${setSupportCellsHtml}${leaderCellHtml}${deckCellHtml}</div>`;

    // 3. Row 3 (L -> R): 5 Basic Chakra Cards (C-001) | 1 Summon Card (S-001) | Trash Pile
    const chakraCellsHtml = player.chakra
      .map(
        (c, i) => `
          <div class="slot-cell filled-slot row3-cell" data-chakra-id="C-001" data-chakra-up="${c.faceUp ? '1' : '0'}" title="查克拉 ${i + 1}（${c.faceUp ? '可用' : '已消耗'}）">
            <div class="slot-card-frame">
              <div class="ncg-card compact">
                <div class="card-img-frame">
                  <img class="card-official-img" src="${c.faceUp ? `assets/cards/${lang}/C-001.webp` : 'assets/cards/card_back_main.jpg'}" alt="Chakra ${i + 1}" />
                </div>
              </div>
            </div>
          </div>
        `
      )
      .join('');

    const summonCellHtml = `
      <div class="slot-cell filled-slot row3-cell">
        <div class="summon-img-box ${player.summonCardRested ? 'is-rested' : ''}" data-summon-inspect="S-001" title="登場卡（${player.summonCardRested ? '已橫置' : '可用'}）">
          <img src="assets/cards/${lang}/S-001.webp" alt="S-001 登場卡" />
        </div>
      </div>
    `;

    const topTrashCard = player.trash.length > 0 ? player.trash[player.trash.length - 1] : null;
    const trashCellHtml = `
      <div class="slot-cell ${topTrashCard ? 'filled-slot' : 'empty-slot'} row3-cell">
        <div class="pile-box" data-open-trash="${player.idx}" data-trash-top-id="${topTrashCard ? topTrashCard.def.id : ''}" title="廢棄區（點擊檢視全部 ${player.trash.length} 張）">
          ${
            topTrashCard
              ? `<img src="assets/cards/${lang}/${topTrashCard.def.id}.webp" alt="${topTrashCard.def.nameZh}" />`
              : `<span class="slot-cell-label">廢棄區</span>`
          }
          <span class="pile-count-badge">${player.trash.length}</span>
        </div>
      </div>
    `;

    const row3Html = `<div class="mat-7col-row">${chakraCellsHtml}${summonCellHtml}${trashCellHtml}</div>`;

    // Pure 3-row playmat (HUD strip removed per user request for larger full-slot cards!)
    // Bottom mat: Row1 (Characters) -> Row2 (5 Set + Leader + Deck) -> Row3 (5 Chakra + 1 Summon + Trash)
    // Top mat (mirrored): Row3 -> Row2 -> Row1 (Characters facing center!)
    el.classList.toggle('is-active-mat', isMyTurn);
    el.innerHTML = `
      <img class="mat-bg-img" src="assets/playmat/playmat_wide.jpg" alt="Playmat" />
      <div class="mat-veil"></div>
      <div class="mat-inner">
        ${isTop ? row3Html + row2Html + charRowHtml : charRowHtml + row2Html + row3Html}
      </div>
    `;

    // Bind hover previews & clicks
    const leaderBox = el.querySelector(`[data-leader-owner="${player.idx}"]`);
    if (leaderBox) {
      bindCardHover(leaderBox, player.leader.def);
      leaderBox.addEventListener('click', () => handleLeaderClick(player.idx));
    }

    const skillBtn = el.querySelector(`[data-leader-skill="${player.idx}"]`);
    if (skillBtn) skillBtn.addEventListener('click', () => handleLeaderSkillClick(player.idx));

    const recBtn = el.querySelector(`[data-leader-recover="${player.idx}"]`);
    if (recBtn) {
      recBtn.addEventListener('click', () => {
        clearInteractiveModes();
        appState.pendingConfirm = {
          type: 'LEADER_RECOVER',
          playerIdx: player.idx,
          title: '確認橫置領袖，將全部查克拉翻回正面？',
          confirmLabel: '確認回復',
          payload: {},
        };
        renderCenterStrip();
      });
    }

    el.querySelectorAll('[data-unit-uid]').forEach((node) => {
      const uid = node.dataset.unitUid;
      const owner = Number(node.dataset.owner);
      const unit = engine.findCharacterByUid(uid);
      if (unit) bindCardHover(node, unit.def);
      node.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-char-ability]')) return;
        handleUnitClick(owner, uid);
      });
    });

    el.querySelectorAll('[data-char-ability]').forEach((btn) => {
      btn.addEventListener('click', () => dispatchAction('CHAR_ABILITY', { playerIdx: player.idx, unitUid: btn.dataset.charAbility }));
    });

    el.querySelectorAll('[data-support-uid]').forEach((node) => {
      const uid = node.dataset.supportUid;
      const owner = Number(node.dataset.owner);
      const sup = s.players[owner].supports.find((x) => x.uid === uid);
      // STRICT PRIVACY: Only the owner (who can control this side and has unredacted def) can peek on hover or activate!
      if (sup && !sup.hidden && sup.def && canPlayerControl(owner)) {
        bindCardHover(node, sup.def);
        node.addEventListener('click', () => handleSupportSlotClick(owner, uid));
      }
    });

    el.querySelectorAll('[data-chakra-id]').forEach((node) => {
      bindCardHover(node, NCG.getCard('C-001', appState.rulesetId, appState.cardLang));
    });

    el.querySelectorAll('[data-summon-inspect]').forEach((node) => {
      bindCardHover(node, NCG.getCard('S-001', appState.rulesetId, appState.cardLang));
    });

    el.querySelectorAll('[data-open-trash]').forEach((node) => {
      const topId = node.dataset.trashTopId;
      if (topId) bindCardHover(node, NCG.getCard(topId, appState.rulesetId, appState.cardLang));
      node.addEventListener('click', () => {
        appState.viewingTrashOwner = Number(node.dataset.openTrash);
        renderOverlays();
      });
    });
  }

  function renderCenterStrip() {
    const s = engine.state;
    const strip = document.getElementById('center-strip');
    let hintText = '';

    if (appState.selectedAttacker) hintText = '請點擊「對手 Leader」或「對手橫置角色」宣告攻擊（再點一次取消）';
    else if (appState.pendingLeaderTarget) hintText = '漩渦鳴人領袖技能：請點擊場上 1 張角色卡賦予 +3 POW';
    else if (appState.pendingExSummon) {
      const rem = appState.pendingExSummon.requiredCount - appState.pendingExSummon.selectedUids.length;
      hintText = `EX 登場獻祭：${appState.pendingExSummon.hint}（還需選 ${rem} 張）`;
    } else if (appState.pendingSupportTarget) hintText = `請選擇支援忍術【${appState.pendingSupportTarget.def.support.nameZh}】的目標角色`;
    else if (s.pendingPrompt) hintText = s.pendingPrompt.title;
    else if (s.chain) hintText = `支援介入連鎖中（${s.chain.links.length} 環）— 等待 ${engine.pName(s.chain.priorityPlayer)} 回應`;
    else if (s.players[s.activePlayer].turnsTaken === 1 && s.phase === NCG.PHASES.MAIN) {
      hintText = '第 1 回合無法攻擊：請從左側手牌登場角色或覆蓋支援，完成後點擊「結束回合」';
    } else if (canPlayerControl(s.activePlayer)) {
      hintText = '滑鼠移到任何牌即可在右側看全圖；點左側手牌登場／覆蓋／發動，點綠框角色攻擊';
    } else {
      hintText = appState.mode === 'ONLINE_PVP' ? '等待對手行動中...' : '忍界 AI 行動中...';
    }

    const canEndTurn =
      s.phase === NCG.PHASES.MAIN &&
      !s.chain &&
      !s.battle &&
      !s.pendingPrompt &&
      canPlayerControl(s.activePlayer);

    const hasCancelMode = Boolean(
      appState.selectedAttacker || appState.pendingLeaderTarget || appState.pendingExSummon || appState.pendingSupportTarget
    );

    const modeBadge =
      appState.mode === 'ONLINE_PVP'
        ? `<span class="online-pill">連線房 ${net.roomCode}</span>`
        : appState.mode === 'SANDBOX_2P'
        ? `<span class="phase-pill">自我對戰</span>`
        : `<span class="phase-pill">對戰 AI</span>`;

    const { topIdx, bottomIdx } = getPerspectivePlayers();
    const topP = s.players[topIdx];
    const botP = s.players[bottomIdx];

    // Build Bottom-Right Interactive Confirmation / Chain / Scry / Action Box
    let dockSpecialHtml = '';

    // 1. Suigetsu Scry Prompt right in Bottom-Right Dock (card shown above!)
    if (s.pendingPrompt && s.pendingPrompt.type === 'SCRY_TOP_DECK' && canPlayerControl(s.pendingPrompt.playerIdx)) {
      const pr = s.pendingPrompt;
      dockSpecialHtml = `
        <div class="dock-confirm-box">
          <div class="dock-confirm-title">💧 ${pr.title}</div>
          <div class="dock-confirm-sub">上方預覽為牌組頂的《${pr.topCard.def.nameZh}》，請決定放置位置：</div>
          <div class="dock-confirm-btns">
            <button class="btn btn-primary" id="dock-scry-top">放回牌組最上方</button>
            <button class="btn" id="dock-scry-bottom">置於牌組最下方</button>
          </div>
        </div>
      `;
    }
    // 2. Support Chain / Attack Cut-In Confirmation right in Bottom-Right Dock!
    else if (s.chain && canPlayerControl(s.chain.priorityPlayer) && !appState.pendingSupportTarget) {
      const pi = s.chain.priorityPlayer;
      const valid = engine.getActivatableSupports(pi, s.chain.trigger);
      const isAtkDef = s.chain.trigger === 'ATTACK' && s.battle && s.battle.defenderPlayer === pi;
      const isAtkOff = s.chain.trigger === 'ATTACK' && s.battle && s.battle.attackerPlayer === pi;
      const triggerTitle = isAtkDef
        ? '🛡️ 攻擊介入環節（防守方）'
        : isAtkOff
        ? '⚔️ 攻擊介入環節（攻擊方）'
        : s.chain.trigger === 'LAST_CHANCE'
        ? '⏳ 最終反擊窗口（Last Chance）'
        : '⛓️ 支援連鎖：是否追加介入？';
      const passBtnLabel =
        s.chain.trigger === 'ATTACK'
          ? s.chain.passedCount >= 1
            ? '停止介入 / 結算傷害'
            : '不介入（換對方確認）'
          : '停止介入 / 結算連鎖';
      const stackSummary =
        s.chain.links.length > 0
          ? `<div class="dock-chain-list">${s.chain.links
              .map((l) => `<div>C${l.linkNo} ${engine.pName(l.playerIdx)}：【${l.cardInst.def.support.nameZh}】</div>`)
              .join('')}</div>`
          : '';
      dockSpecialHtml = `
        <div class="dock-confirm-box is-chain">
          <div class="dock-confirm-title">${triggerTitle}</div>
          <div class="dock-confirm-sub">回應方：<strong>${engine.pName(pi)}</strong>（可用查克拉 ${engine.getActiveChakraCount(pi)}）${valid.length === 0 ? ' · 目前無可發動支援' : ''}</div>
          ${stackSummary}
          <div class="dock-confirm-btns">
            ${valid
              .map(
                (sup) =>
                  `<button class="btn btn-primary" data-dock-chain-sup="${sup.uid}">介入：${sup.def.support.nameZh} (${sup.def.support.cost}查)</button>`
              )
              .join('')}
            <button class="btn btn-dark" id="dock-chain-pass">${passBtnLabel}</button>
          </div>
        </div>
      `;
    }
    // 3. Explicit Action Confirmation (Summon / Set / Skill / Recover / End Turn)
    else if (appState.pendingConfirm) {
      const pc = appState.pendingConfirm;
      dockSpecialHtml = `
        <div class="dock-confirm-box">
          <div class="dock-confirm-title">${pc.title}</div>
          <div class="dock-confirm-btns">
            <button class="btn btn-primary" id="dock-confirm-yes">${pc.confirmLabel || '確認'}</button>
            <button class="btn" id="dock-confirm-no">取消</button>
          </div>
        </div>
      `;
    }

    strip.innerHTML = `
      <div class="turn-badge">
        <span>第 ${s.turnNumber} 回合</span>
        <span class="phase-pill">${NCG.PHASE_LABELS[s.phase] || s.phase}</span>
        ${modeBadge}
      </div>
      <div class="right-life-bar">
        <span class="life-chip ${s.activePlayer === bottomIdx ? 'is-turn' : ''}" data-life-chip="${bottomIdx}">我方 ♥${botP.leader.life}</span>
        <span class="life-chip opp ${s.activePlayer === topIdx ? 'is-turn' : ''}" data-life-chip="${topIdx}">對手 ♥${topP.leader.life}</span>
      </div>
      ${dockSpecialHtml || `<div class="action-hint">${hintText}</div>`}
      <div class="center-actions">
        ${hasCancelMode ? `<button class="btn btn-danger" id="btn-cancel-mode">取消</button>` : ''}
        ${
          appState.pendingSupportTarget && appState.pendingSupportTarget.mode === 'TWO_RESTED' && appState.pendingSupportTarget.selectedUids.length > 0
            ? `<button class="btn btn-green" id="btn-confirm-sup-targets">確認 (${appState.pendingSupportTarget.selectedUids.length})</button>`
            : ''
        }
        <button class="btn" id="btn-back-hub">大廳</button>
        ${appState.mode !== 'ONLINE_PVP' ? `<button class="btn" id="btn-arena-restart">重開</button>` : `<button class="btn btn-danger" id="btn-concede">投降</button>`}
        <button class="btn btn-dark" id="btn-end-turn" ${canEndTurn ? '' : 'disabled'}>結束回合 &gt;</button>
      </div>
    `;

    // Bind Bottom-Right Dock Scry / Chain / Confirm handlers
    const scryTopBtn = document.getElementById('dock-scry-top');
    if (scryTopBtn) scryTopBtn.addEventListener('click', () => dispatchAction('RESOLVE_PROMPT', { playerIdx: s.pendingPrompt.playerIdx, answer: 'TOP' }));
    const scryBotBtn = document.getElementById('dock-scry-bottom');
    if (scryBotBtn) scryBotBtn.addEventListener('click', () => dispatchAction('RESOLVE_PROMPT', { playerIdx: s.pendingPrompt.playerIdx, answer: 'BOTTOM' }));

    strip.querySelectorAll('[data-dock-chain-sup]').forEach((btn) => {
      const pi = s.chain.priorityPlayer;
      const valid = engine.getActivatableSupports(pi, s.chain.trigger);
      const sup = valid.find((x) => x.uid === btn.dataset.dockChainSup);
      if (sup) {
        bindCardHover(btn, sup.def);
        btn.addEventListener('click', () => triggerSupportActivationFlow(pi, sup));
      }
    });
    const dockPassBtn = document.getElementById('dock-chain-pass');
    if (dockPassBtn && s.chain) {
      dockPassBtn.addEventListener('click', () => dispatchAction('PASS_CHAIN', { playerIdx: s.chain.priorityPlayer }));
    }

    const confirmYesBtn = document.getElementById('dock-confirm-yes');
    if (confirmYesBtn && appState.pendingConfirm) {
      confirmYesBtn.addEventListener('click', () => {
        const pc = appState.pendingConfirm;
        clearInteractiveModes();
        appState.selectedHandUid = null;
        if (pc.type === 'NORMAL_SUMMON') {
          dispatchAction('NORMAL_SUMMON', { playerIdx: pc.playerIdx, cardUid: pc.payload.cardUid });
        } else if (pc.type === 'SET_SUPPORT') {
          dispatchAction('SET_SUPPORT', { playerIdx: pc.playerIdx, cardUid: pc.payload.cardUid });
        } else if (pc.type === 'HAND_SUPPORT') {
          triggerSupportActivationFlow(pc.playerIdx, pc.payload.card);
        } else if (pc.type === 'LEADER_SKILL') {
          dispatchAction('LEADER_SKILL', { playerIdx: pc.playerIdx });
        } else if (pc.type === 'LEADER_RECOVER') {
          dispatchAction('LEADER_RECOVER', { playerIdx: pc.playerIdx });
        } else if (pc.type === 'END_TURN') {
          dispatchAction('END_TURN', { playerIdx: pc.playerIdx });
        }
      });
    }
    const confirmNoBtn = document.getElementById('dock-confirm-no');
    if (confirmNoBtn) {
      confirmNoBtn.addEventListener('click', () => {
        appState.pendingConfirm = null;
        renderCenterStrip();
      });
    }

    const cancelBtn = document.getElementById('btn-cancel-mode');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { clearInteractiveModes(); renderArena(); });

    const confirmSupBtn = document.getElementById('btn-confirm-sup-targets');
    if (confirmSupBtn) {
      confirmSupBtn.addEventListener('click', () => {
        const pst = appState.pendingSupportTarget;
        appState.pendingSupportTarget = null;
        dispatchAction('ACTIVATE_SUPPORT', { playerIdx: pst.playerIdx, supportUid: pst.supportUid, opts: { targetUids: pst.selectedUids } });
      });
    }

    document.getElementById('btn-back-hub').addEventListener('click', () => switchTab('hub'));
    const restartBtn = document.getElementById('btn-arena-restart');
    if (restartBtn) restartBtn.addEventListener('click', () => startLocalMatch(appState.mode, true));
    const concedeBtn = document.getElementById('btn-concede');
    if (concedeBtn) concedeBtn.addEventListener('click', () => dispatchAction('CONCEDE', { playerIdx: net.getLocalPlayerIdx() }));

    document.getElementById('btn-end-turn').addEventListener('click', () => {
      clearInteractiveModes();
      appState.pendingConfirm = {
        type: 'END_TURN',
        playerIdx: s.activePlayer,
        title: '確認結束本回合並輪到對手？',
        confirmLabel: '確認結束回合',
        payload: {},
      };
      renderCenterStrip();
    });
  }

  // ---- RIGHT COLUMN: Clean Blank Hover Card Preview ----
  function renderRightPreview() {
    const el = document.getElementById('inspector-content');
    if (!el) return;
    const s = engine && engine.state;
    const scryCard =
      s && s.pendingPrompt && s.pendingPrompt.type === 'SCRY_TOP_DECK' && canPlayerControl(s.pendingPrompt.playerIdx) && s.pendingPrompt.topCard
        ? s.pendingPrompt.topCard.def
        : null;
    const raw = appState.hoveredCard || scryCard || appState.pinnedCard;
    if (!raw) {
      el.innerHTML = `<div class="hover-preview-empty">將滑鼠移至任意卡牌<br/>即可在此處顯示整張完整卡面</div>`;
      return;
    }
    const lang = appState.cardLang;
    const card = NCG.getCard(raw.id, appState.rulesetId, lang) || raw;
    const langTitle = lang === 'jp' ? (card.nameJa || card.nameZh) : card.name;
    const jpNotice =
      lang === 'jp' && !card.hasOfficialJpArt
        ? `<div style="font-size:11px;color:#a05a2c;background:#fff6ec;border:1px solid var(--border);border-radius:6px;padding:4px 7px;">官方尚未公開此卡日文數位圖，暫以官方英文版卡圖顯示。</div>`
        : '';
    el.innerHTML = `
      <div class="hover-full-card">
        <div class="hover-full-img">
          <img src="assets/cards/${lang}/${card.id}.webp" alt="${card.nameZh}" />
        </div>
        <div class="inspector-meta">
          <div><strong>${langTitle}</strong>（${card.nameZh} · ${card.id}）</div>
          <div>特徵：${(card.traits || []).join(' / ') || '-'}</div>
          ${jpNotice}
          <div class="inspector-effect">${(card.effectTextZh || '').replace(/\n/g, '<br/>')}</div>
          ${lang === 'en' ? `<div style="font-size:11px;color:var(--muted);">${(card.effectText || '').replace(/\n/g, '<br/>')}</div>` : ''}
        </div>
      </div>
    `;
  }

  // =========================================================
  // ARENA CLICK HANDLERS
  // =========================================================
  function handleLeaderSkillClick(playerIdx) {
    clearInteractiveModes();
    const lDef = engine.state.players[playerIdx].leader.def;
    const lid = lDef.effectId;
    appState.pinnedCard = lDef;
    if (lid === 'LEADER_NARUTO_BUFF' || lid === 'LEADER_NARUTO_STARTER') {
      appState.pendingLeaderTarget = { playerIdx };
      renderArena();
    } else {
      appState.pendingConfirm = {
        type: 'LEADER_SKILL',
        playerIdx,
        title: `確認發動《${lDef.nameZh}》領袖技能？`,
        confirmLabel: '確認發動',
        payload: {},
      };
      renderCenterStrip();
      renderRightPreview();
    }
  }

  function handleLeaderClick(ownerIdx) {
    const s = engine.state;
    if (
      s.pendingPrompt &&
      canPlayerControl(s.pendingPrompt.playerIdx) &&
      s.pendingPrompt.type === 'CHOOSE_TARGET_LEADER_OR_UNIT' &&
      s.pendingPrompt.validUids.includes(`LEADER_${ownerIdx}`)
    ) {
      dispatchAction('RESOLVE_PROMPT', { playerIdx: s.pendingPrompt.playerIdx, answer: `LEADER_${ownerIdx}` });
      return;
    }

    if (appState.selectedAttacker && appState.selectedAttacker.playerIdx !== ownerIdx) {
      const atk = appState.selectedAttacker;
      clearInteractiveModes();
      dispatchAction('ATTACK', {
        playerIdx: atk.playerIdx,
        attack: { attackerKind: atk.kind, attackerUid: atk.uid, targetKind: 'LEADER', targetUid: `LEADER_${ownerIdx}` },
      });
      return;
    }

    if (canPlayerControl(ownerIdx) && engine.canLeaderAttack(ownerIdx)) {
      if (appState.selectedAttacker && appState.selectedAttacker.kind === 'LEADER' && appState.selectedAttacker.playerIdx === ownerIdx) {
        appState.selectedAttacker = null;
      } else {
        clearInteractiveModes();
        appState.selectedAttacker = { kind: 'LEADER', uid: `LEADER_${ownerIdx}`, playerIdx: ownerIdx };
      }
      renderArena();
    }
  }

  function handleUnitClick(ownerIdx, unitUid) {
    const s = engine.state;
    const unit = engine.findCharacterByUid(unitUid);
    if (!unit) return;

    if (
      s.pendingPrompt &&
      canPlayerControl(s.pendingPrompt.playerIdx) &&
      (s.pendingPrompt.type === 'CHOOSE_TARGET_UNIT' || s.pendingPrompt.type === 'CHOOSE_TARGET_LEADER_OR_UNIT') &&
      s.pendingPrompt.validUids.includes(unitUid)
    ) {
      dispatchAction('RESOLVE_PROMPT', { playerIdx: s.pendingPrompt.playerIdx, answer: unitUid });
      return;
    }

    if (appState.pendingLeaderTarget) {
      const pi = appState.pendingLeaderTarget.playerIdx;
      clearInteractiveModes();
      dispatchAction('LEADER_SKILL', { playerIdx: pi, target: { uid: unitUid } });
      return;
    }

    if (appState.pendingExSummon && ownerIdx === appState.pendingExSummon.playerIdx) {
      const pex = appState.pendingExSummon;
      const idx = pex.selectedUids.indexOf(unitUid);
      if (idx !== -1) pex.selectedUids.splice(idx, 1);
      else pex.selectedUids.push(unitUid);

      if (pex.selectedUids.length === pex.requiredCount) {
        const req = NCG.getExSummonRequirements(engine, pex.playerIdx, pex.def);
        const selectedUnits = pex.selectedUids.map((id) => engine.findCharacterByUid(id)).filter(Boolean);
        if (req.validateSelection(selectedUnits)) {
          const { playerIdx, cardUid, selectedUids } = pex;
          clearInteractiveModes();
          dispatchAction('EX_SUMMON', { playerIdx, cardUid, sacrificeUids: selectedUids });
          return;
        } else {
          pex.selectedUids = [];
        }
      }
      renderArena();
      return;
    }

    if (appState.pendingSupportTarget) {
      const pst = appState.pendingSupportTarget;
      if (pst.mode === 'ONE_CHAR' || (pst.mode === 'ONE_NON_EX' && unit.def.type === 'CHARACTER')) {
        clearInteractiveModes();
        dispatchAction('ACTIVATE_SUPPORT', { playerIdx: pst.playerIdx, supportUid: pst.supportUid, opts: { targetUid: unitUid } });
        return;
      }
      if (pst.mode === 'TWO_RESTED' && unit.rested) {
        const i = pst.selectedUids.indexOf(unitUid);
        if (i !== -1) pst.selectedUids.splice(i, 1);
        else if (pst.selectedUids.length < 2) pst.selectedUids.push(unitUid);
        if (pst.selectedUids.length === 2) {
          const { playerIdx, supportUid, selectedUids } = pst;
          clearInteractiveModes();
          dispatchAction('ACTIVATE_SUPPORT', { playerIdx, supportUid, opts: { targetUids: selectedUids } });
          return;
        }
        renderArena();
        return;
      }
    }

    if (appState.selectedAttacker && appState.selectedAttacker.playerIdx !== ownerIdx && unit.rested) {
      const atk = appState.selectedAttacker;
      clearInteractiveModes();
      dispatchAction('ATTACK', {
        playerIdx: atk.playerIdx,
        attack: { attackerKind: atk.kind, attackerUid: atk.uid, targetKind: 'CHARACTER', targetUid: unitUid },
      });
      return;
    }

    if (canPlayerControl(ownerIdx) && engine.canUnitAttack(ownerIdx, unit)) {
      if (appState.selectedAttacker && appState.selectedAttacker.uid === unitUid) appState.selectedAttacker = null;
      else {
        clearInteractiveModes();
        appState.selectedAttacker = { kind: 'CHARACTER', uid: unitUid, playerIdx: ownerIdx };
      }
      renderArena();
    }
  }

  function handleSupportSlotClick(ownerIdx, supportUid) {
    const s = engine.state;
    const context = s.battle ? 'ATTACK' : s.phase === NCG.PHASES.LAST_CHANCE ? 'LAST_CHANCE' : 'MAIN';
    const valid = engine.getActivatableSupports(ownerIdx, context);
    const sup = valid.find((x) => x.uid === supportUid);
    if (!sup) return;
    triggerSupportActivationFlow(ownerIdx, sup);
  }

  function triggerSupportActivationFlow(ownerIdx, sup) {
    const eid = sup.def.effectId;
    const allChars = engine.getAllFieldCharacters();
    if (eid === 'SUPPORT_CHOJI_EXPANSION' && allChars.length > 0) {
      appState.pendingSupportTarget = { playerIdx: ownerIdx, supportUid: sup.uid, def: sup.def, mode: 'ONE_CHAR', selectedUids: [] };
      renderArena();
      return;
    }
    if (eid === 'SUPPORT_HINATA_KO_NON_EX' && allChars.filter((u) => u.def.type === 'CHARACTER').length > 1) {
      appState.pendingSupportTarget = { playerIdx: ownerIdx, supportUid: sup.uid, def: sup.def, mode: 'ONE_NON_EX', selectedUids: [] };
      renderArena();
      return;
    }
    if (eid === 'SUPPORT_SAKURA_BOUNCE' && allChars.length > 1) {
      appState.pendingSupportTarget = { playerIdx: ownerIdx, supportUid: sup.uid, def: sup.def, mode: 'ONE_CHAR', selectedUids: [] };
      renderArena();
      return;
    }
    if (eid === 'SUPPORT_KO_TWO_RESTED' && allChars.filter((u) => u.rested).length > 0) {
      appState.pendingSupportTarget = { playerIdx: ownerIdx, supportUid: sup.uid, def: sup.def, mode: 'TWO_RESTED', selectedUids: [] };
      renderArena();
      return;
    }
    dispatchAction('ACTIVATE_SUPPORT', { playerIdx: ownerIdx, supportUid: sup.uid });
  }

  // =========================================================
  // OVERLAYS (TRASH VIEWER, MULLIGAN, CHAIN CUT-IN, PROMPTS, GAME OVER)
  // =========================================================
  function renderOverlays() {
    const root = document.getElementById('modal-root');
    const s = engine.state;
    root.innerHTML = '';
    if (appState.activeTab !== 'arena') return;
    const lang = appState.cardLang;

    // Trash Viewer Modal
    if (appState.viewingTrashOwner !== null) {
      const owner = s.players[appState.viewingTrashOwner];
      const trashCards = [...owner.trash].reverse();
      root.innerHTML = `
        <div class="modal-backdrop" id="trash-modal-backdrop">
          <div class="modal-box">
            <h2>廢棄區（Trash）— ${owner.name}（共 ${trashCards.length} 張）</h2>
            <p class="modal-hint">最新送入廢棄區的卡牌排在最前面；滑鼠移過可於右側檢視完整卡圖。</p>
            ${
              trashCards.length > 0
                ? `<div class="modal-cards-grid">
                     ${trashCards
                       .map((c) => `<div data-trash-inspect="${c.def.id}">${NCG.renderCardHtml(c.def, { compact: false, cardLang: lang, showCaption: true })}</div>`)
                       .join('')}
                   </div>`
                : `<p class="modal-hint" style="padding:20px 0;text-align:center;">目前廢棄區沒有任何卡牌。</p>`
            }
            <div class="modal-actions">
              <button class="btn btn-dark" id="btn-close-trash">關閉</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('btn-close-trash').addEventListener('click', () => { appState.viewingTrashOwner = null; renderOverlays(); });
      document.getElementById('trash-modal-backdrop').addEventListener('click', (e) => {
        if (e.target.id === 'trash-modal-backdrop') { appState.viewingTrashOwner = null; renderOverlays(); }
      });
      root.querySelectorAll('[data-trash-inspect]').forEach((el) => {
        const def = NCG.getCard(el.dataset.trashInspect, appState.rulesetId, lang);
        bindCardHover(el, def);
      });
      return;
    }

    if (s.winner !== null) {
      const oppMeta = appState.mode === 'ONLINE_PVP' && net ? net.opponentMeta : null;
      const canAddOpp = oppMeta && oppMeta.playerId && !(appState.lobbyData.friends || []).some((f) => f.playerId === oppMeta.playerId);
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box" style="text-align:center;max-width:460px;">
            <h2>${engine.pName(s.winner)} 獲得勝利！</h2>
            <p class="modal-hint">${s.winReason}</p>
            <div class="modal-actions" style="justify-content:center;flex-wrap:wrap;">
              <button class="btn btn-primary" id="modal-rematch">再戰一局</button>
              ${canAddOpp ? `<button class="btn btn-green" id="modal-add-opp">+ 加對手「${oppMeta.nickname || oppMeta.playerId}」為好友</button>` : ''}
              <button class="btn" id="modal-hub">返回首頁大廳</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('modal-rematch').addEventListener('click', () => {
        if (appState.mode === 'ONLINE_PVP' && net.role === 'HOST') startOnlineHostMatch();
        else startLocalMatch(appState.mode, true);
      });
      const addOppBtn = document.getElementById('modal-add-opp');
      if (addOppBtn && oppMeta) {
        addOppBtn.addEventListener('click', () => {
          const res = net.addFriend(oppMeta.playerId, oppMeta.nickname);
          showSocialNotice(res.message);
          addOppBtn.disabled = true;
          addOppBtn.textContent = '已加入好友 ✓';
        });
      }
      document.getElementById('modal-hub').addEventListener('click', () => switchTab('hub'));
      return;
    }

    if (s.phase === NCG.PHASES.MULLIGAN) {
      let pi = null;
      if (appState.mode === 'ONLINE_PVP') {
        const localIdx = net.getLocalPlayerIdx();
        if (!s.players[localIdx].mulliganDone) pi = localIdx;
      } else {
        pi = !s.players[0].mulliganDone ? 0 : !s.players[1].mulliganDone ? 1 : null;
      }
      if (pi !== null && canPlayerControl(pi)) {
        const p = s.players[pi];
        root.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-box">
              <h2>調度手牌（Mulligan）— ${p.name}</h2>
              <p class="modal-hint">檢視你的 5 張起始手牌：選擇直接開局，或將這 5 張放回牌組最下方、抽出新 5 張手牌後重新洗牌（限一次）。</p>
              <div class="modal-cards-grid">
                ${p.hand.map((c) => NCG.renderCardHtml(c.def, { compact: false, cardLang: lang, showCaption: true })).join('')}
              </div>
              <div class="modal-actions">
                <button class="btn" id="btn-mulligan-redraw">放回牌底並重抽 5 張</button>
                <button class="btn btn-primary" id="btn-mulligan-keep">保留手牌，開始對戰</button>
              </div>
            </div>
          </div>
        `;
        document.getElementById('btn-mulligan-redraw').addEventListener('click', () => dispatchAction('MULLIGAN', { playerIdx: pi, redraw: true }));
        document.getElementById('btn-mulligan-keep').addEventListener('click', () => dispatchAction('MULLIGAN', { playerIdx: pi, redraw: false }));
        return;
      }
    }

    if (s.pendingPrompt && canPlayerControl(s.pendingPrompt.playerIdx)) {
      const pr = s.pendingPrompt;
      if (pr.type === 'CHOOSE_HAND_TO_TOP_DECK' || pr.type === 'CHOOSE_HAND_TO_TRASH' || pr.type === 'CHOOSE_HAND_TO_EXILE') {
        const p = s.players[pr.playerIdx];
        root.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-box">
              <h2>${pr.title}</h2>
              <p class="modal-hint">${pr.hint}</p>
              <div class="modal-cards-grid">
                ${p.hand
                  .map((c) => `<div data-pick-hand="${c.uid}">${NCG.renderCardHtml(c.def, { compact: false, cardLang: lang, selectable: true, showCaption: true })}</div>`)
                  .join('')}
              </div>
            </div>
          </div>
        `;
        root.querySelectorAll('[data-pick-hand]').forEach((el) => {
          el.addEventListener('click', () => dispatchAction('RESOLVE_PROMPT', { playerIdx: pr.playerIdx, answer: el.dataset.pickHand }));
        });
        return;
      }

      if (pr.type === 'CHOOSE_CARD_FROM_LIST') {
        root.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-box">
              <h2>${pr.title}</h2>
              <p class="modal-hint">${pr.hint}</p>
              <div class="modal-cards-grid">
                ${pr.options
                  .map(
                    (opt) =>
                      `<div data-pick-list="${opt.uid}">${NCG.renderCardHtml(opt.def, {
                        compact: false,
                        cardLang: lang,
                        selectable: true,
                        showCaption: true,
                        badgeText: opt.label,
                      })}</div>`
                  )
                  .join('')}
              </div>
              ${
                pr.optional
                  ? `<div class="modal-actions"><button class="btn" id="btn-pick-skip">不登場（跳過）</button></div>`
                  : ''
              }
            </div>
          </div>
        `;
        root.querySelectorAll('[data-pick-list]').forEach((el) => {
          el.addEventListener('click', () => dispatchAction('RESOLVE_PROMPT', { playerIdx: pr.playerIdx, answer: el.dataset.pickList }));
        });
        const skipBtn = document.getElementById('btn-pick-skip');
        if (skipBtn) skipBtn.addEventListener('click', () => dispatchAction('RESOLVE_PROMPT', { playerIdx: pr.playerIdx, answer: null }));
        return;
      }

      // SCRY_TOP_DECK & Chain Cut-In are handled cleanly in the Bottom-Right Dock (#center-strip) without blocking the board!
    }
  }

  // =========================================================
  // VIEW 3: CARD LIBRARY
  // =========================================================
  function renderGallery() {
    const container = document.getElementById('view-gallery');
    const lang = appState.cardLang;
    const allCards = NCG.getAllCards(appState.rulesetId, lang);
    const filtered = allCards.filter((c) => {
      if (appState.galleryColor !== 'ALL' && c.color !== appState.galleryColor) return false;
      if (appState.galleryType !== 'ALL' && c.type !== appState.galleryType) return false;
      if (appState.galleryQuery) {
        const q = appState.galleryQuery.toLowerCase();
        const hay = `${c.id} ${c.name} ${c.nameZh} ${c.nameJa || ''} ${(c.traits || []).join(' ')} ${c.effectText} ${c.effectTextZh}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const selected = NCG.getCard(appState.gallerySelectedId, appState.rulesetId, lang) || filtered[0] || allCards[0];
    const jpReadyCount = allCards.filter((c) => c.hasOfficialJpArt).length;

    container.innerHTML = `
      <div class="filter-bar">
        <input class="search-input" id="gal-search" placeholder="搜尋卡號、名稱、忍術或特徵..." value="${appState.galleryQuery}" />
        <select class="select-ctrl" id="gal-color">
          <option value="ALL" ${appState.galleryColor === 'ALL' ? 'selected' : ''}>全部顏色</option>
          <option value="RED" ${appState.galleryColor === 'RED' ? 'selected' : ''}>紅（木葉／鳴人）</option>
          <option value="BLUE" ${appState.galleryColor === 'BLUE' ? 'selected' : ''}>藍（宇智波／鷹）</option>
          <option value="GREEN" ${appState.galleryColor === 'GREEN' ? 'selected' : ''}>綠（砂隱／我愛羅）</option>
          <option value="COLORLESS" ${appState.galleryColor === 'COLORLESS' ? 'selected' : ''}>資源卡（查克拉／登場卡）</option>
        </select>
        <select class="select-ctrl" id="gal-type">
          <option value="ALL" ${appState.galleryType === 'ALL' ? 'selected' : ''}>全部卡種</option>
          <option value="LEADER" ${appState.galleryType === 'LEADER' ? 'selected' : ''}>Leader 領袖</option>
          <option value="CHARACTER" ${appState.galleryType === 'CHARACTER' ? 'selected' : ''}>角色卡</option>
          <option value="EX_CHARACTER" ${appState.galleryType === 'EX_CHARACTER' ? 'selected' : ''}>EX 角色卡</option>
          <option value="CHAKRA" ${appState.galleryType === 'CHAKRA' ? 'selected' : ''}>查克拉卡</option>
          <option value="SUMMON" ${appState.galleryType === 'SUMMON' ? 'selected' : ''}>登場卡</option>
        </select>
        <span style="font-size:12px;color:var(--muted);">
          顯示 ${filtered.length} / ${allCards.length} 張 · ${lang === 'jp' ? `日文版 JP（官方日文原圖 ${jpReadyCount} 張）` : '英文版 EN（31 張全套完整原圖）'}
        </span>
      </div>

      <div class="deckbuilder-layout">
        <div class="gallery-grid">
          ${filtered
            .map(
              (c) =>
                `<div data-gal-card="${c.id}">${NCG.renderCardHtml(c, {
                  compact: false,
                  cardLang: lang,
                  showCaption: true,
                  selected: selected && selected.id === c.id,
                })}</div>`
            )
            .join('')}
        </div>

        <div class="side-panel" style="position:sticky;top:54px;">
          <h3>卡牌詳情（${lang === 'jp' ? '日文版 JP' : '英文版 EN'}）</h3>
          ${selected ? `<div class="inspector-card-preview">${NCG.renderCardHtml(selected, { compact: false, cardLang: lang })}</div>` : ''}
          ${
            selected
              ? `<div class="inspector-meta">
                   <div><strong>${lang === 'jp' ? (selected.nameJa || selected.nameZh) : selected.name}</strong>（${selected.nameZh}）</div>
                   <div>卡號：${selected.id} · 稀有度：${selected.rarity} · 顏色：${selected.color}</div>
                   <div>特徵：${(selected.traits || []).join(' / ') || '-'}</div>
                   ${
                     lang === 'jp' && !selected.hasOfficialJpArt
                       ? `<div style="font-size:11.5px;color:#a05a2c;background:#fff6ec;border:1px solid var(--border);border-radius:6px;padding:5px 8px;">萬代官方尚未公開此卡日文數位掃描圖，暫以官方英文版卡圖顯示。</div>`
                       : ''
                   }
                   <div class="inspector-effect">${(selected.effectTextZh || '').replace(/\n/g, '<br/>')}</div>
                   ${lang === 'en' ? `<div style="font-size:11.5px;color:var(--muted);">${(selected.effectText || '').replace(/\n/g, '<br/>')}</div>` : ''}
                 </div>`
              : ''
          }
        </div>
      </div>
    `;

    document.getElementById('gal-search').addEventListener('input', (e) => { appState.galleryQuery = e.target.value; renderGallery(); });
    document.getElementById('gal-color').addEventListener('change', (e) => { appState.galleryColor = e.target.value; renderGallery(); });
    document.getElementById('gal-type').addEventListener('change', (e) => { appState.galleryType = e.target.value; renderGallery(); });
    container.querySelectorAll('[data-gal-card]').forEach((el) => {
      el.addEventListener('click', () => { appState.gallerySelectedId = el.dataset.galCard; renderGallery(); });
    });
  }

  // =========================================================
  // VIEW 4: DECK BUILDER
  // =========================================================
  function renderDeckBuilder() {
    const container = document.getElementById('view-deckbuilder');
    const lang = appState.cardLang;
    const allCards = NCG.getAllCards(appState.rulesetId, lang);
    const leaders = allCards.filter((c) => c.type === 'LEADER');
    const leader = NCG.getCard(appState.builderLeaderId, appState.rulesetId, lang);
    const pool = allCards.filter((c) => {
      if (c.type !== 'CHARACTER' && c.type !== 'EX_CHARACTER') return false;
      if (appState.builderSearch) {
        const q = appState.builderSearch.toLowerCase();
        return `${c.id} ${c.name} ${c.nameZh} ${c.nameJa || ''}`.toLowerCase().includes(q);
      }
      return true;
    });

    const totalCards = Object.values(appState.builderCounts).reduce((a, b) => a + b, 0);
    const colorMismatch = Object.entries(appState.builderCounts).some(([id, cnt]) => {
      if (cnt <= 0) return false;
      const def = NCG.getCard(id, appState.rulesetId, lang);
      return leader.color !== 'GREEN' && def.color !== leader.color;
    });
    const isValidSize = totalCards === 30 || totalCards === 50;

    container.innerHTML = `
      <div class="filter-bar">
        <input class="search-input" id="db-search" placeholder="搜尋可加入的角色卡..." value="${appState.builderSearch}" />
        <select class="select-ctrl" id="db-leader">
          ${leaders.map((l) => `<option value="${l.id}" ${l.id === appState.builderLeaderId ? 'selected' : ''}>Leader：${l.id} ${l.nameZh} (${l.color} · LIFE ${l.stats.life})</option>`).join('')}
        </select>
        <button class="btn" id="db-load-red">載入紅・鳴人範本</button>
        <button class="btn" id="db-load-blue">載入藍・佐助範本</button>
        <button class="btn btn-danger" id="db-clear">清空</button>
      </div>

      <div class="deckbuilder-layout">
        <div class="gallery-grid">
          ${pool
            .map((c) => {
              const cnt = appState.builderCounts[c.id] || 0;
              const disabledColor = leader.color !== 'GREEN' && c.color !== leader.color;
              return `
                <div style="opacity:${disabledColor ? 0.35 : 1};">
                  ${NCG.renderCardHtml(c, { compact: false, cardLang: lang, showCaption: true, badgeText: cnt > 0 ? `×${cnt}` : '' })}
                  <div style="display:flex;gap:5px;margin-top:5px;">
                    <button class="btn" style="flex:1;padding:4px;" data-db-minus="${c.id}" ${cnt <= 0 ? 'disabled' : ''}>-</button>
                    <button class="btn btn-dark" style="flex:1;padding:4px;" data-db-plus="${c.id}" ${cnt >= 4 || disabledColor ? 'disabled' : ''}>+ (${cnt}/4)</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="side-panel" style="position:sticky;top:68px;">
          <h3>牌組配置（${totalCards} 張）</h3>
          <input class="text-input" id="db-name" style="width:100%;margin-bottom:8px;" value="${appState.builderDeckName}" placeholder="輸入牌組名稱..." />
          <div style="font-size:12px;margin-bottom:10px;color:${isValidSize && !colorMismatch ? '#2e8b57' : '#b45309'};">
            ${isValidSize ? '張數合格（30 張試玩制／50 張標準制）' : '建議構築 30 張（試玩制）或 50 張（標準制）'}
            ${colorMismatch ? '<br/>含有與領袖不同色的卡牌！' : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;max-height:260px;overflow-y:auto;margin-bottom:10px;font-size:12px;">
            ${Object.entries(appState.builderCounts)
              .filter(([, cnt]) => cnt > 0)
              .map(([id, cnt]) => {
                const def = NCG.getCard(id, appState.rulesetId, lang);
                return `<div style="display:flex;justify-content:space-between;background:var(--bg-warm);border:1px solid var(--border);padding:5px 8px;border-radius:6px;">
                          <span>${def.id} ${def.nameZh}</span>
                          <strong>× ${cnt}</strong>
                        </div>`;
              })
              .join('') || '<div style="color:var(--muted);">尚未加入卡牌</div>'}
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button class="btn btn-dark" id="db-save-deck" ${totalCards < 15 || colorMismatch ? 'disabled' : ''}>儲存至我的牌組清單</button>
            <button class="btn btn-primary" id="db-play-ai" ${totalCards < 15 || colorMismatch ? 'disabled' : ''}>裝備並開始練習</button>
            <button class="btn" id="db-export-code">複製牌組代碼 (JSON)</button>
          </div>
          ${
            appState.savedDecks.length > 0
              ? `<h3 style="margin-top:14px;">已儲存牌組（${appState.savedDecks.length}）</h3>
                 <div style="display:flex;flex-direction:column;gap:5px;">
                   ${appState.savedDecks
                     .map(
                       (d) =>
                         `<div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg-warm);border:1px solid var(--border);padding:5px 8px;border-radius:6px;font-size:12px;">
                            <span>${d.name}</span>
                            <div style="display:flex;gap:4px;">
                              <button class="btn" style="padding:2px 6px;font-size:11px;" data-load-saved="${d.id}">載入</button>
                              <button class="btn btn-danger" style="padding:2px 6px;font-size:11px;" data-del-saved="${d.id}">刪</button>
                            </div>
                          </div>`
                     )
                     .join('')}
                 </div>`
              : ''
          }
        </div>
      </div>
    `;

    document.getElementById('db-search').addEventListener('input', (e) => { appState.builderSearch = e.target.value; renderDeckBuilder(); });
    document.getElementById('db-name').addEventListener('input', (e) => { appState.builderDeckName = e.target.value; });
    document.getElementById('db-leader').addEventListener('change', (e) => { appState.builderLeaderId = e.target.value; renderDeckBuilder(); });
    document.getElementById('db-load-red').addEventListener('click', () => {
      appState.builderLeaderId = 'N-001';
      appState.builderCounts = {};
      NCG.PRESET_DECKS.DEMO_RED_NARUTO.cards.forEach((x) => (appState.builderCounts[x.id] = x.count));
      renderDeckBuilder();
    });
    document.getElementById('db-load-blue').addEventListener('click', () => {
      appState.builderLeaderId = 'N-012';
      appState.builderCounts = {};
      NCG.PRESET_DECKS.DEMO_BLUE_SASUKE.cards.forEach((x) => (appState.builderCounts[x.id] = x.count));
      renderDeckBuilder();
    });
    document.getElementById('db-clear').addEventListener('click', () => { appState.builderCounts = {}; renderDeckBuilder(); });

    container.querySelectorAll('[data-db-plus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.dbPlus;
        appState.builderCounts[id] = Math.min(4, (appState.builderCounts[id] || 0) + 1);
        renderDeckBuilder();
      });
    });
    container.querySelectorAll('[data-db-minus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.dbMinus;
        appState.builderCounts[id] = Math.max(0, (appState.builderCounts[id] || 0) - 1);
        renderDeckBuilder();
      });
    });

    const buildCurrentDeckObj = () => ({
      id: `SAVED_${Date.now()}`,
      name: (appState.builderDeckName || `${leader.nameZh} 牌組`).trim(),
      color: leader.color,
      leaderId: leader.id,
      cards: Object.entries(appState.builderCounts).filter(([, cnt]) => cnt > 0).map(([id, count]) => ({ id, count })),
    });

    document.getElementById('db-save-deck').addEventListener('click', () => {
      const obj = buildCurrentDeckObj();
      appState.savedDecks.unshift(obj);
      persistSavedDecks(appState.savedDecks);
      appState.p0DeckId = obj.id;
      renderDeckBuilder();
      renderHub();
    });

    document.getElementById('db-play-ai').addEventListener('click', () => {
      const obj = buildCurrentDeckObj();
      appState.savedDecks = [obj, ...appState.savedDecks.filter((d) => d.name !== obj.name)];
      persistSavedDecks(appState.savedDecks);
      appState.p0DeckId = obj.id;
      startLocalMatch('VS_AI', true);
    });

    document.getElementById('db-export-code').addEventListener('click', (e) => {
      const code = JSON.stringify(buildCurrentDeckObj());
      navigator.clipboard && navigator.clipboard.writeText(code);
      e.target.textContent = '已複製牌組 JSON！';
    });

    container.querySelectorAll('[data-load-saved]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = appState.savedDecks.find((d) => d.id === btn.dataset.loadSaved);
        if (!found) return;
        appState.builderDeckName = found.name;
        appState.builderLeaderId = found.leaderId;
        appState.builderCounts = {};
        found.cards.forEach((x) => (appState.builderCounts[x.id] = x.count));
        renderDeckBuilder();
      });
    });

    container.querySelectorAll('[data-del-saved]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.savedDecks = appState.savedDecks.filter((d) => d.id !== btn.dataset.delSaved);
        persistSavedDecks(appState.savedDecks);
        renderDeckBuilder();
      });
    });
  }

  // =========================================================
  // VIEW 5: RULES REFERENCE
  // =========================================================
  function renderRulesTab() {
    document.getElementById('view-rules').innerHTML = `
      <div class="rules-doc-grid">
        <div class="rules-card">
          <h3>0. 雙桌墊三排區域擺放配置</h3>
          <ul>
            <li><strong>最上排（第 1 排）：角色區</strong> — <strong>不限張數</strong>，正面朝上對陣對手。</li>
            <li><strong>第二排（由左到右）</strong>：<strong>覆蓋區 ×5（只限 5 張，背面蓋牌）</strong> → <strong>Leader 卡</strong> → <strong>牌組（背面疊放）</strong>。</li>
            <li><strong>最下排（由左到右）</strong>：<strong>查克拉卡 ×5（基本 C-001，消費翻橘色背面）</strong> → <strong>登場卡 ×1（S-001，通常登場橫置 90°）</strong> → <strong>廢棄區（點擊檢視）</strong>。</li>
            <li><strong>左欄</strong>：上方對手手牌、中間對戰對話框、下方可滑動選取的我方手牌；<strong>右欄</strong>：滑鼠移到任一張牌時顯示整張完整卡圖。</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>1. 回合流程與抽牌規則</h3>
          <ul>
            <li><strong>重置階段</strong>：橫置 Leader、角色與登場卡轉回直立；<strong>查克拉不會自動翻回正面</strong>。</li>
            <li><strong>抽牌階段</strong>：<strong>通常每回合抽 2 張</strong>；先攻首回合只抽 1 張，後攻首回合抽 2 張。</li>
            <li><strong>首回合限制</strong>：雙方各自第 1 回合皆不可攻擊（即使具備「疾走 / Rush」亦不可）。</li>
            <li><strong>領袖回復</strong>：第 2 回合起可橫置直立中的 Leader，將所有背面查克拉翻回正面。</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>2. 戰鬥、傷害與勝利條件</h3>
          <ul>
            <li><strong>攻擊 Leader</strong>：以攻擊者的 DMG 扣除對手 LIFE。</li>
            <li><strong>攻擊橫置角色</strong>：從受擊角色 HP 扣除攻擊者 POW；同回合傷害累積，降至 0 以下即 KO 送入廢棄區；攻擊方不受反擊傷害。</li>
            <li><strong>結束恢復</strong>：每個玩家的回合結束完成時，存活角色 HP 恢復原值。</li>
            <li><strong>勝利條件</strong>：對手 LIFE 降為 0，或<strong>對手牌組剩 0 張時</strong>立即獲勝。</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>3. 支援介入與倒序結算 (LIFO)</h3>
          <ul>
            <li><strong>自己的回合可直接從手牌發動支援</strong>；<strong>對手回合只能使用已覆蓋於覆蓋區的卡</strong>。</li>
            <li><strong>輪流介入 & 倒序結算</strong>：雙方輪流確認是否追加支援，由最後發動的支援開始依序往前處理。</li>
            <li><strong>快攻 (Quick)</strong>：可在各時機介入（包含結束回合前的 Last Chance 窗口）。</li>
            <li><strong>發動對象與效果登場</strong>：支援卡冒號（:）前標註選擇對象時（如丁次、雛田、小櫻），場上須有合法目標才可發動；經由效果登場的角色亦會觸發【登場時】效果（除非標明效果無效化，如鳴人 EX）。ST02 佐助領袖技能會將手牌送入獨立的<strong>除外區 (Exile)</strong>。</li>
          </ul>
        </div>
      </div>
    `;
  }

  window.addEventListener('DOMContentLoaded', init);
})(window);
