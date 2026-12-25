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
      selected = false,
      clickableAttack = false,
      faceDown = false,
      badgeText = '',
      showCaption = false,
      cardLang = null,
    } = options;

    if (faceDown) {
      return `
        <div class="ncg-card ncg-card-facedown ${compact ? 'compact' : ''} ${selectable ? 'selectable' : ''}">
          <div class="card-img-frame">
            <img class="card-official-img" src="assets/cards/card_back_main.svg" alt="NARUTO CARD BACK" />
            ${badgeText ? `<div class="card-tags-overlay"><span class="card-tag tag-neutral">${badgeText}</span></div>` : ''}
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
    const lang = cardLang || def.cardLang || 'jp';
    const imgSrc = `assets/cards/${lang}/${def.id}.webp`;
    const displayName = lang === 'en' ? def.name : def.nameJa || def.nameZh;

    // Keep top printed numbers (DMG / POW / HP) 100% unobstructed;
    // never show "召喚醉" over card artwork. Show only compact bottom-corner badges when needed.
    const liveStats = [];
    if (badgeText) liveStats.push(`<span class="card-stat-pill">${badgeText}</span>`);
    if (unitState && unitState.cannotAttackThisTurn) liveStats.push(`<span class="card-stat-pill stat-dmg">封鎖</span>`);
    if (unitState && unitState.supportImmuneThisTurn) liveStats.push(`<span class="card-stat-pill stat-buff">免疫</span>`);
    if (unitState && unitState.effectsNegated) liveStats.push(`<span class="card-stat-pill">無效</span>`);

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

    return `
      <div class="ncg-card ${compact ? 'compact' : ''} ${restedClass} ${selectable ? 'selectable' : ''} ${selected ? 'selected' : ''} ${clickableAttack ? 'can-attack' : ''}">
        <div class="card-img-frame">
          <img class="card-official-img" src="${imgSrc}" alt="${def.id} ${def.nameZh}" loading="lazy" />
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
