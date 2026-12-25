/**
 * Bandai NARUTO CARD GAME — Clean Gameplay Animations
 * Handles crisp, readable card-game animations without blocking clicks or cluttering the warm UI:
 * 1. Draw Card flight (Deck -> Hand with real card back)
 * 2. Character / EX Summon drop-in slam + warm ring ripple
 * 3. Leader LIFE damage / heal shake & floating numbers
 * 4. Attack lunge + Character HP damage shake & K.O. burst
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  function getLayer() {
    let layer = document.getElementById('anim-fx-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'anim-fx-layer';
      layer.className = 'anim-fx-layer';
      document.body.appendChild(layer);
    }
    return layer;
  }

  function centerOf(el) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r };
  }

  function spawnFloatText(x, y, text, cls = 'float-dmg') {
    const layer = getLayer();
    const div = document.createElement('div');
    div.className = `anim-float-text ${cls}`;
    div.textContent = text;
    div.style.left = `${x}px`;
    div.style.top = `${y}px`;
    layer.appendChild(div);
    setTimeout(() => div.remove(), 980);
  }

  function spawnRing(x, y, cls = 'ring-gold') {
    const layer = getLayer();
    const div = document.createElement('div');
    div.className = `anim-ripple-ring ${cls}`;
    div.style.left = `${x}px`;
    div.style.top = `${y}px`;
    layer.appendChild(div);
    setTimeout(() => div.remove(), 680);
  }

  function pulseClass(el, className, duration = 560) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    setTimeout(() => el.classList.remove(className), duration);
  }

  function animateDrawCards(playerIdx, count, activeHandIdx) {
    const deckEl = document.querySelector(`[data-deck-owner="${playerIdx}"]`);
    const handEl =
      playerIdx === activeHandIdx
        ? document.getElementById('hand-scroll-grid') || document.getElementById('hand-tray')
        : document.getElementById('left-opp-hand');
    const from = centerOf(deckEl);
    const to = centerOf(handEl);
    if (!from || !to) return;

    const layer = getLayer();
    const n = Math.min(5, Math.max(1, count || 1));
    const drawLabel = typeof NCG.t === 'function' ? NCG.t('animDraw', { n }) : `+${n} 抽牌`;
    spawnFloatText(from.x, from.y - 16, drawLabel, 'float-draw');

    for (let i = 0; i < n; i++) {
      setTimeout(() => {
        const card = document.createElement('div');
        card.className = 'anim-fly-card';
        card.innerHTML = `<img src="assets/cards/card_back_main.jpg" alt="" />`;
        card.style.left = `${from.x - 26}px`;
        card.style.top = `${from.y - 36}px`;
        card.style.setProperty('--dx', `${to.x - from.x + (i - (n - 1) / 2) * 14}px`);
        card.style.setProperty('--dy', `${to.y - from.y}px`);
        layer.appendChild(card);
        setTimeout(() => card.remove(), 560);
      }, i * 110);
    }
  }

  function animateSummon(event) {
    const isEx = event.type === 'EX_SUMMON_RED' || event.type === 'EX_SUMMON_BLUE';
    const unitEl = event.targetUid ? document.querySelector(`[data-unit-uid="${event.targetUid}"]`) : null;
    if (unitEl) {
      pulseClass(unitEl, isEx ? 'anim-ex-summon' : 'anim-summon-drop', 720);
      const pos = centerOf(unitEl);
      if (pos) {
        spawnRing(pos.x, pos.y, isEx ? 'ring-ex' : 'ring-gold');
        const label =
          typeof NCG.t === 'function'
            ? NCG.t(isEx ? 'animExSummon' : 'animSummon')
            : isEx
            ? 'EX 降臨！'
            : '登場！';
        spawnFloatText(pos.x, pos.y - 24, label, isEx ? 'float-ex' : 'float-summon');
      }
    }
  }

  function tr(key, vars, fallback) {
    if (typeof NCG.t === 'function') return NCG.t(key, vars);
    return fallback;
  }

  function animateLifeChange(event) {
    const leaderEl = document.querySelector(`[data-leader-owner="${event.playerIdx}"]`);
    const chipEl = document.querySelector(`[data-life-chip="${event.playerIdx}"]`);
    const isDmg = event.delta < 0;
    const amt = Math.abs(event.delta);
    const label = isDmg
      ? tr('animLifeDmg', { n: amt }, `-${amt} LIFE`)
      : tr('animLifeHeal', { n: amt }, `+${amt} LIFE`);

    if (leaderEl) {
      pulseClass(leaderEl, isDmg ? 'anim-hit-shake' : 'anim-heal-glow', 580);
      const pos = centerOf(leaderEl);
      if (pos) {
        if (isDmg) spawnRing(pos.x, pos.y, 'ring-hit');
        spawnFloatText(pos.x, pos.y - 14, label, isDmg ? 'float-dmg' : 'float-heal');
      }
    }
    if (chipEl) {
      pulseClass(chipEl, isDmg ? 'anim-chip-dmg' : 'anim-chip-heal', 620);
    }
  }

  function animateAttackSlash(event, topIdx) {
    // 1. Lunge attacker toward opponent
    const atkEl =
      event.attackerKind === 'LEADER'
        ? document.querySelector(`[data-leader-owner="${event.playerIdx}"]`)
        : event.attackerUid
        ? document.querySelector(`[data-unit-uid="${event.attackerUid}"]`)
        : null;
    if (atkEl) {
      const isTopAttacker = event.playerIdx === topIdx;
      pulseClass(atkEl, isTopAttacker ? 'anim-lunge-down' : 'anim-lunge-up', 420);
    }

    // 2. If hitting a Character, shake target & show localized floating damage!
    if (event.targetKind === 'CHARACTER' && event.targetUid) {
      const tgtEl = document.querySelector(`[data-unit-uid="${event.targetUid}"]`);
      if (tgtEl) {
        pulseClass(tgtEl, 'anim-hit-shake', 520);
        const pos = centerOf(tgtEl);
        if (pos) {
          spawnRing(pos.x, pos.y, 'ring-hit');
          spawnFloatText(pos.x, pos.y - 16, tr('animHpDmg', { n: event.amount }, `-${event.amount} DMG`), 'float-dmg');
        }
      }
    }
  }

  function animateKo(event) {
    const trashEl = document.querySelector(`[data-open-trash="${event.ownerIdx}"]`);
    if (trashEl) {
      pulseClass(trashEl, 'anim-hit-shake', 520);
      const pos = centerOf(trashEl);
      if (pos) {
        spawnRing(pos.x, pos.y, 'ring-hit');
        spawnFloatText(pos.x, pos.y - 18, tr('animKo', null, 'K.O.!'), 'float-ko');
      }
    }
  }

  function animateLocalizedEffect(event, key, cls = 'float-summon', fallback = '') {
    const el =
      (event.targetUid && document.querySelector(`[data-unit-uid="${event.targetUid}"]`)) ||
      document.querySelector(`[data-leader-owner="${event.playerIdx}"]`);
    const pos = centerOf(el);
    if (!pos) return;
    spawnRing(pos.x, pos.y, cls === 'float-dmg' ? 'ring-hit' : 'ring-gold');
    spawnFloatText(pos.x, pos.y - 20, tr(key, null, fallback), cls);
  }

  function animateSupportCutIn(event, cardLang = 'en') {
    if (!event || !event.cardId) return;
    const layer = getLayer();
    // Remove any previous cut-in popup cleanly so rapid chains stay crisp
    layer.querySelectorAll('.anim-cutin-popup').forEach((n) => n.remove());

    const arenaEl = document.getElementById('arena-root');
    const center = centerOf(arenaEl) || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const uiLang = typeof NCG.getUiLang === 'function' ? NCG.getUiLang() : 'zh';
    const cardDef = typeof NCG.getCard === 'function' ? NCG.getCard(event.cardId, null, cardLang) : null;
    const displayName =
      uiLang === 'en'
        ? event.cardNameEn || event.cardName
        : uiLang === 'ja'
        ? event.cardNameJa || event.cardName
        : event.cardName;
    const displayJutsu = uiLang === 'en' ? event.jutsuNameEn || event.jutsuName : event.jutsuName;
    const badge = tr('animCutInBadge', null, 'Support Cut-In!');
    const srcText =
      event.sourceZone === 'hand'
        ? tr('animFromHand', null, 'From Hand')
        : tr('animFromSet', null, 'Flipped Face-Up');
    const effectDesc =
      cardDef && typeof NCG.getCardEffectDisplay === 'function'
        ? NCG.getCardEffectDisplay(cardDef).replace(/\n/g, ' ')
        : '';

    const popup = document.createElement('div');
    popup.className = 'anim-cutin-popup';
    popup.style.left = `${center.x}px`;
    popup.style.top = `${center.y}px`;
    popup.innerHTML = `
      <div class="anim-cutin-card-wrap">
        <img src="assets/cards/${cardLang}/${event.cardId}.webp" alt="${displayName}" />
      </div>
      <div class="anim-cutin-info">
        <div class="anim-cutin-tags">
          <span class="anim-cutin-chain">Chain ${event.linkNo || 1}</span>
          <span class="anim-cutin-src">${srcText}</span>
        </div>
        <div class="anim-cutin-badge">${badge}</div>
        <div class="anim-cutin-name">${displayName}</div>
        <div class="anim-cutin-jutsu">【${displayJutsu}】</div>
        ${effectDesc ? `<div class="anim-cutin-desc">${effectDesc}</div>` : ''}
      </div>
    `;
    layer.appendChild(popup);
    setTimeout(() => popup.remove(), 1780);
  }

  /**
   * Epic Match-Found VS Clash Intro Overlay (1.9s, non-blocking)
   * Slides in both players' Leader cards + names + VS seal emblem when an online match connects!
   */
  NCG.playMatchFoundAnim = function playMatchFoundAnim({
    myName = 'You',
    myLeaderId = 'N-001',
    oppName = 'Opponent',
    oppLeaderId = 'N-012',
    roomCode = '',
    cardLang = 'en',
  } = {}) {
    const layer = getLayer();
    layer.querySelectorAll('.anim-vs-overlay').forEach((n) => n.remove());

    const titleText = tr('animMatchFound', null, 'Match Found! Duel Start!');
    const roomText = roomCode ? tr('animRoomLabel', { code: roomCode }, `Room ${roomCode}`) : '';

    const overlay = document.createElement('div');
    overlay.className = 'anim-vs-overlay';
    overlay.innerHTML = `
      <div class="anim-vs-stage">
        <div class="anim-vs-side vs-left">
          <div class="anim-vs-card">
            <img src="assets/cards/${cardLang}/${myLeaderId}.webp" alt="${myName}" />
          </div>
          <div class="anim-vs-name">${myName}</div>
        </div>
        <div class="anim-vs-center">
          <div class="anim-vs-badge">VS</div>
          <div class="anim-vs-title">${titleText}</div>
          ${roomText ? `<div class="anim-vs-room">${roomText}</div>` : ''}
        </div>
        <div class="anim-vs-side vs-right">
          <div class="anim-vs-card">
            <img src="assets/cards/${cardLang}/${oppLeaderId}.webp" alt="${oppName}" />
          </div>
          <div class="anim-vs-name">${oppName}</div>
        </div>
      </div>
    `;
    layer.appendChild(overlay);
    setTimeout(() => overlay.remove(), 1950);
  };

  NCG.playBattleAnim = function playBattleAnim(event, { activeHandIdx = 0, topIdx = 1, cardLang = 'en' } = {}) {
    if (!event || !event.type) return;
    // Defer 1 frame so freshly rendered DOM nodes (e.g. summoned character) exist with final coordinates
    requestAnimationFrame(() => {
      switch (event.type) {
        case 'SUPPORT_CUT_IN':
          animateSupportCutIn(event, cardLang);
          break;
        case 'DRAW_CARDS':
          animateDrawCards(event.playerIdx, event.count, activeHandIdx);
          break;
        case 'KUCHIYOSE':
        case 'EX_SUMMON_RED':
        case 'EX_SUMMON_BLUE':
          animateSummon(event);
          break;
        case 'LIFE_CHANGE':
          animateLifeChange(event);
          break;
        case 'ATTACK_SLASH':
          animateAttackSlash(event, topIdx);
          break;
        case 'KO_BURST':
          animateKo(event);
          break;
        case 'CHAKRA_RECOVERY':
          animateLocalizedEffect(event, 'animRecover', 'float-heal', 'CHAKRA Restored!');
          break;
        case 'CHAKRA_BUFF':
        case 'EXPANSION_JUTSU':
          animateLocalizedEffect(event, 'animBuffPow', 'float-summon', 'POW Up!');
          break;
        case 'SHARINGAN_LOCK':
          animateLocalizedEffect(event, 'animLock', 'float-dmg', 'Attack Locked!');
          break;
        case 'LIGHTNING_BLADE':
        case 'KOTO_AMATSUKAMI':
          animateLocalizedEffect(event, 'animNegate', 'float-ex', 'Negated!');
          break;
        case 'SHADOW_POSSESSION':
          animateLocalizedEffect(event, 'animCancelAtk', 'float-draw', 'Attack Interrupted!');
          break;
        case 'SAKURA_IMPACT':
          animateLocalizedEffect(event, 'animBounce', 'float-draw', 'Returned to Hand!');
          break;
      }
    });
  };
})(window);
