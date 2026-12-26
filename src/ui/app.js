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
  const t = (key, vars) => (typeof NCG.t === 'function' ? NCG.t(key, vars) : key);
  const cardName = (def) => (typeof NCG.getCardDisplayName === 'function' ? NCG.getCardDisplayName(def) : def ? def.nameZh : '');
  const deckName = (d) => (typeof NCG.getDeckDisplayName === 'function' ? NCG.getDeckDisplayName(d) : d ? d.name : '');
  const phaseText = (ph) => (typeof NCG.getPhaseLabel === 'function' ? NCG.getPhaseLabel(ph) : ph);
  const playerLabel = (p) =>
    typeof NCG.getPlayerDisplayName === 'function'
      ? NCG.getPlayerDisplayName(p, engine && engine.state ? engine.state.mode : appState.mode)
      : p
      ? p.name
      : '';
  const logText = (raw) => (typeof NCG.translateLogText === 'function' ? NCG.translateLogText(raw) : raw);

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
    if (auth && auth.hasSession()) {
      auth.saveDecks(decks);
    }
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

    // Auth & Account UI state
    authModalOpen: false,
    authModalTab: 'login', // 'login' | 'register'
    authSelectedAvatar: 'N-001',
    authError: '',
    authSwitchMode: false,
    matchResultRecorded: false,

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
  let auth = null;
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

  function recordMatchResultIfNeeded(state) {
    if (!state || state.winner === null || appState.matchResultRecorded || !auth || !auth.hasSession()) return;
    if (state.mode === 'SANDBOX_2P') return;
    appState.matchResultRecorded = true;
    const localIdx = state.mode === 'ONLINE_PVP' && net ? net.getLocalPlayerIdx() : 0;
    auth.recordMatch(state.winner === localIdx);
    renderAccountPill();
  }

  function init() {
    auth = new NCG.AuthManager();

    engine = new NCG.NarutoGameEngine({
      stepByStepChain: true,
      onStateChange: (state) => {
        const curActor = state
          ? state.pendingPrompt
            ? state.pendingPrompt.playerIdx
            : state.chain
            ? state.chain.priorityPlayer
            : state.activePlayer
          : 0;
        if (appState.lastActingPlayer !== curActor) {
          appState.lastActingPlayer = curActor;
          appState.hoveredCard = null;
          appState.pinnedCard = null;
          appState.selectedHandUid = null;
        }
        recordMatchResultIfNeeded(state);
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
          NCG.playBattleAnim(ev, { activeHandIdx, topIdx, cardLang: appState.cardLang });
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
      onPeerConnected: ({ role, roomCode, rulesetId, opponent }) => {
        if (rulesetId && NCG.RULESETS[rulesetId]) {
          appState.rulesetId = rulesetId;
          const sel = document.getElementById('ruleset-select');
          if (sel) sel.value = rulesetId;
        }
        appState.mode = 'ONLINE_PVP';
        appState.matchResultRecorded = false;
        appState.queueState = { searching: false, message: '' };
        if (role === 'HOST') startOnlineHostMatch();
        switchTab('arena');
        renderSocialToasts();

        if (typeof NCG.playMatchFoundAnim === 'function') {
          const myDeck = getDeckConfig(appState.p0DeckId);
          const myProf = net ? net.getProfile() : { nickname: '我方' };
          const oppName = (opponent && opponent.nickname) || (net && net.opponentMeta && net.opponentMeta.nickname) || '線上對手';
          const oppLeaderId =
            (opponent && opponent.leaderId) ||
            (net && net.opponentMeta && net.opponentMeta.leaderId) ||
            (role === 'HOST' && appState.guestReceivedDeck && appState.guestReceivedDeck.leaderId) ||
            'N-012';
          NCG.playMatchFoundAnim({
            myName: myProf.nickname,
            myLeaderId: (myDeck && myDeck.leaderId) || 'N-001',
            oppName,
            oppLeaderId,
            roomCode: roomCode || (net && net.roomCode) || '',
            cardLang: appState.cardLang,
          });
        }
      },
      onStateSync: (remoteState) => {
        appState.mode = 'ONLINE_PVP';
        engine.state = remoteState;
        recordMatchResultIfNeeded(remoteState);
        clearInteractiveModes();
        if (appState.activeTab !== 'arena') {
          switchTab('arena');
        } else {
          renderArena();
        }
        if (appState.activeTab === 'arena' && remoteState && Array.isArray(remoteState.lastVfxEvents) && typeof NCG.playBattleAnim === 'function') {
          const { topIdx, bottomIdx } = getPerspectivePlayers();
          remoteState.lastVfxEvents.forEach((ev) => {
            if (ev && ev._seq > appState.lastPlayedVfxSeq) {
              appState.lastPlayedVfxSeq = ev._seq;
              NCG.playBattleAnim(ev, { activeHandIdx: bottomIdx, topIdx, cardLang: appState.cardLang });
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
      onFriendsChanged: (friendsList) => {
        if (auth && auth.hasSession()) auth.saveFriends(friendsList);
      },
    });

    const params = new URLSearchParams(window.location.search);
    const inviteRoom = params.get('room');
    if (inviteRoom) appState.joinRoomInput = inviteRoom.toUpperCase();

    if (auth.hasSession()) {
      applyAuthSessionToApp(auth.getSession(), true);
    } else {
      appState.authModalOpen = true;
    }

    const initDeck = getDeckConfig(appState.p0DeckId);
    const initLeader = NCG.getCard(initDeck.leaderId, appState.rulesetId, appState.cardLang);
    net.setLeaderMeta(initLeader ? initLeader.nameZh : '');
    net.initLobby({ wsUrl: appState.wsServerUrl });

    bindTopControls();
    applyStaticI18n();
    startLocalMatch('VS_AI', false);
    renderAccountPill();
    renderAuthModal();
    renderHub();
    renderSocialToasts();
    renderGallery();
    renderDeckBuilder();
    renderRulesTab();
  }

  function applyStaticI18n() {
    document.title = t('pageTitle');
    document.documentElement.lang = NCG.getUiLang() === 'ja' ? 'ja' : NCG.getUiLang() === 'en' ? 'en' : 'zh-Hant';
    const brandTitle = document.getElementById('brand-title');
    if (brandTitle) brandTitle.textContent = t('brandTitle');
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    const uiSel = document.getElementById('ui-lang-select');
    if (uiSel) {
      uiSel.value = NCG.getUiLang();
      uiSel.title = t('uiLangTitle');
    }
    const artToggle = document.getElementById('card-art-toggle');
    if (artToggle) artToggle.title = t('cardArtTitle');
    const ruleSel = document.getElementById('ruleset-select');
    if (ruleSel) ruleSel.title = t('rulesetTitle');
  }

  function setUiLang(lang) {
    NCG.setUiLang(lang);
    applyStaticI18n();
    updateDuelHeaderStatus();
    renderAccountPill();
    renderAuthModal();
    renderHub();
    renderArena();
    renderGallery();
    renderDeckBuilder();
    renderRulesTab();
    renderSocialToasts();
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
            <strong>${t('toastDuelInviteTitle')}</strong>
            <span>${t('toastDuelInviteBody', { name: inv.fromName, id: inv.fromId })}</span>
          </div>
          <div class="social-toast-actions">
            <button class="btn btn-primary" data-accept-invite="${inv.roomCode}">${t('toastAcceptDuel')}</button>
            <button class="btn" data-decline-invite="${inv.roomCode}">${t('toastDecline')}</button>
          </div>
        </div>
      `);
    });

    reqs.forEach((r) => {
      items.push(`
        <div class="social-toast request">
          <div class="social-toast-body">
            <strong>${t('toastFriendReqTitle')}</strong>
            <span>${t('toastFriendReqBody', { name: r.fromName, id: r.fromId })}</span>
          </div>
          <div class="social-toast-actions">
            <button class="btn btn-green" data-accept-friend="${r.fromId}" data-accept-name="${r.fromName}">${t('acceptBtn')}</button>
            <button class="btn" data-decline-friend="${r.fromId}">${t('ignoreBtn')}</button>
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
    document.getElementById('brand-home').addEventListener('click', () => returnToLobbyPage());

    const acctBtn = document.getElementById('btn-open-account');
    if (acctBtn) {
      acctBtn.addEventListener('click', () => {
        appState.authModalOpen = true;
        appState.authSwitchMode = false;
        appState.authError = '';
        renderAuthModal();
      });
    }

    const duelBackBtn = document.getElementById('btn-duel-back-lobby');
    if (duelBackBtn) {
      duelBackBtn.addEventListener('click', () => returnToLobbyPage());
    }

    const duelRulesBtn = document.getElementById('btn-duel-rules-modal');
    if (duelRulesBtn) {
      duelRulesBtn.addEventListener('click', () => {
        appState.viewingQuickRules = true;
        renderOverlays();
      });
    }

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

    window.addEventListener('hashchange', () => {
      const h = (location.hash || '').replace(/^#\/?/, '');
      if (h === 'lobby' && appState.activeTab === 'arena') {
        returnToLobbyPage(true);
      } else if (['gallery', 'deckbuilder', 'rules'].includes(h) && appState.activeTab !== h) {
        switchTab(h, true);
      }
    });

    document.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === appState.cardLang);
      btn.addEventListener('click', () => setCardLang(btn.dataset.lang));
    });

    const uiLangSel = document.getElementById('ui-lang-select');
    if (uiLangSel) {
      uiLangSel.value = NCG.getUiLang();
      uiLangSel.addEventListener('change', (e) => setUiLang(e.target.value));
    }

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
    renderAccountPill();
    renderAuthModal();
    renderHub();
    renderArena();
    renderGallery();
    renderDeckBuilder();
  }

  function returnToLobbyPage(fromHash = false) {
    if (ai) ai.stop();
    clearInteractiveModes();
    appState.viewingQuickRules = false;
    if (appState.mode === 'ONLINE_PVP' && net && net.connected) {
      net.disconnect();
    }
    switchTab('hub', fromHash);
  }

  function updateDuelHeaderStatus() {
    const el = document.getElementById('duel-header-status');
    if (!el) return;
    if (appState.mode === 'ONLINE_PVP') {
      el.textContent = t('duelHeaderOnline', { code: (net && net.roomCode) || appState.onlineStatus.roomCode || '---' });
    } else if (appState.mode === 'SANDBOX_2P') {
      el.textContent = t('duelHeaderSolo');
    } else {
      el.textContent = t('duelHeaderAi');
    }
  }

  function switchTab(tabId, skipHash = false) {
    appState.activeTab = tabId;
    const isDuelPage = tabId === 'arena';
    document.body.classList.toggle('page-mode-duel', isDuelPage);
    document.body.classList.toggle('page-mode-lobby', !isDuelPage);

    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('.view-section').forEach((sec) => sec.classList.toggle('active', sec.id === `view-${tabId}`));

    if (!skipHash) {
      const targetHash = isDuelPage ? '#/duel' : tabId === 'hub' ? '#/lobby' : `#/${tabId}`;
      if (location.hash !== targetHash) {
        try { history.replaceState(null, '', targetHash); } catch {}
      }
    }

    if (!isDuelPage) {
      appState.viewingTrashOwner = null;
      appState.viewingQuickRules = false;
      const modalRoot = document.getElementById('modal-root');
      if (modalRoot) modalRoot.innerHTML = '';
    } else {
      updateDuelHeaderStatus();
    }

    if (tabId === 'hub') renderHub();
    if (tabId === 'arena') renderArena();
    if (tabId === 'gallery') renderGallery();
    if (tabId === 'deckbuilder') renderDeckBuilder();
    if (tabId === 'rules') renderRulesTab();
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
    appState.matchResultRecorded = false;
    clearInteractiveModes();
    appState.selectedHandUid = null;
    appState.hoveredCard = null;
    appState.pinnedCard = null;
    appState.viewingTrashOwner = null;
    appState.viewingQuickRules = false;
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
    appState.matchResultRecorded = false;
    clearInteractiveModes();
    appState.selectedHandUid = null;
    appState.hoveredCard = null;
    appState.pinnedCard = null;
    appState.viewingTrashOwner = null;
    appState.viewingQuickRules = false;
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
      case 'REQUEST_STATE_SYNC':
        if (appState.mode === 'ONLINE_PVP' && net && net.role === 'HOST' && engine.state) {
          net.broadcastState(engine.state);
        }
        break;
      case 'REQUEST_REMATCH':
        if (appState.mode === 'ONLINE_PVP' && net && net.role === 'HOST') {
          startOnlineHostMatch();
        }
        break;
      case 'MULLIGAN': engine.performMulligan(pi, args.redraw); break;
      case 'NORMAL_SUMMON': engine.normalSummon(pi, args.cardUid); break;
      case 'EX_SUMMON': engine.exSummon(pi, args.cardUid, args.sacrificeUids); break;
      case 'SET_SUPPORT': engine.setSupport(pi, args.cardUid); break;
      case 'ACTIVATE_SUPPORT': engine.activateSupport(pi, args.supportUid, args.opts || {}); break;
      case 'PASS_CHAIN': engine.passChainPriority(pi); break;
      case 'STEP_CHAIN_RESOLVE': engine.resolveNextChainLink(); break;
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

  function getCurrentActingPlayer() {
    const s = engine && engine.state;
    if (!s) return 0;
    if (s.pendingPrompt) return s.pendingPrompt.playerIdx;
    if (s.chain) return s.chain.priorityPlayer;
    return s.activePlayer;
  }

  // Strict Hidden-Zone Privacy:
  // - ONLINE_PVP: only local player sees own face-down set supports.
  // - VS_AI: only human (player 0) sees own face-down set supports.
  // - SANDBOX_2P: only the current acting player sees their own face-down set supports (NEVER opponent's!).
  function canPeekPrivateZone(ownerIdx) {
    if (appState.mode === 'ONLINE_PVP') return Boolean(net && net.getLocalPlayerIdx() === ownerIdx);
    if (appState.mode === 'SANDBOX_2P') return getCurrentActingPlayer() === ownerIdx;
    return ownerIdx === 0;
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
    el.addEventListener(
      'touchstart',
      () => {
        appState.pinnedCard = def;
        renderRightPreview();
      },
      { passive: true }
    );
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
          ${lobby.wsConnected ? t('wsConnected') : t('p2pLobbyRunning')}
        </span>
        <span class="live-pill">${t('onlinePlayers', { n: lobby.onlineCount || 1 })}</span>
        <span class="live-pill">${t('publicRoomsCount', { n: (lobby.publicRooms || []).length })}</span>
      `;
    }

    const roomsEl = document.getElementById('public-rooms-list');
    if (roomsEl) {
      const rooms = lobby.publicRooms || [];
      if (rooms.length === 0) {
        roomsEl.innerHTML = `<div class="empty-lobby-box">${t('emptyLobby')}</div>`;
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
                  <div class="pub-room-avatar">${rLeader ? `<img src="${rLeader.image}" alt="${cardName(rLeader)}" />` : ''}</div>
                  <div class="pub-room-info">
                    <div class="pub-room-title">
                      <strong>${r.roomName || r.hostName}</strong>
                      <span class="room-tag ${isWaiting ? 'wait' : 'busy'}">${isWaiting ? t('roomWaiting') : t('roomPlaying')}</span>
                      <span class="room-tag rule">${rulesLabel}</span>
                    </div>
                    <div class="pub-room-sub">
                      ${t('roomHostInfo', { host: r.hostName, id: r.hostId, leader: (rLeader && cardName(rLeader)) || r.leaderName || 'Leader' })} <code>${r.roomCode}</code>
                    </div>
                  </div>
                </div>
                <div class="pub-room-actions">
                  ${
                    !r.isSelf && r.hostId && !isFriend
                      ? `<button class="btn" data-pub-add-friend="${r.hostId}" data-pub-host-name="${r.hostName}">${t('addFriendShort')}</button>`
                      : ''
                  }
                  ${
                    r.isSelf
                      ? `<span style="font-size:11.5px;color:var(--accent);font-weight:700;">${t('yourRoom')}</span>`
                      : isWaiting
                      ? `<button class="btn btn-primary" data-pub-join="${r.roomCode}">${t('joinMatchBtn')}</button>`
                      : `<button class="btn" disabled>${t('inProgressBtn')}</button>`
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
        LOBBY: t('status_LOBBY'),
        QUEUING: t('status_QUEUING'),
        WAITING: t('status_WAITING'),
        PLAYING: t('status_PLAYING'),
        OFFLINE: t('status_OFFLINE'),
      };

      const reqHtml =
        reqs.length > 0
          ? `<div class="friend-req-box">
               <div class="friend-req-title">${t('pendingRequests', { n: reqs.length })}</div>
               ${reqs
                 .map(
                   (r) => `
                   <div class="friend-row">
                     <div>
                       <strong>${r.fromName}</strong>
                       <span class="friend-id-tag">${r.fromId}</span>
                     </div>
                     <div style="display:flex;gap:5px;">
                       <button class="btn btn-green" data-f-accept="${r.fromId}" data-f-name="${r.fromName}">${t('acceptBtn')}</button>
                       <button class="btn" data-f-decline="${r.fromId}">${t('ignoreBtn')}</button>
                     </div>
                   </div>`
                 )
                 .join('')}
             </div>`
          : '';

      const listHtml =
        friends.length === 0
          ? `<div class="empty-lobby-box">${t('emptyFriends')}</div>`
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
                      ${statusTextMap[f.status] || t('status_OFFLINE')}${f.leaderName ? ` · ${f.leaderName}` : ''}
                    </div>
                  </div>
                  <div class="friend-actions">
                    ${
                      f.status === 'WAITING' && f.roomCode
                        ? `<button class="btn btn-green" data-f-join="${f.roomCode}">${t('joinRoomBtn')}</button>`
                        : `<button class="btn btn-primary" data-f-invite="${f.playerId}">${t('inviteDuelBtn')}</button>`
                    }
                    <button class="btn" data-f-remove="${f.playerId}" title="${t('removeFriendTitle')}">✕</button>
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
    const artLang = appState.cardLang;
    const leaderColor = (leaderDef && leaderDef.color) || 'RED';
    const deckTotalCount = (equipped.cards || []).reduce((sum, x) => sum + (x.count || 0), 0);
    const wingIds = (equipped.cards || []).slice(0, 2).map((x) => x.id);
    const wingLeftId = wingIds[0] || 'N-003';
    const wingRightId = wingIds[1] || 'N-007';

    el.innerHTML = `
      <div class="hub-shell">
        <!-- COMMAND CENTER SPLIT HERO (Inspired by One Piece TCG Leader Anchor + Pokémon TCG Live Dashboard) -->
        <section class="hub-welcome hub-hero-shinobi" data-leader-color="${leaderColor}">
          <span class="hub-tategaki" aria-hidden="true">忍界決闘</span>

          <div class="hub-hero-left">
            <div class="hub-eyebrow-row">
              <span class="hub-eyebrow">NARUTO CARD GAME SIMULATOR</span>
              <span class="hub-eyebrow-dot">·</span>
              <span class="hub-edition-chip">${appState.rulesetId === 'GEN_CON_2026' ? 'Gen Con 2026' : 'Jump Festa 2027'}</span>
            </div>
            <h2 class="hub-display-title">naruto<span>sim</span></h2>
            <p class="hub-hero-sub">${t('hubSubtitle')}</p>

            <div class="hub-deck-inline">
              <div class="deck-inline-group">
                <label class="deck-picker-label" for="hub-p0-deck">${t('equippedDeck')}</label>
                <select id="hub-p0-deck" class="select-ctrl select-hero">
                  ${allDecks.map((d) => `<option value="${d.id}" ${d.id === appState.p0DeckId ? 'selected' : ''}>${t('deckMinePrefix')}${deckName(d)}</option>`).join('')}
                </select>
              </div>
              <div class="deck-inline-group">
                <label class="deck-picker-label" for="hub-p1-deck">${t('deckOppPrefix').replace(/[:：]\s*$/, '')}</label>
                <select id="hub-p1-deck" class="select-ctrl select-hero">
                  ${allDecks.map((d) => `<option value="${d.id}" ${d.id === appState.p1DeckId ? 'selected' : ''}>${t('deckOppPrefix')}${deckName(d)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="profile-bar">
              <span class="profile-badge">${t('myFriendId')}<strong id="my-friend-id">${profile.playerId}</strong></span>
              <button class="btn btn-ghost" id="btn-copy-my-id">${t('copyCode')}</button>
              <span class="profile-divider"></span>
              <input class="text-input profile-nick-input" id="input-player-nick" value="${profile.nickname}" placeholder="${t('nickPlaceholder')}" maxlength="20" />
              <button class="btn btn-warm" id="btn-save-nick" style="padding:5px 12px;">${t('updateNick')}</button>
            </div>
            <div id="lobby-live-stats" class="lobby-live-stats"></div>
          </div>

          <!-- PHYSICAL LEADER CARD SHOWCASE STAND (3D Parallax Hover + Foil Sheen) -->
          <div class="hub-leader-stage">
            <div class="leader-stage-cards" id="hub-leader-tilt">
              <img class="stage-wing wing-left" src="assets/cards/${artLang}/${wingLeftId}.webp" alt="" aria-hidden="true" />
              <img class="stage-wing wing-right" src="assets/cards/${artLang}/${wingRightId}.webp" alt="" aria-hidden="true" />
              <div class="stage-leader-main">
                <img src="${leaderDef.image}" alt="${cardName(leaderDef)}" />
                <span class="stage-foil-sheen"></span>
              </div>
            </div>
            <div class="leader-stage-meta">
              <strong>${cardName(leaderDef)}</strong>
              <span>LIFE ${(leaderDef.stats && leaderDef.stats.life) || 15} · ${deckTotalCount} ${t('cardsCount', { n: '' }).trim() || 'cards'}</span>
            </div>
          </div>
        </section>

        <!-- ROW 2: OPEN 3-COLUMN EDITORIAL PLAY MODES -->
        <section class="hub-modes-3col">
          <!-- MODE 1: RANDOM MATCHMAKING -->
          <div class="mode-card mode-card-featured">
            <div class="mode-card-top">
              <span class="mode-num">01</span>
              <span class="mode-tag tag-featured">${t('hubModesBadgeQm')}</span>
              <select id="qm-rule-mode" class="select-ctrl mode-rule-select">
                <option value="SAME" ${appState.queueRulesetMode === 'SAME' ? 'selected' : ''}>${t('qmSameRule', { rule: appState.rulesetId === 'GEN_CON_2026' ? 'Gen Con' : 'JF 2027' })}</option>
                <option value="ANY" ${appState.queueRulesetMode === 'ANY' ? 'selected' : ''}>${t('qmAnyRule')}</option>
              </select>
            </div>
            <h3>${t('qmHeading')}</h3>
            <p>${t('qmDesc', { deck: deckName(equipped) })}</p>
            <div class="mode-card-foot">
              ${
                searching
                  ? `<div class="qm-searching-box">
                       <div class="qm-searching-left">
                         <div class="qm-radar-wrap">
                           <span class="qm-radar-ring"></span>
                           <span class="qm-radar-ring ring2"></span>
                           <img src="${leaderDef.image}" alt="${cardName(leaderDef)}" />
                         </div>
                         <div>
                           <strong style="color:#8f3710;font-size:12.5px;">${t('qmSearching')}</strong>
                           <div style="font-size:11px;color:var(--muted);margin-top:2px;">
                             ${appState.queueState.message || ''} · <span id="qm-timer-text">${t('qmWaitingSec', { s: appState.queueElapsedSec })}</span>
                           </div>
                         </div>
                       </div>
                       <button class="btn btn-danger" id="btn-cancel-qm">${t('qmCancel')}</button>
                     </div>`
                  : `<button class="btn btn-primary mode-action-btn" id="btn-start-qm">${t('qmStartBtn')}</button>`
              }
            </div>
          </div>

          <!-- MODE 2: SOLO PRACTICE -->
          <div class="mode-card">
            <div class="mode-card-top">
              <span class="mode-num">02</span>
              <span class="mode-tag">${t('hubModesBadgeSolo')}</span>
            </div>
            <h3>${t('soloTitle')}</h3>
            <p>${t('soloDesc')}</p>
            <div class="mode-card-foot">
              <button class="btn btn-warm mode-action-btn" id="hub-start-solo">${t('soloBtn')}</button>
            </div>
          </div>

          <!-- MODE 3: SINGLE PLAYER VS AI -->
          <div class="mode-card">
            <div class="mode-card-top">
              <span class="mode-num">03</span>
              <span class="mode-tag">${t('hubModesBadgeAi')}</span>
            </div>
            <h3>${t('aiTitle')}</h3>
            <p>${t('aiDesc')}</p>
            <div class="mode-card-foot">
              <button class="btn btn-dark mode-action-btn" id="hub-start-ai">${t('aiBtn')}</button>
            </div>
          </div>
        </section>

        <!-- ROW 3: OPEN HAIRLINE-SEPARATED PUBLIC LOBBY & FRIENDS -->
        <section class="hub-two-col">
          <!-- LEFT: PUBLIC ROOM LOBBY -->
          <div class="warm-panel">
            <div class="warm-panel-title">
              <span>${t('lobbyTitle')}</span>
              <button class="btn btn-ghost" id="btn-refresh-lobby">${t('lobbyRefresh')}</button>
            </div>

            <div class="room-block">
              <div class="create-room-row">
                <input class="text-input" id="lobby-room-name" placeholder="${t('roomTitlePlaceholder')}" value="${appState.roomNameInput}" maxlength="32" />
                <label class="pub-toggle-label">
                  <input type="checkbox" id="lobby-room-public" ${appState.roomIsPublic ? 'checked' : ''} />
                  <span>${t('roomPublicToggle')}</span>
                </label>
                <button class="btn btn-primary" id="lobby-btn-create">${t('createRoomBtn')}</button>
                ${net && net.role ? `<button class="btn btn-danger" id="lobby-btn-leave">${t('closeRoomBtn')}</button>` : ''}
              </div>
              ${
                appState.onlineStatus.roomCode && net && net.role === 'HOST'
                  ? `<div class="room-code-box">
                       <span>${t('roomCodeLabel', { code: appState.onlineStatus.roomCode })}</span>
                       <button class="btn" id="btn-copy-code">${t('copyRoomCode')}</button>
                       <button class="btn btn-primary" id="btn-copy-link">${t('copyInviteLink')}</button>
                     </div>`
                  : ''
              }
              <div style="font-size:12px;color:var(--muted);">${appState.onlineStatus.message}</div>
            </div>

            <div id="public-rooms-list" class="public-rooms-list"></div>

            <div class="room-block room-join-strip">
              <div class="room-input-row">
                <input class="text-input" id="lobby-join-code" placeholder="${t('joinCodePlaceholder')}" value="${appState.joinRoomInput}" />
                <button class="btn btn-dark" id="lobby-btn-join">${t('joinByCodeBtn')}</button>
              </div>
              <details style="font-size:11.5px;color:var(--muted);">
                <summary style="cursor:pointer;">${t('advWsSummary')}</summary>
                <div style="display:flex;gap:6px;margin-top:6px;">
                  <input class="text-input" id="lobby-ws-url" style="flex:1;" placeholder="wss://your-naruto-server.onrender.com" value="${appState.wsServerUrl}" />
                  <button class="btn" id="btn-connect-ws">${t('wsConnectBtn')}</button>
                </div>
              </details>
            </div>
          </div>

          <!-- RIGHT: FRIENDS SYSTEM -->
          <div class="warm-panel">
            <div class="warm-panel-title">
              <span>${t('friendsTitle')}</span>
            </div>
            <div class="room-block">
              <div style="display:flex;flex-direction:column;gap:7px;">
                <div class="room-input-row">
                  <input class="text-input" id="friend-add-id" placeholder="${t('friendIdPlaceholder')}" value="${appState.friendIdInput}" />
                  <button class="btn btn-primary" id="btn-add-friend">${t('addFriendBtn')}</button>
                </div>
                <input class="text-input" id="friend-add-nick" placeholder="${t('friendNickPlaceholder')}" value="${appState.friendNickInput}" />
              </div>
            </div>
            <div id="friends-list-box" class="friends-list-box"></div>
          </div>
        </section>

        <!-- ROW 4: OPEN EDITORIAL UTILITY STRIP -->
        <section class="hub-quick-links">
          <button class="quick-tile" id="hub-open-gallery">
            <div class="quick-tile-top">
              <strong>${t('tileGalleryTitle')}</strong>
              <span class="quick-tile-arrow">→</span>
            </div>
            <span>${t('tileGallerySub')}</span>
          </button>
          <button class="quick-tile" id="hub-open-db">
            <div class="quick-tile-top">
              <strong>${t('tileDeckTitle')}</strong>
              <span class="quick-tile-arrow">→</span>
            </div>
            <span>${t('tileDeckSub')}</span>
          </button>
          <button class="quick-tile" id="hub-open-rules">
            <div class="quick-tile-top">
              <strong>${t('tileRulesTitle')}</strong>
              <span class="quick-tile-arrow">→</span>
            </div>
            <span>${t('tileRulesSub')}</span>
          </button>
        </section>
      </div>
    `;

    renderHubDynamicPanels();

    // Subtle 3D Parallax Tilt + Holographic Foil Sheen on the Hero Leader Standee (One Piece / Pokémon TCG Live feel!)
    const tiltBox = document.getElementById('hub-leader-tilt');
    if (tiltBox) {
      const mainCard = tiltBox.querySelector('.stage-leader-main');
      tiltBox.addEventListener('mousemove', (ev) => {
        if (!mainCard) return;
        const r = tiltBox.getBoundingClientRect();
        const nx = (ev.clientX - r.left) / r.width - 0.5;
        const ny = (ev.clientY - r.top) / r.height - 0.5;
        mainCard.style.transform = `perspective(700px) rotateY(${(nx * 14).toFixed(2)}deg) rotateX(${(-ny * 12).toFixed(2)}deg) translateY(-4px)`;
      });
      tiltBox.addEventListener('mouseleave', () => {
        if (mainCard) mainCard.style.transform = '';
      });
    }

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
        if (auth && auth.hasSession()) {
          auth.updateProfile({ nickname: val });
          renderAccountPill();
        }
        showSocialNotice(`已更新玩家暱稱為「${val}」！`);
      }
    });

    document.getElementById('hub-p0-deck').addEventListener('change', (e) => {
      appState.p0DeckId = e.target.value;
      if (auth && auth.hasSession()) auth.updateProfile({ p0DeckId: appState.p0DeckId });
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
    const activeHandIdx =
      appState.mode === 'SANDBOX_2P'
        ? s.chain
          ? s.chain.priorityPlayer
          : s.activePlayer
        : bottomIdx;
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
    renderChainStage();

    renderRightPreview();
    renderOverlays();
  }

  // ---- CENTER OVERLAY: Flipped-Open Support Chain Card Showcase & Clear Intervention Guide ----
  function renderChainStage() {
    const stage = document.getElementById('chain-stage-overlay');
    if (!stage) return;
    const s = engine && engine.state;
    const lang = appState.cardLang;
    const uiLang = NCG.getUiLang();

    const activeLinks =
      s && s.pendingChainResume && s.pendingChainResume.links && s.pendingChainResume.links.length > 0
        ? s.pendingChainResume.links
        : s && s.chain && s.chain.links && s.chain.links.length > 0
        ? s.chain.links
        : null;

    // Auto-hide temporarily while selecting a battlefield target so every Character is 100% clickable!
    if (appState.pendingSupportTarget || (s && s.pendingPrompt)) {
      stage.innerHTML = '';
      stage.classList.remove('is-open', 'is-collapsed', 'is-banner');
      return;
    }

    // Slim non-blocking Attack Intervention Banner when 0 supports have been activated yet
    if (!activeLinks && s && s.chain && s.chain.trigger === 'ATTACK' && s.battle) {
      const b = s.battle;
      const atkP = s.players[b.attackerPlayer];
      const defP = s.players[b.defenderPlayer];
      const atkObj =
        b.attackerKind === 'LEADER'
          ? atkP.leader
          : engine.findCharacterByUid(b.attackerUid);
      const tgtObj =
        b.targetKind === 'LEADER'
          ? defP.leader
          : engine.findCharacterByUid(b.targetUid);
      const atkLabel = atkObj
        ? b.attackerKind === 'LEADER'
          ? t('leaderShortTarget', { name: cardName(atkObj.def) })
          : cardName(atkObj.def)
        : playerLabel(atkP);
      const tgtLabel = tgtObj
        ? b.targetKind === 'LEADER'
          ? t('leaderShortTarget', { name: cardName(tgtObj.def) })
          : cardName(tgtObj.def)
        : playerLabel(defP);
      const prioIdx = s.chain.priorityPlayer;
      const passLbl = s.chain.links.length === 0 ? t('chainPassResolve') : s.chain.passedCount >= 1 ? t('chainPassResolve') : t('chainPassNext');

      stage.classList.add('is-open', 'is-banner');
      stage.classList.remove('is-collapsed');
      stage.innerHTML = `
        <div class="chain-attack-banner">
          <div class="chain-attack-title">${t('chainAtkBannerTitle', { atk: atkLabel, tgt: tgtLabel })}</div>
          <div class="chain-attack-sub">${t('chainAtkBannerSub', {
            name: playerLabel(s.players[prioIdx]),
            c: engine.getActiveChakraCount(prioIdx),
            pass: passLbl,
          })}</div>
        </div>
      `;
      return;
    }

    if (!activeLinks) {
      stage.innerHTML = '';
      stage.classList.remove('is-open', 'is-collapsed', 'is-banner');
      appState.chainStageCollapsed = false;
      appState.lastChainLinkCount = 0;
      return;
    }

    // Auto-expand whenever a new support card joins the chain so both players immediately see it!
    if (activeLinks.length !== appState.lastChainLinkCount) {
      appState.lastChainLinkCount = activeLinks.length;
      appState.chainStageCollapsed = false;
    }

    const isResolving = Boolean(s.pendingChainResume);
    const isBattleFinish = Boolean(isResolving && s.pendingChainResume.awaitingBattleFinish && s.pendingChainResume.nextIndex < 0);
    const nextIdx = isResolving && !isBattleFinish ? s.pendingChainResume.nextIndex : -1;

    stage.classList.remove('is-banner');
    if (appState.chainStageCollapsed) {
      stage.classList.add('is-open', 'is-collapsed');
      stage.innerHTML = `
        <button class="btn btn-primary chain-stage-pill" id="btn-chain-stage-toggle">${t('chainStageExpand', { n: activeLinks.length })}</button>
      `;
      const btn = document.getElementById('btn-chain-stage-toggle');
      if (btn) btn.addEventListener('click', () => { appState.chainStageCollapsed = false; renderChainStage(); });
      return;
    }

    const getTargetSummary = (link) => {
      if (link.targetUid) {
        const u = engine.findCharacterByUid(link.targetUid);
        if (u) return t('chainTargetTag', { name: cardName(u.def) });
      }
      if (Array.isArray(link.targetUids) && link.targetUids.length > 0) {
        const names = link.targetUids
          .map((id) => engine.findCharacterByUid(id))
          .filter(Boolean)
          .map((u) => cardName(u.def));
        if (names.length > 0) return t('chainTargetTag', { name: names.join(' / ') });
      }
      return '';
    };

    const arrowLabel = isResolving ? t('chainOrderArrowResolve') : t('chainOrderArrowBuild');

    // Clear contextual footer explanation + direct action button right in the center panel
    let explainText = t('chainRuleOrderHint');
    let stageActionBtnHtml = '';
    if (isResolving) {
      const isCancelled = Boolean(s.battle && s.battle.cancelled);
      if (isBattleFinish) {
        explainText = t(isCancelled ? 'chainStepCancelledExplain' : 'chainStepBattleExplain');
        stageActionBtnHtml = `<button class="btn btn-primary" id="stage-chain-step">${t(isCancelled ? 'chainFinishCancelledBtn' : 'chainFinishBattleBtn')}</button>`;
      } else if (nextIdx >= 0) {
        const nl = activeLinks[nextIdx];
        const nj = uiLang === 'en' ? nl.cardInst.def.support.name : nl.cardInst.def.support.nameZh;
        explainText = nl.negated
          ? t('chainStepNegatedExplain', { n: nl.linkNo, card: cardName(nl.cardInst.def), jutsu: nj })
          : t('chainStepExplain', { n: nl.linkNo, card: cardName(nl.cardInst.def), jutsu: nj });
        stageActionBtnHtml = `<button class="btn btn-primary" id="stage-chain-step">${t('chainResolveStepBtn', { n: nl.linkNo })}</button>`;
      }
    } else if (s.chain) {
      const pi = s.chain.priorityPlayer;
      const passLbl =
        s.chain.trigger === 'ATTACK'
          ? s.chain.passedCount >= 1
            ? t('chainPassResolve')
            : t('chainPassNext')
          : t('chainPassChain');
      explainText = t('chainWaitTurnGuide', {
        name: playerLabel(s.players[pi]),
        c: engine.getActiveChakraCount(pi),
        pass: passLbl,
      });
      if (canPlayerControl(pi)) {
        stageActionBtnHtml = `<button class="btn btn-dark" id="stage-chain-pass">${passLbl}</button>`;
      }
    }

    const latestLink = activeLinks[activeLinks.length - 1];
    const latestJutsu = latestLink
      ? uiLang === 'en'
        ? latestLink.cardInst.def.support.name
        : latestLink.cardInst.def.support.nameZh
      : '';
    const stageHeadline = isResolving
      ? t('chainStageResolving')
      : latestLink
      ? t('chainLatestOpened', {
          n: latestLink.linkNo,
          name: playerLabel(s.players[latestLink.playerIdx]),
          card: cardName(latestLink.cardInst.def),
          jutsu: latestJutsu,
        })
      : t('chainStageTitle');

    stage.classList.add('is-open');
    stage.classList.remove('is-collapsed');
    stage.innerHTML = `
      <div class="chain-stage-box">
        <div class="chain-stage-head">
          <div class="chain-stage-head-left">
            <strong>${stageHeadline}</strong>
            <span class="chain-stage-rule">${t('chainRuleOrderHint')}</span>
          </div>
          <button class="btn chain-stage-hide-btn" id="btn-chain-stage-toggle">${t('chainStageCollapse')}</button>
        </div>
        <div class="chain-stage-cards">
          ${activeLinks
            .map((l, idx) => {
              const isNext = isResolving && idx === nextIdx;
              const isDone = Boolean(l.resolved);
              const isNeg = Boolean(l.negated);
              const jName = uiLang === 'en' ? l.cardInst.def.support.name : l.cardInst.def.support.nameZh;
              const srcTag = l.sourceZone === 'hand' ? t('animFromHand') : t('animFromSet');
              const effSummary = NCG.getCardEffectDisplay(l.cardInst.def).replace(/\n/g, ' ');
              const tgtLine = getTargetSummary(l);
              const badgeHtml = isNeg
                ? `<span class="chain-card-state is-neg">${t('chainTagNegated')}</span>`
                : isDone
                ? `<span class="chain-card-state is-done">${t('chainTagDone')}</span>`
                : isNext
                ? `<span class="chain-card-state is-next">${t('chainTagNext')}</span>`
                : '';
              const arrowHtml =
                idx < activeLinks.length - 1
                  ? `<div class="chain-order-arrow">${arrowLabel}</div>`
                  : '';
              return `
                <div class="chain-open-card ${isNext ? 'is-next' : ''} ${isDone ? 'is-done' : ''} ${isNeg ? 'is-neg' : ''}" data-chain-open-id="${l.cardInst.def.id}">
                  <div class="chain-card-top">
                    <span class="chain-card-no">Chain ${l.linkNo}</span>
                    <span class="chain-card-src">${srcTag}</span>
                    ${badgeHtml}
                  </div>
                  <div class="chain-card-body">
                    <div class="chain-card-img-box">
                      <img src="assets/cards/${lang}/${l.cardInst.def.id}.webp" alt="${cardName(l.cardInst.def)}" />
                    </div>
                    <div class="chain-card-detail">
                      <div class="chain-card-owner">${playerLabel(s.players[l.playerIdx])}</div>
                      <div class="chain-card-name">${cardName(l.cardInst.def)}</div>
                      <div class="chain-card-jutsu">【${jName}】</div>
                      ${tgtLine ? `<div class="chain-card-target">${tgtLine}</div>` : ''}
                      <div class="chain-card-desc">${effSummary}</div>
                    </div>
                  </div>
                </div>
                ${arrowHtml}
              `;
            })
            .join('')}
        </div>
        <div class="chain-stage-footer">
          <div class="chain-stage-explain">${explainText}</div>
          ${stageActionBtnHtml ? `<div class="chain-stage-actions">${stageActionBtnHtml}</div>` : ''}
        </div>
      </div>
    `;

    const toggleBtn = document.getElementById('btn-chain-stage-toggle');
    if (toggleBtn) toggleBtn.addEventListener('click', () => { appState.chainStageCollapsed = true; renderChainStage(); });

    const stageStepBtn = document.getElementById('stage-chain-step');
    if (stageStepBtn && s.pendingChainResume) {
      stageStepBtn.addEventListener('click', () => dispatchAction('STEP_CHAIN_RESOLVE', {}));
    }

    const stagePassBtn = document.getElementById('stage-chain-pass');
    if (stagePassBtn && s.chain) {
      stagePassBtn.addEventListener('click', () => dispatchAction('PASS_CHAIN', { playerIdx: s.chain.priorityPlayer }));
    }

    stage.querySelectorAll('[data-chain-open-id]').forEach((el) => {
      const def = NCG.getCard(el.dataset.chainOpenId, appState.rulesetId, lang);
      if (def) {
        bindCardHover(el, def);
        el.addEventListener('click', () => {
          appState.pinnedCard = def;
          renderRightPreview();
        });
      }
    });
  }

  // ---- LEFT TOP: Opponent Hand (Card Backs) ----
  function renderLeftOppHand(oppPlayer) {
    const el = document.getElementById('left-opp-hand');
    el.innerHTML = `
      <div class="left-section-head">
        <strong>${t('handTitle', { name: playerLabel(oppPlayer) })}</strong>
        <span>${t('cardsCount', { n: oppPlayer.hand.length })}</span>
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
            : `<span style="font-size:11px;color:var(--muted);">${t('handEmpty0')}</span>`
        }
      </div>
    `;
  }

  // ---- LEFT MIDDLE: Chat & Battle Dialog ----
  function renderLeftChat() {
    const el = document.getElementById('left-chat-box');
    const s = engine.state;
    if (!s) return;

    const recentLogs = [...s.logs].slice(0, 24).reverse();
    const combined = [
      ...recentLogs.map((l) => ({ sender: `[T${l.turn}]`, text: logText(l.text), isChat: false })),
      ...appState.chatMessages.slice(-20),
    ];

    el.innerHTML = `
      <div class="left-section-head">
        <strong>${t('chatTitle')}</strong>
        <span>${appState.mode === 'ONLINE_PVP' ? t('chatOnline') : t('chatLocal')}</span>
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
        <input id="chat-input" type="text" placeholder="${t('chatPlaceholder')}" autocomplete="off" />
        <button class="btn btn-primary" id="chat-send-btn">${t('chatSend')}</button>
      </div>
    `;

    const scrollBox = document.getElementById('chat-messages-scroll');
    if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;

    const sendChat = () => {
      const inp = document.getElementById('chat-input');
      const txt = inp ? inp.value.trim() : '';
      if (!txt) return;
      const localIdx = appState.mode === 'ONLINE_PVP' && net ? net.getLocalPlayerIdx() : s.activePlayer;
      const sender = playerLabel(s.players[localIdx]);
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
      !s.pendingChainResume &&
      !s.battle &&
      !s.pendingPrompt;

    const isChainHandWindow =
      Boolean(s.chain) &&
      s.chain.priorityPlayer === playerIdx &&
      canPlayerControl(playerIdx) &&
      !s.pendingPrompt &&
      !s.pendingChainResume &&
      !appState.pendingSupportTarget;

    const handActivatableIds = new Set(
      canAct
        ? engine
            .getActivatableSupports(playerIdx, 'MAIN')
            .filter((x) => x.sourceZone === 'hand')
            .map((x) => x.uid)
        : isChainHandWindow
        ? engine
            .getActivatableSupports(playerIdx, s.chain.trigger)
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

    let actionBarHtml = `<div class="hand-action-bar empty">${t('handPickHint')}</div>`;
    if (pickedCard) {
      const isEx = pickedCard.def.type === 'EX_CHARACTER';
      const canNorm = canAct && engine.canNormalSummon(playerIdx, pickedCard.uid);
      const canEx = canAct && engine.canExSummon(playerIdx, pickedCard.uid);
      const canSet = canAct && engine.canSetSupport(playerIdx, pickedCard.uid);
      const canPlaySupFromHand = handActivatableIds.has(pickedCard.uid);
      actionBarHtml = `
        <div class="hand-action-bar active">
          <span class="hand-picked-name" title="${cardName(pickedCard.def)}">${cardName(pickedCard.def)}</span>
          <div class="hand-action-btns">
            ${
              !isChainHandWindow
                ? isEx
                  ? `<button class="btn btn-primary" data-ex-summon="${pickedCard.uid}" ${canEx ? '' : 'disabled'}>${t('btnExSummon')}</button>`
                  : `<button class="btn btn-green" data-norm-summon="${pickedCard.uid}" ${canNorm ? '' : 'disabled'}>${t('btnSummon')}</button>`
                : ''
            }
            ${
              !isChainHandWindow && pickedCard.def.support
                ? `<button class="btn btn-blue" data-set-support="${pickedCard.uid}" ${canSet ? '' : 'disabled'}>${t('btnSetSupport')}</button>`
                : ''
            }
            ${
              canPlaySupFromHand
                ? `<button class="btn btn-cyan" data-hand-support="${pickedCard.uid}">${t('btnActivate')}</button>`
                : ''
            }
          </div>
        </div>
      `;
    }

    tray.innerHTML = `
      <div class="left-section-head">
        <strong>${t('handTitle', { name: playerLabel(p) })}</strong>
        <span>${t('cardsCount', { n: p.hand.length })}</span>
      </div>
      <div class="hand-fan-row" id="hand-scroll-grid" style="--hand-gap:${overlapPx}px;">
        ${p.hand
          .map((card, i) => {
            const isPicked = appState.selectedHandUid === card.uid;
            // Yellow intervention pulse ONLY during an active intervention window on playable hand supports (NEVER on normal summon!)
            const canIntervene = isChainHandWindow && handActivatableIds.has(card.uid);

            return `
              <div class="hand-fan-card ${isPicked ? 'is-picked' : ''}" data-hand-uid="${card.uid}" style="z-index:${isPicked ? 50 : i + 1};">
                ${NCG.renderCardHtml(card.def, {
                  compact: false,
                  cardLang: lang,
                  selected: isPicked,
                  canIntervene,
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
        const cardUid = btn.dataset.normSummon;
        clearInteractiveModes();
        appState.selectedHandUid = null;
        dispatchAction('NORMAL_SUMMON', { playerIdx, cardUid });
      });
    });

    tray.querySelectorAll('[data-set-support]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cardUid = btn.dataset.setSupport;
        clearInteractiveModes();
        appState.selectedHandUid = null;
        dispatchAction('SET_SUPPORT', { playerIdx, cardUid });
      });
    });

    tray.querySelectorAll('[data-hand-support]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = p.hand.find((c) => c.uid === btn.dataset.handSupport);
        if (!card) return;
        clearInteractiveModes();
        appState.selectedHandUid = null;
        triggerSupportActivationFlow(playerIdx, card);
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
                targetLabel = t('tgtAttack');
              }
              if (appState.pendingLeaderTarget) {
                isSelectable = true;
                targetLabel = t('tgtPlus3');
              }
              if (appState.pendingExSummon && player.idx === appState.pendingExSummon.playerIdx) {
                isSelectable = true;
                if (appState.pendingExSummon.selectedUids.includes(unit.uid)) {
                  isSelected = true;
                  targetLabel = t('tgtSacPicked');
                } else {
                  targetLabel = t('tgtSacrifice');
                }
              }
              if (appState.pendingSupportTarget) {
                const mode = appState.pendingSupportTarget.mode;
                if (mode === 'ONE_CHAR' || (mode === 'ONE_NON_EX' && unit.def.type === 'CHARACTER') || (mode === 'TWO_RESTED' && unit.rested)) {
                  isSelectable = true;
                  targetLabel = t('tgtPick');
                }
                if (appState.pendingSupportTarget.selectedUids.includes(unit.uid)) {
                  isSelected = true;
                  targetLabel = t('tgtPicked');
                }
              }
              if (
                s.pendingPrompt &&
                canPlayerControl(s.pendingPrompt.playerIdx) &&
                (s.pendingPrompt.type === 'CHOOSE_TARGET_UNIT' || s.pendingPrompt.type === 'CHOOSE_TARGET_LEADER_OR_UNIT') &&
                s.pendingPrompt.validUids.includes(unit.uid)
              ) {
                isSelectable = true;
                targetLabel = t('tgtPick');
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
                      ? `<button class="btn btn-primary" style="width:100%;margin-top:2px;padding:2px;font-size:9.5px;" data-char-ability="${unit.uid}">${t('btnInoCombo')}</button>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')
        : `<span class="char-empty-hint">${t('charZoneEmpty')}</span>`;

    const charRowHtml = `
      <div class="char-row-unlimited">
        <span class="char-row-label">${t('charZoneLabel')}</span>
        ${charItemsHtml}
      </div>
    `;

    // 2. Row 2 (L -> R): 5 Set Supports | Leader Card | Deck (Official Card Back)
    const context = s.battle ? 'ATTACK' : s.phase === NCG.PHASES.LAST_CHANCE ? 'LAST_CHANCE' : 'MAIN';
    const canOpenSetNow =
      canControl &&
      !s.pendingPrompt &&
      !s.pendingChainResume &&
      (s.chain
        ? s.chain.priorityPlayer === player.idx
        : s.activePlayer === player.idx && s.phase === NCG.PHASES.MAIN && !s.battle);

    const activatableSupportIds = new Set(
      canOpenSetNow
        ? engine
            .getActivatableSupports(player.idx, context)
            .filter((x) => x.sourceZone === 'supports')
            .map((x) => x.uid)
        : []
    );

    const setSupportCellsHtml = Array.from({ length: 5 }, (_, idx) => {
      const sup = player.supports[idx];
      if (!sup) {
        return `<div class="slot-cell empty-slot"><span class="slot-cell-label">${t('setSlotLabel', { n: idx + 1 })}</span></div>`;
      }
      const canAct = canOpenSetNow && !sup.hidden && activatableSupportIds.has(sup.uid);
      // STRICT PRIVACY & VISUAL RULE:
      // Yellow intervention vibration appears ONLY during an active intervention window (s.chain)
      // on the local controllable player's own face-down cards — NEVER on opponent's playmat and NEVER on normal Main Phase!
      const showInterventionOutline =
        Boolean(s.chain) &&
        canAct &&
        !appState.pendingSupportTarget &&
        canPeekPrivateZone(player.idx);
      return `
        <div class="slot-cell filled-slot" data-support-uid="${sup.uid}" data-owner="${player.idx}">
          <div class="slot-card-frame">
            ${NCG.renderCardHtml(sup.def || { id: 'HIDDEN' }, {
              compact: true,
              faceDown: true,
              canIntervene: showInterventionOutline,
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
    const leaderTargetLabel = isLeaderAtkTarget ? t('tgtAttackLeader') : isLeaderPromptTarget ? t('tgtPick') : '';
    const canLeaderSkill = canControl && engine.canActivateLeaderAbility(player.idx);
    const canRecover = canControl && engine.canLeaderRecover(player.idx);

    const isSkillConfirm = Boolean(appState.pendingConfirm && appState.pendingConfirm.type === 'LEADER_SKILL' && appState.pendingConfirm.playerIdx === player.idx);
    const isRecConfirm = Boolean(appState.pendingConfirm && appState.pendingConfirm.type === 'LEADER_RECOVER' && appState.pendingConfirm.playerIdx === player.idx);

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
                 <button class="btn ${isSkillConfirm ? 'btn-green' : 'btn-primary'}" data-leader-skill="${player.idx}" ${canLeaderSkill ? '' : 'disabled'}>${isSkillConfirm ? t('btnInlineConfirm') : t('leaderSkillBtn')}</button>
                 <button class="btn ${isRecConfirm ? 'btn-primary' : ''}" data-leader-recover="${player.idx}" ${canRecover ? '' : 'disabled'}>${isRecConfirm ? t('btnInlineConfirm') : t('leaderRecoverBtn')}</button>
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
              ? `<img src="assets/cards/${lang}/${topTrashCard.def.id}.webp" alt="${cardName(topTrashCard.def)}" />`
              : `<span class="slot-cell-label">${t('trashZoneLabel')}</span>`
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
      <img class="mat-bg-img" src="assets/playmat/playmat_wide.jpg?v=2" alt="Playmat" />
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
        if (appState.pendingConfirm && appState.pendingConfirm.type === 'LEADER_RECOVER' && appState.pendingConfirm.playerIdx === player.idx) {
          clearInteractiveModes();
          dispatchAction('LEADER_RECOVER', { playerIdx: player.idx });
        } else {
          clearInteractiveModes();
          appState.pendingConfirm = { type: 'LEADER_RECOVER', playerIdx: player.idx };
          renderArena();
        }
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
      // STRICT PRIVACY: Only the current owner (who can peek this private zone and has unredacted def) can hover-peek or activate!
      if (sup && !sup.hidden && sup.def && canPeekPrivateZone(owner)) {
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

    if (appState.selectedAttacker) hintText = t('hintSelectAtkTarget');
    else if (appState.pendingLeaderTarget) hintText = t('hintNarutoBuff');
    else if (appState.pendingExSummon) {
      const rem = appState.pendingExSummon.requiredCount - appState.pendingExSummon.selectedUids.length;
      hintText = t('hintExSac', { hint: appState.pendingExSummon.hint, rem });
    } else if (appState.pendingSupportTarget) {
      const supNm = NCG.getUiLang() === 'en' ? appState.pendingSupportTarget.def.support.name : appState.pendingSupportTarget.def.support.nameZh;
      hintText = t('hintSupportTarget', { name: supNm });
    } else if (s.pendingPrompt) hintText = s.pendingPrompt.title;
    else if (s.pendingChainResume) hintText = t('hintChainResolving');
    else if (s.chain) hintText = t('hintChainWait', { n: s.chain.links.length, name: playerLabel(s.players[s.chain.priorityPlayer]) });
    else if (s.players[s.activePlayer].turnsTaken === 1 && s.phase === NCG.PHASES.MAIN) {
      hintText = t('hintTurn1NoAtk');
    } else if (canPlayerControl(s.activePlayer)) {
      hintText = t('hintMainDefault');
    } else {
      hintText = appState.mode === 'ONLINE_PVP' ? t('hintWaitOpp') : t('hintWaitAi');
    }

    const canEndTurn =
      s.phase === NCG.PHASES.MAIN &&
      !s.chain &&
      !s.pendingChainResume &&
      !s.battle &&
      !s.pendingPrompt &&
      canPlayerControl(s.activePlayer);

    const hasCancelMode = Boolean(
      appState.selectedAttacker || appState.pendingLeaderTarget || appState.pendingExSummon || appState.pendingSupportTarget
    );

    const modeBadge =
      appState.mode === 'ONLINE_PVP'
        ? `<span class="online-pill">${t('modeOnline', { code: net.roomCode })}</span>`
        : appState.mode === 'SANDBOX_2P'
        ? `<span class="phase-pill">${t('modeSolo')}</span>`
        : `<span class="phase-pill">${t('modeAi')}</span>`;

    const { topIdx, bottomIdx } = getPerspectivePlayers();
    const topP = s.players[topIdx];
    const botP = s.players[bottomIdx];

    let dockSpecialHtml = '';

    if (s.pendingPrompt && s.pendingPrompt.type === 'SCRY_TOP_DECK' && canPlayerControl(s.pendingPrompt.playerIdx)) {
      const pr = s.pendingPrompt;
      dockSpecialHtml = `
        <div class="dock-confirm-box">
          <div class="dock-confirm-title">${pr.title}</div>
          <div class="dock-confirm-sub">${t('scrySub', { name: cardName(pr.topCard.def) })}</div>
          <div class="dock-confirm-btns">
            <button class="btn btn-primary" id="dock-scry-top">${t('scryTopBtn')}</button>
            <button class="btn" id="dock-scry-bottom">${t('scryBottomBtn')}</button>
          </div>
        </div>
      `;
    } else if (s.pendingChainResume && !s.pendingPrompt && (s.pendingChainResume.nextIndex >= 0 || s.pendingChainResume.awaitingBattleFinish)) {
      const res = s.pendingChainResume;
      const isBattleFinish = Boolean(res.awaitingBattleFinish && res.nextIndex < 0);
      const nextLink = isBattleFinish ? null : res.links[res.nextIndex];
      const nextJutsu = nextLink
        ? NCG.getUiLang() === 'en'
          ? nextLink.cardInst.def.support.name
          : nextLink.cardInst.def.support.nameZh
        : '';
      const reversedStackHtml = [...res.links]
        .reverse()
        .map((l) => {
          const isNext = Boolean(nextLink && l.linkNo === nextLink.linkNo);
          const isDone = Boolean(l.resolved);
          const jName = NCG.getUiLang() === 'en' ? l.cardInst.def.support.name : l.cardInst.def.support.nameZh;
          const statusTag = l.negated
            ? ` (${t('chainTagNegated')})`
            : isDone
            ? ` (${t('chainTagDone')})`
            : isNext
            ? ` [${t('chainTagNext')}]`
            : '';
          return `<div class="dock-chain-item ${isNext ? 'is-next' : isDone ? 'is-done' : ''}" data-chain-card-id="${l.cardInst.def.id}">C${l.linkNo} ${playerLabel(s.players[l.playerIdx])}：【${jName}】${statusTag}</div>`;
        })
        .join('');
      const isCancelled = Boolean(s.battle && s.battle.cancelled);
      const subText = isBattleFinish
        ? t(isCancelled ? 'chainFinishCancelledSub' : 'chainFinishBattleSub')
        : t('chainResolveSub', { n: nextLink.linkNo, card: cardName(nextLink.cardInst.def), jutsu: nextJutsu });
      const btnText = isBattleFinish
        ? t(isCancelled ? 'chainFinishCancelledBtn' : 'chainFinishBattleBtn')
        : t('chainResolveStepBtn', { n: nextLink.linkNo });
      dockSpecialHtml = `
        <div class="dock-confirm-box is-chain">
          <div class="dock-confirm-title">${t('chainResolveTitle')}</div>
          <div class="dock-confirm-sub">${subText}</div>
          <div class="dock-chain-list">${reversedStackHtml}</div>
          <div class="dock-confirm-btns">
            <button class="btn btn-primary" id="dock-chain-step">${btnText}</button>
          </div>
        </div>
      `;
    } else if (s.chain && canPlayerControl(s.chain.priorityPlayer) && !appState.pendingSupportTarget) {
      const pi = s.chain.priorityPlayer;
      const valid = engine.getActivatableSupports(pi, s.chain.trigger);
      const isAtkDef = s.chain.trigger === 'ATTACK' && s.battle && s.battle.defenderPlayer === pi;
      const isAtkOff = s.chain.trigger === 'ATTACK' && s.battle && s.battle.attackerPlayer === pi;
      const triggerTitle = isAtkDef
        ? t('chainAtkDefTitle')
        : isAtkOff
        ? t('chainAtkOffTitle')
        : s.chain.trigger === 'LAST_CHANCE'
        ? t('chainLastChanceTitle')
        : t('chainGenericTitle');
      const passBtnLabel =
        s.chain.trigger === 'ATTACK'
          ? s.chain.links.length === 0 || s.chain.passedCount >= 1
            ? t('chainPassResolve')
            : t('chainPassNext')
          : t('chainPassChain');
      const stackSummary =
        s.chain.links.length > 0
          ? `<div class="dock-chain-list">${s.chain.links
              .map((l) => `<div class="dock-chain-item" data-chain-card-id="${l.cardInst.def.id}">C${l.linkNo} ${playerLabel(s.players[l.playerIdx])}：【${NCG.getUiLang() === 'en' ? l.cardInst.def.support.name : l.cardInst.def.support.nameZh}】</div>`)
              .join('')}</div>`
          : '';
      // Do NOT list all playable supports as buttons here — player clicks glowing cards directly!
      dockSpecialHtml = `
        <div class="dock-confirm-box is-chain">
          <div class="dock-confirm-title">${triggerTitle}</div>
          <div class="dock-confirm-sub">${t('chainResponder', { name: playerLabel(s.players[pi]), c: engine.getActiveChakraCount(pi) })}${valid.length === 0 ? t('chainNoSupports') : ''}</div>
          ${valid.length > 0 ? `<div class="dock-confirm-sub">${t('chainInterveneGuide')}</div>` : ''}
          ${stackSummary}
          <div class="dock-confirm-btns">
            <button class="btn btn-dark" id="dock-chain-pass">${passBtnLabel}</button>
          </div>
        </div>
      `;
    }

    const isEndConfirm = Boolean(appState.pendingConfirm && appState.pendingConfirm.type === 'END_TURN');

    strip.innerHTML = `
      <div class="turn-badge">
        <span>${t('turnLabel', { n: s.turnNumber })}</span>
        <span class="phase-pill">${phaseText(s.phase)}</span>
        ${modeBadge}
      </div>
      <div class="right-life-bar">
        <span class="life-chip ${s.activePlayer === bottomIdx ? 'is-turn' : ''}" data-life-chip="${bottomIdx}">${t('lifeSelf', { n: botP.leader.life })}</span>
        <span class="life-chip opp ${s.activePlayer === topIdx ? 'is-turn' : ''}" data-life-chip="${topIdx}">${t('lifeOpp', { n: topP.leader.life })}</span>
      </div>
      ${dockSpecialHtml || `<div class="action-hint">${hintText}</div>`}
      <div class="center-actions">
        ${hasCancelMode || appState.pendingConfirm ? `<button class="btn btn-danger" id="btn-cancel-mode">${t('btnCancel')}</button>` : ''}
        ${
          appState.pendingSupportTarget && appState.pendingSupportTarget.mode === 'TWO_RESTED' && appState.pendingSupportTarget.selectedUids.length > 0
            ? `<button class="btn btn-green" id="btn-confirm-sup-targets">${t('btnConfirmCount', { n: appState.pendingSupportTarget.selectedUids.length })}</button>`
            : ''
        }
        <button class="btn" id="btn-back-hub">${t('btnLobby')}</button>
        ${appState.mode !== 'ONLINE_PVP' ? `<button class="btn" id="btn-arena-restart">${t('btnRestart')}</button>` : `<button class="btn btn-danger" id="btn-concede">${t('btnConcede')}</button>`}
        <button class="btn ${isEndConfirm ? 'btn-primary' : 'btn-dark'}" id="btn-end-turn" ${canEndTurn ? '' : 'disabled'}>${isEndConfirm ? t('btnConfirmEndShort') : t('btnEndTurn')}</button>
      </div>
    `;

    // Bind Bottom-Right Dock Scry / Chain / Confirm handlers
    const scryTopBtn = document.getElementById('dock-scry-top');
    if (scryTopBtn) scryTopBtn.addEventListener('click', () => dispatchAction('RESOLVE_PROMPT', { playerIdx: s.pendingPrompt.playerIdx, answer: 'TOP' }));
    const scryBotBtn = document.getElementById('dock-scry-bottom');
    if (scryBotBtn) scryBotBtn.addEventListener('click', () => dispatchAction('RESOLVE_PROMPT', { playerIdx: s.pendingPrompt.playerIdx, answer: 'BOTTOM' }));

    strip.querySelectorAll('[data-chain-card-id]').forEach((item) => {
      const def = NCG.getCard(item.dataset.chainCardId, appState.rulesetId, appState.cardLang);
      if (def) bindCardHover(item, def);
    });

    const dockStepBtn = document.getElementById('dock-chain-step');
    if (dockStepBtn && s.pendingChainResume) {
      dockStepBtn.addEventListener('click', () => dispatchAction('STEP_CHAIN_RESOLVE', {}));
    }

    const dockPassBtn = document.getElementById('dock-chain-pass');
    if (dockPassBtn && s.chain) {
      dockPassBtn.addEventListener('click', () => dispatchAction('PASS_CHAIN', { playerIdx: s.chain.priorityPlayer }));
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

    document.getElementById('btn-back-hub').addEventListener('click', () => returnToLobbyPage());
    const restartBtn = document.getElementById('btn-arena-restart');
    if (restartBtn) restartBtn.addEventListener('click', () => startLocalMatch(appState.mode, true));
    const concedeBtn = document.getElementById('btn-concede');
    if (concedeBtn) concedeBtn.addEventListener('click', () => dispatchAction('CONCEDE', { playerIdx: net.getLocalPlayerIdx() }));

    document.getElementById('btn-end-turn').addEventListener('click', () => {
      if (appState.pendingConfirm && appState.pendingConfirm.type === 'END_TURN') {
        clearInteractiveModes();
        dispatchAction('END_TURN', { playerIdx: s.activePlayer });
      } else {
        clearInteractiveModes();
        appState.pendingConfirm = { type: 'END_TURN', playerIdx: s.activePlayer };
        renderCenterStrip();
      }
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
      el.innerHTML = `<div class="hover-preview-empty">${t('previewEmpty')}</div>`;
      return;
    }
    const lang = appState.cardLang;
    const card = NCG.getCard(raw.id, appState.rulesetId, lang) || raw;
    const jpNotice =
      lang === 'jp' && !card.hasOfficialJpArt
        ? `<div style="font-size:11px;color:#a05a2c;background:#fff6ec;border:1px solid var(--border);border-radius:6px;padding:4px 7px;">${t('jpArtFallbackNotice')}</div>`
        : '';
    const effectDisplay = NCG.getCardEffectDisplay(card);
    el.innerHTML = `
      <div class="hover-full-card">
        <div class="hover-full-img">
          <img src="assets/cards/${lang}/${card.id}.webp" alt="${cardName(card)}" />
        </div>
        <div class="inspector-meta">
          <div><strong>${cardName(card)}</strong>（${card.id}）</div>
          <div>${t('labelTraits')}${(card.traits || []).join(' / ') || '-'}</div>
          ${jpNotice}
          <div class="inspector-effect">${effectDisplay.replace(/\n/g, '<br/>')}</div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // ARENA CLICK HANDLERS
  // =========================================================
  function handleLeaderSkillClick(playerIdx) {
    const lDef = engine.state.players[playerIdx].leader.def;
    const lid = lDef.effectId;
    appState.pinnedCard = lDef;
    if (lid === 'LEADER_NARUTO_BUFF' || lid === 'LEADER_NARUTO_STARTER') {
      clearInteractiveModes();
      appState.pendingLeaderTarget = { playerIdx };
      renderArena();
    } else if (appState.pendingConfirm && appState.pendingConfirm.type === 'LEADER_SKILL' && appState.pendingConfirm.playerIdx === playerIdx) {
      clearInteractiveModes();
      dispatchAction('LEADER_SKILL', { playerIdx });
    } else {
      clearInteractiveModes();
      appState.pendingConfirm = { type: 'LEADER_SKILL', playerIdx };
      renderArena();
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
    if (s.pendingPrompt || s.pendingChainResume) return;
    if (s.chain) {
      if (s.chain.priorityPlayer !== ownerIdx) return;
    } else {
      if (s.activePlayer !== ownerIdx || s.phase !== NCG.PHASES.MAIN || s.battle) return;
    }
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

    // Quick Rules Modal inside Dedicated Duel Page
    if (appState.viewingQuickRules) {
      root.innerHTML = `
        <div class="modal-backdrop" id="quick-rules-backdrop">
          <div class="modal-box" style="max-width:960px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <h2 style="margin:0;">${t('navRules')}</h2>
              <button class="btn btn-dark" id="btn-close-quick-rules">${t('btnClose')}</button>
            </div>
            ${NCG.getRulesHtml()}
          </div>
        </div>
      `;
      document.getElementById('btn-close-quick-rules').addEventListener('click', () => {
        appState.viewingQuickRules = false;
        renderOverlays();
      });
      document.getElementById('quick-rules-backdrop').addEventListener('click', (e) => {
        if (e.target.id === 'quick-rules-backdrop') {
          appState.viewingQuickRules = false;
          renderOverlays();
        }
      });
      return;
    }

    // Trash Viewer Modal
    if (appState.viewingTrashOwner !== null) {
      const owner = s.players[appState.viewingTrashOwner];
      const trashCards = [...owner.trash].reverse();
      root.innerHTML = `
        <div class="modal-backdrop" id="trash-modal-backdrop">
          <div class="modal-box">
            <h2>${t('trashModalTitle', { name: playerLabel(owner), n: trashCards.length })}</h2>
            <p class="modal-hint">${t('trashModalHint')}</p>
            ${
              trashCards.length > 0
                ? `<div class="modal-cards-grid">
                     ${trashCards
                       .map((c) => `<div data-trash-inspect="${c.def.id}">${NCG.renderCardHtml(c.def, { compact: false, cardLang: lang, showCaption: true })}</div>`)
                       .join('')}
                   </div>`
                : `<p class="modal-hint" style="padding:20px 0;text-align:center;">${t('trashEmpty')}</p>`
            }
            <div class="modal-actions">
              <button class="btn btn-dark" id="btn-close-trash">${t('btnClose')}</button>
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
            <h2>${t('victoryTitle', { name: playerLabel(s.players[s.winner]) })}</h2>
            <p class="modal-hint">${logText(s.winReason)}</p>
            <div class="modal-actions" style="justify-content:center;flex-wrap:wrap;">
              <button class="btn btn-primary" id="modal-rematch">${t('btnRematch')}</button>
              ${canAddOpp ? `<button class="btn btn-green" id="modal-add-opp">${t('btnAddOppFriend', { name: oppMeta.nickname || oppMeta.playerId })}</button>` : ''}
              <button class="btn" id="modal-hub">${t('btnBackHub')}</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('modal-rematch').addEventListener('click', () => {
        if (appState.mode === 'ONLINE_PVP') {
          if (net && net.role === 'HOST') startOnlineHostMatch();
          else dispatchAction('REQUEST_REMATCH', {});
        } else {
          startLocalMatch(appState.mode, true);
        }
      });
      const addOppBtn = document.getElementById('modal-add-opp');
      if (addOppBtn && oppMeta) {
        addOppBtn.addEventListener('click', () => {
          const res = net.addFriend(oppMeta.playerId, oppMeta.nickname);
          showSocialNotice(res.message);
          addOppBtn.disabled = true;
          addOppBtn.textContent = t('btnAddedFriend');
        });
      }
      document.getElementById('modal-hub').addEventListener('click', () => {
        returnToLobbyPage();
      });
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
              <h2>${t('mulliganTitle', { name: playerLabel(p) })}</h2>
              <p class="modal-hint">${t('mulliganHint')}</p>
              <div class="modal-cards-grid">
                ${p.hand.map((c) => NCG.renderCardHtml(c.def, { compact: false, cardLang: lang, showCaption: true })).join('')}
              </div>
              <div class="modal-actions">
                <button class="btn" id="btn-mulligan-redraw">${t('mulliganRedraw')}</button>
                <button class="btn btn-primary" id="btn-mulligan-keep">${t('mulliganKeep')}</button>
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
                  ? `<div class="modal-actions"><button class="btn" id="btn-pick-skip">${t('btnSkipPick')}</button></div>`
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
  // ACCOUNT / GUEST AUTHENTICATION & ACCOUNT CENTER
  // =========================================================
  const AVATAR_LEADERS = ['N-001', 'N-012', 'ST01-001', 'ST02-001', 'ST03-001'];

  function getAuthErrText(code) {
    const map = {
      INVALID_USERNAME: 'authErrInvalidUser',
      WEAK_PASSWORD: 'authErrWeakPass',
      USERNAME_TAKEN: 'authErrUserTaken',
      NOT_FOUND: 'authErrNotFound',
      WRONG_PASSWORD: 'authErrWrongPass',
      INVALID_BACKUP: 'authErrInvalidBackup',
    };
    return t(map[code] || 'authErrInvalidUser');
  }

  function applyAuthSessionToApp(session, silent = false) {
    if (!session) return;
    appState.savedDecks = Array.isArray(session.savedDecks) ? [...session.savedDecks] : [];
    const allDeckIds = new Set(getAllDeckOptions().map((d) => d.id));
    appState.p0DeckId = allDeckIds.has(session.p0DeckId) ? session.p0DeckId : 'DEMO_RED_NARUTO';
    appState.authSelectedAvatar = session.avatarLeaderId || 'N-001';
    if (net && typeof net.applyAccountProfile === 'function') {
      net.applyAccountProfile({
        playerId: session.playerId,
        nickname: session.nickname,
        friends: session.friends,
      });
      const d = getDeckConfig(appState.p0DeckId);
      const l = NCG.getCard(d.leaderId, appState.rulesetId, appState.cardLang);
      net.setLeaderMeta(l ? l.nameZh : '');
    }
    if (!silent) {
      renderAccountPill();
      renderAuthModal();
      renderHub();
      renderDeckBuilder();
    }
  }

  function renderAccountPill() {
    const btn = document.getElementById('btn-open-account');
    if (!btn || !auth) return;
    const s = auth.getSession();
    if (!s) {
      btn.innerHTML = `<span class="acct-pill-login">${t('authOpenBtn')}</span>`;
      return;
    }
    const avatarCard = NCG.getCard(s.avatarLeaderId || 'N-001', appState.rulesetId, appState.cardLang);
    const imgSrc = (avatarCard && avatarCard.image) || `assets/cards/${appState.cardLang}/N-001.webp`;
    const badgeClass = s.isGuest ? 'is-guest' : 'is-member';
    const badgeLabel = s.isGuest ? t('authGuestTag') : `@${s.username}`;
    btn.innerHTML = `
      <img class="acct-pill-avatar" src="${imgSrc}" alt="" />
      <span class="acct-pill-name">${s.nickname}</span>
      <span class="acct-pill-badge ${badgeClass}">${badgeLabel}</span>
    `;
  }

  function renderAuthModal() {
    const root = document.getElementById('auth-modal-root');
    if (!root || !auth) return;
    if (!appState.authModalOpen) {
      root.innerHTML = '';
      return;
    }

    const s = auth.getSession();
    const showAuthForm = !s || appState.authSwitchMode;
    const lang = appState.cardLang;
    const errHtml = appState.authError ? `<div class="auth-error-msg">${appState.authError}</div>` : '';

    if (showAuthForm) {
      const localAccounts = auth.listLocalAccounts();
      const tab = appState.authModalTab || 'login';
      const avatarPickerHtml = AVATAR_LEADERS.map((id) => {
        const c = NCG.getCard(id, appState.rulesetId, lang);
        const active = appState.authSelectedAvatar === id ? 'active' : '';
        return `<button type="button" class="avatar-pick-btn ${active}" data-pick-avatar="${id}" title="${cardName(c)}"><img src="${c.image}" alt="${cardName(c)}" /></button>`;
      }).join('');

      root.innerHTML = `
        <div class="modal-backdrop auth-backdrop" id="auth-backdrop">
          <div class="modal-box auth-modal-box">
            <div class="auth-modal-head">
              <div>
                <h2>${t('authWelcomeTitle')}</h2>
                <p class="modal-hint" style="margin-bottom:0;">${t('authWelcomeSub')}</p>
              </div>
              ${s ? `<button type="button" class="btn btn-ghost" id="btn-auth-close" style="padding:4px 9px;">✕</button>` : ''}
            </div>

            <div class="auth-tabs" style="margin-top:14px;">
              <button type="button" class="auth-tab-btn ${tab === 'login' ? 'active' : ''}" data-auth-tab="login">${t('authTabLogin')}</button>
              <button type="button" class="auth-tab-btn ${tab === 'register' ? 'active' : ''}" data-auth-tab="register">${t('authTabRegister')}</button>
            </div>

            ${errHtml}

            ${
              tab === 'login'
                ? `<form class="auth-form" id="auth-login-form">
                     <input class="text-input" id="auth-login-user" placeholder="${t('authUsername')}" autocomplete="username" required />
                     <input class="text-input" id="auth-login-pass" type="password" placeholder="${t('authPassword')}" autocomplete="current-password" required />
                     <button type="submit" class="btn btn-primary auth-submit-btn">${t('authLoginBtn')}</button>
                   </form>
                   ${
                     localAccounts.length > 0
                       ? `<div class="auth-quick-list">
                            <span>${t('authQuickAccounts')}</span>
                            <div class="auth-quick-chips">
                              ${localAccounts
                                .map((a) => `<button type="button" class="btn btn-warm" style="padding:3px 9px;font-size:11.5px;" data-quick-user="${a.username}">@${a.username} (${a.nickname})</button>`)
                                .join('')}
                            </div>
                          </div>`
                       : ''
                   }`
                : `<form class="auth-form" id="auth-register-form">
                     <input class="text-input" id="auth-reg-user" placeholder="${t('authUsername')}" autocomplete="username" maxlength="20" required />
                     <input class="text-input" id="auth-reg-nick" placeholder="${t('authNickname')}" maxlength="20" />
                     <input class="text-input" id="auth-reg-pass" type="password" placeholder="${t('authPassword')}" autocomplete="new-password" required />
                     <div class="auth-avatar-label">${t('authAvatarLabel')}</div>
                     <div class="auth-avatar-picker">${avatarPickerHtml}</div>
                     <button type="submit" class="btn btn-primary auth-submit-btn">${t('authRegisterBtn')}</button>
                   </form>`
            }

            <div class="auth-divider"><span>${t('authOrDivider')}</span></div>
            <button type="button" class="btn btn-warm auth-guest-btn" id="btn-auth-guest">${t('authGuestBtn')}</button>

            <details style="margin-top:12px;font-size:11.5px;color:var(--muted);">
              <summary style="cursor:pointer;">${t('authBackupTitle')}</summary>
              <div style="display:flex;gap:6px;margin-top:8px;">
                <input class="text-input" id="auth-import-code-welcome" style="flex:1;" placeholder="${t('authImportPlaceholder')}" />
                <button type="button" class="btn btn-dark" id="btn-auth-import-welcome">${t('authImportBtn')}</button>
              </div>
            </details>
          </div>
        </div>
      `;

      const closeBtn = document.getElementById('btn-auth-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => {
          appState.authModalOpen = false;
          appState.authSwitchMode = false;
          appState.authError = '';
          renderAuthModal();
        });
      }
      const backdrop = document.getElementById('auth-backdrop');
      if (backdrop && s) {
        backdrop.addEventListener('click', (e) => {
          if (e.target.id === 'auth-backdrop') {
            appState.authModalOpen = false;
            appState.authSwitchMode = false;
            appState.authError = '';
            renderAuthModal();
          }
        });
      }

      root.querySelectorAll('[data-auth-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          appState.authModalTab = btn.dataset.authTab;
          appState.authError = '';
          renderAuthModal();
        });
      });

      root.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          appState.authSelectedAvatar = btn.dataset.pickAvatar;
          renderAuthModal();
        });
      });

      root.querySelectorAll('[data-quick-user]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inp = document.getElementById('auth-login-user');
          const pass = document.getElementById('auth-login-pass');
          if (inp) inp.value = btn.dataset.quickUser;
          if (pass) pass.focus();
        });
      });

      const loginForm = document.getElementById('auth-login-form');
      if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const username = document.getElementById('auth-login-user').value.trim();
          const password = document.getElementById('auth-login-pass').value;
          const res = await auth.login({ username, password });
          if (!res.ok) {
            appState.authError = getAuthErrText(res.code);
            renderAuthModal();
            return;
          }
          appState.authError = '';
          appState.authModalOpen = false;
          appState.authSwitchMode = false;
          applyAuthSessionToApp(res.session);
          showSocialNotice(t('authWelcomeBack', { name: res.session.nickname }));
        });
      }

      const regForm = document.getElementById('auth-register-form');
      if (regForm) {
        regForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const username = document.getElementById('auth-reg-user').value.trim();
          const nickname = document.getElementById('auth-reg-nick').value.trim();
          const password = document.getElementById('auth-reg-pass').value;
          const res = await auth.register({
            username,
            password,
            nickname,
            avatarLeaderId: appState.authSelectedAvatar,
          });
          if (!res.ok) {
            appState.authError = getAuthErrText(res.code);
            renderAuthModal();
            return;
          }
          appState.authError = '';
          appState.authModalOpen = false;
          appState.authSwitchMode = false;
          applyAuthSessionToApp(res.session);
          showSocialNotice(t('authRegisteredOk', { name: res.session.nickname }));
        });
      }

      document.getElementById('btn-auth-guest').addEventListener('click', () => {
        const res = auth.loginAsGuest();
        appState.authError = '';
        appState.authModalOpen = false;
        appState.authSwitchMode = false;
        applyAuthSessionToApp(res.session);
        showSocialNotice(t('authGuestWelcome'));
      });

      const impBtn = document.getElementById('btn-auth-import-welcome');
      if (impBtn) {
        impBtn.addEventListener('click', () => {
          const code = document.getElementById('auth-import-code-welcome').value.trim();
          const res = auth.importBackupCode(code);
          if (!res.ok) {
            appState.authError = getAuthErrText(res.code);
            renderAuthModal();
            return;
          }
          appState.authError = '';
          appState.authModalOpen = false;
          appState.authSwitchMode = false;
          applyAuthSessionToApp(res.session);
          showSocialNotice(t('authImportedOk', { name: res.session.nickname }));
        });
      }
      return;
    }

    // Account Center Modal (signed-in Member or Guest)
    const avatarCard = NCG.getCard(s.avatarLeaderId || 'N-001', appState.rulesetId, lang);
    const stats = s.stats || { wins: 0, losses: 0, matches: 0 };
    const compactAvatars = AVATAR_LEADERS.map((id) => {
      const c = NCG.getCard(id, appState.rulesetId, lang);
      const active = (s.avatarLeaderId || 'N-001') === id ? 'active' : '';
      return `<button type="button" class="avatar-pick-btn ${active}" data-center-avatar="${id}" title="${cardName(c)}"><img src="${c.image}" alt="${cardName(c)}" /></button>`;
    }).join('');

    root.innerHTML = `
      <div class="modal-backdrop auth-backdrop" id="auth-backdrop">
        <div class="modal-box auth-modal-box">
          <div class="auth-modal-head">
            <h2>${t('authAccountCenterTitle')}</h2>
            <button type="button" class="btn btn-ghost" id="btn-auth-close" style="padding:4px 9px;">✕</button>
          </div>

          ${errHtml}

          <div class="account-summary-strip">
            <img class="account-big-avatar" src="${avatarCard.image}" alt="${s.nickname}" />
            <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:16px;">${s.nickname}</strong>
                <span class="acct-pill-badge ${s.isGuest ? 'is-guest' : 'is-member'}">${s.isGuest ? t('authGuestTag') : `@${s.username}`}</span>
              </div>
              <div style="font-size:12px;color:var(--muted);">ID: <strong>${s.playerId}</strong></div>
              <div style="font-size:12px;color:var(--accent);font-weight:800;">${t('authRecordStat', { w: stats.wins || 0, l: stats.losses || 0, m: stats.matches || 0 })}</div>
              <div style="display:flex;gap:6px;margin-top:4px;">
                <input class="text-input" id="center-nick-input" style="flex:1;padding:5px 8px;" value="${s.nickname}" maxlength="20" />
                <button type="button" class="btn btn-warm" id="btn-center-save-profile" style="padding:5px 10px;">${t('authSaveProfileBtn')}</button>
              </div>
            </div>
          </div>

          <div class="auth-section-block">
            <h4>${t('authAvatarLabel')}</h4>
            <div class="auth-avatar-picker compact">${compactAvatars}</div>
          </div>

          ${
            s.isGuest
              ? `<div class="auth-section-block">
                   <h4>${t('authUpgradeTitle')}</h4>
                   <form class="auth-form" id="auth-upgrade-form">
                     <div class="auth-form-grid">
                       <input class="text-input" id="auth-upg-user" placeholder="${t('authUsername')}" maxlength="20" required />
                       <input class="text-input" id="auth-upg-pass" type="password" placeholder="${t('authPassword')}" required />
                     </div>
                     <button type="submit" class="btn btn-primary auth-submit-btn">${t('authUpgradeBtn')}</button>
                   </form>
                 </div>`
              : `<div class="auth-section-block">
                   <h4>${t('authBackupTitle')}</h4>
                   <p class="modal-hint" style="margin-bottom:8px;">${t('authBackupHint')}</p>
                   <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                     <button type="button" class="btn btn-warm" id="btn-auth-export">${t('authExportBtn')}</button>
                   </div>
                   <div style="display:flex;gap:6px;">
                     <input class="text-input" id="auth-import-code" style="flex:1;" placeholder="${t('authImportPlaceholder')}" />
                     <button type="button" class="btn btn-dark" id="btn-auth-import">${t('authImportBtn')}</button>
                   </div>
                 </div>`
          }

          <div class="modal-actions" style="justify-content:space-between;margin-top:14px;">
            <button type="button" class="btn" id="btn-auth-switch">${t('authSwitchBtn')}</button>
            <button type="button" class="btn btn-danger" id="btn-auth-logout">${t('authLogoutBtn')}</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-auth-close').addEventListener('click', () => {
      appState.authModalOpen = false;
      appState.authError = '';
      renderAuthModal();
    });
    document.getElementById('auth-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'auth-backdrop') {
        appState.authModalOpen = false;
        appState.authError = '';
        renderAuthModal();
      }
    });

    document.getElementById('btn-center-save-profile').addEventListener('click', () => {
      const nick = document.getElementById('center-nick-input').value.trim();
      if (!nick) return;
      auth.updateProfile({ nickname: nick });
      if (net) net.setNickname(nick);
      renderAccountPill();
      renderAuthModal();
      renderHub();
      showSocialNotice(`已更新玩家暱稱為「${nick}」！`);
    });

    root.querySelectorAll('[data-center-avatar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        auth.updateProfile({ avatarLeaderId: btn.dataset.centerAvatar });
        renderAccountPill();
        renderAuthModal();
      });
    });

    const upgForm = document.getElementById('auth-upgrade-form');
    if (upgForm) {
      upgForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('auth-upg-user').value.trim();
        const password = document.getElementById('auth-upg-pass').value;
        const nick = document.getElementById('center-nick-input').value.trim();
        const res = await auth.upgradeGuestToAccount({
          username,
          password,
          nickname: nick || s.nickname,
          avatarLeaderId: s.avatarLeaderId,
        });
        if (!res.ok) {
          appState.authError = getAuthErrText(res.code);
          renderAuthModal();
          return;
        }
        appState.authError = '';
        applyAuthSessionToApp(res.session);
        showSocialNotice(t('authUpgradedOk', { user: res.session.username }));
      });
    }

    const expBtn = document.getElementById('btn-auth-export');
    if (expBtn) {
      expBtn.addEventListener('click', () => {
        const code = auth.exportBackupCode();
        if (code && navigator.clipboard) {
          navigator.clipboard.writeText(code);
          showSocialNotice(t('authExportCopied'));
        }
      });
    }

    const impBtn = document.getElementById('btn-auth-import');
    if (impBtn) {
      impBtn.addEventListener('click', () => {
        const code = document.getElementById('auth-import-code').value.trim();
        const res = auth.importBackupCode(code);
        if (!res.ok) {
          appState.authError = getAuthErrText(res.code);
          renderAuthModal();
          return;
        }
        appState.authError = '';
        appState.authModalOpen = false;
        applyAuthSessionToApp(res.session);
        showSocialNotice(t('authImportedOk', { name: res.session.nickname }));
      });
    }

    document.getElementById('btn-auth-switch').addEventListener('click', () => {
      appState.authSwitchMode = true;
      appState.authModalTab = 'login';
      appState.authError = '';
      renderAuthModal();
    });

    document.getElementById('btn-auth-logout').addEventListener('click', () => {
      auth.logout();
      appState.authSwitchMode = false;
      appState.authModalTab = 'login';
      appState.authError = '';
      appState.authModalOpen = true;
      renderAccountPill();
      renderAuthModal();
    });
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

    const colorPills = [
      { id: 'ALL', label: t('colorAll') },
      { id: 'RED', label: t('colorRed') },
      { id: 'BLUE', label: t('colorBlue') },
      { id: 'GREEN', label: t('colorGreen') },
      { id: 'COLORLESS', label: t('colorColorless') },
    ];
    const typePills = [
      { id: 'ALL', label: t('typeAll') },
      { id: 'LEADER', label: t('typeLeader') },
      { id: 'CHARACTER', label: t('typeChar') },
      { id: 'EX_CHARACTER', label: t('typeEx') },
      { id: 'CHAKRA', label: t('typeChakra') },
      { id: 'SUMMON', label: t('typeSummon') },
    ];

    container.innerHTML = `
      <div class="gallery-toolbar">
        <div class="gallery-toolbar-top">
          <input class="search-input" id="gal-search" placeholder="${t('galSearchPlaceholder')}" value="${appState.galleryQuery}" />
          <span class="gallery-count-pill">
            ${lang === 'jp' ? t('galCountJp', { f: filtered.length, t: allCards.length, j: jpReadyCount }) : t('galCountEn', { f: filtered.length, t: allCards.length })}
          </span>
        </div>
        <div class="gallery-pill-rows">
          <div class="filter-pill-group">
            ${colorPills
              .map(
                (p) =>
                  `<button class="filter-pill ${appState.galleryColor === p.id ? 'active' : ''}" data-gal-color="${p.id}">${p.label}</button>`
              )
              .join('')}
          </div>
          <div class="filter-pill-group">
            ${typePills
              .map(
                (p) =>
                  `<button class="filter-pill ${appState.galleryType === p.id ? 'active' : ''}" data-gal-type="${p.id}">${p.label}</button>`
              )
              .join('')}
          </div>
        </div>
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
          <h3>${t('galDetailTitle', { ed: lang === 'jp' ? t('edJp') : t('edEn') })}</h3>
          ${selected ? `<div class="inspector-card-preview">${NCG.renderCardHtml(selected, { compact: false, cardLang: lang })}</div>` : ''}
          ${
            selected
              ? `<div class="inspector-meta">
                   <div><strong>${cardName(selected)}</strong>（${selected.id}）</div>
                   <div>${t('cardMetaLine', { id: selected.id, r: selected.rarity, c: selected.color })}</div>
                   <div>${t('labelTraits')}${(selected.traits || []).join(' / ') || '-'}</div>
                   ${
                     lang === 'jp' && !selected.hasOfficialJpArt
                       ? `<div style="font-size:11.5px;color:#a05a2c;background:#fff6ec;border:1px solid var(--border);border-radius:6px;padding:5px 8px;">${t('jpArtFallbackNotice')}</div>`
                       : ''
                   }
                   <div class="inspector-effect">${NCG.getCardEffectDisplay(selected).replace(/\n/g, '<br/>')}</div>
                 </div>`
              : ''
          }
        </div>
      </div>
    `;

    document.getElementById('gal-search').addEventListener('input', (e) => { appState.galleryQuery = e.target.value; renderGallery(); });
    container.querySelectorAll('[data-gal-color]').forEach((btn) => {
      btn.addEventListener('click', () => { appState.galleryColor = btn.dataset.galColor; renderGallery(); });
    });
    container.querySelectorAll('[data-gal-type]').forEach((btn) => {
      btn.addEventListener('click', () => { appState.galleryType = btn.dataset.galType; renderGallery(); });
    });
    container.querySelectorAll('[data-gal-card]').forEach((el) => {
      el.addEventListener('click', () => {
        appState.gallerySelectedId = el.dataset.galCard;
        renderGallery();
        if (window.innerWidth <= 980) {
          const panel = container.querySelector('.side-panel');
          if (panel && panel.scrollIntoView) {
            panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      });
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
    const progressTarget = totalCards > 30 ? 50 : 30;
    const progressPct = Math.min(100, Math.round((totalCards / progressTarget) * 100));

    container.innerHTML = `
      <div class="gallery-toolbar">
        <div class="gallery-toolbar-top" style="flex-wrap:wrap;">
          <input class="search-input" id="db-search" placeholder="${t('dbSearchPlaceholder')}" value="${appState.builderSearch}" />
          <select class="select-ctrl" id="db-leader">
            ${leaders.map((l) => `<option value="${l.id}" ${l.id === appState.builderLeaderId ? 'selected' : ''}>Leader: ${l.id} ${cardName(l)} (${l.color} · LIFE ${l.stats.life})</option>`).join('')}
          </select>
          <button class="btn btn-warm" id="db-load-red">${t('dbLoadRed')}</button>
          <button class="btn btn-warm" id="db-load-blue">${t('dbLoadBlue')}</button>
          <button class="btn btn-danger" id="db-clear">${t('dbClear')}</button>
        </div>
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

        <div class="side-panel db-side-clean" style="position:sticky;top:54px;">
          <h3>${t('dbListTitle', { n: totalCards })}</h3>
          <div class="db-progress-wrap">
            <div class="db-progress-track">
              <div class="db-progress-fill ${isValidSize && !colorMismatch ? 'is-ready' : ''}" style="width:${progressPct}%;"></div>
            </div>
            <span class="db-progress-label ${isValidSize && !colorMismatch ? 'is-ready' : ''}">
              ${isValidSize && !colorMismatch ? t('dbProgressReady', { n: totalCards }) : t('dbProgressNeed', { n: totalCards })}
            </span>
          </div>
          <input class="text-input" id="db-name" style="width:100%;margin-bottom:8px;" value="${appState.builderDeckName}" placeholder="${t('dbDeckNamePlaceholder')}" />
          <div style="font-size:12px;margin-bottom:10px;color:${isValidSize && !colorMismatch ? '#2e8b57' : '#b45309'};">
            ${t('dbLeaderRow', { name: cardName(leader), life: leader.stats.life })}
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;max-height:260px;overflow-y:auto;margin-bottom:10px;font-size:12px;">
            ${Object.entries(appState.builderCounts)
              .filter(([, cnt]) => cnt > 0)
              .map(([id, cnt]) => {
                const def = NCG.getCard(id, appState.rulesetId, lang);
                return `<div style="display:flex;justify-content:space-between;background:var(--bg-warm);border:1px solid var(--border);padding:5px 8px;border-radius:6px;">
                          <span>${def.id} ${cardName(def)}</span>
                          <strong>× ${cnt}</strong>
                        </div>`;
              })
              .join('') || `<div style="color:var(--muted);">${t('dbEmptyHint')}</div>`}
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button class="btn btn-dark" id="db-save-deck" ${totalCards < 15 || colorMismatch ? 'disabled' : ''}>${t('dbSaveBtn')}</button>
            <button class="btn btn-primary" id="db-play-ai" ${totalCards < 15 || colorMismatch ? 'disabled' : ''}>${t('dbPlayAiBtn')}</button>
            <button class="btn" id="db-export-code">${t('dbExportBtn')}</button>
          </div>
          ${
            appState.savedDecks.length > 0
              ? `<h3 style="margin-top:14px;">${t('dbSavedTitle')} (${appState.savedDecks.length})</h3>
                 <div style="display:flex;flex-direction:column;gap:5px;">
                   ${appState.savedDecks
                     .map(
                       (d) =>
                         `<div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg-warm);border:1px solid var(--border);padding:5px 8px;border-radius:6px;font-size:12px;">
                            <span>${d.name}</span>
                            <div style="display:flex;gap:4px;">
                              <button class="btn" style="padding:2px 6px;font-size:11px;" data-load-saved="${d.id}">${t('dbLoadBtn')}</button>
                              <button class="btn btn-danger" style="padding:2px 6px;font-size:11px;" data-del-saved="${d.id}">${t('dbDelBtn')}</button>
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
  // VIEW 5: RULES REFERENCE (Localized ZH / JA / EN)
  // =========================================================
  function renderRulesTab() {
    document.getElementById('view-rules').innerHTML = NCG.getRulesHtml();
  }

  window.addEventListener('DOMContentLoaded', init);
})(window);
