/**
 * Bandai NARUTO CARD GAME — Official Card Image Renderer (Clean Minimal Style)
 * Renders official Bandai card artwork directly from `assets/cards/<ID>.webp`
 * with minimal, readable battlefield status overlays only when needed.
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  NCG.renderCardHtml = function renderCardHtml(def, options = {}) {
    const {
      compact = false,
      unitState = null,
      effectivePow = null,
      effectiveDmg = null,
      hasRush = false,
      selectable = false,
      canIntervene = false,
      selected = false,
      targetLabel = '',
      clickableAttack = false,
      faceDown = false,
      badgeText = '',
      showCaption = false,
      cardLang = null,
    } = options;

    if (faceDown) {
      return `
        <div class="ncg-card ncg-card-facedown ${compact ? 'compact' : ''} ${canIntervene ? 'can-intervene' : ''} ${selectable ? 'selectable' : ''}">
          <div class="card-img-frame">
            <img class="card-official-img" src="assets/cards/card_back_main.jpg" alt="NARUTO CARD BACK" />
            ${badgeText ? `<div class="card-live-overlay"><span class="card-stat-pill">${badgeText}</span></div>` : ''}
          </div>
        </div>
      `;
    }

    const isLeader = def.type === 'LEADER';
    const basePow = def.stats && def.stats.pow;
    const baseDmg = def.stats && def.stats.dmg;
    const hp = def.stats && def.stats.hp;
    const pow = effectivePow !== null ? effectivePow : basePow;
    const dmg = effectiveDmg !== null ? effectiveDmg : baseDmg;
    const life = unitState && isLeader ? unitState.life : def.stats && def.stats.life;
    const restedClass = unitState && unitState.rested ? 'is-rested' : '';
    const isAttackLocked = Boolean(unitState && (unitState.cannotAttackThisTurn || unitState.cannotAttackNextTurn));
    const lang = cardLang || def.cardLang || 'jp';
    const imgSrc = `assets/cards/${lang}/${def.id}.webp`;
    const t = typeof NCG.t === 'function' ? NCG.t : (k) => k;
    const displayName =
      typeof NCG.getCardDisplayName === 'function'
        ? NCG.getCardDisplayName(def)
        : lang === 'en'
        ? def.name
        : def.nameJa || def.nameZh;

    // Keep top printed numbers (DMG / POW / HP) 100% unobstructed;
    // show crisp status markers at bottom edge (and unmistakable lock emblem if attack-locked).
    const liveStats = [];
    if (badgeText) liveStats.push(`<span class="card-stat-pill">${badgeText}</span>`);
    if (unitState && unitState.supportImmuneThisTurn) liveStats.push(`<span class="card-stat-pill stat-buff">${t('badgeImmune')}</span>`);
    if (unitState && unitState.effectsNegated) liveStats.push(`<span class="card-stat-pill">${t('badgeNegated')}</span>`);

    if (unitState && isLeader) {
      liveStats.push(`<span class="card-stat-pill stat-life">♥${life}</span>`);
    }
    if (unitState && !isLeader && hp !== undefined) {
      const curHp = Math.max(0, hp - (unitState.damage || 0));
      if (unitState.damage > 0) {
        liveStats.push(`<span class="card-stat-pill stat-dmg">HP ${curHp}</span>`);
      }
      if (effectivePow !== null && effectivePow !== basePow) {
        liveStats.push(`<span class="card-stat-pill stat-buff">P${pow}</span>`);
      }
      if (effectiveDmg !== null && effectiveDmg !== baseDmg) {
        liveStats.push(`<span class="card-stat-pill stat-buff">D${dmg}</span>`);
      }
    }

    const lockOverlayHtml = isAttackLocked
      ? `<div class="attack-lock-badge">${t('badgeLock')}</div>`
      : '';

    const targetOverlayHtml =
      targetLabel && (selectable || selected)
        ? `<div class="target-call-badge ${selected ? 'is-picked-badge' : ''}">${targetLabel}</div>`
        : '';

    return `
      <div class="ncg-card ${compact ? 'compact' : ''} ${restedClass} ${isAttackLocked ? 'is-attack-locked' : ''} ${canIntervene ? 'can-intervene' : ''} ${selectable ? 'selectable' : ''} ${selected ? 'selected' : ''} ${clickableAttack ? 'can-attack' : ''}">
        <div class="card-img-frame">
          <img class="card-official-img" src="${imgSrc}" alt="${def.id} ${def.nameZh}" loading="lazy" />
          ${lockOverlayHtml}
          ${targetOverlayHtml}
          ${liveStats.length ? `<div class="card-live-overlay">${liveStats.join('')}</div>` : ''}
        </div>
        ${
          showCaption
            ? `<div class="card-caption">
                 <span class="caption-name">${displayName}</span>
                 <span class="caption-id">${def.id}</span>
               </div>`
            : ''
        }
      </div>
    `;
  };
})(window);
