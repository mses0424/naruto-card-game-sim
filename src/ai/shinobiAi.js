/**
 * Bandai NARUTO CARD GAME — Tactical Shinobi AI
 * Understands Normal Summons, EX Summon trades, Leader buffs/recovery,
 * Face-down Support bluffing/traps, LIFO Chain counterplay, and Lethal calculations.
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  class ShinobiAI {
    constructor(engine, playerIdx = 1) {
      this.engine = engine;
      this.playerIdx = playerIdx;
      this.timer = null;
    }

    stop() {
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
    }

    scheduleNextStep(delayMs = 680) {
      this.stop();
      const s = this.engine.state;
      if (!s || s.winner !== null || s.mode !== 'VS_AI') return;

      // Does AI need to act right now?
      const aiNeedsPrompt = s.pendingPrompt && s.pendingPrompt.playerIdx === this.playerIdx;
      const aiNeedsChain = s.chain && s.chain.priorityPlayer === this.playerIdx;
      const aiTurn =
        !s.chain &&
        !s.pendingChainResume &&
        !s.battle &&
        !s.pendingPrompt &&
        s.phase === NCG.PHASES.MAIN &&
        s.activePlayer === this.playerIdx;

      if (!aiNeedsPrompt && !aiNeedsChain && !aiTurn) return;

      this.timer = setTimeout(() => {
        this.step();
      }, delayMs);
    }

    step() {
      const e = this.engine;
      const s = e.state;
      if (!s || s.winner !== null) return;
      const aiIdx = this.playerIdx;
      const oppIdx = 1 - aiIdx;
      const ai = s.players[aiIdx];
      const opp = s.players[oppIdx];

      // 1. Handle pending prompt for AI
      if (s.pendingPrompt && s.pendingPrompt.playerIdx === aiIdx) {
        const prompt = s.pendingPrompt;
        if (prompt.type === 'CHOOSE_HAND_TO_TOP_DECK') {
          // Prefer placing Uchiha / strong non-EX Character on top for Itachi/Manda/Jugo
          const preferred =
            ai.hand.find((c) => c.def.traits && c.def.traits.includes('Uchiha Clan') && c.def.type === 'CHARACTER') ||
            ai.hand.find((c) => c.def.type === 'CHARACTER') ||
            ai.hand[0];
          e.resolvePrompt(preferred.uid);
        } else if (prompt.type === 'CHOOSE_HAND_TO_TRASH' || prompt.type === 'CHOOSE_HAND_TO_EXILE') {
          const sorted = [...ai.hand].sort((a, b) => (a.def.stats.pow || 0) - (b.def.stats.pow || 0));
          e.resolvePrompt(sorted[0].uid);
        } else if (prompt.type === 'CHOOSE_CARD_FROM_LIST') {
          e.resolvePrompt(prompt.options && prompt.options[0] ? prompt.options[0].uid : null);
        } else if (prompt.type === 'SCRY_TOP_DECK') {
          const keep = prompt.topCard && (prompt.topCard.def.type === 'EX_CHARACTER' || (prompt.topCard.def.traits || []).includes('Uchiha Clan'));
          e.resolvePrompt(keep ? 'TOP' : 'BOTTOM');
        } else if (prompt.validUids && prompt.validUids.length > 0) {
          e.resolvePrompt(prompt.validUids[0]);
        }
        return;
      }

      // 2. Handle Chain / Cut-In Response for AI
      if (s.chain && s.chain.priorityPlayer === aiIdx) {
        const valid = e.getActivatableSupports(aiIdx, s.chain.trigger);
        if (valid.length === 0) {
          e.passChainPriority(aiIdx);
          return;
        }

        // Priority A: Counter opponent's high-impact support with Kakashi / Shisui
        const lastLink = s.chain.links[s.chain.links.length - 1];
        if (lastLink && lastLink.playerIdx === oppIdx && !lastLink.negated) {
          const counterCard = valid.find((c) => c.def.support.timing === 'SUPPORT_ACTIVATED');
          const highImpact = ['SUPPORT_BOARD_WIPE', 'SUPPORT_KO_TWO_RESTED', 'SUPPORT_SHIKAMARU_CANCEL', 'SUPPORT_HINATA_KO_NON_EX', 'SUPPORT_SAKURA_BOUNCE'].includes(
            lastLink.cardInst.def.effectId
          );
          if (counterCard && highImpact && ai.leader.life > 3) {
            e.activateSupport(aiIdx, counterCard.uid);
            return;
          }
        }

        // Priority B: Defend against opponent's attack
        if (s.chain.trigger === 'ATTACK' && s.battle && s.battle.defenderPlayer === aiIdx && s.chain.links.length === 0) {
          const attacker =
            s.battle.attackerKind === 'CHARACTER'
              ? e.findCharacterByUid(s.battle.attackerUid)
              : opp.leader;
          const incomingDmg =
            s.battle.attackerKind === 'LEADER'
              ? opp.leader.def.stats.dmg
              : attacker
              ? e.getEffectiveDmg(attacker)
              : 1;

          // If facing heavy damage (DMG >= 2 or lethal), use defensive supports!
          const lethalOrHeavy = incomingDmg >= 2 || ai.leader.life <= incomingDmg + 2 || s.battle.targetKind === 'CHARACTER';
          if (lethalOrHeavy) {
            // Check Jiraiya / Orochimaru if opponent has 2+ rested characters
            const oppRested = opp.characters.filter((u) => u.rested);
            const ko2 = valid.find((c) => c.def.effectId === 'SUPPORT_KO_TWO_RESTED');
            if (ko2 && oppRested.length >= 2) {
              e.activateSupport(aiIdx, ko2.uid);
              return;
            }
            // Hinata Air Palm against strong non-EX attacker
            const hinata = valid.find((c) => c.def.effectId === 'SUPPORT_HINATA_KO_NON_EX');
            if (hinata && s.battle.attackerKind === 'CHARACTER' && attacker && attacker.def.type === 'CHARACTER') {
              e.activateSupport(aiIdx, hinata.uid, { targetUid: attacker.uid });
              return;
            }
            // Sakura bounce attacker
            const sakura = valid.find((c) => c.def.effectId === 'SUPPORT_SAKURA_BOUNCE');
            if (sakura && s.battle.attackerKind === 'CHARACTER' && attacker) {
              e.activateSupport(aiIdx, sakura.uid, { targetUid: attacker.uid });
              return;
            }
            // Shikamaru cancel attack
            const shika = valid.find((c) => c.def.effectId === 'SUPPORT_SHIKAMARU_CANCEL');
            if (shika) {
              e.activateSupport(aiIdx, shika.uid);
              return;
            }
            // Karin heal
            const karin = valid.find((c) => c.def.effectId === 'SUPPORT_KARIN_HEAL');
            if (karin && ai.leader.life < ai.leader.maxLife - 1) {
              e.activateSupport(aiIdx, karin.uid);
              return;
            }
          }
        }

        // Priority C: Last Chance Quick Summon (Suigetsu / Choji) if plenty of Chakra & slots
        if (s.chain.trigger === 'LAST_CHANCE' && e.getActiveChakraCount(aiIdx) >= 3 && ai.characters.length < 4) {
          const quick = valid.find((c) => c.def.support.timing === 'QUICK');
          if (quick) {
            e.activateSupport(aiIdx, quick.uid);
            return;
          }
        }

        e.passChainPriority(aiIdx);
        return;
      }

      // 3. AI Main Phase Decision Tree
      if (s.phase !== NCG.PHASES.MAIN || s.activePlayer !== aiIdx) return;

      // 3A. Consider Board Wipe (Rasengan / Chidori) if opponent has >= 2 more characters than AI
      if (opp.characters.length >= 2 && opp.characters.length >= ai.characters.length + 1) {
        const wipe = e.getActivatableSupports(aiIdx, 'MAIN').find((c) => c.def.effectId === 'SUPPORT_BOARD_WIPE');
        if (wipe) {
          e.activateSupport(aiIdx, wipe.uid);
          return;
        }
      }

      // 3B. Leader Main Ability (Sasuke free draw/top-deck, Gaara Summon refresh, Naruto +3 POW buff)
      if (e.canActivateLeaderAbility(aiIdx)) {
        const lid = ai.leader.def.effectId;
        if (lid === 'LEADER_SASUKE_DEMO' || lid === 'LEADER_SASUKE_STARTER' || lid === 'LEADER_GAARA_STARTER') {
          e.activateLeaderAbility(aiIdx);
          return;
        }
        if (lid === 'LEADER_NARUTO_BUFF' || lid === 'LEADER_NARUTO_STARTER') {
          // Buff Minato to reach 10 POW for Rush, or buff an attacker to reach 10 POW for EX / combat!
          const minato = ai.characters.find((u) => u.def.id === 'N-007' && u.summonedThisTurn && e.getEffectivePow(u) < 10);
          const readyChar = ai.characters.find((u) => !u.rested && e.getEffectivePow(u) >= 7 && e.getEffectivePow(u) < 10);
          const target = minato || (e.getActiveChakraCount(aiIdx) >= 3 ? readyChar : null);
          if (target) {
            e.activateLeaderAbility(aiIdx, { uid: target.uid });
            return;
          }
        }
      }

      // 3C. Normal Summon a strong frontline Character (prefer non-support heavy hitters like Minato, Itachi, Ino, Jugo, or any char)
      if (!ai.summonCardRested && ai.characters.length < NCG.LIMITS.MAX_CHARACTER_SLOTS) {
        const summonables = ai.hand.filter((c) => c.def.type === 'CHARACTER');
        if (summonables.length > 0) {
          const scoreCard = (c) => {
            let sc = (c.def.stats.pow || 0) * 2 + (c.def.stats.dmg || 0) * 4 + (c.def.stats.hp || 0);
            if (!c.def.support) sc += 12; // Prefer keeping Support cards for Support Zone!
            if (c.def.id === 'N-007' || c.def.id === 'N-013') sc += 8;
            return sc;
          };
          summonables.sort((a, b) => scoreCard(b) - scoreCard(a));
          e.normalSummon(aiIdx, summonables[0].uid);
          return;
        }
      }

      // 3D. EX Summon if legal & advantageous
      const exCandidates = ai.hand.filter((c) => e.canExSummon(aiIdx, c.uid));
      if (exCandidates.length > 0) {
        for (const exCard of exCandidates) {
          const req = NCG.getExSummonRequirements(e, aiIdx, exCard.def);
          const pool = [...ai.characters].sort((a, b) => {
            // Prefer sacrificing rested or weaker/non-EX characters first
            const sa = (a.def.type === 'EX_CHARACTER' ? 100 : 0) + (a.rested ? -20 : 0) + e.getEffectivePow(a);
            const sb = (b.def.type === 'EX_CHARACTER' ? 100 : 0) + (b.rested ? -20 : 0) + e.getEffectivePow(b);
            return sa - sb;
          });
          let chosen = null;
          if (req.requiredCount === 1) {
            const valid1 = pool.find((u) => req.validateSelection([u]) && u.def.type !== 'EX_CHARACTER');
            if (valid1) chosen = [valid1];
          } else if (req.requiredCount === 2) {
            outer: for (let i = 0; i < pool.length; i++) {
              for (let j = i + 1; j < pool.length; j++) {
                if (
                  pool[i].def.type !== 'EX_CHARACTER' &&
                  pool[j].def.type !== 'EX_CHARACTER' &&
                  req.validateSelection([pool[i], pool[j]])
                ) {
                  chosen = [pool[i], pool[j]];
                  break outer;
                }
              }
            }
          }
          if (chosen) {
            e.exSummon(aiIdx, exCard.uid, chosen.map((u) => u.uid));
            return;
          }
        }
      }

      // 3E. Activate Gen Con Ino Team 10 Combo if available
      const inoUnit = ai.characters.find((u) => e.canActivateCharacterAbility(aiIdx, u.uid));
      if (inoUnit) {
        e.activateCharacterAbility(aiIdx, inoUnit.uid);
        return;
      }

      // 3F. Set 1–2 Support cards face-down for traps/disruption
      if (ai.supports.length < 3) {
        const supportInHand = ai.hand.filter((c) => c.def.support);
        if (supportInHand.length > 0) {
          // Prioritize counter/defensive supports
          supportInHand.sort((a, b) => {
            const prio = (x) =>
              x.def.support.timing === 'OPPONENT_ATTACK'
                ? 3
                : x.def.support.timing === 'SUPPORT_ACTIVATED'
                ? 2
                : 1;
            return prio(b) - prio(a);
          });
          e.setSupport(aiIdx, supportInHand[0].uid);
          return;
        }
      }

      // 3G. Declare Attacks (Turn 2+)
      if (ai.turnsTaken >= 2) {
        // Character attacks first
        const attackers = ai.characters
          .filter((u) => e.canUnitAttack(aiIdx, u))
          .sort((a, b) => e.getEffectiveDmg(b) - e.getEffectiveDmg(a));

        if (attackers.length > 0) {
          const atk = attackers[0];
          const atkPow = e.getEffectivePow(atk);
          // Check if we can cleanly K.O. a dangerous rested opponent character
          const killableRested = opp.characters
            .filter((u) => u.rested && u.damage + atkPow >= e.getEffectiveHp(u))
            .sort((a, b) => e.getEffectiveDmg(b) - e.getEffectiveDmg(a))[0];

          const goFace = opp.leader.life <= e.getEffectiveDmg(atk) + 2 || !killableRested || e.getEffectiveDmg(atk) >= 3;
          if (!goFace && killableRested) {
            e.declareAttack(aiIdx, {
              attackerKind: 'CHARACTER',
              attackerUid: atk.uid,
              targetKind: 'CHARACTER',
              targetUid: killableRested.uid,
            });
          } else {
            e.declareAttack(aiIdx, {
              attackerKind: 'CHARACTER',
              attackerUid: atk.uid,
              targetKind: 'LEADER',
            });
          }
          return;
        }

        // Leader decision: Recover Chakra if <= 1 active Chakra (and not lethal), else Attack!
        if (e.canLeaderRecover(aiIdx) && e.getActiveChakraCount(aiIdx) <= 1 && opp.leader.life > 1) {
          e.performLeaderRecovery(aiIdx);
          return;
        }

        if (e.canLeaderAttack(aiIdx)) {
          e.declareAttack(aiIdx, {
            attackerKind: 'LEADER',
            attackerUid: ai.leader.uid,
            targetKind: 'LEADER',
          });
          return;
        }
      }

      // 3H. End Turn
      e.requestEndTurn();
    }
  }

  NCG.ShinobiAI = ShinobiAI;
})(window);
