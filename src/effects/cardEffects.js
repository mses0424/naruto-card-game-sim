/**
 * Bandai NARUTO CARD GAME — Programmable Card Effect Registry
 * Every known card effect (N-001 ~ N-022, ST01-001, ST02-001, ST03-001)
 * is cleanly implemented as structured, extensible handlers supporting both
 * JUMP_FESTA_2027 and GEN_CON_2026 rulesets.
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  function hasTrait(cardDef, trait) {
    return Array.isArray(cardDef.traits) && cardDef.traits.includes(trait);
  }

  function isOpponentSupportProtected(targetUnit, actingPlayerIdx) {
    return (
      targetUnit &&
      targetUnit.owner !== actingPlayerIdx &&
      targetUnit.supportImmuneThisTurn === true
    );
  }

  /**
   * Check whether a player can EX-Summon a given EX Character card with current board.
   * Returns { canSummon: boolean, requiredCount: number, validateSelection: (selectedIds) => boolean }
   */
  NCG.getExSummonRequirements = function getExSummonRequirements(engine, playerIdx, cardDef) {
    const field = engine.state.players[playerIdx].characters;
    const isGC = engine.state.rulesetId === 'GEN_CON_2026';

    if (cardDef.id === 'N-003') {
      // Naruto EX
      if (isGC) {
        const highPowCount = field.filter((u) => engine.getEffectivePow(u) >= 10).length;
        return {
          requiredCount: 2,
          canSummon: field.length >= 2 && highPowCount >= 1,
          hint: '選擇 2 張我方角色送至棄牌區（至少 1 張 POW ≥ 10）',
          validateSelection(selectedUnits) {
            return (
              selectedUnits.length === 2 &&
              selectedUnits.some((u) => engine.getEffectivePow(u) >= 10)
            );
          },
        };
      }
      const highPowUnits = field.filter((u) => engine.getEffectivePow(u) >= 10);
      return {
        requiredCount: 2,
        canSummon: highPowUnits.length >= 2,
        hint: '選擇 2 張 POW ≥ 10 的我方角色送至棄牌區',
        validateSelection(selectedUnits) {
          return (
            selectedUnits.length === 2 &&
            selectedUnits.every((u) => engine.getEffectivePow(u) >= 10)
          );
        },
      };
    }

    if (cardDef.id === 'N-005') {
      // Gamabunta EX
      const highPowUnits = field.filter((u) => engine.getEffectivePow(u) >= 10);
      return {
        requiredCount: 1,
        canSummon: highPowUnits.length >= 1,
        hint: '選擇 1 張 POW ≥ 10 的我方角色送至棄牌區',
        validateSelection(selectedUnits) {
          return (
            selectedUnits.length === 1 &&
            engine.getEffectivePow(selectedUnits[0]) >= 10
          );
        },
      };
    }

    if (cardDef.id === 'N-014') {
      // Sasuke EX
      if (isGC) {
        const takaCount = field.filter((u) => hasTrait(u.def, 'The Taka')).length;
        return {
          requiredCount: 2,
          canSummon: field.length >= 2 && takaCount >= 1,
          hint: '選擇 2 張我方角色送至棄牌區（至少 1 張具備《鷹小隊》特徵）',
          validateSelection(selectedUnits) {
            return (
              selectedUnits.length === 2 &&
              selectedUnits.some((u) => hasTrait(u.def, 'The Taka'))
            );
          },
        };
      }
      return {
        requiredCount: 2,
        canSummon: field.length >= 2,
        hint: '選擇任意 2 張我方角色送至棄牌區',
        validateSelection(selectedUnits) {
          return selectedUnits.length === 2;
        },
      };
    }

    if (cardDef.id === 'N-022') {
      // Manda EX
      return {
        requiredCount: 1,
        canSummon: field.length >= 1,
        hint: '選擇 1 張我方角色送至棄牌區',
        validateSelection(selectedUnits) {
          return selectedUnits.length === 1;
        },
      };
    }

    return {
      requiredCount: 1,
      canSummon: field.length >= 1,
      hint: '選擇 1 張我方角色送至棄牌區',
      validateSelection: (s) => s.length === 1,
    };
  };

  /**
   * Registry of all card effects keyed by `effectId`.
   */
  NCG.CARD_EFFECTS = {
    // =========================================================
    // LEADER EFFECTS
    // =========================================================
    LEADER_NARUTO_BUFF: {
      type: 'LEADER_MAIN',
      oncePerTurn: false,
      chakraCost: 1,
      canActivate(engine, playerIdx) {
        const p = engine.state.players[playerIdx];
        const allChars = engine.getAllFieldCharacters();
        return engine.getActiveChakraCount(playerIdx) >= 1 && allChars.length > 0;
      },
      getTargets(engine, playerIdx) {
        return engine.getAllFieldCharacters().map((u) => ({
          kind: 'CHARACTER',
          uid: u.uid,
          owner: u.owner,
          label: `${u.def.nameZh} (POW ${engine.getEffectivePow(u)})`,
        }));
      },
      execute(engine, playerIdx, target) {
        if (!target) return false;
        const unit = engine.findCharacterByUid(target.uid);
        if (!unit) return false;
        if (!engine.spendChakra(playerIdx, 1)) return false;
        unit.powBonus += 3;
        engine.emitVfx('CHAKRA_BUFF', { playerIdx, targetUid: unit.uid, text: '+3 POW' });
        engine.log(`🔥 ${engine.pName(playerIdx)} 發動《漩渦鳴人》領袖技：消耗 1 查克拉，使「${unit.def.nameZh}」本回合 POW +3（現為 ${engine.getEffectivePow(unit)}）！`);
        return true;
      },
    },

    LEADER_NARUTO_STARTER: {
      type: 'LEADER_MAIN',
      oncePerTurn: true,
      chakraCost: 1,
      canActivate(engine, playerIdx) {
        const p = engine.state.players[playerIdx];
        return !p.leaderAbilityUsedThisTurn && engine.getActiveChakraCount(playerIdx) >= 1 && engine.getAllFieldCharacters().length > 0;
      },
      getTargets(engine, playerIdx) {
        return NCG.CARD_EFFECTS.LEADER_NARUTO_BUFF.getTargets(engine, playerIdx);
      },
      execute(engine, playerIdx, target) {
        const ok = NCG.CARD_EFFECTS.LEADER_NARUTO_BUFF.execute(engine, playerIdx, target);
        if (ok) engine.state.players[playerIdx].leaderAbilityUsedThisTurn = true;
        return ok;
      },
    },

    LEADER_SASUKE_DEMO: {
      type: 'LEADER_MAIN',
      oncePerTurn: true,
      chakraCost: 0,
      canActivate(engine, playerIdx) {
        const p = engine.state.players[playerIdx];
        return !p.leaderAbilityUsedThisTurn && p.deck.length > 0;
      },
      execute(engine, playerIdx, chosenHandUid) {
        const p = engine.state.players[playerIdx];
        if (p.leaderAbilityUsedThisTurn || p.deck.length === 0) return false;
        p.leaderAbilityUsedThisTurn = true;
        const drawn = engine.drawCards(playerIdx, 1);
        engine.emitVfx('CHAKRA_BLUE', { playerIdx, text: '抽 1 放 1 牌頂' });
        engine.log(`⚡ ${engine.pName(playerIdx)} 發動《宇智波佐助》領袖技：抽 1 張牌，需將 1 張手牌放回牌組頂！`);
        if (p.hand.length === 0) return true;
        if (chosenHandUid) {
          engine.putHandCardOnTopDeck(playerIdx, chosenHandUid);
          return true;
        }
        engine.requestPrompt({
          type: 'CHOOSE_HAND_TO_TOP_DECK',
          playerIdx,
          title: '《宇智波佐助》領袖技：選擇 1 張手牌放回牌組最上方',
          hint: '提示：可將《宇智波一族》或強效非 EX 角色置頂以配合鼬 / 萬蛇 / 重吾！',
          cardUids: p.hand.map((c) => c.uid),
        });
        return true;
      },
    },

    LEADER_SASUKE_STARTER: {
      type: 'LEADER_MAIN',
      oncePerTurn: true,
      chakraCost: 1,
      canActivate(engine, playerIdx) {
        const p = engine.state.players[playerIdx];
        return !p.leaderAbilityUsedThisTurn && engine.getActiveChakraCount(playerIdx) >= 1 && p.deck.length > 0;
      },
      execute(engine, playerIdx, chosenHandUid) {
        const p = engine.state.players[playerIdx];
        if (!engine.spendChakra(playerIdx, 1)) return false;
        p.leaderAbilityUsedThisTurn = true;
        engine.drawCards(playerIdx, 1);
        engine.emitVfx('CHAKRA_BLUE', { playerIdx, text: '抽 1 除外 1' });
        engine.log(`⚡ ${engine.pName(playerIdx)} 發動《宇智波佐助【ST02】》領袖技：消耗 1 查克拉抽 1 張牌，需將 1 張手牌除外（Exile）！`);
        if (p.hand.length === 0) return true;
        if (chosenHandUid) {
          engine.exileHandCard(playerIdx, chosenHandUid);
          return true;
        }
        engine.requestPrompt({
          type: 'CHOOSE_HAND_TO_EXILE',
          playerIdx,
          title: '《宇智波佐助【ST02】》領袖技：選擇 1 張手牌除外（Exile）',
          hint: '所選卡片將移出對戰（除外區），不會進入廢棄區。',
          cardUids: p.hand.map((c) => c.uid),
        });
        return true;
      },
    },

    LEADER_GAARA_STARTER: {
      type: 'LEADER_MAIN',
      oncePerTurn: true,
      chakraCost: 1,
      canActivate(engine, playerIdx) {
        const p = engine.state.players[playerIdx];
        return (
          !p.leaderAbilityUsedThisTurn &&
          engine.getActiveChakraCount(playerIdx) >= 1 &&
          p.characters.length <= 1 &&
          p.summonCardRested
        );
      },
      execute(engine, playerIdx) {
        const p = engine.state.players[playerIdx];
        if (!this.canActivate(engine, playerIdx)) return false;
        if (!engine.spendChakra(playerIdx, 1)) return false;
        p.leaderAbilityUsedThisTurn = true;
        p.summonCardRested = false;
        engine.emitVfx('SAND_SURGE', { playerIdx, text: '登場卡重置！' });
        engine.log(`🏜️ ${engine.pName(playerIdx)} 發動《我愛羅【ST03】》領袖技：消耗 1 查克拉，場上角色 ≤ 1，重置「登場卡」為活躍狀態！`);
        return true;
      },
    },

    // =========================================================
    // CHARACTER ON-SUMMON / ACTIVATED / TRIGGER EFFECTS
    // =========================================================
    EX_NARUTO_CLONE: {
      type: 'ON_SUMMON',
      execute(engine, playerIdx, unit) {
        if (unit.effectsNegated) return;
        const p = engine.state.players[playerIdx];
        if (p.characters.length >= NCG.LIMITS.MAX_CHARACTER_SLOTS) return;

        // Official N-003 text: "Summon up to 1 card with the same name as this card [Naruto Uzumaki] from your deck or trash with its effects negated."
        // Matches BOTH N-003 (Naruto EX!) and N-004 (Naruto Uzumaki)!
        const isSameNameNaruto = (c) => c.def.id === 'N-003' || c.def.id === 'N-004';
        const candidates = [
          ...p.trash.filter(isSameNameNaruto).map((c) => ({ card: c, sourceZone: 'trash' })),
          ...p.deck.filter(isSameNameNaruto).map((c) => ({ card: c, sourceZone: 'deck' })),
        ];

        if (candidates.length === 0) {
          engine.log(`🍥 《漩渦鳴人【EX】》【登場時】：牌組與廢棄區中沒有同名《漩渦鳴人》。`);
          return;
        }

        const summonChosen = (pick) => {
          if (!pick) {
            engine.log(`🍥 《漩渦鳴人【EX】》【登場時】：選擇不額外登場。`);
            return;
          }
          const removed = engine.removeFromZone(playerIdx, pick.sourceZone, pick.card.uid);
          if (!removed) return;
          engine.summonCardInstanceToField(playerIdx, removed, { free: true, effectsNegated: true });
          if (pick.sourceZone === 'deck') engine.shuffleDeck(playerIdx);
          engine.log(
            `🍥 《漩渦鳴人【EX】》【登場時】從${pick.sourceZone === 'trash' ? '廢棄區' : '牌組'}登場同名卡《${removed.def.nameZh}》（效果無效化）！`
          );
          engine.checkWinCondition();
        };

        // Prefer N-003 EX (4 DMG / 11 POW / 10 HP) first, then N-004!
        candidates.sort((a, b) => {
          const score = (x) => (x.card.def.id === 'N-003' ? 10 : 0) + (x.sourceZone === 'trash' ? 2 : 0);
          return score(b) - score(a);
        });

        if (engine.isAiControlled(playerIdx) || candidates.length === 1) {
          summonChosen(candidates[0]);
        } else {
          engine.requestPrompt({
            type: 'CHOOSE_CARD_FROM_LIST',
            playerIdx,
            title: '《漩渦鳴人【EX】》【登場時】選擇最多 1 張同名《漩渦鳴人》登場（效果無效化）',
            hint: '可選擇另一張《漩渦鳴人【EX】》(4 DMG / 11 POW) 或一般《漩渦鳴人》，亦可跳過不登場。',
            optional: true,
            options: candidates.map((x) => ({
              uid: x.card.uid,
              sourceZone: x.sourceZone,
              def: x.card.def,
              label: `${x.sourceZone === 'trash' ? '廢棄區' : '牌組'}`,
            })),
            onConfirm(chosenUid) {
              if (!chosenUid) return summonChosen(null);
              const found = candidates.find((x) => x.card.uid === chosenUid);
              summonChosen(found || null);
            },
          });
        }
      },
    },

    EX_GAMABUNTA_SUMMON: {
      type: 'ON_SUMMON',
      execute(engine, playerIdx, unit) {
        if (unit.effectsNegated) return;
        const p = engine.state.players[playerIdx];
        if (p.characters.length >= NCG.LIMITS.MAX_CHARACTER_SLOTS) return;
        const isGC = engine.state.rulesetId === 'GEN_CON_2026';

        let candidates = [];
        if (isGC) {
          const validIds = ['N-007', 'N-006', 'N-004'];
          candidates = p.trash
            .filter((c) => validIds.includes(c.def.id))
            .map((c) => ({ card: c, sourceZone: 'trash' }));
        } else {
          // Official N-005 text: "Summon up to 1 [Jiraiya] Character from your deck or trash."
          candidates = [
            ...p.trash.filter((c) => c.def.id === 'N-006').map((c) => ({ card: c, sourceZone: 'trash' })),
            ...p.deck.filter((c) => c.def.id === 'N-006').map((c) => ({ card: c, sourceZone: 'deck' })),
          ];
        }

        if (candidates.length === 0) {
          engine.log(`🐸 《蛤蟆文太【EX】》【登場時】：找不到符合條件的目標角色。`);
          return;
        }

        const summonChosen = (pick) => {
          if (!pick) {
            engine.log(`🐸 《蛤蟆文太【EX】》【登場時】：選擇不額外登場。`);
            return;
          }
          const removed = engine.removeFromZone(playerIdx, pick.sourceZone, pick.card.uid);
          if (!removed) return;
          const summoned = engine.summonCardInstanceToField(playerIdx, removed, { free: true });
          if (pick.sourceZone === 'deck') engine.shuffleDeck(playerIdx);
          engine.log(`🐸 《蛤蟆文太【EX】》【登場時】從${pick.sourceZone === 'trash' ? '廢棄區' : '牌組'}召喚了《${removed.def.nameZh}》！`);
          engine.triggerOnSummon(playerIdx, summoned);
          engine.checkWinCondition();
        };

        if (engine.isAiControlled(playerIdx) || candidates.length === 1) {
          summonChosen(candidates[0]);
        } else {
          engine.requestPrompt({
            type: 'CHOOSE_CARD_FROM_LIST',
            playerIdx,
            title: isGC ? '《蛤蟆文太【EX】》選擇最多 1 張目標角色登場' : '《蛤蟆文太【EX】》選擇最多 1 張《自來也》從牌組或廢棄區登場',
            hint: '優先從廢棄區召喚可避免壓縮牌庫。',
            optional: true,
            options: candidates.map((x) => ({
              uid: x.card.uid,
              sourceZone: x.sourceZone,
              def: x.card.def,
              label: `${x.sourceZone === 'trash' ? '廢棄區' : '牌組'}`,
            })),
            onConfirm(chosenUid) {
              if (!chosenUid) return summonChosen(null);
              const found = candidates.find((x) => x.card.uid === chosenUid);
              summonChosen(found || null);
            },
          });
        }
      },
    },

    CHAR_MINATO_FLASH: {
      // Official N-007 card text has ONLY passive conditional Rush:
      // "[Your Turn] If this Character has 10 or more power, this Character gains [Rush]."
      // Handled dynamically in GameEngine.hasRush(unit). No On-Summon bounce effect!
      type: 'PASSIVE',
    },

    CHAR_INO_FORMATION: {
      type: 'CHAR_MAIN',
      canActivate(engine, playerIdx, unit) {
        if (engine.state.rulesetId !== 'GEN_CON_2026') return false;
        if (unit.effectsNegated || unit.abilityUsedThisTurn) return false;
        const chars = engine.state.players[playerIdx].characters;
        const hasShika = chars.some((u) => u.def.id === 'N-008');
        const hasChoji = chars.some((u) => u.def.id === 'N-002');
        return hasShika && hasChoji;
      },
      execute(engine, playerIdx, unit) {
        if (!this.canActivate(engine, playerIdx, unit)) return false;
        unit.abilityUsedThisTurn = true;
        const team10Ids = ['N-002', 'N-008', 'N-011'];
        engine.state.players[playerIdx].characters.forEach((u) => {
          if (team10Ids.includes(u.def.id)) {
            u.powBonus += 5;
            u.dmgBonus += 1;
            u.rushThisTurn = true;
          }
        });
        engine.emitVfx('CHAKRA_BUFF', { playerIdx, text: '豬鹿蝶陣型！+5 POW / +1 DMG / 速襲' });
        engine.log(`🌸 《山中井野》發動【豬鹿蝶陣型】！場上井野、鹿丸、丁次本回合獲得【速襲】、POW +5、DMG +1！`);
        return true;
      },
    },

    CHAR_ITACHI_TSUKUYOMI: {
      type: 'ON_SUMMON',
      execute(engine, playerIdx, unit) {
        if (unit.effectsNegated) return;
        const p = engine.state.players[playerIdx];
        const oppIdx = 1 - playerIdx;
        const opp = engine.state.players[oppIdx];
        if (p.deck.length === 0) return;

        const topCard = p.deck[0];
        const isUchiha = hasTrait(topCard.def, 'Uchiha Clan');
        engine.log(`👁️ 《宇智波鼬》【登場時】公開牌組最上方：《${topCard.def.nameZh}》（${isUchiha ? '符合《宇智波一族》！' : '非宇智波一族'}）`);
        if (!isUchiha) return;

        const targetOptions = [
          { uid: `LEADER_${oppIdx}`, label: `對手領袖《${opp.leader.def.nameZh}》` },
          ...opp.characters.map((c) => ({ uid: c.uid, label: `${c.def.nameZh} (DMG ${engine.getEffectiveDmg(c)})` })),
        ];

        const applyLock = (targetUid) => {
          if (targetUid === `LEADER_${oppIdx}`) {
            opp.leader.cannotAttackNextTurn = true;
            engine.emitVfx('SHARINGAN_LOCK', { playerIdx, text: '月讀封鎖！領袖無法攻擊' });
            engine.log(`👁️ 《宇智波鼬》發動月讀！對手領袖《${opp.leader.def.nameZh}》下回合無法攻擊！`);
          } else {
            const target = engine.findCharacterByUid(targetUid);
            if (target) {
              target.cannotAttackNextTurn = true;
              engine.emitVfx('SHARINGAN_LOCK', { playerIdx, targetUid: target.uid, text: '月讀封鎖！' });
              engine.log(`👁️ 《宇智波鼬》發動月讀！對手《${target.def.nameZh}》下回合無法攻擊！`);
            }
          }
        };

        if (engine.isAiControlled(playerIdx) || opp.characters.length === 0) {
          const bestChar = [...opp.characters].sort((a, b) => engine.getEffectiveDmg(b) - engine.getEffectiveDmg(a))[0];
          applyLock(bestChar ? bestChar.uid : `LEADER_${oppIdx}`);
        } else {
          engine.requestPrompt({
            type: 'CHOOSE_TARGET_LEADER_OR_UNIT',
            playerIdx,
            title: '《宇智波鼬》【月讀】選擇 1 張對手領袖或角色，使其下回合無法攻擊',
            hint: '牌頂公開為《宇智波一族》！請選擇封鎖目標。',
            validUids: targetOptions.map((o) => o.uid),
            onConfirm: applyLock,
          });
        }
      },
    },

    EX_SASUKE_STRIKE: {
      type: 'ON_SUMMON',
      execute(engine, playerIdx, unit) {
        if (unit.effectsNegated) return;
        const oppIdx = 1 - playerIdx;
        const opp = engine.state.players[oppIdx];
        const isGC = engine.state.rulesetId === 'GEN_CON_2026';

        if (isGC) {
          // Gen Con: K.O. 1 Character
          const targets = opp.characters;
          if (targets.length === 0) return;
          const doKo = (uid) => {
            const target = engine.findCharacterByUid(uid);
            if (target) {
              engine.koCharacter(target.owner, target.uid, '佐助【EX】登場擊倒');
              engine.emitVfx('CHIDORI', { playerIdx, targetUid: uid, text: '千鳥貫穿！K.O.' });
            }
          };
          if (engine.isAiControlled(playerIdx) || targets.length === 1) {
            const best = [...targets].sort((a, b) => engine.getEffectivePow(b) - engine.getEffectivePow(a))[0];
            doKo(best.uid);
          } else {
            engine.requestPrompt({
              type: 'CHOOSE_TARGET_UNIT',
              playerIdx,
              title: '《宇智波佐助【EX】》【登場時】選擇 1 張對手角色卡擊倒（K.O.）',
              hint: 'Gen Con 規則版：直接擊倒目標角色。',
              validUids: targets.map((c) => c.uid),
              onConfirm: doKo,
            });
          }
        } else {
          // Jump Festa 2027: Prevent 1 opponent Leader or Character from attacking next turn
          const validUids = [`LEADER_${oppIdx}`, ...opp.characters.map((c) => c.uid)];
          const applyLock = (targetUid) => {
            if (targetUid === `LEADER_${oppIdx}`) {
              opp.leader.cannotAttackNextTurn = true;
              engine.emitVfx('SHARINGAN_LOCK', { playerIdx, text: '寫輪眼威懾！' });
              engine.log(`🦅 《宇智波佐助【EX】》【登場時】封鎖對手領袖《${opp.leader.def.nameZh}》，下回合無法攻擊！`);
            } else {
              const target = engine.findCharacterByUid(targetUid);
              if (target) {
                target.cannotAttackNextTurn = true;
                engine.emitVfx('SHARINGAN_LOCK', { playerIdx, targetUid: target.uid, text: '封鎖攻擊！' });
                engine.log(`🦅 《宇智波佐助【EX】》【登場時】封鎖對手《${target.def.nameZh}》，下回合無法攻擊！`);
              }
            }
          };
          if (engine.isAiControlled(playerIdx) || opp.characters.length === 0) {
            const bestChar = [...opp.characters].sort((a, b) => engine.getEffectiveDmg(b) - engine.getEffectiveDmg(a))[0];
            applyLock(bestChar ? bestChar.uid : `LEADER_${oppIdx}`);
          } else {
            engine.requestPrompt({
              type: 'CHOOSE_TARGET_LEADER_OR_UNIT',
              playerIdx,
              title: '《宇智波佐助【EX】》【登場時】選擇 1 張對手領袖或角色，使其下回合無法攻擊',
              hint: 'Jump Festa 2027 規則版：封鎖對手關鍵戰力。',
              validUids,
              onConfirm: applyLock,
            });
          }
        }
      },
    },

    CHAR_JUGO_CURSE: {
      type: 'WHEN_ATTACKING',
      execute(engine, playerIdx, unit) {
        if (engine.state.rulesetId !== 'GEN_CON_2026' || unit.effectsNegated) return;
        const p = engine.state.players[playerIdx];
        if (p.deck.length === 0 || p.characters.length >= NCG.LIMITS.MAX_CHARACTER_SLOTS) return;
        const topCard = p.deck[0];
        const qualifies =
          topCard.def.type === 'CHARACTER' &&
          (topCard.def.name.includes('Sasuke') || hasTrait(topCard.def, 'The Taka'));
        engine.log(`💢 《重吾》【攻擊時】公開牌頂：《${topCard.def.nameZh}》${qualifies ? '—符合條件，直接登場！' : '—未命中。'}`);
        if (qualifies) {
          p.deck.shift();
          const summoned = engine.summonCardInstanceToField(playerIdx, topCard, { free: true });
          engine.emitVfx('KUCHIYOSE', { playerIdx, targetUid: summoned && summoned.uid, text: '鷹小隊增援！' });
          engine.triggerOnSummon(playerIdx, summoned);
          engine.checkWinCondition();
        }
      },
    },

    EX_MANDA_SUMMON: {
      type: 'ON_SUMMON',
      execute(engine, playerIdx, unit) {
        if (unit.effectsNegated) return;
        const p = engine.state.players[playerIdx];
        if (p.deck.length === 0 || p.characters.length >= NCG.LIMITS.MAX_CHARACTER_SLOTS) return;
        const topCard = p.deck[0];
        const qualifies = topCard.def.type === 'CHARACTER';
        engine.log(`🐍 《萬蛇【EX】》【登場時】公開牌頂：《${topCard.def.nameZh}》${qualifies ? '—非 EX 角色，直接登場！' : '—非一般角色卡，留於牌頂。'}`);
        if (qualifies) {
          p.deck.shift();
          const summoned = engine.summonCardInstanceToField(playerIdx, topCard, { free: true });
          engine.emitVfx('KUCHIYOSE', { playerIdx, targetUid: summoned && summoned.uid, text: '萬蛇連攜登場！' });
          engine.triggerOnSummon(playerIdx, summoned);
          engine.checkWinCondition();
        }
      },
    },

    // =========================================================
    // SUPPORT JUTSU EFFECTS (RESOLVED IN LIFO CHAIN)
    // =========================================================
    SUPPORT_CHOJI_EXPANSION: {
      type: 'SUPPORT',
      resolve(engine, link) {
        const { playerIdx, cardInst, targetUid } = link;
        const p = engine.state.players[playerIdx];
        let summoned = null;
        if (p.characters.length < NCG.LIMITS.MAX_CHARACTER_SLOTS) {
          summoned = engine.summonCardInstanceToField(playerIdx, cardInst, { free: true, fromSupport: true });
          if (summoned) engine.emitVfx('KUCHIYOSE', { playerIdx, targetUid: summoned.uid });
        }
        let target = targetUid ? engine.findCharacterByUid(targetUid) : null;
        if (!targetUid) {
          const own = p.characters.filter((u) => !summoned || u.uid !== summoned.uid);
          target = [...own].sort((a, b) => engine.getEffectivePow(b) - engine.getEffectivePow(a))[0] || null;
        }
        if (target && !isOpponentSupportProtected(target, playerIdx)) {
          const currentPow = engine.getEffectivePow(target);
          target.powBonus += currentPow;
          engine.emitVfx('EXPANSION_JUTSU', { playerIdx, targetUid: target.uid, text: `倍化之術！POW ×2 (${engine.getEffectivePow(target)})` });
          engine.log(`🦋 《秋道丁次》支援【倍化之術】結算：丁次登場，並使《${target.def.nameZh}》POW 翻倍至 ${engine.getEffectivePow(target)}！`);
        } else {
          engine.log(`🦋 《秋道丁次》支援【倍化之術】結算：丁次登場（指定強化目標已不在場上或受保護）。`);
        }
        return { keptOnField: Boolean(summoned) };
      },
    },

    SUPPORT_BOARD_WIPE: {
      type: 'SUPPORT',
      resolve(engine, link) {
        const { playerIdx, cardInst } = link;
        const jutsuName = cardInst.def.support.nameZh;
        engine.emitVfx(cardInst.def.support.vfxId, { playerIdx, text: `${jutsuName}！全場擊倒！` });
        let koCount = 0;
        [0, 1].forEach((pi) => {
          const toKo = [...engine.state.players[pi].characters].filter(
            (u) => !isOpponentSupportProtected(u, playerIdx)
          );
          toKo.forEach((u) => {
            engine.koCharacter(pi, u.uid, jutsuName);
            koCount++;
          });
        });
        engine.log(`🌀 《${cardInst.def.nameZh}》支援【${jutsuName}】結算：全場共 ${koCount} 張角色卡被擊倒（K.O.）！`);
        return { keptOnField: false };
      },
    },

    SUPPORT_KO_TWO_RESTED: {
      type: 'SUPPORT',
      resolve(engine, link) {
        const { playerIdx, cardInst, targetUids } = link;
        const jutsuName = cardInst.def.support.nameZh;
        engine.emitVfx(cardInst.def.support.vfxId, { playerIdx, text: `${jutsuName}！` });
        let chosen = (targetUids || [])
          .map((uid) => engine.findCharacterByUid(uid))
          .filter((u) => u && u.rested && !isOpponentSupportProtected(u, playerIdx));

        if (chosen.length === 0) {
          // Auto pick up to 2 opponent rested characters (highest POW)
          const oppIdx = 1 - playerIdx;
          chosen = [...engine.state.players[oppIdx].characters]
            .filter((u) => u.rested && !isOpponentSupportProtected(u, playerIdx))
            .sort((a, b) => engine.getEffectivePow(b) - engine.getEffectivePow(a))
            .slice(0, 2);
        }

        chosen.forEach((u) => engine.koCharacter(u.owner, u.uid, jutsuName));
        engine.log(`🔥 《${cardInst.def.nameZh}》支援【${jutsuName}】結算：擊倒了 ${chosen.length} 張橫置角色！`);
        return { keptOnField: false };
      },
    },

    SUPPORT_SHIKAMARU_CANCEL: {
      type: 'SUPPORT',
      resolve(engine, link) {
        const { playerIdx, cardInst } = link;
        const p = engine.state.players[playerIdx];
        let summoned = null;
        if (p.characters.length < NCG.LIMITS.MAX_CHARACTER_SLOTS) {
          summoned = engine.summonCardInstanceToField(playerIdx, cardInst, { free: true, fromSupport: true });
          if (summoned) engine.emitVfx('KUCHIYOSE', { playerIdx, targetUid: summoned.uid });
        }
        if (engine.state.battle) {
          engine.state.battle.cancelled = true;
        }
        engine.emitVfx('SHADOW_POSSESSION', { playerIdx, text: '影真似之術！攻擊中斷！' });
        engine.log(`👤 《奈良鹿丸》支援【影真似之術】結算：鹿丸登場並成功中斷此次攻擊！`);
        return { keptOnField: Boolean(summoned) };
      },
    },

    SUPPORT_KAKASHI_NEGATE: {
      type: 'SUPPORT',
      resolve(engine, link, chain, linkIndex) {
        const { playerIdx } = link;
        const isGC = engine.state.rulesetId === 'GEN_CON_2026';
        const lifeCost = isGC ? 2 : 1;
        // Negate the immediately preceding link in the chain
        const targetLink = linkIndex > 0 ? chain[linkIndex - 1] : null;
        if (targetLink) {
          targetLink.negated = true;
        }
        engine.modifyLife(playerIdx, -lifeCost, '雷切代價');
        engine.emitVfx('LIGHTNING_BLADE', { playerIdx, text: `雷切反制！無效化 (-${lifeCost} LIFE)` });
        engine.log(
          `⚔️ 《旗木卡卡西》支援【雷切】結算：無效化了「${targetLink ? targetLink.cardInst.def.support.nameZh : '前一個支援'}」，我方失去 ${lifeCost} 點 LIFE！`
        );
        return { keptOnField: false };
      },
    },

    SUPPORT_SHISUI_NEGATE: {
      type: 'SUPPORT',
      resolve(engine, link, chain, linkIndex) {
        const { playerIdx } = link;
        const isGC = engine.state.rulesetId === 'GEN_CON_2026';
        const targetLink = linkIndex > 0 ? chain[linkIndex - 1] : null;
        if (targetLink) {
          targetLink.negated = true;
        }
        if (isGC) {
          engine.state.players[playerIdx].chakraLockedTurns = 2; // This turn + next turn
          engine.emitVfx('KOTO_AMATSUKAMI', { playerIdx, text: '別天神！無效化 (鎖查克拉)' });
          engine.log(
            `👁️ 《宇智波止水》支援【別天神】結算：無效化了「${targetLink ? targetLink.cardInst.def.support.nameZh : '前一個支援'}」，下回合結束前查克拉無法翻回正面！`
          );
        } else {
          engine.modifyLife(playerIdx, -1, '別天神代價');
          engine.emitVfx('KOTO_AMATSUKAMI', { playerIdx, text: '別天神！無效化 (-1 LIFE)' });
          engine.log(
            `👁️ 《宇智波止水》支援【別天神】結算：無效化了「${targetLink ? targetLink.cardInst.def.support.nameZh : '前一個支援'}」，我方失去 1 點 LIFE！`
          );
        }
        return { keptOnField: false };
      },
    },

    SUPPORT_HINATA_KO_NON_EX: {
      type: 'SUPPORT',
      resolve(engine, link) {
        const { playerIdx, targetUid } = link;
        let target = targetUid ? engine.findCharacterByUid(targetUid) : null;
        if (target && target.def.type === 'EX_CHARACTER') target = null;
        if (!targetUid) {
          const oppIdx = 1 - playerIdx;
          // Prefer current attacker if non-EX
          const attacker =
            engine.state.battle && engine.state.battle.attackerKind === 'CHARACTER'
              ? engine.findCharacterByUid(engine.state.battle.attackerUid)
              : null;
          if (attacker && attacker.def.type === 'CHARACTER' && !isOpponentSupportProtected(attacker, playerIdx)) {
            target = attacker;
          } else {
            target = [...engine.state.players[oppIdx].characters]
              .filter((u) => u.def.type === 'CHARACTER' && !isOpponentSupportProtected(u, playerIdx))
              .sort((a, b) => engine.getEffectivePow(b) - engine.getEffectivePow(a))[0];
          }
        }
        engine.emitVfx('AIR_PALM', { playerIdx, targetUid: target && target.uid, text: '八卦空掌！' });
        if (target && !isOpponentSupportProtected(target, playerIdx)) {
          engine.koCharacter(target.owner, target.uid, '八卦空掌');
          engine.log(`☯️ 《日向雛田》支援【八卦空掌】結算：擊倒了非 EX 角色《${target.def.nameZh}》！`);
        } else {
          engine.log(`☯️ 《日向雛田》支援【八卦空掌】結算：沒有可擊倒的非 EX 角色。`);
        }
        return { keptOnField: false };
      },
    },

    SUPPORT_KARIN_HEAL: {
      type: 'SUPPORT',
      resolve(engine, link) {
        const { playerIdx, cardInst } = link;
        const p = engine.state.players[playerIdx];
        let summoned = null;
        if (p.characters.length < NCG.LIMITS.MAX_CHARACTER_SLOTS) {
          summoned = engine.summonCardInstanceToField(playerIdx, cardInst, { free: true, fromSupport: true });
          if (summoned) engine.emitVfx('KUCHIYOSE', { playerIdx, targetUid: summoned.uid });
        }
        engine.modifyLife(playerIdx, 2, '香燐回復');
        engine.emitVfx('HEAL_AURA', { playerIdx, text: '+2 LIFE 回復！' });
        engine.log(`💗 《香燐》支援【快咬我吧！】結算：香燐登場並回復 2 點 LIFE（現為 ${p.leader.life}）！`);
        return { keptOnField: Boolean(summoned) };
      },
    },

    SUPPORT_SAKURA_BOUNCE: {
      type: 'SUPPORT',
      resolve(engine, link) {
        const { playerIdx, targetUid } = link;
        let target = targetUid ? engine.findCharacterByUid(targetUid) : null;
        if (!targetUid) {
          const attacker =
            engine.state.battle && engine.state.battle.attackerKind === 'CHARACTER'
              ? engine.findCharacterByUid(engine.state.battle.attackerUid)
              : null;
          if (attacker && !isOpponentSupportProtected(attacker, playerIdx)) {
            target = attacker;
          } else {
            const oppIdx = 1 - playerIdx;
            target = [...engine.state.players[oppIdx].characters]
              .filter((u) => !isOpponentSupportProtected(u, playerIdx))
              .sort((a, b) => engine.getEffectivePow(b) - engine.getEffectivePow(a))[0];
          }
        }
        engine.emitVfx('SAKURA_IMPACT', { playerIdx, targetUid: target && target.uid, text: 'しゃーんなろー！彈回！' });
        if (target && !isOpponentSupportProtected(target, playerIdx)) {
          engine.bounceCharacterToHand(target.owner, target.uid);
          engine.log(`👊 《春野櫻》支援【しゃーんなろー！】結算：將《${target.def.nameZh}》彈回持有者手牌！`);
        } else {
          engine.log(`👊 《春野櫻》支援【しゃーんなろー！】結算：沒有可彈回的角色。`);
        }
        return { keptOnField: false };
      },
    },

    SUPPORT_SUIGETSU_WATER: {
      type: 'SUPPORT',
      resolve(engine, link) {
        const { playerIdx, cardInst, targetUid } = link;
        const p = engine.state.players[playerIdx];
        const isGC = engine.state.rulesetId === 'GEN_CON_2026';
        let summoned = null;
        if (p.characters.length < NCG.LIMITS.MAX_CHARACTER_SLOTS) {
          summoned = engine.summonCardInstanceToField(playerIdx, cardInst, { free: true, fromSupport: true });
          if (summoned) engine.emitVfx('KUCHIYOSE', { playerIdx, targetUid: summoned.uid });
        }

        if (isGC) {
          let target = targetUid ? engine.findCharacterByUid(targetUid) : null;
          if (!target) {
            target = [...p.characters].sort((a, b) => engine.getEffectivePow(b) - engine.getEffectivePow(a))[0] || summoned;
          }
          if (target) {
            target.supportImmuneThisTurn = true;
            engine.emitVfx('WATER_TRANSFORM', { playerIdx, targetUid: target.uid, text: '水化之術！免疫支援效果' });
            engine.log(`💧 《鬼燈水月》支援【水化之術】結算：水月登場，《${target.def.nameZh}》本回合免疫對手支援效果！`);
          }
        } else {
          engine.emitVfx('WATER_TRANSFORM', { playerIdx, targetUid: summoned && summoned.uid, text: '水化之術！占卜牌頂' });
          engine.log(`💧 《鬼燈水月》支援【水化之術】結算：水月登場並檢視牌組最上方 1 張牌！`);
          if (p.deck.length > 0) {
            if (engine.isAiControlled(playerIdx)) {
              const top = p.deck[0];
              // Keep Uchiha/EX/strong cards on top, send weak support to bottom if unneeded
              const keepTop = top.def.type === 'EX_CHARACTER' || hasTrait(top.def, 'Uchiha Clan');
              if (!keepTop) {
                p.deck.push(p.deck.shift());
              }
              engine.log(`💧 AI 檢視牌頂後決定將該卡置於牌組${keepTop ? '最上方' : '最下方'}。`);
            } else {
              engine.requestPrompt({
                type: 'SCRY_TOP_DECK',
                playerIdx,
                title: '《鬼燈水月》【水化之術】檢視牌組頂',
                hint: '選擇將此卡放回牌組最上方，或置於牌組最下方。',
                topCard: p.deck[0],
              });
            }
          }
        }
        return { keptOnField: Boolean(summoned) };
      },
    },
  };
})(window);
