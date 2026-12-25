/**
 * Bandai NARUTO CARD GAME (2026–2027) — Core Constants & Rule Definitions
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  NCG.RULESETS = {
    JUMP_FESTA_2027: {
      id: 'JUMP_FESTA_2027',
      name: 'Jump Festa 2027 最新平衡版 (2026.12)',
      shortName: 'JF 2027 最新版',
      description: '收錄 Jump Festa 2027 公開的最新平衡改動（含 EX 傷害上調、鳴人/佐助 EX 條件修正、卡卡西/止水 1 生命反制、以及 ST01–ST03 20 LIFE 領袖）。',
      demoDeckSize: 30,
      standardDeckSize: 50,
      maxCopies: 4,
      demoMaxCopies: 3,
    },
    GEN_CON_2026: {
      id: 'GEN_CON_2026',
      name: 'Gen Con 2026 經典試玩版 (2026.08)',
      shortName: 'Gen Con 經典版',
      description: '保留 Gen Con 2026 初次試玩版的原始效果（如豬鹿蝶連攜、重吾檢索突擊、止水鎖查克拉、水月護盾、佐助 EX 進場擊倒）。',
      demoDeckSize: 30,
      standardDeckSize: 50,
      maxCopies: 4,
      demoMaxCopies: 3,
    },
  };

  NCG.CARD_TYPES = {
    LEADER: 'LEADER',
    CHARACTER: 'CHARACTER',
    EX_CHARACTER: 'EX_CHARACTER',
    CHAKRA: 'CHAKRA',
    SUMMON: 'SUMMON',
  };

  NCG.COLORS = {
    RED: 'RED',
    BLUE: 'BLUE',
    GREEN: 'GREEN',
    COLORLESS: 'COLORLESS',
  };

  NCG.PHASES = {
    SETUP: 'SETUP',
    MULLIGAN: 'MULLIGAN',
    REFRESH: 'REFRESH',
    DRAW: 'DRAW',
    MAIN: 'MAIN',
    BATTLE: 'BATTLE',
    LAST_CHANCE: 'LAST_CHANCE',
    END: 'END',
    GAME_OVER: 'GAME_OVER',
  };

  NCG.PHASE_LABELS = {
    SETUP: '準備階段',
    MULLIGAN: '調度手牌 (Mulligan)',
    REFRESH: '重置階段 (Refresh)',
    DRAW: '抽牌階段 (Draw)',
    MAIN: '主要階段 (Main)',
    BATTLE: '戰鬥階段 (Battle)',
    LAST_CHANCE: '最終反擊窗口 (Last Chance)',
    END: '結束階段 (End)',
    GAME_OVER: '對戰結束',
  };

  NCG.SUPPORT_TIMINGS = {
    MAIN: 'MAIN',                       // [During Your Main]
    OPPONENT_ATTACK: 'OPPONENT_ATTACK', // [During Your Opponent's Attack]
    QUICK: 'QUICK',                     // [Quick] (Either player's Main / Battle / Last Chance)
    SUPPORT_ACTIVATED: 'SUPPORT_ACTIVATED', // [Support Activated] Counter in Chain
  };

  NCG.LIMITS = {
    MAX_CHARACTER_SLOTS: 99, // Character Area has no card limit per user spec
    MAX_SUPPORT_SLOTS: 5,    // Support / Set Area strictly max 5 cards
    CHAKRA_POOL_SIZE: 5,     // 5 basic Chakra cards
    STARTING_HAND_SIZE: 5,
    FIRST_TURN_P1_DRAW: 1,
    FIRST_TURN_P2_DRAW: 2,
    NORMAL_DRAW: 2, // Official Chinese Quick Guide 01: 通常抽 2 張；先攻首回合只抽 1 張
  };

  NCG.ARENA_THEMES = {
    FINAL_VALLEY: {
      id: 'FINAL_VALLEY',
      name: '終末之谷 (Final Valley)',
      subtitle: '漩渦鳴人 vs 宇智波佐助 — 宿命對決',
      particleColor: '#f97316',
      accent: '#ef4444',
    },
    HIDDEN_LEAF: {
      id: 'HIDDEN_LEAF',
      name: '木葉演習場 (Hidden Leaf)',
      subtitle: '第三演習場 — 飄落木葉與翠綠微風',
      particleColor: '#4ade80',
      accent: '#22c55e',
    },
    HIDDEN_SAND: {
      id: 'HIDDEN_SAND',
      name: '砂隱荒漠 (Hidden Sand)',
      subtitle: '風之國沙暴 — 我愛羅領域',
      particleColor: '#fbbf24',
      accent: '#d97706',
    },
  };
})(window);
