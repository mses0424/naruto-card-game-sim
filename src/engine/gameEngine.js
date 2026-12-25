/**
 * Bandai NARUTO CARD GAME — Complete Deterministic Rules Engine
 * Handles full game loop:
 * Setup -> Mulligan -> Turn Loop (Refresh -> Draw -> Main / Battle + Support LIFO Chain -> Last Chance -> End) -> Win Check
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  let uidCounter = 1;
  function nextUid(prefix = 'card') {
    return `${prefix}_${uidCounter++}`;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  class NarutoGameEngine {
    constructor(options = {}) {
      this.onStateChange = options.onStateChange || (() => {});
      this.onVfx = options.onVfx || (() => {});
      this.stepByStepChain = Boolean(options.stepByStepChain);
      this.state = null;
    }

    /**
     * Initialize a new match between Player 0 (Bottom / Human) and Player 1 (Top / AI or P2).
     */
    startMatch({
      rulesetId = 'JUMP_FESTA_2027',
      cardLang = 'jp',
      p0Deck = NCG.PRESET_DECKS.DEMO_RED_NARUTO,
      p1Deck = NCG.PRESET_DECKS.DEMO_BLUE_SASUKE,
      mode = 'VS_AI', // 'VS_AI' | 'SANDBOX_2P' | 'ONLINE_PVP'
      firstPlayer = 0,
      skipMulligan = false,
    } = {}) {
      uidCounter = 1;
      const createPlayer = (idx, deckConfig, isAi) => {
        const leaderDef = NCG.getCard(deckConfig.leaderId, rulesetId, cardLang);
        const deckCards = [];
        deckConfig.cards.forEach(({ id, count }) => {
          for (let i = 0; i < count; i++) {
            const def = NCG.getCard(id, rulesetId, cardLang);
            if (def) {
              deckCards.push({ uid: nextUid(`p${idx}`), def, owner: idx });
            }
          }
        });
        const shuffledDeck = shuffle(deckCards);
        return {
          idx,
          name:
            mode === 'ONLINE_PVP'
              ? idx === 0
                ? `房主 P1（${leaderDef.nameZh}）`
                : `挑戰者 P2（${leaderDef.nameZh}）`
              : idx === 0
              ? `玩家 1（${leaderDef.nameZh}）`
              : isAi
              ? `忍界 AI（${leaderDef.nameZh}）`
              : `玩家 2（${leaderDef.nameZh}）`,
          isAi,
          deckName: deckConfig.name,
          leader: {
            uid: `LEADER_${idx}`,
            def: leaderDef,
            life: leaderDef.stats.life,
            maxLife: leaderDef.stats.life,
            rested: false,
            cannotAttackThisTurn: false,
            cannotAttackNextTurn: false,
          },
          leaderAbilityUsedThisTurn: false,
          chakra: Array.from({ length: NCG.LIMITS.CHAKRA_POOL_SIZE }, (_, i) => ({
            idx: i,
            faceUp: true,
            cardId: 'C-001', // Basic Chakra card for all 5 slots
          })),
          chakraLockedTurns: 0,
          summonCardRested: false,
          deck: shuffledDeck,
          hand: [],
          characters: [], // Active battlefield units (unlimited)
          supports: [],   // Face-down set support cards (max 5)
          trash: [],
          exile: [],      // Exiled cards (e.g., ST02-001 Sasuke Leader)
          mulliganDone: false,
          turnsTaken: 0,
        };
      };

      this.state = {
        rulesetId,
        cardLang,
        mode,
        turnNumber: 1,
        activePlayer: firstPlayer,
        firstPlayer,
        phase: skipMulligan ? NCG.PHASES.MAIN : NCG.PHASES.MULLIGAN,
        players: [
          createPlayer(0, p0Deck, false),
          createPlayer(1, p1Deck, mode === 'VS_AI'),
        ],
        battle: null,
        chain: null, // { trigger: 'MAIN'|'ATTACK'|'LAST_CHANCE', links: [], priorityPlayer: 0|1, passedCount: 0 }
        pendingChainResume: null,
        pendingPrompt: null,
        winner: null,
        winReason: null,
        logs: [],
        vfxSeq: 0,
        lastVfxEvents: [],
      };

      // Draw 5 starting hand cards for each player
      this.drawCards(0, NCG.LIMITS.STARTING_HAND_SIZE, { silent: true });
      this.drawCards(1, NCG.LIMITS.STARTING_HAND_SIZE, { silent: true });

      this.log(`⚔️ 對戰開始！【${NCG.RULESETS[rulesetId].shortName}】${this.pName(firstPlayer)} 獲得先攻！`);
      this.log(`📜 雙方各抽取 ${NCG.LIMITS.STARTING_HAND_SIZE} 張起始手牌，5 張查克拉正面就緒。`);

      if (skipMulligan) {
        this.beginTurn(firstPlayer);
      } else {
        // AI auto-decides mulligan immediately
        if (this.state.players[1].isAi) {
          this.state.players[1].mulliganDone = true;
        }
        this.notify();
      }
      return this.state;
    }

    pName(idx) {
      return this.state.players[idx].name;
    }

    isAiControlled(idx) {
      return this.state.players[idx].isAi;
    }

    log(msg) {
      if (!this.state) return;
      // Strip decorative emojis for clean, minimalist battle logs
      const cleanText = String(msg || '')
        .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
        .replace(/^\s+/, '')
        .replace(/\s{2,}/g, ' ');
      this.state.logs.unshift({
        id: nextUid('log'),
        turn: this.state.turnNumber,
        phase: this.state.phase,
        text: cleanText,
      });
      if (this.state.logs.length > 120) this.state.logs.pop();
    }

    emitVfx(type, payload = {}) {
      const ev = { type, ...payload };
      if (this.state) {
        this.state.vfxSeq = (this.state.vfxSeq || 0) + 1;
        ev._seq = this.state.vfxSeq;
        this.state.lastVfxEvents = [...(this.state.lastVfxEvents || []).slice(-7), ev];
      }
      this.onVfx(ev);
    }

    notify() {
      this.onStateChange(this.state);
    }

    requestPrompt(prompt) {
      this.state.pendingPrompt = prompt;
      this.notify();
    }

    resolvePrompt(answer) {
      const prompt = this.state.pendingPrompt;
      if (!prompt) return;
      this.state.pendingPrompt = null;

      if (prompt.type === 'CHOOSE_HAND_TO_TOP_DECK') {
        this.putHandCardOnTopDeck(prompt.playerIdx, answer);
      } else if (prompt.type === 'CHOOSE_HAND_TO_TRASH') {
        this.trashHandCard(prompt.playerIdx, answer);
      } else if (prompt.type === 'CHOOSE_HAND_TO_EXILE') {
        this.exileHandCard(prompt.playerIdx, answer);
      } else if (prompt.type === 'SCRY_TOP_DECK') {
        const p = this.state.players[prompt.playerIdx];
        if (answer === 'BOTTOM' && p.deck.length > 1) {
          const top = p.deck.shift();
          p.deck.push(top);
          this.log(`💧 ${this.pName(prompt.playerIdx)} 將《${top.def.nameZh}》放回牌組最下方。`);
        } else if (p.deck.length > 0) {
          this.log(`💧 ${this.pName(prompt.playerIdx)} 將《${p.deck[0].def.nameZh}》保留於牌組最上方。`);
        }
      } else if (typeof prompt.onConfirm === 'function') {
        prompt.onConfirm(answer);
      }

      if (!this.state.pendingPrompt && this.state.pendingChainResume) {
        this.continueChainResolution();
      }
      if (!this.state.pendingPrompt) {
        this.checkWinCondition();
      }
      this.notify();
    }

    // =========================================================
    // MULLIGAN
    // =========================================================
    performMulligan(playerIdx, redraw = false) {
      if (this.state.phase !== NCG.PHASES.MULLIGAN) return false;
      const p = this.state.players[playerIdx];
      if (p.mulliganDone) return false;

      if (redraw) {
        // Official Mulligan Rule: Place the 5 starting cards on the BOTTOM of deck -> Draw 5 fresh cards -> THEN shuffle deck!
        p.deck = [...p.deck, ...p.hand];
        p.hand = [];
        this.drawCards(playerIdx, NCG.LIMITS.STARTING_HAND_SIZE, { silent: true });
        p.deck = shuffle(p.deck);
        this.log(`🔄 ${this.pName(playerIdx)} 執行調度手牌（Mulligan）：將原本 5 張放回牌組最下方，重抽 5 張新牌後重新洗牌。`);
      } else {
        this.log(`✋ ${this.pName(playerIdx)} 保留起始手牌。`);
      }
      p.mulliganDone = true;

      if (this.state.players[0].mulliganDone && this.state.players[1].mulliganDone) {
        this.beginTurn(this.state.firstPlayer);
      } else {
        this.notify();
      }
      return true;
    }

    // =========================================================
    // TURN LIFECYCLE
    // =========================================================
    beginTurn(playerIdx) {
      if (this.state.winner !== null) return;
      const p = this.state.players[playerIdx];
      this.state.activePlayer = playerIdx;
      p.turnsTaken += 1;

      // 1. REFRESH PHASE
      this.state.phase = NCG.PHASES.REFRESH;
      p.leader.rested = false;
      p.leader.cannotAttackThisTurn = p.leader.cannotAttackNextTurn;
      p.leader.cannotAttackNextTurn = false;
      p.leaderAbilityUsedThisTurn = false;
      p.summonCardRested = false;

      if (p.chakraLockedTurns > 0) {
        p.chakraLockedTurns -= 1;
      }

      p.characters.forEach((u) => {
        u.rested = false;
        u.summonedThisTurn = false;
        u.abilityUsedThisTurn = false;
        u.cannotAttackThisTurn = u.cannotAttackNextTurn;
        u.cannotAttackNextTurn = false;
      });

      this.log(`— 第 ${this.state.turnNumber} 回合：${this.pName(playerIdx)} —`);

      // 2. DRAW PHASE
      this.state.phase = NCG.PHASES.DRAW;
      let drawCount = NCG.LIMITS.NORMAL_DRAW;
      if (p.turnsTaken === 1) {
        drawCount =
          playerIdx === this.state.firstPlayer
            ? NCG.LIMITS.FIRST_TURN_P1_DRAW
            : NCG.LIMITS.FIRST_TURN_P2_DRAW;
      }
      this.drawCards(playerIdx, drawCount);
      if (this.checkWinCondition()) {
        this.notify();
        return;
      }

      // 3. MAIN PHASE
      this.state.phase = NCG.PHASES.MAIN;
      if (p.turnsTaken === 1) {
        this.log(`⚠️ 規則提示：雙方第 1 回合無法宣告攻擊，可部署角色與蓋放支援卡！`);
      }
      this.notify();
    }

    /**
     * Active player declares intent to end turn -> enters LAST_CHANCE window if opponent can respond, else END.
     */
    requestEndTurn() {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) {
        return false;
      }
      const oppIdx = 1 - this.state.activePlayer;
      const oppQuickSupports = this.getActivatableSupports(oppIdx, 'LAST_CHANCE');
      if (oppQuickSupports.length > 0) {
        this.state.phase = NCG.PHASES.LAST_CHANCE;
        this.state.chain = {
          trigger: 'LAST_CHANCE',
          links: [],
          priorityPlayer: oppIdx,
          passedCount: 0,
        };
        this.log(`⏳ 進入【最終反擊窗口 (Last Chance)】：${this.pName(oppIdx)} 可發動【速攻 (Quick)】支援！`);
        this.notify();
        return true;
      }
      this.finishEndPhase();
      return true;
    }

    finishEndPhase() {
      if (this.state.winner !== null) return;
      this.state.phase = NCG.PHASES.END;

      // Heal all surviving characters & clear end-of-turn temporary modifiers
      [0, 1].forEach((pi) => {
        this.state.players[pi].characters.forEach((u) => {
          if (u.damage > 0) u.damage = 0;
          u.powBonus = 0;
          u.dmgBonus = 0;
          u.rushThisTurn = false;
          u.supportImmuneThisTurn = false;
        });
      });

      this.log(`🌙 回合結束：所有存活角色傷害回復，回合增益效果清除。`);
      this.state.turnNumber += 1;
      const nextPlayer = 1 - this.state.activePlayer;
      this.beginTurn(nextPlayer);
    }

    // =========================================================
    // CARD & RESOURCE HELPERS
    // =========================================================
    drawCards(playerIdx, count, { silent = false } = {}) {
      const p = this.state.players[playerIdx];
      const drawn = [];
      for (let i = 0; i < count; i++) {
        if (p.deck.length === 0) {
          this.setWinner(1 - playerIdx, `${this.pName(playerIdx)} 牌庫耗盡無法抽牌！`);
          return drawn;
        }
        const card = p.deck.shift();
        p.hand.push(card);
        drawn.push(card);
      }
      if (!silent && drawn.length > 0) {
        this.emitVfx('DRAW_CARDS', { playerIdx, count: drawn.length });
        this.log(`🃏 ${this.pName(playerIdx)} 抽了 ${drawn.length} 張牌（手牌 ${p.hand.length} / 牌組 ${p.deck.length}）。`);
      }
      return drawn;
    }

    getActiveChakraCount(playerIdx) {
      return this.state.players[playerIdx].chakra.filter((c) => c.faceUp).length;
    }

    spendChakra(playerIdx, amount) {
      const p = this.state.players[playerIdx];
      const faceUp = p.chakra.filter((c) => c.faceUp);
      if (faceUp.length < amount) return false;
      for (let i = 0; i < amount; i++) {
        faceUp[i].faceUp = false;
      }
      this.emitVfx('CHAKRA_SPEND', { playerIdx, amount });
      return true;
    }

    canLeaderRecover(playerIdx) {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== playerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      const p = this.state.players[playerIdx];
      if (p.turnsTaken < 2) return false;
      if (p.leader.rested) return false;
      if (p.chakraLockedTurns > 0) return false;
      return p.chakra.some((c) => !c.faceUp);
    }

    performLeaderRecovery(playerIdx) {
      if (!this.canLeaderRecover(playerIdx)) return false;
      const p = this.state.players[playerIdx];
      p.leader.rested = true;
      p.chakra.forEach((c) => (c.faceUp = true));
      this.emitVfx('CHAKRA_RECOVERY', { playerIdx, text: '查克拉全回復！' });
      this.log(`💠 ${this.pName(playerIdx)} 橫置領袖《${p.leader.def.nameZh}》發動【查克拉恢復】：5 張查克拉全數翻回正面！`);
      this.notify();
      return true;
    }

    putHandCardOnTopDeck(playerIdx, cardUid) {
      const p = this.state.players[playerIdx];
      const idx = p.hand.findIndex((c) => c.uid === cardUid);
      if (idx === -1) return false;
      const [card] = p.hand.splice(idx, 1);
      p.deck.unshift(card);
      this.log(`📚 ${this.pName(playerIdx)} 將 1 張手牌放回牌組最上方。`);
      return true;
    }

    trashHandCard(playerIdx, cardUid) {
      const p = this.state.players[playerIdx];
      const idx = p.hand.findIndex((c) => c.uid === cardUid);
      if (idx === -1) return false;
      const [card] = p.hand.splice(idx, 1);
      p.trash.push(card);
      this.log(`🗑️ ${this.pName(playerIdx)} 捨棄了《${card.def.nameZh}》。`);
      return true;
    }

    exileHandCard(playerIdx, cardUid) {
      const p = this.state.players[playerIdx];
      const idx = p.hand.findIndex((c) => c.uid === cardUid);
      if (idx === -1) return false;
      const [card] = p.hand.splice(idx, 1);
      p.exile.push(card);
      this.log(`🌀 ${this.pName(playerIdx)} 將《${card.def.nameZh}》除外（Exile，共 ${p.exile.length} 張）。`);
      return true;
    }

    removeFromZone(playerIdx, zoneName, cardUid) {
      const zone = this.state.players[playerIdx][zoneName];
      const idx = zone.findIndex((c) => c.uid === cardUid);
      if (idx === -1) return null;
      return zone.splice(idx, 1)[0];
    }

    shuffleDeck(playerIdx) {
      this.state.players[playerIdx].deck = shuffle(this.state.players[playerIdx].deck);
    }

    // =========================================================
    // EFFECTIVE STATS & KEYWORDS
    // =========================================================
    getEffectivePow(unit) {
      return Math.max(0, (unit.def.stats.pow || 0) + (unit.powBonus || 0));
    }

    getEffectiveDmg(unit) {
      return Math.max(0, (unit.def.stats.dmg || 0) + (unit.dmgBonus || 0));
    }

    getEffectiveHp(unit) {
      return unit.def.stats.hp || 0;
    }

    hasRush(unit) {
      if (unit.effectsNegated) return false;
      if (unit.rushThisTurn) return true;
      if (unit.def.keywords && unit.def.keywords.includes('Rush')) return true;
      // N-007 Minato Namikaze conditional Rush: on your turn, if POW >= 10
      if (
        unit.def.id === 'N-007' &&
        this.state.activePlayer === unit.owner &&
        this.getEffectivePow(unit) >= 10
      ) {
        return true;
      }
      return false;
    }

    canUnitAttack(playerIdx, unit) {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== playerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      const p = this.state.players[playerIdx];
      if (p.turnsTaken === 1) return false; // Turn 1 no attack rule
      if (unit.rested || unit.cannotAttackThisTurn) return false;
      if (unit.summonedThisTurn && !this.hasRush(unit)) return false;
      return true;
    }

    canLeaderAttack(playerIdx) {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== playerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      const p = this.state.players[playerIdx];
      if (p.turnsTaken === 1) return false;
      return !p.leader.rested && !p.leader.cannotAttackThisTurn;
    }

    getAllFieldCharacters() {
      return [...this.state.players[0].characters, ...this.state.players[1].characters];
    }

    findCharacterByUid(uid) {
      for (const p of this.state.players) {
        const found = p.characters.find((u) => u.uid === uid);
        if (found) return found;
      }
      return null;
    }

    // =========================================================
    // SUMMONING & SETTING SUPPORTS
    // =========================================================
    canNormalSummon(playerIdx, cardUid) {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== playerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      const p = this.state.players[playerIdx];
      if (p.summonCardRested) return false;
      if (p.characters.length >= NCG.LIMITS.MAX_CHARACTER_SLOTS) return false;
      const card = p.hand.find((c) => c.uid === cardUid);
      return Boolean(card && card.def.type === NCG.CARD_TYPES.CHARACTER);
    }

    normalSummon(playerIdx, cardUid) {
      if (!this.canNormalSummon(playerIdx, cardUid)) return false;
      const p = this.state.players[playerIdx];
      const idx = p.hand.findIndex((c) => c.uid === cardUid);
      const [card] = p.hand.splice(idx, 1);
      p.summonCardRested = true;
      const unit = this.summonCardInstanceToField(playerIdx, card);
      this.emitVfx('KUCHIYOSE', { playerIdx, targetUid: unit.uid, text: `登場！${card.def.nameZh}` });
      this.log(`📜 ${this.pName(playerIdx)} 橫置「登場卡」，召喚了《${card.def.nameZh}》（DMG ${card.def.stats.dmg} / POW ${card.def.stats.pow} / HP ${card.def.stats.hp}）！`);
      this.triggerOnSummon(playerIdx, unit);
      this.notify();
      return true;
    }

    canExSummon(playerIdx, cardUid) {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== playerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      const p = this.state.players[playerIdx];
      const card = p.hand.find((c) => c.uid === cardUid);
      if (!card || card.def.type !== NCG.CARD_TYPES.EX_CHARACTER) return false;
      const req = NCG.getExSummonRequirements(this, playerIdx, card.def);
      return req.canSummon;
    }

    exSummon(playerIdx, cardUid, sacrificeUids) {
      if (!this.canExSummon(playerIdx, cardUid)) return false;
      const p = this.state.players[playerIdx];
      const card = p.hand.find((c) => c.uid === cardUid);
      const req = NCG.getExSummonRequirements(this, playerIdx, card.def);
      const sacrifices = sacrificeUids
        .map((uid) => p.characters.find((u) => u.uid === uid))
        .filter(Boolean);
      if (!req.validateSelection(sacrifices)) return false;

      // Remove sacrifices to trash
      sacrifices.forEach((sac) => {
        const i = p.characters.findIndex((u) => u.uid === sac.uid);
        if (i !== -1) {
          const [removed] = p.characters.splice(i, 1);
          p.trash.push({ uid: removed.uid, def: removed.def, owner: playerIdx });
        }
      });

      // Remove EX card from hand and summon
      const handIdx = p.hand.findIndex((c) => c.uid === cardUid);
      const [exCard] = p.hand.splice(handIdx, 1);
      const unit = this.summonCardInstanceToField(playerIdx, exCard);
      this.emitVfx(exCard.def.vfxId || 'EX_SUMMON_RED', {
        playerIdx,
        targetUid: unit.uid,
        text: `EX 降臨！${exCard.def.nameZh}`,
      });
      this.log(
        `🌟 ${this.pName(playerIdx)} 獻祭 ${sacrifices.map((s) => `《${s.def.nameZh}》`).join('、')}，EX 召喚了《${exCard.def.nameZh}》（DMG ${exCard.def.stats.dmg} / POW ${exCard.def.stats.pow} / HP ${exCard.def.stats.hp}）！`
      );
      this.triggerOnSummon(playerIdx, unit);
      this.notify();
      return true;
    }

    summonCardInstanceToField(playerIdx, cardInst, { effectsNegated = false } = {}) {
      const p = this.state.players[playerIdx];
      if (p.characters.length >= NCG.LIMITS.MAX_CHARACTER_SLOTS) return null;
      const unit = {
        uid: cardInst.uid,
        def: cardInst.def,
        owner: playerIdx,
        rested: false,
        damage: 0,
        powBonus: 0,
        dmgBonus: 0,
        summonedThisTurn: true,
        rushThisTurn: false,
        effectsNegated,
        abilityUsedThisTurn: false,
        cannotAttackThisTurn: false,
        cannotAttackNextTurn: false,
        supportImmuneThisTurn: false,
      };
      p.characters.push(unit);
      return unit;
    }

    triggerOnSummon(playerIdx, unit) {
      if (!unit || unit.effectsNegated) return;
      const handler = NCG.CARD_EFFECTS[unit.def.effectId];
      if (handler && handler.type === 'ON_SUMMON') {
        handler.execute(this, playerIdx, unit);
      }
    }

    canSetSupport(playerIdx, cardUid) {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== playerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      const p = this.state.players[playerIdx];
      if (p.supports.length >= NCG.LIMITS.MAX_SUPPORT_SLOTS) return false;
      const card = p.hand.find((c) => c.uid === cardUid);
      return Boolean(card && card.def.support);
    }

    setSupport(playerIdx, cardUid) {
      if (!this.canSetSupport(playerIdx, cardUid)) return false;
      const p = this.state.players[playerIdx];
      const idx = p.hand.findIndex((c) => c.uid === cardUid);
      const [card] = p.hand.splice(idx, 1);
      p.supports.push({
        uid: card.uid,
        def: card.def,
        owner: playerIdx,
        setOnTurn: this.state.turnNumber,
      });
      this.emitVfx('SET_SUPPORT', { playerIdx, text: '蓋放忍術支援' });
      this.log(`🃏 ${this.pName(playerIdx)} 在支援區蓋放了 1 張面朝下的支援卡（共 ${p.supports.length}/5 格）。`);
      this.notify();
      return true;
    }

    // =========================================================
    // LEADER & CHARACTER MAIN ABILITIES
    // =========================================================
    canActivateLeaderAbility(playerIdx) {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== playerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      const leaderDef = this.state.players[playerIdx].leader.def;
      const handler = NCG.CARD_EFFECTS[leaderDef.effectId];
      return Boolean(handler && handler.canActivate(this, playerIdx));
    }

    activateLeaderAbility(playerIdx, targetOrArg = null) {
      if (!this.canActivateLeaderAbility(playerIdx)) return false;
      const leaderDef = this.state.players[playerIdx].leader.def;
      const handler = NCG.CARD_EFFECTS[leaderDef.effectId];
      const ok = handler.execute(this, playerIdx, targetOrArg);
      if (ok) {
        if (!this.state.pendingPrompt) {
          this.checkWinCondition();
        }
        this.notify();
      }
      return ok;
    }

    canActivateCharacterAbility(playerIdx, unitUid) {
      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== playerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      const unit = this.state.players[playerIdx].characters.find((u) => u.uid === unitUid);
      if (!unit) return false;
      const handler = NCG.CARD_EFFECTS[unit.def.effectId];
      return Boolean(handler && handler.type === 'CHAR_MAIN' && handler.canActivate(this, playerIdx, unit));
    }

    activateCharacterAbility(playerIdx, unitUid) {
      if (!this.canActivateCharacterAbility(playerIdx, unitUid)) return false;
      const unit = this.state.players[playerIdx].characters.find((u) => u.uid === unitUid);
      const handler = NCG.CARD_EFFECTS[unit.def.effectId];
      const ok = handler.execute(this, playerIdx, unit);
      if (ok) this.notify();
      return ok;
    }

    // =========================================================
    // SUPPORT ACTIVATION & LIFO CHAIN SYSTEM
    // =========================================================
    /**
     * List all activatable support cards for `playerIdx` in `context`.
     * Official Rule (Guide 06):
     * - On YOUR OWN TURN (`activePlayer === playerIdx`): you can activate Supports from BOTH your Hand AND face-down Support Zone!
     * - On OPPONENT'S TURN (`activePlayer !== playerIdx`): you can ONLY activate Supports already set face-down in your Support Zone!
     */
    getActivatableSupports(playerIdx, context) {
      if (this.state.pendingPrompt || this.state.pendingChainResume) return [];
      const p = this.state.players[playerIdx];
      const activeChakra = this.getActiveChakraCount(playerIdx);
      const chain = this.state.chain;
      const hasPriorLink = Boolean(chain && chain.links.length > 0);
      const lastLink = hasPriorLink ? chain.links[chain.links.length - 1] : null;
      const isOwnTurn = this.state.activePlayer === playerIdx;

      // Strict Timing Gate (Official Guide 06 & 07):
      // - When a Chain / Intervention window is active: ONLY `chain.priorityPlayer` may respond.
      // - When NO Chain is active:
      //   * In MAIN phase: ONLY the active player (`isOwnTurn`) may open a Support! Opponent CANNOT open supports randomly during your Main Phase!
      //   * In LAST_CHANCE check: ONLY the non-active player (`!isOwnTurn`) may open Quick set supports.
      if (chain) {
        if (chain.priorityPlayer !== playerIdx) return [];
      } else {
        if (context === 'MAIN') {
          if (!isOwnTurn || this.state.phase !== NCG.PHASES.MAIN || this.state.battle) return [];
        } else if (context === 'LAST_CHANCE') {
          if (isOwnTurn) return [];
        } else {
          return [];
        }
      }

      const candidates = [
        ...p.supports.map((c) => ({ ...c, sourceZone: 'supports' })),
        ...(isOwnTurn ? p.hand.map((c) => ({ ...c, sourceZone: 'hand' })) : []),
      ];

      return candidates.filter((s) => {
        const sup = s.def.support;
        if (!sup || activeChakra < sup.cost) return false;

        // Pre-colon target requirements from exact official card texts:
        // Choji (N-002): "Choose 1 Character:" -> requires >= 1 Character on field
        if (s.def.effectId === 'SUPPORT_CHOJI_EXPANSION' && this.getAllFieldCharacters().length === 0) {
          return false;
        }
        // Hinata (N-010): "Choose 1 non-EX Character:" -> requires >= 1 non-EX Character on field
        if (
          s.def.effectId === 'SUPPORT_HINATA_KO_NON_EX' &&
          !this.getAllFieldCharacters().some((u) => u.def.type === 'CHARACTER')
        ) {
          return false;
        }
        // Sakura (N-020): "Choose 1 Character:" -> requires >= 1 Character on field
        if (s.def.effectId === 'SUPPORT_SAKURA_BOUNCE' && this.getAllFieldCharacters().length === 0) {
          return false;
        }

        if (sup.timing === NCG.SUPPORT_TIMINGS.SUPPORT_ACTIVATED) {
          // Can only chain in response to an opponent's Support card on the chain
          return Boolean(lastLink && lastLink.playerIdx !== playerIdx);
        }
        if (sup.timing === NCG.SUPPORT_TIMINGS.QUICK) {
          // Quick works on your own Main Phase, during an Attack/Chain intervention, or Last Chance
          return true;
        }
        if (sup.timing === NCG.SUPPORT_TIMINGS.MAIN) {
          return context === 'MAIN' && isOwnTurn && !chain && !this.state.battle;
        }
        if (sup.timing === NCG.SUPPORT_TIMINGS.OPPONENT_ATTACK) {
          return (
            context === 'ATTACK' &&
            Boolean(this.state.battle) &&
            this.state.battle.defenderPlayer === playerIdx
          );
        }
        return false;
      });
    }

    /**
     * Activate a support card (from Support Zone, or directly from Hand on your own turn),
     * adding a link to the LIFO Chain.
     */
    activateSupport(playerIdx, supportUid, { targetUid = null, targetUids = null } = {}) {
      const p = this.state.players[playerIdx];
      const isOwnTurn = this.state.activePlayer === playerIdx;

      let sourceZone = 'supports';
      let sIdx = p.supports.findIndex((s) => s.uid === supportUid);
      if (sIdx === -1 && isOwnTurn) {
        sIdx = p.hand.findIndex((c) => c.uid === supportUid);
        sourceZone = 'hand';
      }
      if (sIdx === -1) return false;

      const cardInst = sourceZone === 'supports' ? p.supports[sIdx] : p.hand[sIdx];
      const sup = cardInst.def.support;
      if (!sup) return false;

      const context = this.state.battle
        ? 'ATTACK'
        : this.state.phase === NCG.PHASES.LAST_CHANCE
        ? 'LAST_CHANCE'
        : 'MAIN';

      const valid = this.getActivatableSupports(playerIdx, context).some((s) => s.uid === supportUid);
      if (!valid) return false;

      // Pay Chakra cost
      if (!this.spendChakra(playerIdx, sup.cost)) return false;

      // Remove from source zone (face-down support zone or hand)
      if (sourceZone === 'supports') {
        p.supports.splice(sIdx, 1);
      } else {
        p.hand.splice(sIdx, 1);
      }

      // Start or append to Chain
      if (!this.state.chain) {
        this.state.chain = {
          trigger: context,
          links: [],
          priorityPlayer: 1 - playerIdx,
          passedCount: 0,
        };
      }

      const linkNo = this.state.chain.links.length + 1;
      this.state.chain.links.push({
        linkNo,
        playerIdx,
        cardInst,
        sourceZone,
        targetUid,
        targetUids,
        negated: false,
      });
      this.state.chain.priorityPlayer = 1 - playerIdx;
      this.state.chain.passedCount = 0;

      this.emitVfx('SUPPORT_CUT_IN', {
        playerIdx,
        cardId: cardInst.def.id,
        cardName: cardInst.def.nameZh,
        cardNameJa: cardInst.def.nameJa || cardInst.def.nameZh,
        cardNameEn: cardInst.def.name,
        jutsuName: sup.nameZh,
        jutsuNameEn: sup.name,
        sourceZone,
        color: cardInst.def.color,
        linkNo,
      });
      const fromText = sourceZone === 'hand' ? '從手牌' : '翻開蓋牌';
      this.log(
        `⚡ 【支援介入 Chain ${linkNo}】${this.pName(playerIdx)} ${fromText}支付 ${sup.cost} 查克拉發動《${cardInst.def.nameZh}》【${sup.nameZh}】！`
      );

      // Check if opponent can respond at all; if neither player can respond further, auto-resolve chain!
      this.advanceChainPriorityIfEmpty();
      this.notify();
      return true;
    }

    passChainPriority(playerIdx) {
      const chain = this.state.chain;
      if (!chain || chain.priorityPlayer !== playerIdx) return false;

      chain.passedCount += 1;
      if (chain.passedCount >= 2) {
        this.resolveChain();
      } else {
        chain.priorityPlayer = 1 - playerIdx;
        // For ATTACK trigger, ALWAYS give both Defender & Attacker an explicit intervention step (even with 0 supports, for bluffing & clear pacing)!
        if (chain.trigger !== 'ATTACK') {
          const nextValid = this.getActivatableSupports(chain.priorityPlayer, chain.trigger);
          if (nextValid.length === 0) {
            this.resolveChain();
          }
        }
      }
      this.notify();
      return true;
    }

    advanceChainPriorityIfEmpty() {
      const chain = this.state.chain;
      if (!chain) return;
      // In ATTACK intervention window, always let the responding player explicitly choose to intervene or pass!
      if (chain.trigger === 'ATTACK') return;
      const nextP = chain.priorityPlayer;
      const nextValid = this.getActivatableSupports(nextP, chain.trigger);
      if (nextValid.length === 0) {
        const otherP = 1 - nextP;
        const otherValid = this.getActivatableSupports(otherP, chain.trigger);
        if (otherValid.length === 0) {
          this.resolveChain();
        } else {
          chain.passedCount = 1;
          chain.priorityPlayer = otherP;
        }
      }
    }

    /**
     * Resolve Chain backwards (LIFO — Last In, First Out)!
     * - When `stepByStepChain` is enabled (interactive UI), resolves ONE link per `resolveNextChainLink()` call
     *   so players clearly see each intervention effect resolve one by one (Official Guide 06).
     * - Always pauses cleanly if a link opens a pendingPrompt (e.g. Suigetsu Scry).
     */
    resolveChain() {
      const chain = this.state.chain;
      if (!chain) return;
      const trigger = chain.trigger;
      const links = [...chain.links];
      this.state.chain = null;

      if (links.length === 0) {
        this._finishPostChainPhase(trigger);
        this.notify();
        return;
      }

      this.log(`雙方結束連鎖宣言，開始後進先出 (LIFO) 逐一倒序結算（共 ${links.length} 環）！`);
      this.state.pendingChainResume = { trigger, links, nextIndex: links.length - 1 };

      if (!this.stepByStepChain) {
        this.continueChainResolution();
      }
      this.notify();
    }

    /**
     * Step exactly ONE link of the LIFO chain (for interactive step-by-step UI).
     * Each card resolves completely on its own step, and Attack Battle Damage
     * runs as its own clean final step afterward so players see every summon/heal/effect clearly!
     */
    resolveNextChainLink() {
      if (this.state.pendingPrompt) return false;
      const resume = this.state.pendingChainResume;
      if (!resume) return false;

      if (this.state.winner !== null) {
        this.state.pendingChainResume = null;
        this.notify();
        return false;
      }

      if (resume.nextIndex >= 0) {
        this._resolveSingleChainIndex(resume);
        if (this.state.pendingPrompt) {
          this.notify();
          return true;
        }
        if (this.checkWinCondition()) {
          this.state.pendingChainResume = null;
          this.notify();
          return true;
        }
        if (resume.nextIndex < 0 && this.state.pendingChainResume) {
          if (resume.trigger === 'ATTACK' && this.state.battle) {
            // Pause 1 clean step so the last card's full effect (e.g. Karin Summon +2 LIFE) is visibly complete before battle damage!
            resume.awaitingBattleFinish = true;
          } else {
            const trigger = resume.trigger;
            this.state.pendingChainResume = null;
            this._finishPostChainPhase(trigger);
          }
        }
        this.notify();
        return true;
      }

      if (resume.awaitingBattleFinish) {
        const trigger = resume.trigger;
        this.state.pendingChainResume = null;
        if (!this.checkWinCondition()) {
          this._finishPostChainPhase(trigger);
        }
        this.notify();
        return true;
      }

      this.state.pendingChainResume = null;
      this.notify();
      return true;
    }

    _resolveSingleChainIndex(resume) {
      const i = resume.nextIndex;
      resume.nextIndex -= 1;
      const link = resume.links[i];
      link.resolved = true;

      if (link.negated) {
        this.state.players[link.playerIdx].trash.push(link.cardInst);
        this.log(`【Chain ${link.linkNo}】《${link.cardInst.def.support.nameZh}》已被無效化，送至棄牌區！`);
        return;
      }
      const handler = NCG.CARD_EFFECTS[link.cardInst.def.effectId];
      let res = { keptOnField: false };
      if (handler && typeof handler.resolve === 'function') {
        res = handler.resolve(this, link, resume.links, i) || { keptOnField: false };
      }
      if (!res.keptOnField) {
        this.state.players[link.playerIdx].trash.push(link.cardInst);
      }
    }

    _finishPostChainPhase(trigger) {
      if (trigger === 'ATTACK' && this.state.battle) {
        this.resolveBattleDamage();
      } else if (trigger === 'LAST_CHANCE') {
        this.finishEndPhase();
      }
    }

    continueChainResolution() {
      const resume = this.state.pendingChainResume;
      if (!resume) return;

      if (this.stepByStepChain) {
        // In step-by-step mode, after answering a prompt (e.g. Suigetsu Scry),
        // pause on awaitingBattleFinish if ATTACK remains, or finish if non-attack & no links remain.
        if (resume.nextIndex < 0) {
          if (resume.trigger === 'ATTACK' && this.state.battle) {
            resume.awaitingBattleFinish = true;
          } else {
            const trigger = resume.trigger;
            this.state.pendingChainResume = null;
            if (!this.checkWinCondition()) {
              this._finishPostChainPhase(trigger);
            }
          }
        }
        return;
      }

      while (resume.nextIndex >= 0) {
        if (this.state.winner !== null) {
          this.state.pendingChainResume = null;
          return;
        }
        this._resolveSingleChainIndex(resume);

        // If the resolving link opened an interactive prompt (e.g. Suigetsu Scry), pause until answered
        if (this.state.pendingPrompt) {
          return;
        }
      }

      const trigger = resume.trigger;
      this.state.pendingChainResume = null;

      if (this.checkWinCondition()) {
        return;
      }

      this._finishPostChainPhase(trigger);
    }

    // =========================================================
    // BATTLE SYSTEM
    // =========================================================
    declareAttack(attackerPlayerIdx, { attackerKind, attackerUid, targetKind, targetUid }) {
      const p = this.state.players[attackerPlayerIdx];
      const oppIdx = 1 - attackerPlayerIdx;
      const opp = this.state.players[oppIdx];

      if (this.state.phase !== NCG.PHASES.MAIN || this.state.activePlayer !== attackerPlayerIdx) return false;
      if (this.state.chain || this.state.pendingChainResume || this.state.battle || this.state.pendingPrompt) return false;
      if (p.turnsTaken === 1) return false;

      let attackerObj = null;
      if (attackerKind === 'LEADER') {
        if (!this.canLeaderAttack(attackerPlayerIdx)) return false;
        p.leader.rested = true;
        attackerObj = p.leader;
      } else {
        const unit = p.characters.find((u) => u.uid === attackerUid);
        if (!unit || !this.canUnitAttack(attackerPlayerIdx, unit)) return false;
        unit.rested = true;
        attackerObj = unit;
      }

      // Validate target: either opponent Leader or an opponent RESTED Character
      let targetLabel = '';
      if (targetKind === 'LEADER') {
        targetLabel = `對手領袖《${opp.leader.def.nameZh}》`;
      } else {
        const targetUnit = opp.characters.find((u) => u.uid === targetUid);
        if (!targetUnit || !targetUnit.rested) return false;
        targetLabel = `對手橫置角色《${targetUnit.def.nameZh}》`;
      }

      this.state.phase = NCG.PHASES.BATTLE;
      this.state.battle = {
        attackerPlayer: attackerPlayerIdx,
        defenderPlayer: oppIdx,
        attackerKind,
        attackerUid: attackerObj.uid,
        targetKind,
        targetUid: targetKind === 'LEADER' ? opp.leader.uid : targetUid,
        cancelled: false,
      };

      this.log(`⚔️ ${this.pName(attackerPlayerIdx)} 的《${attackerObj.def.nameZh}》向 ${targetLabel} 發動攻擊！`);

      // Trigger [When Attacking] effects (e.g. Gen Con Jugo)
      if (attackerKind === 'CHARACTER') {
        const handler = NCG.CARD_EFFECTS[attackerObj.def.effectId];
        if (handler && handler.type === 'WHEN_ATTACKING') {
          handler.execute(this, attackerPlayerIdx, attackerObj);
        }
      }

      // ALWAYS open the Attack Support Intervention Window (even with 0 supports, so Defender & Attacker always confirm intervention / bluff cleanly!)
      this.state.chain = {
        trigger: 'ATTACK',
        links: [],
        priorityPlayer: oppIdx,
        passedCount: 0,
      };
      this.log(`🛡️ 進入【攻擊介入環節】：由 ${this.pName(oppIdx)} 優先選擇是否介入支援或停止介入！`);
      this.notify();
      return true;
    }

    resolveBattleDamage() {
      const battle = this.state.battle;
      if (!battle) return;
      this.state.battle = null;
      this.state.phase = NCG.PHASES.MAIN;

      if (battle.cancelled) {
        this.log(`🛡️ 攻擊已被忍術中斷，未造成戰鬥傷害。`);
        return;
      }

      const atkPlayer = this.state.players[battle.attackerPlayer];
      const defPlayer = this.state.players[battle.defenderPlayer];

      // Check attacker is still on field
      const attacker =
        battle.attackerKind === 'LEADER'
          ? atkPlayer.leader
          : atkPlayer.characters.find((u) => u.uid === battle.attackerUid);
      if (!attacker) {
        this.log(`💨 攻擊者已離開戰場，攻擊落空！`);
        return;
      }

      if (battle.targetKind === 'LEADER') {
        const dmg =
          battle.attackerKind === 'LEADER'
            ? attacker.def.stats.dmg
            : this.getEffectiveDmg(attacker);
        this.modifyLife(battle.defenderPlayer, -dmg, `${attacker.def.nameZh} 攻擊`);
        this.emitVfx('ATTACK_SLASH', {
          playerIdx: battle.attackerPlayer,
          attackerUid: battle.attackerUid,
          attackerKind: battle.attackerKind,
          targetPlayer: battle.defenderPlayer,
          targetKind: 'LEADER',
          amount: dmg,
          text: `-${dmg} LIFE`,
        });
        this.log(
          `💥 《${attacker.def.nameZh}》直接命中對手領袖，造成 ${dmg} 點傷害！（${defPlayer.leader.def.nameZh} 剩餘 LIFE：${defPlayer.leader.life}）`
        );
      } else {
        const targetUnit = defPlayer.characters.find((u) => u.uid === battle.targetUid);
        if (!targetUnit) {
          this.log(`💨 攻擊目標已離開戰場，攻擊落空！`);
          return;
        }
        const pow =
          battle.attackerKind === 'LEADER'
            ? attacker.def.stats.pow
            : this.getEffectivePow(attacker);
        targetUnit.damage += pow;
        const hp = this.getEffectiveHp(targetUnit);
        this.emitVfx('ATTACK_SLASH', {
          playerIdx: battle.attackerPlayer,
          attackerUid: battle.attackerUid,
          attackerKind: battle.attackerKind,
          targetPlayer: battle.defenderPlayer,
          targetUid: targetUnit.uid,
          targetKind: 'CHARACTER',
          amount: pow,
          text: `-${pow} HP`,
        });
        this.log(
          `💥 《${attacker.def.nameZh}》(POW ${pow}) 攻擊《${targetUnit.def.nameZh}》，累積傷害 ${targetUnit.damage}/${hp}！`
        );
        if (targetUnit.damage >= hp) {
          this.koCharacter(battle.defenderPlayer, targetUnit.uid, '戰鬥擊倒');
        }
      }

      this.checkWinCondition();
    }

    // =========================================================
    // LIFE, KO, BOUNCE, WIN CONDITION
    // =========================================================
    modifyLife(playerIdx, delta, reason = '') {
      const leader = this.state.players[playerIdx].leader;
      leader.life = Math.max(0, leader.life + delta);
      if (delta !== 0) {
        this.emitVfx('LIFE_CHANGE', { playerIdx, delta, newLife: leader.life, reason });
      }
      if (leader.life <= 0) {
        this.setWinner(1 - playerIdx, `${this.pName(playerIdx)} 領袖 LIFE 歸零（${reason}）！`);
      }
    }

    koCharacter(ownerIdx, unitUid, reason = '') {
      const p = this.state.players[ownerIdx];
      const idx = p.characters.findIndex((u) => u.uid === unitUid);
      if (idx === -1) return false;
      const [removed] = p.characters.splice(idx, 1);
      p.trash.push({ uid: removed.uid, def: removed.def, owner: ownerIdx });
      this.emitVfx('KO_BURST', { targetUid: unitUid, ownerIdx, text: 'K.O.!' });
      this.log(`💀 ${this.pName(ownerIdx)} 的《${removed.def.nameZh}》被擊倒送至棄牌區（${reason}）！`);
      return true;
    }

    bounceCharacterToHand(ownerIdx, unitUid) {
      const p = this.state.players[ownerIdx];
      const idx = p.characters.findIndex((u) => u.uid === unitUid);
      if (idx === -1) return false;
      const [removed] = p.characters.splice(idx, 1);
      p.hand.push({ uid: removed.uid, def: removed.def, owner: ownerIdx });
      return true;
    }

    setWinner(winnerIdx, reason) {
      if (this.state.winner !== null) return;
      this.state.winner = winnerIdx;
      this.state.winReason = reason;
      this.state.phase = NCG.PHASES.GAME_OVER;
      this.state.chain = null;
      this.state.pendingChainResume = null;
      this.state.battle = null;
      this.state.pendingPrompt = null;
      this.emitVfx('VICTORY', { winnerIdx, text: `${this.pName(winnerIdx)} 勝利！` });
      this.log(`🏆 勝負已分！${this.pName(winnerIdx)} 獲得勝利！（${reason}）`);
    }

    checkWinCondition() {
      if (this.state.winner !== null) return true;
      for (let i = 0; i < 2; i++) {
        if (this.state.players[i].leader.life <= 0) {
          this.setWinner(1 - i, `${this.pName(i)} 領袖 LIFE 降為 0！`);
          return true;
        }
        if (this.state.players[i].deck.length === 0) {
          this.setWinner(1 - i, `${this.pName(i)} 牌庫剩餘 0 張！`);
          return true;
        }
      }
      return false;
    }
  }

  NCG.NarutoGameEngine = NarutoGameEngine;
})(window);
