/**
 * Bandai NARUTO CARD GAME — Full UI Internationalization (zh-TW / ja / en)
 * Covers every visible string across Topbar, Home Hub, Public Lobby, Quick Match,
 * Friends, 3-Column Duel Arena, Card Library, Deck Builder, Rules, and Animations.
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  const STORAGE_UI_LANG_KEY = 'ncg_ui_lang_v1';

  const STRINGS = {
    zh: {
      pageTitle: 'narutosim',
      brandTitle: 'narutosim',
      navHub: '首頁大廳',
      navArena: '對戰桌面',
      navSolo: '自我對戰',
      navGallery: '卡牌圖鑑',
      navDeckBuilder: '組牌組',
      navRules: '規則說明',
      duelBackLobby: '← 返回大廳',
      duelQuickRules: '規則速查',
      duelHeaderOnline: '忍界線上對戰 · 房間 {code}',
      duelHeaderSolo: '忍界自我對戰（雙邊操控）',
      duelHeaderAi: '木葉單人實戰 · 對戰 AI',
      hubModesBadgeQm: '推薦・即時跨網連線',
      hubModesBadgeSolo: '雙邊實演・熟悉規則',
      hubModesBadgeAi: '隨時開戰・電腦陪練',
      cardArtEn: '英文卡圖 EN',
      cardArtJp: '日文卡圖 JP',
      rulesetJF27: 'JF 2027 最新規則',
      rulesetGC26: 'Gen Con 2026 經典',
      uiLangTitle: '切換網頁顯示語言',
      cardArtTitle: '切換官方卡圖版本（英文版 / 日文版）',
      rulesetTitle: '切換規則版本',

      // Phases
      phase_SETUP: '準備階段',
      phase_MULLIGAN: '調度手牌 (Mulligan)',
      phase_REFRESH: '重置階段 (Refresh)',
      phase_DRAW: '抽牌階段 (Draw)',
      phase_MAIN: '主要階段 (Main)',
      phase_BATTLE: '戰鬥階段 (Battle)',
      phase_LAST_CHANCE: '最終反擊窗口 (Last Chance)',
      phase_END: '結束階段 (End)',
      phase_GAME_OVER: '對戰結束',

      // Home Hub
      hubTitle: '火影忍者卡牌遊戲 · 線上對戰大廳',
      hubSubtitle: '支援隨機配對、公開對戰大廳、好友系統與直接邀請、自我雙手練習、AI 實戰及 JP／EN 官方卡圖。',
      myFriendId: '我的好友代碼：',
      copyCode: '複製代碼',
      copied: '已複製！',
      copiedLink: '已複製連結！',
      nickPlaceholder: '設定玩家暱稱',
      updateNick: '更新暱稱',
      nickUpdated: '已更新玩家暱稱為「{name}」！',
      equippedDeck: '目前出戰牌組',
      deckMinePrefix: '我方：',
      deckOppPrefix: '對手(練習)：',
      wsConnected: '雲端大廳伺服器已連線',
      p2pLobbyRunning: 'P2P / 本機大廳運作中',
      onlinePlayers: '在線玩家：{n} 人',
      publicRoomsCount: '公開房間：{n} 間',

      // Quick Match & Practice
      qmTitle: '隨機配對對戰（Quick Match）',
      qmSameRule: '配對相同規則 ({rule})',
      qmAnyRule: '不限規則（最快配對）',
      qmSearching: '🔍 正在配對線上忍界對手...',
      qmWaitingSec: '已等待 {s} 秒',
      qmCancel: '取消配對',
      qmHeading: '一鍵自動配對線上玩家',
      qmDesc: '使用目前裝備的「{deck}」自動尋找線上忍界玩家立即開局（支援 GitHub Pages P2P 與 WebSocket 伺服器）。',
      qmStartBtn: '開始隨機配對',
      soloTitle: '自我對戰（自己跟自己）',
      soloDesc: '同時操控上下兩邊桌墊與連鎖，最適合練習規則與測試牌組。',
      soloBtn: '開始自我對戰',
      aiTitle: '單人練習（對戰 AI）',
      aiDesc: '由電腦操作上方桌墊對手牌組，隨時演練。',
      aiBtn: '開始對戰 AI',
      tileGalleryTitle: '卡牌圖鑑',
      tileGallerySub: '31 張官方卡（EN / JP）',
      tileDeckTitle: '組牌組',
      tileDeckSub: '自訂並儲存多副牌組',
      tileRulesTitle: '規則說明',
      tileRulesSub: '最新官方完整規則',

      // Public Lobby
      lobbyTitle: '公開對戰大廳（Public Lobby）',
      lobbyRefresh: '重新整理大廳',
      lobbyRefreshed: '已重新整理公開大廳列表',
      roomTitlePlaceholder: '房間標題（選填，例如：新手切磋歡迎）',
      roomPublicToggle: '公開顯示於大廳',
      createRoomBtn: '建立房間',
      closeRoomBtn: '關閉房間',
      roomCodeLabel: '房號：{code}',
      copyRoomCode: '複製房號',
      copyInviteLink: '複製邀請連結',
      emptyLobby: '目前大廳尚無公開房間。點擊上方「建立房間」成為房主，或直接使用「⚡ 隨機配對」快速開戰！',
      roomWaiting: '等待對手',
      roomPlaying: '對戰中',
      roomHostInfo: '房主：{host} ({id}) · 領袖：{leader} · 房號',
      addFriendShort: '+ 好友',
      yourRoom: '你的房間',
      joinMatchBtn: '加入對戰',
      inProgressBtn: '進行中',
      joinCodePlaceholder: '或直接輸入 6 碼房號加入（例如 ABC123）',
      joinByCodeBtn: '房號加入',
      advWsSummary: '進階：連線自架大廳 WebSocket 伺服器（選填）',
      wsConnectBtn: '連線',
      wsConnectingNotice: '正在連線至大廳伺服器：{url}',

      // Friends
      friendsTitle: '好友名單與直接挑戰',
      addNewFriend: '加入新好友',
      friendIdPlaceholder: '輸入對方好友代碼（例如 NCG-A7K2）',
      addFriendBtn: '+ 加好友',
      friendNickPlaceholder: '好友備註名稱（選填）',
      pendingRequests: '待確認好友申請 ({n})',
      acceptBtn: '接受',
      ignoreBtn: '忽略',
      emptyFriends: '還沒有好友。把你的好友代碼複製給朋友，或在上方輸入對方的代碼（如 NCG-A7K2）即可加入並一鍵邀請對戰！',
      status_LOBBY: '🟢 在線大廳',
      status_QUEUING: '⏳ 配對中',
      status_WAITING: '🟡 等待開戰',
      status_PLAYING: '⚔️ 對戰中',
      status_OFFLINE: '⚫ 離線',
      joinRoomBtn: '加入房間',
      inviteDuelBtn: '邀請對戰',
      removeFriendTitle: '移除好友',
      toastDuelInviteTitle: '⚔️ 好友對戰邀請',
      toastDuelInviteBody: '「{name}」({id}) 邀請你對戰！',
      toastAcceptDuel: '接受開戰',
      toastDecline: '婉拒',
      toastFriendReqTitle: '🤝 新好友申請',
      toastFriendReqBody: '「{name}」({id}) 想加你為好友',
      noticeMatched: '⚡ 隨機配對成功！正在進入房間 {code}...',
      noticeFriendAdded: '✅ 已與「{name}」成為好友！',
      noticeInviteSent: '⚔️ 已建立好友對戰房 {code} 並向 {id} 送出邀請！',

      // Arena Left / Mats / Right
      handTitle: '{name} 手牌',
      cardsCount: '{n} 張',
      handEmpty0: '手牌 0 張',
      chatTitle: '對戰對話框',
      chatOnline: '線上即時對話',
      chatLocal: '對戰紀錄／備註',
      chatPlaceholder: '輸入訊息...',
      chatSend: '送出',
      handPickHint: '點選上方任一張手牌進行操作（登場／覆蓋／發動）',
      btnSummon: '確認登場',
      btnExSummon: '確認EX登場',
      btnSetSupport: '確認覆蓋',
      btnActivate: '確認發動',
      btnInlineConfirm: '確認？',
      btnConfirmEndShort: '確認結束？',
      charZoneLabel: '角色區',
      charZoneEmpty: '角色區（不限張數）',
      setSlotLabel: '覆蓋 {n}',
      trashZoneLabel: '廢棄區',
      leaderSkillBtn: '技能',
      leaderRecoverBtn: '回復',
      btnInoCombo: '豬鹿蝶',

      // Target & Status Badges
      badgeLock: '🔒 禁攻',
      badgeImmune: '🛡免疫',
      badgeNegated: '無效',
      tgtAttack: '⚔️ 攻擊目標',
      tgtAttackLeader: '⚔️ 攻擊領袖',
      tgtPlus3: '🎯 +3 POW',
      tgtSacrifice: '🎯 選為獻祭',
      tgtSacPicked: '✓ 已選獻祭',
      tgtPick: '🎯 選擇目標',
      tgtPicked: '✓ 已選擇',

      // Bottom-Right Dock & Confirmations
      turnLabel: '第 {n} 回合',
      modeOnline: '連線房 {code}',
      modeSolo: '自我對戰',
      modeAi: '對戰 AI',
      lifeSelf: '我方 ♥{n}',
      lifeOpp: '對手 ♥{n}',
      btnCancel: '取消',
      btnConfirmCount: '確認 ({n})',
      btnLobby: '大廳',
      btnRestart: '重開',
      btnConcede: '投降',
      btnEndTurn: '結束回合 >',
      hintSelectAtkTarget: '請點擊「對手領袖」或「對手橫置角色」宣告攻擊（再點一次取消）',
      hintNarutoBuff: '漩渦鳴人領袖技能：請點擊場上 1 張角色卡賦予 +3 POW',
      hintExSac: 'EX 登場獻祭：{hint}（還需選 {rem} 張）',
      hintSupportTarget: '請選擇支援忍術【{name}】的目標角色',
      hintChainWait: '支援介入連鎖中（{n} 環）— 等待 {name} 回應',
      hintChainResolving: '支援介入倒序結算中（後進先出）',
      hintTurn1NoAtk: '第 1 回合無法攻擊：請從左側手牌登場角色或覆蓋支援，完成後點擊「結束回合」',
      hintMainDefault: '滑鼠移到任何牌可在右側看全圖；點左側手牌操作，點綠框角色宣告攻擊',
      hintWaitOpp: '等待對手行動中...',
      hintWaitAi: '忍界 AI 行動中...',

      confirmSummonTitle: '確認將《{name}》登場（橫置登場卡）？',
      confirmSummonBtn: '確認登場',
      confirmSetTitle: '確認將《{name}》面朝下覆蓋於支援區？',
      confirmSetBtn: '確認覆蓋',
      confirmHandSupTitle: '確認發動手牌支援【{name}】（消耗 {cost} 查克拉）？',
      confirmActivateBtn: '確認發動',
      confirmLeaderSkillTitle: '確認發動《{name}》領袖技能？',
      confirmRecoverTitle: '確認橫置領袖，將全部查克拉翻回正面？',
      confirmRecoverBtn: '確認回復',
      confirmEndTurnTitle: '確認結束本回合並輪到對手？',
      confirmEndTurnBtn: '確認結束回合',

      chainAtkDefTitle: '攻擊介入環節（防守方）',
      chainAtkOffTitle: '攻擊介入環節（攻擊方）',
      chainLastChanceTitle: '最終反擊窗口（Last Chance）',
      chainGenericTitle: '支援介入（連鎖回應）',
      chainResponder: '回應方：{name}（可用查克拉 {c}）',
      chainNoSupports: ' · 目前無可介入之支援卡',
      chainInterveneGuide: '請直接點選可介入的手牌或覆蓋區卡片發動，或按下方不介入。',
      chainActivateBtn: '介入：{name} ({c}查)',
      chainPassNext: '不介入（換對方確認）',
      chainPassResolve: '停止介入 / 開始結算',
      chainPassChain: '不介入 / 開始結算',
      chainResolveTitle: '倒序結算中（最後發動先結算）',
      chainResolveSub: '即將處理：Chain {n}《{card}》【{jutsu}】',
      chainResolveStepBtn: '處理此效果（Chain {n}）',
      chainFinishBattleSub: '所有介入支援已處理完成，接下來進行戰鬥傷害檢查。',
      chainFinishCancelledSub: '所有介入支援已處理完成（此次攻擊已被中斷）。',
      chainFinishBattleBtn: '結算戰鬥傷害',
      chainFinishCancelledBtn: '結束本次攻擊',
      chainTagNext: '下一步',
      chainTagDone: '已結算',
      chainTagNegated: '已無效',

      scrySub: '右側預覽為牌組頂的《{name}》，請決定放置位置：',
      scryTopBtn: '放回牌組最上方',
      scryBottomBtn: '置於牌組最下方',

      previewEmpty: '將滑鼠移至任意卡牌<br/>即可在此處顯示整張完整卡面',
      labelTraits: '特徵：',
      jpArtFallbackNotice: '萬代官方尚未公開此卡日文數位圖，暫以官方英文版卡圖顯示。',

      // Modals
      trashModalTitle: '廢棄區（Trash）— {name}（共 {n} 張）',
      trashModalHint: '最新送入廢棄區的卡牌排在最前面；滑鼠移過可於右側檢視完整卡圖。',
      trashEmpty: '目前廢棄區沒有任何卡牌。',
      btnClose: '關閉',
      victoryTitle: '{name} 獲得勝利！',
      btnRematch: '再戰一局',
      btnAddOppFriend: '+ 加對手「{name}」為好友',
      btnAddedFriend: '已加入好友 ✓',
      btnBackHub: '返回首頁大廳',
      mulliganTitle: '調度手牌（Mulligan）— {name}',
      mulliganHint: '檢視你的 5 張起始手牌：選擇直接開局，或將這 5 張放回牌組最下方、抽出新 5 張手牌後重新洗牌（限一次）。',
      mulliganRedraw: '放回牌底並重抽 5 張',
      mulliganKeep: '保留手牌，開始對戰',
      btnSkipPick: '不登場（跳過）',

      // Gallery
      galSearchPlaceholder: '搜尋卡號、名稱、忍術或特徵...',
      colorAll: '全部顏色',
      colorRed: '紅（木葉／鳴人）',
      colorBlue: '藍（宇智波／鷹）',
      colorGreen: '綠（砂隱／我愛羅）',
      colorColorless: '資源卡（查克拉／登場卡）',
      typeAll: '全部卡種',
      typeLeader: 'Leader 領袖',
      typeChar: '角色卡',
      typeEx: 'EX 角色卡',
      typeChakra: '查克拉卡',
      typeSummon: '登場卡',
      galCountEn: '顯示 {f} / {t} 張 · 英文版 EN（31 張全套完整原圖）',
      galCountJp: '顯示 {f} / {t} 張 · 日文版 JP（官方日文原圖 {j} 張）',
      galDetailTitle: '卡牌詳情（{ed}）',
      edEn: '英文版 EN',
      edJp: '日文版 JP',
      cardMetaLine: '卡號：{id} · 稀有度：{r} · 顏色：{c}',

      // Deck Builder
      dbTitle: '自訂牌組構築器',
      dbDeckNamePlaceholder: '輸入牌組名稱...',
      dbLeaderLabel: '選擇領袖卡 (Leader)：',
      dbSearchPlaceholder: '搜尋可放入主牌組的角色卡...',
      dbLoadRed: '載入紅・鳴人試玩',
      dbLoadBlue: '載入藍・佐助試玩',
      dbClear: '清空',
      dbListTitle: '目前牌組清單（共 {n} 張）',
      dbLeaderRow: '領袖：{name}（LIFE {life}）',
      dbEmptyHint: '點擊左側卡片旁的「+」將角色加入牌組（試玩牌組 30 張 / 正式賽制 50 張）。',
      dbSaveBtn: '儲存牌組',
      dbPlayAiBtn: '以此牌組對戰 AI',
      dbExportBtn: '匯出牌組 JSON',
      dbExportCopied: '已複製牌組 JSON！',
      dbSavedTitle: '已儲存的自訂牌組',
      dbNoSaved: '尚未儲存自訂牌組。',
      dbLoadBtn: '載入',
      dbDelBtn: '刪除',

      // Animations
      animDraw: '+{n} 抽牌',
      animSummon: '登場！',
      animExSummon: 'EX 降臨！',
      animLifeDmg: '-{n} LIFE',
      animLifeHeal: '+{n} 回復',
      animHpDmg: '-{n} 傷害',
      animKo: '擊倒 K.O.！',
      animRecover: '查克拉全回復！',
      animBuffPow: 'POW 強化！',
      animLock: '封鎖攻擊！',
      animNegate: '無效化！',
      animCancelAtk: '攻擊中斷！',
      animBounce: '彈回手牌！',
      animCutInBadge: '支援介入！',
      animMatchFound: '配對成功！對戰開始！',
      animRoomLabel: '線上房間 {code}',

      // Account & Guest Auth
      authOpenBtn: '登入 / 註冊',
      authGuestTag: '訪客',
      authMemberTag: '帳號',
      authWelcomeTitle: '歡迎來到 narutosim',
      authWelcomeSub: '登入或建立自己的帳號以獨立保存牌組、好友與戰績，或直接以訪客身分快速開玩。',
      authTabLogin: '登入帳號',
      authTabRegister: '建立帳號',
      authUsername: '帳號（英數字 3–20 碼）',
      authPassword: '密碼（至少 4 碼）',
      authNickname: '忍界顯示暱稱',
      authAvatarLabel: '選擇代表領袖頭像',
      authLoginBtn: '登入 narutosim',
      authRegisterBtn: '建立帳號並進入',
      authOrDivider: '或',
      authGuestBtn: '訪客快速登入（免註冊直接玩）',
      authQuickAccounts: '本機已建立的帳號（點選快速填入）：',
      authAccountCenterTitle: '個人帳號中心',
      authRecordStat: '對戰戰績：{w} 勝 {l} 敗（共 {m} 場）',
      authUpgradeTitle: '升級為正式帳號（完整保留目前牌組、好友與好友代碼）',
      authUpgradeBtn: '升級並綁定帳號',
      authBackupTitle: '跨裝置帳號備份碼',
      authBackupHint: '可匯出備份碼到另一台電腦／手機匯入，完整帶走你的帳號、牌組與好友。',
      authExportBtn: '複製帳號備份碼',
      authImportPlaceholder: '貼上 NSIM1_ 開頭的備份碼...',
      authImportBtn: '匯入還原',
      authSwitchBtn: '切換帳號',
      authLogoutBtn: '登出帳號',
      authSaveProfileBtn: '儲存頭像與暱稱',
      authErrInvalidUser: '帳號需為 3–20 碼英文字母、數字、底線或連字號。',
      authErrWeakPass: '密碼長度至少需要 4 個字元。',
      authErrUserTaken: '此帳號名稱已被使用，請換一個。',
      authErrNotFound: '找不到此帳號，請確認輸入或改用「建立帳號」。',
      authErrWrongPass: '密碼不正確，請再試一次。',
      authErrInvalidBackup: '備份碼格式無效，請確認完整複製 NSIM1_ 代碼。',
      authExportCopied: '已複製帳號備份碼到剪貼簿！',
      authImportedOk: '帳號備份還原成功！歡迎回來，{name}！',
      authUpgradedOk: '已成功升級為正式帳號 @{user}！牌組與好友皆已保留。',
      authWelcomeBack: '歡迎回來，{name}！',
      authRegisteredOk: '帳號建立成功！歡迎加入 narutosim，{name}！',
      authGuestWelcome: '已以訪客身分進入，隨時可在右上角升級為正式帳號。',
      dbProgressReady: '牌組張數符合規範（{n} 張）',
      dbProgressNeed: '目前 {n} / 30 張（標準賽 50 張）',
      animFromHand: '手牌發動',
      animFromSet: '翻開蓋牌',
      chainStageTitle: '支援介入公開中',
      chainLatestOpened: '已開啟 Chain {n}：{name} 發動了《{card}》【{jutsu}】',
      chainStageResolving: '倒序逐張結算中（最後發動先結算）',
      chainStageCollapse: '收合',
      chainStageExpand: '展開介入卡 ({n})',
      chainRuleOrderHint: '規則：雙方可輪流追加介入；結束後將從「最後發動」的卡片開始，一張一張倒序結算。',
      chainWaitTurnGuide: '目前輪到【{name}】回應（可用查克拉 {c}）：可直接點選自己場上覆蓋卡或手牌追加介入，或按「{pass}」。',
      chainAtkBannerTitle: '攻擊介入環節：{atk} ➔ {tgt}',
      chainAtkBannerSub: '目前由【{name}】決定是否翻開覆蓋區支援卡介入（可用查克拉 {c}），或點擊左下角「{pass}」。',
      chainTargetTag: '指定目標：{name}',
      chainStepExplain: '接下來將完整處理 Chain {n}《{card}》【{jutsu}】的效果。',
      chainStepNegatedExplain: 'Chain {n}《{card}》【{jutsu}】已被前一個連鎖無效化，點擊後將送至棄牌區。',
      chainStepBattleExplain: '所有介入卡片皆已處理完畢，點擊下方按鈕進行本次攻擊的傷害結算。',
      chainStepCancelledExplain: '所有介入卡片皆已處理完畢（本次攻擊已被中斷），點擊下方按鈕結束攻擊。',
      chainOrderArrowBuild: '追加 ➔',
      chainOrderArrowResolve: '◀ 先結算',
      leaderShortTarget: '{name} 領袖',
    },

    ja: {
      pageTitle: 'narutosim',
      brandTitle: 'narutosim',
      navHub: 'ロビー',
      navArena: '対戦卓',
      navSolo: '一人回し',
      navGallery: 'カード図鑑',
      navDeckBuilder: 'デッキ構築',
      navRules: 'ルール説明',
      duelBackLobby: '← ロビーに戻る',
      duelQuickRules: 'ルール確認',
      duelHeaderOnline: 'オンライン対戦・ルーム {code}',
      duelHeaderSolo: '一人回し対戦（両陣営操作）',
      duelHeaderAi: 'シングル対戦・AIバトル',
      hubModesBadgeQm: 'おすすめ・オンライン対戦',
      hubModesBadgeSolo: '両陣営テスト・ルール練習',
      hubModesBadgeAi: 'いつでも対戦・AI練習',
      cardArtEn: '英語版画像 EN',
      cardArtJp: '日本語版画像 JP',
      rulesetJF27: 'JF 2027 最新ルール',
      rulesetGC26: 'Gen Con 2026 初期版',
      uiLangTitle: '表示言語を切り替え',
      cardArtTitle: '公式カード画像の言語を切り替え（EN / JP）',
      rulesetTitle: 'ルールバージョンを切り替え',

      phase_SETUP: '準備フェイズ',
      phase_MULLIGAN: '引き直し (マリガン)',
      phase_REFRESH: 'リフレッシュフェイズ',
      phase_DRAW: 'ドローフェイズ',
      phase_MAIN: 'メインフェイズ',
      phase_BATTLE: 'バトルフェイズ',
      phase_LAST_CHANCE: 'ラストチャンス',
      phase_END: 'エンドフェイズ',
      phase_GAME_OVER: '対戦終了',

      hubTitle: 'NARUTO CARD GAME・オンライン対戦ロビー',
      hubSubtitle: 'ランダムマッチ、公開ロビー、フレンド対戦、一人回し、AI対戦、公式JP/ENカード画像切替に対応。',
      myFriendId: 'マイフレンドID：',
      copyCode: 'IDをコピー',
      copied: 'コピー完了！',
      copiedLink: 'リンクをコピー！',
      nickPlaceholder: 'プレイヤー名を入力',
      updateNick: '名前を更新',
      nickUpdated: 'プレイヤー名を「{name}」に更新しました！',
      equippedDeck: '使用中のデッキ',
      deckMinePrefix: '自分：',
      deckOppPrefix: '相手(練習)：',
      wsConnected: 'クラウドサーバー接続中',
      p2pLobbyRunning: 'P2P / ローカルロビー稼働中',
      onlinePlayers: 'オンライン：{n} 人',
      publicRoomsCount: '公開ルーム：{n} 件',

      qmTitle: 'ランダムマッチ（Quick Match）',
      qmSameRule: '同ルールで対戦 ({rule})',
      qmAnyRule: 'ルール不問（最速マッチ）',
      qmSearching: '🔍 対戦相手を検索しています...',
      qmWaitingSec: '待機時間 {s} 秒',
      qmCancel: '検索キャンセル',
      qmHeading: 'ワンクリック自動マッチング',
      qmDesc: '装備中の「{deck}」でオンラインプレイヤーと自動マッチングして対戦開始します。',
      qmStartBtn: 'ランダムマッチ開始',
      soloTitle: '一人回し（セルフ対戦）',
      soloDesc: '上下両方の盤面を操作でき、ルール確認やデッキ調整に最適です。',
      soloBtn: '一人回しを開始',
      aiTitle: 'AI練習対戦（シングル）',
      aiDesc: 'AIが相手デッキを操作し、いつでも実戦練習ができます。',
      aiBtn: 'AIと対戦する',
      tileGalleryTitle: 'カード図鑑',
      tileGallerySub: '公式カード 31 種（EN / JP）',
      tileDeckTitle: 'デッキ構築',
      tileDeckSub: 'オリジナルデッキを保存',
      tileRulesTitle: 'ルール説明',
      tileRulesSub: '最新の公式ルール一覧',

      lobbyTitle: '公開対戦ロビー（Public Lobby）',
      lobbyRefresh: 'ロビー更新',
      lobbyRefreshed: '公開ロビーを更新しました',
      roomTitlePlaceholder: 'ルーム名（任意・例：初心者歓迎！）',
      roomPublicToggle: '公開ロビーに表示',
      createRoomBtn: 'ルーム作成',
      closeRoomBtn: 'ルーム終了',
      roomCodeLabel: 'ルームID：{code}',
      copyRoomCode: 'IDコピー',
      copyInviteLink: '招待リンクをコピー',
      emptyLobby: '現在公開中のルームはありません。「ルーム作成」または「⚡ ランダムマッチ」ですぐに対戦できます！',
      roomWaiting: '募集中',
      roomPlaying: '対戦中',
      roomHostInfo: 'ホスト：{host} ({id}) ・ リーダー：{leader} ・ ID',
      addFriendShort: '+ フレンド',
      yourRoom: '自分のルーム',
      joinMatchBtn: '参加する',
      inProgressBtn: '対戦中',
      joinCodePlaceholder: '6桁のルームIDを直接入力（例：ABC123）',
      joinByCodeBtn: 'IDで参加',
      advWsSummary: '詳細：自前 WebSocket ロビーサーバー接続（任意）',
      wsConnectBtn: '接続',
      wsConnectingNotice: 'サーバーへ接続中：{url}',

      friendsTitle: 'フレンドリスト＆直接対戦',
      addNewFriend: 'フレンド追加',
      friendIdPlaceholder: '相手のフレンドIDを入力（例：NCG-A7K2）',
      addFriendBtn: '+ 追加',
      friendNickPlaceholder: 'メモ名（任意）',
      pendingRequests: '届いているフレンド申請 ({n})',
      acceptBtn: '承認',
      ignoreBtn: '無視',
      emptyFriends: 'まだフレンドがいません。自分のフレンドIDを共有するか、相手のID（例：NCG-A7K2）を入力して追加しましょう！',
      status_LOBBY: '🟢 ロビー待機中',
      status_QUEUING: '⏳ マッチング中',
      status_WAITING: '🟡 ルーム待機中',
      status_PLAYING: '⚔️ 対戦中',
      status_OFFLINE: '⚫ オフライン',
      joinRoomBtn: 'ルーム参加',
      inviteDuelBtn: '対戦を申し込む',
      removeFriendTitle: 'フレンド削除',
      toastDuelInviteTitle: '⚔️ フレンド対戦の招待',
      toastDuelInviteBody: '「{name}」({id}) から対戦の招待が届きました！',
      toastAcceptDuel: '受けて対戦開始',
      toastDecline: '辞退',
      toastFriendReqTitle: '🤝 フレンド申請',
      toastFriendReqBody: '「{name}」({id}) がフレンド申請しました',
      noticeMatched: '⚡ マッチング成立！ルーム {code} に移動します...',
      noticeFriendAdded: '✅ 「{name}」をフレンドに追加しました！',
      noticeInviteSent: '⚔️ フレンドルーム {code} を作成し {id} に招待を送りました！',

      handTitle: '{name} の手札',
      cardsCount: '{n} 枚',
      handEmpty0: '手札 0 枚',
      chatTitle: '対戦ログ・チャット',
      chatOnline: 'オンラインチャット',
      chatLocal: 'バトルログ／メモ',
      chatPlaceholder: 'メッセージを入力...',
      chatSend: '送信',
      handPickHint: '手札をクリックして操作を選択（登場／セット／発動）',
      btnSummon: '登場を確定',
      btnExSummon: 'EX登場を確定',
      btnSetSupport: 'セットを確定',
      btnActivate: '発動を確定',
      btnInlineConfirm: '確定？',
      btnConfirmEndShort: '終了確定？',
      charZoneLabel: 'キャラエリア',
      charZoneEmpty: 'キャラエリア（枚数無制限）',
      setSlotLabel: 'セット {n}',
      trashZoneLabel: 'トラッシュ',
      leaderSkillBtn: '起動',
      leaderRecoverBtn: '回復',
      btnInoCombo: '猪鹿蝶',

      badgeLock: '🔒 攻撃不可',
      badgeImmune: '🛡耐性',
      badgeNegated: '無効',
      tgtAttack: '⚔️ 攻撃対象',
      tgtAttackLeader: '⚔️ リーダー攻撃',
      tgtPlus3: '🎯 パワー+3',
      tgtSacrifice: '🎯 登場コスト選択',
      tgtSacPicked: '✓ 選択済み',
      tgtPick: '🎯 対象を選択',
      tgtPicked: '✓ 選択済み',

      turnLabel: '{n} ターン目',
      modeOnline: '対戦ルーム {code}',
      modeSolo: '一人回し',
      modeAi: 'AI対戦',
      lifeSelf: '自分 ♥{n}',
      lifeOpp: '相手 ♥{n}',
      btnCancel: 'キャンセル',
      btnConfirmCount: '決定 ({n})',
      btnLobby: 'ロビー',
      btnRestart: 'やり直す',
      btnConcede: '降参',
      btnEndTurn: 'ターン終了 >',
      hintSelectAtkTarget: '相手のリーダーまたはレスト状態のキャラをクリックして攻撃（再クリックで取消）',
      hintNarutoBuff: 'うずまきナルト リーダー効果：場のキャラ1枚を選んでパワー+3',
      hintExSac: 'EX登場条件：{hint}（あと {rem} 枚選択）',
      hintSupportTarget: 'サポート【{name}】の対象キャラを選択してください',
      hintChainWait: 'サポートチェーン中（{n}）— {name} の対応待ち',
      hintChainResolving: 'サポートチェーンを逆順（後入れ先出し）で解決中',
      hintTurn1NoAtk: '1ターン目は攻撃不可：手札からキャラ登場やサポートセットを行い、ターン終了を押してください',
      hintMainDefault: 'カードにカーソルを合わせると右側に拡大表示。手札クリックで行動、緑枠キャラで攻撃',
      hintWaitOpp: '相手の行動を待っています...',
      hintWaitAi: 'AIが思考中です...',

      confirmSummonTitle: '《{name}》を通常登場させますか？（登場カードをレスト）',
      confirmSummonBtn: '登場を確定',
      confirmSetTitle: '《{name}》をサポートエリアに裏向きでセットしますか？',
      confirmSetBtn: 'セットを確定',
      confirmHandSupTitle: '手札からサポート【{name}】（チャクラ {cost}）を発動しますか？',
      confirmActivateBtn: '発動を確定',
      confirmLeaderSkillTitle: '《{name}》のリーダー効果を発動しますか？',
      confirmRecoverTitle: 'リーダーをレストにし、全てのチャクラを表向きに回復しますか？',
      confirmRecoverBtn: '回復を確定',
      confirmEndTurnTitle: 'このターンを終了して相手のターンに移りますか？',
      confirmEndTurnBtn: 'ターン終了を確定',

      chainAtkDefTitle: 'アタック時サポート介入（防御側）',
      chainAtkOffTitle: 'アタック時サポート介入（攻撃側）',
      chainLastChanceTitle: 'ラストチャンス介入確認',
      chainGenericTitle: 'サポート介入（チェーン応答）',
      chainResponder: '応答プレイヤー：{name}（使用可能チャクラ {c}）',
      chainNoSupports: ' ・ 発動可能なサポートなし',
      chainInterveneGuide: '介入可能な手札またはセットカードをクリックして発動、または「介入しない」を選択。',
      chainActivateBtn: '発動：{name} ({c})',
      chainPassNext: '介入しない（相手へ確認）',
      chainPassResolve: '介入終了／解決へ',
      chainPassChain: '介入しない／チェーン解決',
      chainResolveTitle: '逆順解決中（最後に発動した効果から処理）',
      chainResolveSub: '次の処理：Chain {n}《{card}》【{jutsu}】',
      chainResolveStepBtn: 'この効果を処理（Chain {n}）',
      chainFinishBattleSub: '全てのサポート介入処理が完了しました。ダメージ判定へ進みます。',
      chainFinishCancelledSub: '全てのサポート介入処理が完了しました（このアタックは中止されました）。',
      chainFinishBattleBtn: 'ダメージ判定へ',
      chainFinishCancelledBtn: 'アタック終了',
      chainTagNext: '次',
      chainTagDone: '済',
      chainTagNegated: '無効',

      scrySub: '右側に表示されたデッキトップ《{name}》の配置を選択：',
      scryTopBtn: 'デッキの上に戻す',
      scryBottomBtn: 'デッキの下に置く',

      previewEmpty: 'カードにカーソルを合わせると<br/>ここにフルサイズで表示されます',
      labelTraits: '特徴：',
      jpArtFallbackNotice: '公式日本語版デジタル画像が未公開のため、公式英語版画像を表示しています。',

      trashModalTitle: 'トラッシュ — {name}（計 {n} 枚）',
      trashModalHint: '最新のカードが先頭に表示されます。カーソルを合わせると右側に拡大表示されます。',
      trashEmpty: 'トラッシュにカードはありません。',
      btnClose: '閉じる',
      victoryTitle: '{name} の勝利！',
      btnRematch: 'もう一度対戦',
      btnAddOppFriend: '+ 相手「{name}」をフレンド追加',
      btnAddedFriend: 'フレンド追加済み ✓',
      btnBackHub: 'ロビーに戻る',
      mulliganTitle: '手札の引き直し（マリガン）— {name}',
      mulliganHint: '初期手札5枚を確認：そのまま開始するか、5枚をデッキの一番下に置いて新たに5枚引いた後シャッフルできます（1回のみ）。',
      mulliganRedraw: '5枚をデッキ下に戻して引き直す',
      mulliganKeep: 'この手札で対戦開始',
      btnSkipPick: '登場させない（スキップ）',

      galSearchPlaceholder: 'カード番号・名前・特徴・効果で検索...',
      colorAll: 'すべての色',
      colorRed: '赤（木ノ葉／ナルト）',
      colorBlue: '青（うちは／鷹）',
      colorGreen: '緑（砂隠れ／我愛羅）',
      colorColorless: 'リソース（チャクラ／登場カード）',
      typeAll: 'すべてのカード種',
      typeLeader: 'リーダー (Leader)',
      typeChar: 'キャラカード',
      typeEx: 'EXキャラカード',
      typeChakra: 'チャクラカード',
      typeSummon: '登場カード',
      galCountEn: '{f} / {t} 枚表示 ・ 英語版 EN（全31種公式画像）',
      galCountJp: '{f} / {t} 枚表示 ・ 日本語版 JP（公式日本語画像 {j} 枚）',
      galDetailTitle: 'カード詳細（{ed}）',
      edEn: '英語版 EN',
      edJp: '日本語版 JP',
      cardMetaLine: '番号：{id} ・ レアリティ：{r} ・ 色：{c}',

      dbTitle: 'デッキビルダー',
      dbDeckNamePlaceholder: 'デッキ名を入力...',
      dbLeaderLabel: 'リーダーカードを選択：',
      dbSearchPlaceholder: 'メインデッキに入れるキャラを検索...',
      dbLoadRed: '赤・ナルトデモ読込',
      dbLoadBlue: '青・サスケデモ読込',
      dbClear: 'クリア',
      dbListTitle: '現在のデッキ（計 {n} 枚）',
      dbLeaderRow: 'リーダー：{name}（LIFE {life}）',
      dbEmptyHint: '左側のカード横の「+」を押してデッキに追加します（デモ30枚／公式50枚）。',
      dbSaveBtn: 'デッキを保存',
      dbPlayAiBtn: 'このデッキでAI対戦',
      dbExportBtn: 'JSONをコピー',
      dbExportCopied: 'デッキJSONをコピーしました！',
      dbSavedTitle: '保存済みマイデッキ',
      dbNoSaved: '保存されたデッキはありません。',
      dbLoadBtn: '読込',
      dbDelBtn: '削除',

      animDraw: '+{n} ドロー',
      animSummon: '登場！',
      animExSummon: 'EX 降臨！',
      animLifeDmg: '-{n} ライフ',
      animLifeHeal: '+{n} 回復',
      animHpDmg: '-{n} ダメージ',
      animKo: 'K.O.！',
      animRecover: 'チャクラ全回復！',
      animBuffPow: 'パワー強化！',
      animLock: 'アタック不可！',
      animNegate: '無効化！',
      animCancelAtk: 'アタック中止！',
      animBounce: '手札に戻す！',
      animCutInBadge: 'サポート介入！',
      animMatchFound: 'マッチング成立！対戦開始！',
      animRoomLabel: '対戦ルーム {code}',

      authOpenBtn: 'ログイン / 登録',
      authGuestTag: 'ゲスト',
      authMemberTag: '会員',
      authWelcomeTitle: 'narutosim へようこそ',
      authWelcomeSub: 'アカウントを作成・ログインしてデッキやフレンド、戦績を保存するか、ゲストとして今すぐプレイできます。',
      authTabLogin: 'ログイン',
      authTabRegister: '新規登録',
      authUsername: 'ユーザーID（半角英数 3〜20文字）',
      authPassword: 'パスワード（4文字以上）',
      authNickname: '表示ニックネーム',
      authAvatarLabel: 'リーダーアイコンを選択',
      authLoginBtn: 'ログインする',
      authRegisterBtn: 'アカウントを作成して開始',
      authOrDivider: 'または',
      authGuestBtn: 'ゲストとしてすぐプレイ（登録不要）',
      authQuickAccounts: 'この端末のアカウント（クリックで入力）：',
      authAccountCenterTitle: 'アカウント管理',
      authRecordStat: '対戦戦績：{w}勝 {l}敗（計{m}戦）',
      authUpgradeTitle: '本アカウントにアップグレード（デッキ・フレンドを引き継ぎ）',
      authUpgradeBtn: 'アカウント登録して保存',
      authBackupTitle: '別端末への引き継ぎコード',
      authBackupHint: 'バックアップコードを書き出して別PC／スマホで読み込むと、デッキとフレンドを復元できます。',
      authExportBtn: 'バックアップコードをコピー',
      authImportPlaceholder: 'NSIM1_ で始まるコードを貼り付け...',
      authImportBtn: '読み込む',
      authSwitchBtn: 'アカウント切替',
      authLogoutBtn: 'ログアウト',
      authSaveProfileBtn: 'プロフィールを保存',
      authErrInvalidUser: 'ユーザーIDは3〜20文字の半角英数・_・-で入力してください。',
      authErrWeakPass: 'パスワードは4文字以上で設定してください。',
      authErrUserTaken: 'このユーザーIDはすでに使用されています。',
      authErrNotFound: 'アカウントが見つかりません。新規登録をお試しください。',
      authErrWrongPass: 'パスワードが正しくありません。',
      authErrInvalidBackup: '引き継ぎコードが無効です。',
      authExportCopied: 'バックアップコードをコピーしました！',
      authImportedOk: 'アカウントを復元しました！おかえりなさい、{name}！',
      authUpgradedOk: '本アカウント @{user} への移行が完了しました！',
      authWelcomeBack: 'おかえりなさい、{name}！',
      authRegisteredOk: 'アカウントを作成しました！ようこそ、{name}！',
      authGuestWelcome: 'ゲストとしてログインしました。いつでも本アカウントに登録できます。',
      dbProgressReady: 'デッキ構築条件クリア（{n}枚）',
      dbProgressNeed: '現在 {n} / 30 枚（スタンダード 50枚）',
      animFromHand: '手札から発動',
      animFromSet: 'セット公開',
      chainStageTitle: 'サポート介入公開中',
      chainLatestOpened: '公開中 Chain {n}：{name} が《{card}》【{jutsu}】を発動',
      chainStageResolving: '逆順で1枚ずつ解決中（最後に発動した効果から処理）',
      chainStageCollapse: '折りたたむ',
      chainStageExpand: '介入カードを表示 ({n})',
      chainRuleOrderHint: 'ルール：双方が交互に追加介入でき、終了後は「最後に発動したカード」から1枚ずつ逆順に解決します。',
      chainWaitTurnGuide: '【{name}】の応答待ち（使用可能チャクラ {c}）：発動可能なセットカード／手札をクリック、または「{pass}」。',
      chainAtkBannerTitle: 'アタック介入：{atk} ➔ {tgt}',
      chainAtkBannerSub: '【{name}】がサポート介入するか選択中（使用可能チャクラ {c}）。介入しない場合は左下の「{pass}」を押してください。',
      chainTargetTag: '対象：{name}',
      chainStepExplain: '次に Chain {n}《{card}》【{jutsu}】の効果を最後まで処理します。',
      chainStepNegatedExplain: 'Chain {n}《{card}》【{jutsu}】は無効化されているため、トラッシュに置かれます。',
      chainStepBattleExplain: '全てのサポート処理が完了しました。下のボタンでバトルダメージを判定します。',
      chainStepCancelledExplain: '全てのサポート処理が完了しました（アタック中止）。下のボタンで終了します。',
      chainOrderArrowBuild: '連鎖 ➔',
      chainOrderArrowResolve: '◀ 先に解決',
      leaderShortTarget: '{name} リーダー',
    },

    en: {
      pageTitle: 'narutosim',
      brandTitle: 'narutosim',
      navHub: 'Lobby',
      navArena: 'Duel Table',
      navSolo: 'Solo 2P',
      navGallery: 'Card Library',
      navDeckBuilder: 'Deck Builder',
      navRules: 'Rules',
      duelBackLobby: '← Back to Lobby',
      duelQuickRules: 'Quick Rules',
      duelHeaderOnline: 'Online Duel · Room {code}',
      duelHeaderSolo: 'Solo 2P Practice Table',
      duelHeaderAi: 'Single Player · vs Shinobi AI',
      hubModesBadgeQm: 'Featured · Cross-IP Online',
      hubModesBadgeSolo: 'Both Sides · Combo Lab',
      hubModesBadgeAi: 'Instant Play · AI Practice',
      cardArtEn: 'EN Art',
      cardArtJp: 'JP Art',
      rulesetJF27: 'JF 2027 Rules',
      rulesetGC26: 'Gen Con 2026',
      uiLangTitle: 'Switch webpage display language',
      cardArtTitle: 'Switch official card art edition (EN / JP)',
      rulesetTitle: 'Switch ruleset version',

      phase_SETUP: 'Setup',
      phase_MULLIGAN: 'Mulligan',
      phase_REFRESH: 'Refresh Phase',
      phase_DRAW: 'Draw Phase',
      phase_MAIN: 'Main Phase',
      phase_BATTLE: 'Battle Phase',
      phase_LAST_CHANCE: 'Last Chance',
      phase_END: 'End Phase',
      phase_GAME_OVER: 'Game Over',

      hubTitle: 'NARUTO CARD GAME · Online Duel Lobby',
      hubSubtitle: 'Quick Match, Public Lobby, Friends & direct invites, Solo 2-hand practice, AI sparring, and official EN/JP card artwork.',
      myFriendId: 'My Friend ID:',
      copyCode: 'Copy ID',
      copied: 'Copied!',
      copiedLink: 'Link Copied!',
      nickPlaceholder: 'Set nickname',
      updateNick: 'Save Name',
      nickUpdated: 'Nickname updated to "{name}"!',
      equippedDeck: 'Equipped Deck',
      deckMinePrefix: 'Yours: ',
      deckOppPrefix: 'Opp (Practice): ',
      wsConnected: 'Cloud Lobby Server Connected',
      p2pLobbyRunning: 'P2P / Local Lobby Active',
      onlinePlayers: 'Online: {n}',
      publicRoomsCount: 'Public Rooms: {n}',

      qmTitle: 'Quick Match (Random Matchmaking)',
      qmSameRule: 'Same Ruleset ({rule})',
      qmAnyRule: 'Any Ruleset (Fastest)',
      qmSearching: '🔍 Searching for an online opponent...',
      qmWaitingSec: 'Elapsed {s}s',
      qmCancel: 'Cancel Queue',
      qmHeading: '1-Click Random Matchmaking',
      qmDesc: 'Automatically match against another online player using "{deck}" (supports GitHub Pages P2P & WebSocket server).',
      qmStartBtn: 'Find Match',
      soloTitle: 'Solo Practice (2-Hand Sandbox)',
      soloDesc: 'Control both playmats and support chains yourself — ideal for testing rules and combos.',
      soloBtn: 'Start Solo 2P',
      aiTitle: 'Practice vs AI',
      aiDesc: 'Battle against the built-in Shinobi AI opponent anytime.',
      aiBtn: 'Play vs AI',
      tileGalleryTitle: 'Card Library',
      tileGallerySub: '31 Official Cards (EN / JP)',
      tileDeckTitle: 'Deck Builder',
      tileDeckSub: 'Build & save custom decks',
      tileRulesTitle: 'Official Rules',
      tileRulesSub: 'Complete Bandai rules guide',

      lobbyTitle: 'Public Room Lobby',
      lobbyRefresh: 'Refresh Lobby',
      lobbyRefreshed: 'Public lobby refreshed',
      roomTitlePlaceholder: 'Room title (optional, e.g. Casual Match)',
      roomPublicToggle: 'List publicly',
      createRoomBtn: 'Create Room',
      closeRoomBtn: 'Close Room',
      roomCodeLabel: 'Code: {code}',
      copyRoomCode: 'Copy Code',
      copyInviteLink: 'Copy Invite Link',
      emptyLobby: 'No public rooms open yet. Click "Create Room" above or use "⚡ Find Match" for Quick Match!',
      roomWaiting: 'Waiting',
      roomPlaying: 'In Duel',
      roomHostInfo: 'Host: {host} ({id}) · Leader: {leader} · Code',
      addFriendShort: '+ Friend',
      yourRoom: 'Your Room',
      joinMatchBtn: 'Join Duel',
      inProgressBtn: 'Playing',
      joinCodePlaceholder: 'Or enter 6-char room code (e.g. ABC123)',
      joinByCodeBtn: 'Join Code',
      advWsSummary: 'Advanced: Custom WebSocket Lobby Server (Optional)',
      wsConnectBtn: 'Connect',
      wsConnectingNotice: 'Connecting to lobby server: {url}',

      friendsTitle: 'Friends & Direct Challenge',
      addNewFriend: 'Add Friend',
      friendIdPlaceholder: 'Enter Friend ID (e.g. NCG-A7K2)',
      addFriendBtn: '+ Add',
      friendNickPlaceholder: 'Nickname note (optional)',
      pendingRequests: 'Friend Requests ({n})',
      acceptBtn: 'Accept',
      ignoreBtn: 'Ignore',
      emptyFriends: 'No friends added yet. Share your Friend ID or enter a friend\'s code (e.g. NCG-A7K2) to challenge them directly!',
      status_LOBBY: '🟢 In Lobby',
      status_QUEUING: '⏳ Queuing',
      status_WAITING: '🟡 Waiting in Room',
      status_PLAYING: '⚔️ In Duel',
      status_OFFLINE: '⚫ Offline',
      joinRoomBtn: 'Join Room',
      inviteDuelBtn: 'Challenge',
      removeFriendTitle: 'Remove friend',
      toastDuelInviteTitle: '⚔️ Friend Duel Invite',
      toastDuelInviteBody: '"{name}" ({id}) challenged you to a duel!',
      toastAcceptDuel: 'Accept & Duel',
      toastDecline: 'Decline',
      toastFriendReqTitle: '🤝 Friend Request',
      toastFriendReqBody: '"{name}" ({id}) wants to add you as a friend',
      noticeMatched: '⚡ Match found! Entering room {code}...',
      noticeFriendAdded: '✅ Added "{name}" as a friend!',
      noticeInviteSent: '⚔️ Room {code} created & invite sent to {id}!',

      handTitle: '{name} Hand',
      cardsCount: '{n} cards',
      handEmpty0: '0 cards',
      chatTitle: 'Duel Log & Chat',
      chatOnline: 'Live Match Chat',
      chatLocal: 'Battle Log / Notes',
      chatPlaceholder: 'Type message...',
      chatSend: 'Send',
      handPickHint: 'Click any card in your hand above to Summon / Set / Activate',
      btnSummon: 'Confirm Summon',
      btnExSummon: 'EX Summon',
      btnSetSupport: 'Confirm Set',
      btnActivate: 'Confirm Play',
      btnInlineConfirm: 'Confirm?',
      btnConfirmEndShort: 'Confirm End?',
      charZoneLabel: 'Characters',
      charZoneEmpty: 'Character Area (Unlimited)',
      setSlotLabel: 'Set {n}',
      trashZoneLabel: 'Trash',
      leaderSkillBtn: 'Skill',
      leaderRecoverBtn: 'Recover',
      btnInoCombo: 'Ino-Shika-Cho',

      badgeLock: '🔒 LOCKED',
      badgeImmune: '🛡IMMUNE',
      badgeNegated: 'NEGATED',
      tgtAttack: '⚔️ ATTACK',
      tgtAttackLeader: '⚔️ ATTACK LEADER',
      tgtPlus3: '🎯 +3 POW',
      tgtSacrifice: '🎯 SACRIFICE',
      tgtSacPicked: '✓ SELECTED',
      tgtPick: '🎯 TARGET',
      tgtPicked: '✓ PICKED',

      turnLabel: 'Turn {n}',
      modeOnline: 'Room {code}',
      modeSolo: 'Solo 2P',
      modeAi: 'vs AI',
      lifeSelf: 'You ♥{n}',
      lifeOpp: 'Opp ♥{n}',
      btnCancel: 'Cancel',
      btnConfirmCount: 'Confirm ({n})',
      btnLobby: 'Lobby',
      btnRestart: 'Restart',
      btnConcede: 'Concede',
      btnEndTurn: 'End Turn >',
      hintSelectAtkTarget: 'Click Opponent Leader or a Rested Character to attack (click attacker again to cancel)',
      hintNarutoBuff: 'Naruto Leader Skill: Click 1 Character on the field for +3 POW',
      hintExSac: 'EX Summon Cost: {hint} ({rem} more needed)',
      hintSupportTarget: 'Choose target Character for Support [{name}]',
      hintChainWait: 'Support Chain ({n}) — Waiting for {name}',
      hintChainResolving: 'Resolving Support Chain one-by-one (LIFO)',
      hintTurn1NoAtk: 'No attacks on Turn 1: Summon Characters or Set Supports, then click End Turn',
      hintMainDefault: 'Hover any card to inspect; click hand cards to play, click green-bordered units to attack',
      hintWaitOpp: 'Waiting for opponent...',
      hintWaitAi: 'Shinobi AI is thinking...',

      confirmSummonTitle: 'Summon [{name}]? (Rests Summon Card)',
      confirmSummonBtn: 'Confirm Summon',
      confirmSetTitle: 'Set [{name}] face-down in Support Area?',
      confirmSetBtn: 'Confirm Set',
      confirmHandSupTitle: 'Activate Support [{name}] from hand ({cost} CHAKRA)?',
      confirmActivateBtn: 'Confirm Activate',
      confirmLeaderSkillTitle: 'Activate [{name}] Leader Skill?',
      confirmRecoverTitle: 'Rest Leader to flip all CHAKRA face-up?',
      confirmRecoverBtn: 'Confirm Recovery',
      confirmEndTurnTitle: 'End your turn and pass to opponent?',
      confirmEndTurnBtn: 'Confirm End Turn',

      chainAtkDefTitle: 'Attack Intervention (Defender)',
      chainAtkOffTitle: 'Attack Intervention (Attacker)',
      chainLastChanceTitle: 'Last Chance Window',
      chainGenericTitle: 'Support Intervention (Chain)',
      chainResponder: 'Priority: {name} (Chakra: {c})',
      chainNoSupports: ' · No activatable supports',
      chainInterveneGuide: 'Click an eligible card in your hand or set area to intervene, or click Pass below.',
      chainActivateBtn: 'Play: {name} ({c}C)',
      chainPassNext: 'Pass (Opponent Check)',
      chainPassResolve: 'Stop Intervening / Resolve',
      chainPassChain: 'Pass / Resolve Chain',
      chainResolveTitle: 'Resolving Chain One-by-One (LIFO)',
      chainResolveSub: 'Next: Chain {n} [{card}] — {jutsu}',
      chainResolveStepBtn: 'Resolve Chain {n}',
      chainFinishBattleSub: 'All intervention effects have resolved. Proceed to Damage Check.',
      chainFinishCancelledSub: 'All intervention effects have resolved (attack was interrupted).',
      chainFinishBattleBtn: 'Resolve Battle Damage',
      chainFinishCancelledBtn: 'Finish Attack',
      chainTagNext: 'NEXT',
      chainTagDone: 'DONE',
      chainTagNegated: 'NEGATED',

      scrySub: 'Top deck card [{name}] shown on the right. Choose where to place it:',
      scryTopBtn: 'Place on Top of Deck',
      scryBottomBtn: 'Place on Bottom of Deck',

      previewEmpty: 'Hover over any card<br/>to preview the full card here',
      labelTraits: 'Traits: ',
      jpArtFallbackNotice: 'Official JP digital scan not yet released by Bandai; showing official EN card art.',

      trashModalTitle: 'Trash Pile — {name} ({n} cards)',
      trashModalHint: 'Newest cards appear first; hover to inspect in the right pane.',
      trashEmpty: 'Trash pile is currently empty.',
      btnClose: 'Close',
      victoryTitle: '{name} Wins!',
      btnRematch: 'Rematch',
      btnAddOppFriend: '+ Add "{name}" as Friend',
      btnAddedFriend: 'Friend Added ✓',
      btnBackHub: 'Back to Lobby',
      mulliganTitle: 'Mulligan — {name}',
      mulliganHint: 'Review your 5 starting cards: keep them, or place all 5 on the bottom of your deck, draw 5 new cards, then shuffle (once).',
      mulliganRedraw: 'Bottom 5 & Draw 5 New',
      mulliganKeep: 'Keep Hand & Start Duel',
      btnSkipPick: 'Skip (Do Not Summon)',

      galSearchPlaceholder: 'Search card ID, name, jutsu, or trait...',
      colorAll: 'All Colors',
      colorRed: 'Red (Leaf / Naruto)',
      colorBlue: 'Blue (Uchiha / Taka)',
      colorGreen: 'Green (Sand / Gaara)',
      colorColorless: 'Resources (Chakra / Summon)',
      typeAll: 'All Types',
      typeLeader: 'Leader',
      typeChar: 'Character',
      typeEx: 'EX Character',
      typeChakra: 'Chakra Card',
      typeSummon: 'Summon Card',
      galCountEn: 'Showing {f} / {t} · EN Edition (All 31 Official Scans)',
      galCountJp: 'Showing {f} / {t} · JP Edition ({j} Official JP Scans)',
      galDetailTitle: 'Card Details ({ed})',
      edEn: 'EN Edition',
      edJp: 'JP Edition',
      cardMetaLine: 'ID: {id} · Rarity: {r} · Color: {c}',

      dbTitle: 'Custom Deck Builder',
      dbDeckNamePlaceholder: 'Deck name...',
      dbLeaderLabel: 'Choose Leader:',
      dbSearchPlaceholder: 'Search Characters to add...',
      dbLoadRed: 'Load Red Demo',
      dbLoadBlue: 'Load Blue Demo',
      dbClear: 'Clear',
      dbListTitle: 'Current Deck ({n} cards)',
      dbLeaderRow: 'Leader: {name} (LIFE {life})',
      dbEmptyHint: 'Click "+" on the left to add Characters (30 for Demo / 50 for Standard).',
      dbSaveBtn: 'Save Deck',
      dbPlayAiBtn: 'Test vs AI',
      dbExportBtn: 'Copy Deck JSON',
      dbExportCopied: 'Deck JSON Copied!',
      dbSavedTitle: 'Saved Decks',
      dbNoSaved: 'No saved custom decks yet.',
      dbLoadBtn: 'Load',
      dbDelBtn: 'Delete',

      animDraw: '+{n} Draw',
      animSummon: 'Summon!',
      animExSummon: 'EX Summon!',
      animLifeDmg: '-{n} LIFE',
      animLifeHeal: '+{n} LIFE',
      animHpDmg: '-{n} DMG',
      animKo: 'K.O.!',
      animRecover: 'CHAKRA Restored!',
      animBuffPow: 'POW Up!',
      animLock: 'Attack Locked!',
      animNegate: 'Negated!',
      animCancelAtk: 'Attack Interrupted!',
      animBounce: 'Returned to Hand!',
      animCutInBadge: 'Support Cut-In!',
      animMatchFound: 'Match Found! Duel Start!',
      animRoomLabel: 'Room {code}',

      authOpenBtn: 'Sign In',
      authGuestTag: 'Guest',
      authMemberTag: 'Account',
      authWelcomeTitle: 'Welcome to narutosim',
      authWelcomeSub: 'Sign in or create an account to save your decks, friends, and duel record — or jump right in as a Guest.',
      authTabLogin: 'Sign In',
      authTabRegister: 'Create Account',
      authUsername: 'Username (3–20 letters/numbers)',
      authPassword: 'Password (4+ characters)',
      authNickname: 'Display Nickname',
      authAvatarLabel: 'Choose Leader Avatar',
      authLoginBtn: 'Sign In',
      authRegisterBtn: 'Create Account & Play',
      authOrDivider: 'or',
      authGuestBtn: 'Continue as Guest (Instant Play)',
      authQuickAccounts: 'Accounts on this device (click to fill):',
      authAccountCenterTitle: 'Account Center',
      authRecordStat: 'Record: {w}W – {l}L ({m} matches)',
      authUpgradeTitle: 'Upgrade to Full Account (keeps your decks, friends & ID)',
      authUpgradeBtn: 'Upgrade & Save Account',
      authBackupTitle: 'Cross-Device Backup Code',
      authBackupHint: 'Export a backup code to transfer your account, decks, and friends to another computer or phone.',
      authExportBtn: 'Copy Backup Code',
      authImportPlaceholder: 'Paste NSIM1_ backup code...',
      authImportBtn: 'Import',
      authSwitchBtn: 'Switch Account',
      authLogoutBtn: 'Sign Out',
      authSaveProfileBtn: 'Save Profile',
      authErrInvalidUser: 'Username must be 3–20 letters, numbers, underscores, or hyphens.',
      authErrWeakPass: 'Password must be at least 4 characters.',
      authErrUserTaken: 'That username is already taken.',
      authErrNotFound: 'Account not found. Try creating a new account.',
      authErrWrongPass: 'Incorrect password.',
      authErrInvalidBackup: 'Invalid backup code. Make sure you copied the full NSIM1_ string.',
      authExportCopied: 'Account backup code copied!',
      authImportedOk: 'Account restored! Welcome back, {name}!',
      authUpgradedOk: 'Upgraded to account @{user}! Your decks and friends are saved.',
      authWelcomeBack: 'Welcome back, {name}!',
      authRegisteredOk: 'Account created! Welcome to narutosim, {name}!',
      authGuestWelcome: 'Playing as Guest. You can upgrade to an account anytime from the top bar.',
      dbProgressReady: 'Deck size valid ({n} cards)',
      dbProgressNeed: '{n} / 30 cards (50 for Standard)',
      animFromHand: 'From Hand',
      animFromSet: 'Flipped Face-Up',
      chainStageTitle: 'Support Intervention Open',
      chainLatestOpened: 'Opened Chain {n}: {name} activated [{card}] ({jutsu})',
      chainStageResolving: 'Resolving One-by-One (Last-In, First-Out)',
      chainStageCollapse: 'Hide',
      chainStageExpand: 'Show Chain ({n})',
      chainRuleOrderHint: 'Rule: Players alternate chaining supports; once both pass, cards resolve one-by-one from the LAST activated card backwards.',
      chainWaitTurnGuide: 'Priority: [{name}] ({c} CHAKRA) — Click an eligible Set/Hand card to chain, or click "{pass}".',
      chainAtkBannerTitle: 'Attack Intervention: {atk} ➔ {tgt}',
      chainAtkBannerSub: '[{name}] decides whether to flip a Set Support ({c} CHAKRA), or click "{pass}" in the bottom-left dock.',
      chainTargetTag: 'Target: {name}',
      chainStepExplain: 'Next step will fully resolve Chain {n} [{card}] — {jutsu}.',
      chainStepNegatedExplain: 'Chain {n} [{card}] — {jutsu} was negated and will be sent to the Trash.',
      chainStepBattleExplain: 'All intervention cards have finished resolving. Click below to resolve Battle Damage.',
      chainStepCancelledExplain: 'All intervention cards have finished resolving (attack was interrupted). Click below to continue.',
      chainOrderArrowBuild: 'Chain ➔',
      chainOrderArrowResolve: '◀ First',
      leaderShortTarget: '{name} Leader',
    },
  };

  // Accurate Japanese Card Effect Texts for all 31 cards
  const CARD_EFFECTS_JA = {
    'N-001': '【起動メイン】自分のチャクラ1枚を裏向きにし、キャラ1枚を選ぶ：選んだカードをこのターン中、パワー+3。\n【回復】自分の第2ターン以降、このカードをレストにし、自分のチャクラすべてを表向きにする。',
    'N-002': 'サポート【1チャクラ】倍化の術 —【クイック】キャラ1枚を選ぶ：このカードを登場させ、選んだカードのパワーをこのターン中2倍にする。',
    'N-003': 'このカードは通常プレイできない。\n【登場条件】パワー10以上の自分のキャラ2枚をトラッシュに置く。\n【速攻】登場したターンにもアタックできる。\n【登場時】自分のデッキかトラッシュから同名カード《うずまきナルト》を最大1枚まで効果を無効にして登場させる。',
    'N-004': 'サポート【2チャクラ】螺旋丸 —【自分のメイン中】場のキャラすべてをKOする。',
    'N-005': '【登場条件】パワー10以上の自分のキャラ1枚をトラッシュに置く。\n【登場時】自分のデッキかトラッシュから《自来也》を最大1枚まで登場させる。',
    'N-006': 'サポート【2チャクラ】火遁・蝦蟇油炎弾 —【相手のアタック中】レスト状態のキャラを最大2枚まで選びKOする。',
    'N-007': '【自分のターン中】このキャラのパワーが10以上なら、このキャラは【速攻】を得る。',
    'N-008': 'サポート【1チャクラ】影真似の術 —【相手のアタック中】このカードを登場させ、そのアタックを中止させる。',
    'N-009': 'サポート【1チャクラ】雷切 —【サポート発動時】そのサポートカードを無効にし、自分のライフを1減らす。',
    'N-010': 'サポート【1チャクラ】八卦空掌 —【相手のアタック中】EX以外のキャラ1枚を選ぶ：選んだカードをKOする。',
    'N-011': '（JF 2027版）DMG 3 / POW 7 / HP 7 の高火力アタッカー。',
    'N-012': '【起動メイン】【ターン1回】カードを1枚引き、手札1枚をデッキの一番上に置く。\n【回復】自分の第2ターン以降、このカードをレストにし、自分のチャクラすべてを表向きにする。',
    'N-013': '【登場時】相手のリーダーかキャラ1枚を選ぶ：自分のデッキの上1枚を公開し、《うちは一族》を持つなら選んだカードは次の相手ターン中アタックできない。',
    'N-014': '【登場条件】自分のキャラ2枚をトラッシュに置く。\n【速攻】登場したターンにもアタックできる。\n【登場時】相手のリーダーかキャラ1枚を選ぶ：選んだカードは次の相手ターン中アタックできない。',
    'N-015': 'サポート【2チャクラ】千鳥 —【自分のメイン中】場のキャラすべてをKOする。',
    'N-016': 'サポート【1チャクラ】別天神 —【サポート発動時】そのサポートカードを無効にし、自分のライフを1減らす。',
    'N-017': 'サポート【2チャクラ】潜影蛇手 —【相手のアタック中】レスト状態のキャラを最大2枚まで選びKOする。',
    'N-018': 'サポート【1チャクラ】早く噛め！—【相手のアタック中】このカードを登場させ、自分のライフを2増やす。',
    'N-019': '（JF 2027版）DMG 3 / POW 7 / HP 7 の重装アタッカー。',
    'N-020': 'サポート【1チャクラ】しゃーんなろー！—【相手のアタック中】キャラ1枚を選ぶ：持ち主の手札に戻す。',
    'N-021': 'サポート【1チャクラ】水化の術 —【クイック】このカードを登場させ、自分のデッキの上1枚を見て上か下に置く。',
    'N-022': '【登場条件】自分のキャラ1枚をトラッシュに置く。\n【登場時】自分のデッキの上1枚を公開する：それがEX以外のキャラなら登場させる。',
    'ST01-001': '【起動メイン】【ターン1回】自分のチャクラ1枚を裏向きにし、キャラ1枚を選ぶ：このターン中、パワー+3。\n【回復】自分の第2ターン以降、このカードをレストにし、自分のチャクラすべてを表向きにする。',
    'ST02-001': '【起動メイン】【ターン1回】自分のチャクラ1枚を裏向きにする：カード1枚を引き、手札1枚を除外する。\n【回復】自分の第2ターン以降、このカードをレストにし、自分のチャクラすべてを表向きにする。',
    'ST03-001': '【起動メイン】【ターン1回】自分のチャクラ1枚を裏向きにする：自分のキャラが1枚以下の場合、自分の登場カードをアクティブにする。\n【回復】自分の第2ターン以降、このカードをレストにし、自分のチャクラすべてを表向きにする。',
    'C-001': 'メインデッキ外の固定リソース（5枚）。リーダー効果やサポート発動時に裏向きにして支払う。',
    'C-002': 'メインデッキ外の固定リソース（5枚）。リーダー効果やサポート発動時に裏向きにして支払う。',
    'C-003': 'メインデッキ外の固定リソース（5枚）。リーダー効果やサポート発動時に裏向きにして支払う。',
    'C-004': 'メインデッキ外の固定リソース（5枚）。リーダー効果やサポート発動時に裏向きにして支払う。',
    'C-005': 'メインデッキ外の固定リソース（5枚）。リーダー効果やサポート発動時に裏向きにして支払う。',
    'S-001': '自分のメインフェイズにこのカードをレストにして、手札からEX以外のキャラ1枚を通常登場させる。',
  };

  const DECK_NAMES = {
    DEMO_RED_NARUTO: {
      zh: '紅・木葉鳴人試玩牌組 (Demo 01)',
      ja: '赤・ナルト デモデッキ (Demo 01)',
      en: 'Red Naruto Demo Deck (Demo 01)',
    },
    DEMO_BLUE_SASUKE: {
      zh: '藍・宇智波佐助試玩牌組 (Demo 02)',
      ja: '青・サスケ デモデッキ (Demo 02)',
      en: 'Blue Sasuke Demo Deck (Demo 02)',
    },
    STARTER_RED_ST01: {
      zh: '紅・ST01 鳴人 20 LIFE 領袖牌組',
      ja: '赤・ST01 ナルト (LIFE 20)',
      en: 'Red ST01 Naruto Starter (20 LIFE)',
    },
    STARTER_BLUE_ST02: {
      zh: '藍・ST02 佐助 20 LIFE 領袖牌組',
      ja: '青・ST02 サスケ (LIFE 20)',
      en: 'Blue ST02 Sasuke Starter (20 LIFE)',
    },
    STARTER_GREEN_ST03_SANDBOX: {
      zh: '綠・ST03 我愛羅 20 LIFE 領袖實驗牌組',
      ja: '緑・ST03 我愛羅 (LIFE 20)',
      en: 'Green ST03 Gaara Starter (20 LIFE)',
    },
  };

  const RULES_HTML = {
    zh: `
      <div class="rules-doc-header">
        <h2>NARUTO CARD GAME 官方中文快速指南・完整規則說明書</h2>
        <span class="rules-doc-sub">依據萬代 NARUTO 教學牌組中文快速指南（01～07 條）整理・支援繁中／日文／英文切換</span>
      </div>
      <div class="rules-doc-grid">
        <div class="rules-card">
          <div class="rules-card-head"><h3>回合流程</h3><span class="rules-card-num">01</span></div>
          <div class="rules-flow-strip">
            <span>直立</span><span class="rules-flow-arrow">→</span>
            <span>抽牌</span><span class="rules-flow-arrow">→</span>
            <span>主要階段</span><span class="rules-flow-arrow">→</span>
            <span>回合結束</span>
          </div>
          <ul>
            <li><strong>直立（重置）</strong>：將橫置的領袖、角色與登場卡轉回直立。</li>
            <li><strong>抽牌</strong>：通常抽 <strong>2 張</strong>；先攻第 1 回合只抽 <strong>1 張</strong>。</li>
            <li><strong>主要</strong>：以任意順序執行主要階段的五種行動。</li>
            <li><strong>結束</strong>：宣告回合結束，接著輪到對手。</li>
          </ul>
          <div class="rules-note-box">重點提醒：<strong>回合開始不會將查克拉翻回正面。</strong></div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>開局與勝利</h3><span class="rules-card-num">02</span></div>
          <div class="rules-kpi-row">
            <div class="rules-kpi"><div class="rules-kpi-val">5</div><div class="rules-kpi-lbl">起始手牌</div></div>
            <div class="rules-kpi"><div class="rules-kpi-val">15</div><div class="rules-kpi-lbl">領袖 LIFE</div></div>
            <div class="rules-kpi"><div class="rules-kpi-val">5</div><div class="rules-kpi-lbl">查克拉</div></div>
          </div>
          <ul>
            <li><strong>起手準備</strong>：抽 5 張手牌（可調度 1 次：將原本 5 張放回牌組最下方 → 抽新 5 張 → 重新洗牌）；生命值依領袖卡 LIFE 設定（教學牌組為 15，預組領袖為 20）。</li>
            <li><strong>桌面就位</strong>：領袖、登場卡（召喚卡）及 5 張查克拉卡，皆正面朝上置於對應位置。</li>
            <li><strong>勝利條件</strong>：<strong>對手的生命值降至 0</strong>，或<strong>對手的牌庫剩 0 張時</strong>，即獲勝。</li>
            <li><strong>首回合限制</strong>：雙方在各自的第 1 回合都不能攻擊。</li>
          </ul>
          <div class="rules-note-box">先攻首回合抽 1 張；其餘常規回合（含後攻首回合）皆抽 2 張。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>主要階段（五種行動・任意順序）</h3><span class="rules-card-num">03</span></div>
          <ul>
            <li><strong>1. 打出角色</strong>：通常先將登場卡（召喚卡）橫置，再將角色放入角色區（角色區不限張數）。</li>
            <li><strong>2. 使用卡牌效果</strong>：依效果標示的時機、條件與費用處理。</li>
            <li><strong>3. 設置支援</strong>：將附支援效果的角色卡<strong>背面朝上</strong>放入覆蓋區；不需付費，場上最多 5 張。</li>
            <li><strong>4. 發動支援</strong>：支付卡面指定的查克拉與其他費用（自己回合可由手牌或覆蓋區發動）。</li>
            <li><strong>5. 進行攻擊</strong>：以直立中的角色或領袖攻擊；詳見「04 攻擊流程」。</li>
          </ul>
          <div class="rules-note-box">EX 角色不能以一般方式打出，須依卡面【登場條件】與說明處理。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>攻擊流程（先宣告，再處理介入）</h3><span class="rules-card-num">04</span></div>
          <div class="rules-flow-strip">
            <span>宣告攻擊</span><span class="rules-flow-arrow">→</span>
            <span>選擇目標</span><span class="rules-flow-arrow">→</span>
            <span>支援介入</span><span class="rules-flow-arrow">→</span>
            <span>傷害檢查</span><span class="rules-flow-arrow">→</span>
            <span>攻擊結束</span>
          </div>
          <ul>
            <li><strong>宣告攻擊</strong>：選擇自己的攻擊角色或領袖並將其橫置。</li>
            <li><strong>選擇目標</strong>：選擇<strong>對手的領袖</strong>，或對手場上<strong>已橫置的角色</strong>。</li>
            <li><strong>登場限制</strong>：角色在登場當回合不能攻擊；擁有「<strong>疾走（Rush）</strong>」可例外。</li>
          </ul>
          <div class="rules-note-box">即使擁有「疾走」，雙方各自的第 1 回合仍不能攻擊。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>傷害檢查（POW 攻擊力・DMG 傷害值）</h3><span class="rules-card-num">05</span></div>
          <div class="rules-flow-strip" style="justify-content:center;">
            <span>角色戰鬥範例：HP 8 − POW 9 = −1 → KO</span>
          </div>
          <ul>
            <li><strong>攻擊領袖</strong>：以攻擊者的 <strong>DMG</strong>，扣除對手的生命值（LIFE）。</li>
            <li><strong>攻擊角色</strong>：從受攻擊角色的 <strong>HP</strong>，扣除攻擊者的 <strong>POW</strong>；HP 降至 0 或以下即 KO（擊倒），放入棄牌區。</li>
            <li><strong>傷害累積</strong>：同一回合內受到的傷害會累積計算。</li>
            <li><strong>HP 恢復</strong>：當該玩家的回合結束並完成後，場上存活角色 HP 恢復原值。</li>
          </ul>
          <div class="rules-note-box">攻擊方不會在角色對決中受到反擊傷害。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>支援介入（輪流確認・最後發動先結算）</h3><span class="rules-card-num">06</span></div>
          <div class="rules-flow-strip">
            <span>首先介入的效果</span><span class="rules-flow-arrow">→</span>
            <span>對手介入</span><span class="rules-flow-arrow">⇄</span>
            <span>自己介入</span><span class="rules-flow-arrow">→</span>
            <span>由最後發動逐一倒序結算</span>
          </div>
          <ul>
            <li><strong>先確認時機</strong>：依卡面指定時機發動（我方主要階段、對手攻擊時、支援發動時、快速）；需支付查克拉與對應費用。</li>
            <li><strong>輪流介入</strong>：雙方交替確認是否追加支援；雙方連續不介入後開始結算。</li>
            <li><strong>倒序逐一結算（LIFO）</strong>：由<strong>最後發動的效果開始，一個一個依序往前處理</strong>。</li>
          </ul>
          <div class="rules-note-box"><strong>核心鐵則：自己的回合可從手牌或蓋牌發動支援；對手回合只能用已設置的蓋牌，且只能在對方攻擊或對方發動支援等介入時機使用！</strong></div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>查克拉與效果（支付與回復分開記）</h3><span class="rules-card-num">07</span></div>
          <ul>
            <li><strong>支付查克拉</strong>：依指定張數，由正面翻至背面。</li>
            <li><strong>領袖回復</strong>：從自己的<strong>第 2 回合起</strong>，可將直立的領袖橫置，把自己的所有查克拉翻回正面。</li>
            <li><strong>效果時機</strong>：「啟動：主要階段」限自己的主要階段；「快速（Quick）」可在自己主要階段及各種介入時機使用，仍須遵守卡面條件。</li>
            <li><strong>支援用完後</strong>：若效果沒有寫「使此卡登場」，通常於該環結算後放入棄牌區。</li>
          </ul>
          <div class="rules-note-box">已設置在覆蓋區的支援卡，不會因為回合結束而被丟棄，會持續保留至發動為止。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>模擬器雙桌墊配置與操作提示</h3><span class="rules-card-num">08</span></div>
          <ul>
            <li><strong>桌墊三排順序</strong>：第 1 排「角色區（不限張數）」→ 第 2 排「覆蓋區 ×5、領袖、牌組」→ 第 3 排「查克拉 ×5、登場卡 ×1、廢棄區」。</li>
            <li><strong>介入操作提示</strong>：進入介入環節時，僅會以靜態邊框提示自己可介入的手牌／蓋牌（無閃爍震動，且對手完全看不到）。</li>
            <li><strong>滑鼠預覽與隱私</strong>：滑鼠移至任意可見卡牌（含自己覆蓋的蓋牌），右側即顯示完整大圖；對手無法偷看你的手牌與蓋牌。</li>
          </ul>
        </div>
      </div>
    `,
    ja: `
      <div class="rules-doc-header">
        <h2>NARUTO CARD GAME 公式クイックガイド・完全ルール説明書</h2>
        <span class="rules-doc-sub">公式ティーチングデッキ クイックガイド（01〜07）準拠・繁中／日本語／English 切替対応</span>
      </div>
      <div class="rules-doc-grid">
        <div class="rules-card">
          <div class="rules-card-head"><h3>ターン進行</h3><span class="rules-card-num">01</span></div>
          <div class="rules-flow-strip">
            <span>アクティブ（リフレッシュ）</span><span class="rules-flow-arrow">→</span>
            <span>ドロー</span><span class="rules-flow-arrow">→</span>
            <span>メイン</span><span class="rules-flow-arrow">→</span>
            <span>エンド</span>
          </div>
          <ul>
            <li><strong>アクティブ</strong>：レスト状態のリーダー・キャラ・登場カードをアクティブに戻す。</li>
            <li><strong>ドロー</strong>：通常 <strong>2枚</strong>ドロー（先攻1ターン目のみ <strong>1枚</strong>）。</li>
            <li><strong>メイン</strong>：任意の順番でメインフェイズの行動を実行。</li>
            <li><strong>エンド</strong>：ターン終了を宣言し、相手のターンへ移る。</li>
          </ul>
          <div class="rules-note-box">注意：<strong>ターン開始時にチャクラは自動で裏から表に戻りません。</strong></div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>ゲーム準備と勝利条件</h3><span class="rules-card-num">02</span></div>
          <div class="rules-kpi-row">
            <div class="rules-kpi"><div class="rules-kpi-val">5</div><div class="rules-kpi-lbl">初期手札</div></div>
            <div class="rules-kpi"><div class="rules-kpi-val">15</div><div class="rules-kpi-lbl">リーダーLIFE</div></div>
            <div class="rules-kpi"><div class="rules-kpi-val">5</div><div class="rules-kpi-lbl">チャクラ</div></div>
          </div>
          <ul>
            <li><strong>初期準備</strong>：手札5枚を引く（1度だけマリガン可：5枚をデッキ下に置く → 新たに5枚引く → シャッフル）。LIFEはリーダー指定値（デモ15／スターター20）。</li>
            <li><strong>初期配置</strong>：リーダー・登場カード・チャクラ5枚を表向きで所定位置に置く。</li>
            <li><strong>勝利条件</strong>：<strong>相手のLIFEを0にする</strong>、または<strong>相手のデッキが0枚になった時点</strong>で勝利。</li>
            <li><strong>1ターン目攻撃不可</strong>：先攻・後攻とも各自の1ターン目はアタック不可。</li>
          </ul>
          <div class="rules-note-box">先攻1ターン目は1枚ドロー、それ以外の通常ターンはすべて2枚ドロー。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>メインフェイズ（5つの行動・順不同）</h3><span class="rules-card-num">03</span></div>
          <ul>
            <li><strong>1. キャラを登場</strong>：登場カードをレストにし、手札からキャラをキャラエリアへ出す（枚数無制限）。</li>
            <li><strong>2. カード効果の使用</strong>：記載されたタイミング・条件・コストに従って処理。</li>
            <li><strong>3. サポートをセット</strong>：サポート持ちキャラを<strong>裏向き</strong>でセットエリアに置く（コスト不要・最大5枚）。</li>
            <li><strong>4. サポートを発動</strong>：指定されたチャクラ等のコストを支払う（自分ターンは手札／セットから発動可）。</li>
            <li><strong>5. アタックを行う</strong>：アクティブのキャラまたはリーダーで攻撃（「04 アタック手順」参照）。</li>
          </ul>
          <div class="rules-note-box">EXキャラは通常登場できず、カード記載の【登場条件】に従って登場させます。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>アタック手順（宣言 → 介入 → ダメージ）</h3><span class="rules-card-num">04</span></div>
          <div class="rules-flow-strip">
            <span>アタック宣言</span><span class="rules-flow-arrow">→</span>
            <span>対象選択</span><span class="rules-flow-arrow">→</span>
            <span>サポート介入</span><span class="rules-flow-arrow">→</span>
            <span>ダメージ判定</span><span class="rules-flow-arrow">→</span>
            <span>アタック終了</span>
          </div>
          <ul>
            <li><strong>アタック宣言</strong>：自分のキャラまたはリーダーを選びレストにする。</li>
            <li><strong>対象選択</strong>：<strong>相手リーダー</strong>、または<strong>レスト状態の相手キャラ</strong>を選択。</li>
            <li><strong>召喚酔い</strong>：登場したターンはアタック不可。ただし「<strong>速攻（Rush）</strong>」は例外。</li>
          </ul>
          <div class="rules-note-box">「速攻」を持っていても、先攻・後攻それぞれの1ターン目はアタック不可。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>ダメージ判定（POW＝攻撃力・DMG＝ダメージ）</h3><span class="rules-card-num">05</span></div>
          <div class="rules-flow-strip" style="justify-content:center;">
            <span>キャラ戦闘例：HP 8 − POW 9 = −1 → KO</span>
          </div>
          <ul>
            <li><strong>リーダー攻撃</strong>：攻撃側の <strong>DMG</strong> 分だけ相手のLIFEを減らす。</li>
            <li><strong>キャラ攻撃</strong>：防御キャラの <strong>HP</strong> から攻撃側の <strong>POW</strong> を引き、0以下でKO（トラッシュ送り）。</li>
            <li><strong>ダメージ蓄積</strong>：同一ターン中のダメージは蓄積されます。</li>
            <li><strong>HP回復</strong>：ターン終了処理の完了時に、生存キャラのHPは元に戻ります。</li>
          </ul>
          <div class="rules-note-box">攻撃側キャラはバトルで反撃ダメージを受けません。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>サポート介入（交互確認・後入れ先出し）</h3><span class="rules-card-num">06</span></div>
          <div class="rules-flow-strip">
            <span>最初の発動</span><span class="rules-flow-arrow">→</span>
            <span>相手介入</span><span class="rules-flow-arrow">⇄</span>
            <span>自分介入</span><span class="rules-flow-arrow">→</span>
            <span>最後の発動から1つずつ逆順解決</span>
          </div>
          <ul>
            <li><strong>タイミング確認</strong>：指定タイミング（自分のメイン中／相手のアタック中／サポート発動時／クイック）とコストを満たして発動。</li>
            <li><strong>交互介入</strong>：双方が交互に追加介入を確認し、連続してパスしたら解決開始。</li>
            <li><strong>逆順個別解決（LIFO）</strong>：<strong>最後に発動したサポートから1つずつ順番に処理</strong>します。</li>
          </ul>
          <div class="rules-note-box"><strong>重要ルール：自分ターンは手札からも発動可能。相手ターンはセット済みのカードのみ発動でき、相手のアタック時やサポート連鎖時など正当な介入タイミングでのみ開けます。</strong></div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>チャクラと効果（支払い・回復を分けて管理）</h3><span class="rules-card-num">07</span></div>
          <ul>
            <li><strong>チャクラ支払い</strong>：指定枚数だけ表向きから裏向きにする。</li>
            <li><strong>リーダー回復</strong>：自分の<strong>第2ターン以降</strong>、リーダーをレストにして全チャクラを表向きに戻せる。</li>
            <li><strong>効果タイミング</strong>：「起動メイン」は自分のメイン限定；「クイック」は自分メインや各種介入タイミングで発動可能。</li>
            <li><strong>使用後のサポート</strong>：「このカードを登場させる」記述がなければ、解決後トラッシュへ置く。</li>
          </ul>
          <div class="rules-note-box">セットエリアに置いたサポートはターン終了時に捨てられず、場に残り続けます。</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>シミュレーター操作と画面配置</h3><span class="rules-card-num">08</span></div>
          <ul>
            <li><strong>3段プレイマット</strong>：1段目「キャラエリア（無制限）」→ 2段目「セット×5・リーダー・デッキ」→ 3段目「チャクラ×5・登場カード・トラッシュ」。</li>
            <li><strong>介入操作ガイド</strong>：介入タイミング時は発動可能な自分のカードのみ静かな枠で表示されます（相手には一切見えません）。</li>
            <li><strong>ホバー拡大・秘匿情報</strong>：カードにカーソルを合わせると右側に拡大表示。相手の手札・セットカードは完全秘匿されます。</li>
          </ul>
        </div>
      </div>
    `,
    en: `
      <div class="rules-doc-header">
        <h2>NARUTO CARD GAME — Official Quick Guide & Complete Rulebook</h2>
        <span class="rules-doc-sub">Structured from the Official Teaching Deck Quick Guide (Sections 01–07) · ZH / JA / EN</span>
      </div>
      <div class="rules-doc-grid">
        <div class="rules-card">
          <div class="rules-card-head"><h3>Turn Flow</h3><span class="rules-card-num">01</span></div>
          <div class="rules-flow-strip">
            <span>Refresh</span><span class="rules-flow-arrow">→</span>
            <span>Draw</span><span class="rules-flow-arrow">→</span>
            <span>Main Phase</span><span class="rules-flow-arrow">→</span>
            <span>End Phase</span>
          </div>
          <ul>
            <li><strong>Refresh</strong>: Turn rested Leader, Characters, and Summon Card back to Active.</li>
            <li><strong>Draw</strong>: Normally draw <strong>2 cards</strong> (First player draws only <strong>1</strong> on Turn 1).</li>
            <li><strong>Main</strong>: Perform Main Phase actions in any order.</li>
            <li><strong>End</strong>: Declare end of turn and pass to your opponent.</li>
          </ul>
          <div class="rules-note-box">Important: <strong>CHAKRA cards do NOT flip face-up automatically at the start of your turn.</strong></div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>Setup & Victory</h3><span class="rules-card-num">02</span></div>
          <div class="rules-kpi-row">
            <div class="rules-kpi"><div class="rules-kpi-val">5</div><div class="rules-kpi-lbl">Starting Hand</div></div>
            <div class="rules-kpi"><div class="rules-kpi-val">15</div><div class="rules-kpi-lbl">Leader LIFE</div></div>
            <div class="rules-kpi"><div class="rules-kpi-val">5</div><div class="rules-kpi-lbl">CHAKRA</div></div>
          </div>
          <ul>
            <li><strong>Opening Hand</strong>: Draw 5 cards (1 Mulligan allowed: place all 5 on deck bottom → draw 5 new → shuffle). Starting LIFE matches your Leader (15 Demo / 20 Starter).</li>
            <li><strong>Board Setup</strong>: Place Leader, Summon Card, and 5 CHAKRA cards face-up in their zones.</li>
            <li><strong>Victory</strong>: Win immediately if your opponent's <strong>LIFE hits 0</strong> OR their <strong>Deck hits 0 cards</strong>.</li>
            <li><strong>Turn 1 Restriction</strong>: Neither player may attack on their own first turn.</li>
          </ul>
          <div class="rules-note-box">First player draws 1 on Turn 1; all other turns (including Player 2's Turn 1) draw 2 cards.</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>Main Phase (5 Actions, Any Order)</h3><span class="rules-card-num">03</span></div>
          <ul>
            <li><strong>1. Summon Character</strong>: Rest your Summon Card to play 1 non-EX Character into your Character Area (unlimited slots).</li>
            <li><strong>2. Use Card Effects</strong>: Follow each card's stated timing, condition, and cost.</li>
            <li><strong>3. Set Support</strong>: Place a Character with Support <strong>face-down</strong> in your Set Area (free, up to 5 cards).</li>
            <li><strong>4. Activate Support</strong>: Pay the printed CHAKRA and any additional cost (from Hand or Set Area on your turn).</li>
            <li><strong>5. Attack</strong>: Attack with an active Character or Leader (see Section 04).</li>
          </ul>
          <div class="rules-note-box">EX Characters cannot be summoned normally — follow their [Summon Requirements].</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>Attack Flow (Declare First, Then Intervene)</h3><span class="rules-card-num">04</span></div>
          <div class="rules-flow-strip">
            <span>Declare Attack</span><span class="rules-flow-arrow">→</span>
            <span>Choose Target</span><span class="rules-flow-arrow">→</span>
            <span>Support Cut-In</span><span class="rules-flow-arrow">→</span>
            <span>Damage Check</span><span class="rules-flow-arrow">→</span>
            <span>End Attack</span>
          </div>
          <ul>
            <li><strong>Declare Attack</strong>: Rest your attacking Character or Leader.</li>
            <li><strong>Choose Target</strong>: Target the opponent's <strong>Leader</strong> or an opponent's <strong>Rested Character</strong>.</li>
            <li><strong>Summon Sickness</strong>: Characters cannot attack on the turn summoned unless they have <strong>[Rush]</strong>.</li>
          </ul>
          <div class="rules-note-box">Even with [Rush], neither player can attack on their own first turn.</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>Damage Check (POW vs HP · DMG vs LIFE)</h3><span class="rules-card-num">05</span></div>
          <div class="rules-flow-strip" style="justify-content:center;">
            <span>Combat Example: HP 8 − POW 9 = −1 → K.O.</span>
          </div>
          <ul>
            <li><strong>Attacking Leader</strong>: Subtract attacker's <strong>DMG</strong> from opponent's LIFE.</li>
            <li><strong>Attacking Character</strong>: Subtract attacker's <strong>POW</strong> from defender's <strong>HP</strong>; 0 or below = K.O. (sent to Trash).</li>
            <li><strong>Damage Accumulation</strong>: Damage dealt to a Character accumulates within the same turn.</li>
            <li><strong>End-of-Turn Heal</strong>: Surviving Characters restore full HP when the turn ends.</li>
          </ul>
          <div class="rules-note-box">Attacking Characters do not take counter-damage during Character combat.</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>Support Intervention (Alternating & LIFO)</h3><span class="rules-card-num">06</span></div>
          <div class="rules-flow-strip">
            <span>Initial Support</span><span class="rules-flow-arrow">→</span>
            <span>Opponent Cut-In</span><span class="rules-flow-arrow">⇄</span>
            <span>Self Cut-In</span><span class="rules-flow-arrow">→</span>
            <span>Resolve Last-In First-Out One-by-One</span>
          </div>
          <ul>
            <li><strong>Check Timing</strong>: Activate only during valid windows (Your Main, Opponent's Attack, Support Activated, Quick) and pay costs.</li>
            <li><strong>Alternating Priority</strong>: Players take turns deciding whether to chain another Support; once both pass consecutively, resolution begins.</li>
            <li><strong>Step-by-Step LIFO Resolution</strong>: Effects resolve <strong>one-by-one starting from the last activated card backwards</strong>.</li>
          </ul>
          <div class="rules-note-box"><strong>Key Rule: On your own turn you may activate Supports from Hand or Set Area; on your opponent's turn you may ONLY activate face-down Set Supports during valid intervention windows (opponent's attack or chain).</strong></div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>CHAKRA & Effects</h3><span class="rules-card-num">07</span></div>
          <ul>
            <li><strong>Paying CHAKRA</strong>: Flip the required number of face-up CHAKRA cards face-down.</li>
            <li><strong>Leader Recovery</strong>: From your <strong>Turn 2 onward</strong>, rest your active Leader to flip all your CHAKRA face-up.</li>
            <li><strong>Effect Timings</strong>: [Activate: Main] is your Main Phase only; [Quick] works on your Main Phase and intervention windows while respecting card conditions.</li>
            <li><strong>After Resolution</strong>: Unless the effect says "Summon this card", resolved Supports are placed in the Trash.</li>
          </ul>
          <div class="rules-note-box">Set Supports stay face-down across turns and are not discarded at End Phase.</div>
        </div>

        <div class="rules-card">
          <div class="rules-card-head"><h3>Simulator Layout & Visual Indicators</h3><span class="rules-card-num">08</span></div>
          <ul>
            <li><strong>3-Row Playmat</strong>: Row 1 Character Area (unlimited) → Row 2 Set Area ×5, Leader, Deck → Row 3 CHAKRA ×5, Summon Card, Trash.</li>
            <li><strong>Intervention Highlight</strong>: During an intervention window, eligible cards in your own hand or set area show a calm static outline (no pulsing animation, completely hidden from your opponent).</li>
            <li><strong>Hover Preview & Privacy</strong>: Hover any visible card (including your own face-down sets) to inspect in the right pane; opponent hands and sets remain strictly hidden.</li>
          </ul>
        </div>
      </div>
    `,
  };

  let currentLang = (function () {
    try {
      const saved = localStorage.getItem(STORAGE_UI_LANG_KEY);
      if (saved && STRINGS[saved]) return saved;
    } catch {}
    return 'zh';
  })();

  NCG.getUiLang = function () {
    return currentLang;
  };

  NCG.setUiLang = function (lang) {
    currentLang = STRINGS[lang] ? lang : 'zh';
    try { localStorage.setItem(STORAGE_UI_LANG_KEY, currentLang); } catch {}
    return currentLang;
  };

  NCG.t = function t(key, vars = null) {
    const dict = STRINGS[currentLang] || STRINGS.zh;
    let str = dict[key] !== undefined ? dict[key] : STRINGS.zh[key] !== undefined ? STRINGS.zh[key] : key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
      });
    }
    return str;
  };

  NCG.getCardDisplayName = function (cardDef, langOverride = null) {
    if (!cardDef) return '';
    const l = langOverride || currentLang;
    if (l === 'ja') return cardDef.nameJa || cardDef.nameZh || cardDef.name;
    if (l === 'en') return cardDef.name || cardDef.nameZh;
    return cardDef.nameZh || cardDef.name;
  };

  NCG.getCardEffectDisplay = function (cardDef, langOverride = null) {
    if (!cardDef) return '';
    const l = langOverride || currentLang;
    if (l === 'en') return cardDef.effectText || cardDef.effectTextZh || '';
    if (l === 'ja') return CARD_EFFECTS_JA[cardDef.id] || cardDef.effectText || cardDef.effectTextZh || '';
    return cardDef.effectTextZh || cardDef.effectText || '';
  };

  NCG.getDeckDisplayName = function (deckObj, langOverride = null) {
    if (!deckObj) return '';
    const l = langOverride || currentLang;
    const entry = DECK_NAMES[deckObj.id];
    return entry ? entry[l] || entry.zh : deckObj.name;
  };

  NCG.getPhaseLabel = function (phase) {
    return NCG.t(`phase_${phase}`);
  };

  NCG.getRulesHtml = function (langOverride = null) {
    const l = langOverride || currentLang;
    return RULES_HTML[l] || RULES_HTML.zh;
  };

  NCG.getPlayerDisplayName = function (player, mode = 'VS_AI', langOverride = null) {
    if (!player) return '';
    const l = langOverride || currentLang;
    const leaderNm = player.leader && player.leader.def ? NCG.getCardDisplayName(player.leader.def, l) : '';
    const idx = player.idx;
    if (l === 'ja') {
      const role =
        mode === 'ONLINE_PVP'
          ? idx === 0
            ? 'ホストP1'
            : 'ゲストP2'
          : idx === 0
          ? 'プレイヤー1'
          : player.isAi
          ? 'AI'
          : 'プレイヤー2';
      return leaderNm ? `${role}（${leaderNm}）` : role;
    }
    if (l === 'en') {
      const role =
        mode === 'ONLINE_PVP'
          ? idx === 0
            ? 'Host P1'
            : 'Guest P2'
          : idx === 0
          ? 'Player 1'
          : player.isAi
          ? 'AI'
          : 'Player 2';
      return leaderNm ? `${role} (${leaderNm})` : role;
    }
    const role =
      mode === 'ONLINE_PVP'
        ? idx === 0
          ? '房主 P1'
          : '挑戰者 P2'
        : idx === 0
        ? '玩家 1'
        : player.isAi
        ? '忍界 AI'
        : '玩家 2';
    return leaderNm ? `${role}（${leaderNm}）` : role;
  };

  // Live Battle Log Translator (ZH -> JA / EN) so all past & synced match logs switch languages immediately!
  const NAME_MAP = [
    ['漩渦鳴人【EX】', 'うずまきナルト(EX)', 'Naruto Uzumaki (EX)'],
    ['漩渦鳴人【ST01】', 'うずまきナルト(ST01)', 'Naruto Uzumaki (ST01)'],
    ['漩渦鳴人', 'うずまきナルト', 'Naruto Uzumaki'],
    ['宇智波佐助【EX】', 'うちはサスケ(EX)', 'Sasuke Uchiha (EX)'],
    ['宇智波佐助【ST02】', 'うちはサスケ(ST02)', 'Sasuke Uchiha (ST02)'],
    ['宇智波佐助', 'うちはサスケ', 'Sasuke Uchiha'],
    ['我愛羅【ST03】', '我愛羅(ST03)', 'Gaara (ST03)'],
    ['秋道丁次', '秋道チョウジ', 'Choji Akimichi'],
    ['蛤蟆文太【EX】', 'ガマブン太(EX)', 'Gamabunta (EX)'],
    ['自來也', '自来也', 'Jiraiya'],
    ['波風湊', '波風ミナト', 'Minato Namikaze'],
    ['奈良鹿丸', '奈良シカマル', 'Shikamaru Nara'],
    ['旗木卡卡西', 'はたけカカシ', 'Kakashi Hatake'],
    ['日向雛田', '日向ヒナタ', 'Hinata Hyuga'],
    ['山中井野', '山中いの', 'Ino Yamanaka'],
    ['宇智波鼬', 'うちはイタチ', 'Itachi Uchiha'],
    ['宇智波止水', 'うちはシスイ', 'Shisui Uchiha'],
    ['大蛇丸', '大蛇丸', 'Orochimaru'],
    ['香燐', '香燐', 'Karin'],
    ['重吾', '重吾', 'Jugo'],
    ['春野櫻', '春野サクラ', 'Sakura Haruno'],
    ['鬼燈水月', '鬼灯水月', 'Suigetsu Hozuki'],
    ['萬蛇【EX】', 'マンダ(EX)', 'Manda (EX)'],
    ['倍化之術', '倍化の術', 'Expansion Jutsu'],
    ['螺旋丸', '螺旋丸', 'Rasengan'],
    ['火遁・蝦蟇油炎彈', '火遁・蝦蟇油炎弾', 'Fire Style: Toad Flame Bombs'],
    ['影真似之術', '影真似の術', 'Shadow Possession Jutsu'],
    ['雷切', '雷切', 'Lightning Blade'],
    ['八卦空掌', '八卦空掌', '8-Trigram Air Palm'],
    ['千鳥', '千鳥', 'Chidori'],
    ['別天神', '別天神', 'Koto Amatsukami'],
    ['潛影蛇手', '潜影蛇手', 'Striking Shadow Snake'],
    ['快咬我吧！', '早く噛め！', 'Hurry up and bite me!'],
    ['水化之術', '水化の術', 'Water Transformation Jutsu'],
    ['豬鹿蝶陣型', '猪鹿蝶フォーメーション', 'Ino-Shika-Cho Formation'],
    ['非宇智波一族', 'うちは一族以外', 'not Uchiha Clan'],
    ['宇智波一族', 'うちは一族', 'Uchiha Clan'],
    ['忍界 AI', 'AI', 'AI'],
    ['房主 P1', 'ホストP1', 'Host P1'],
    ['挑戰者 P2', 'ゲストP2', 'Guest P2'],
    ['玩家 1', 'プレイヤー1', 'Player 1'],
    ['玩家 2', 'プレイヤー2', 'Player 2'],
    ['JF 2027 最新版', 'JF 2027 最新版', 'JF 2027'],
    ['Gen Con 2026 經典版', 'Gen Con 2026 初期版', 'Gen Con 2026'],
    ['戰鬥擊倒', 'バトルKO', 'Battle K.O.'],
    ['雷切代價', '雷切コスト', 'Lightning Blade cost'],
    ['別天神代價', '別天神コスト', 'Koto Amatsukami cost'],
    ['香燐回復', '香燐回復', 'Karin Heal'],
    ['佐助【EX】登場擊倒', 'サスケ(EX)登場時KO', 'Sasuke EX On-Summon K.O.'],
  ];

  function mapEntities(str, lang) {
    const col = lang === 'ja' ? 1 : 2;
    let out = str;
    for (let i = 0; i < NAME_MAP.length; i++) {
      if (out.includes(NAME_MAP[i][0])) {
        out = out.split(NAME_MAP[i][0]).join(NAME_MAP[i][col]);
      }
    }
    if (lang === 'en') {
      out = out.replace(/（/g, ' (').replace(/）/g, ')');
    }
    return out;
  }

  NCG.translateLogText = function (rawText, langOverride = null) {
    const l = langOverride || currentLang;
    const clean = String(rawText || '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
      .replace(/^\s+/, '')
      .replace(/\s{2,}/g, ' ');
    if (l === 'zh') return clean;

    const rules = [
      // Match start & setup
      [/^對戰開始！【(.+?)】(.+?) 獲得先攻！$/, { ja: '対戦開始！【$1】$2 が先攻！', en: 'Match Start! [$1] $2 goes first!' }],
      [/^雙方各抽取 (\d+) 張起始手牌，5 張查克拉正面就緒。$/, { ja: '両プレイヤーは初期手札 $1 枚を引き、チャクラ5枚を表向きで準備。', en: 'Both players draw $1 starting cards with 5 active CHAKRA.' }],
      // Mulligan
      [/^(.+?) 執行調度手牌（Mulligan）：將原本 5 張放回牌組最下方，重抽 5 張新牌後重新洗牌。$/, { ja: '$1 がマリガンを実行：5枚をデッキの下に戻し、5枚引き直してシャッフル。', en: '$1 mulliganed: placed 5 cards on bottom, drew 5 new cards, and shuffled.' }],
      [/^(.+?) 保留起始手牌。$/, { ja: '$1 は初期手札をキープしました。', en: '$1 kept starting hand.' }],
      // Turn & Draw & Hints
      [/^(?:—|===) 第 (\d+) 回合：(.+?) (?:—|===)$/, { ja: '— $1 ターン目：$2 —', en: '— Turn $1: $2 —' }],
      [/^規則提示：雙方第 1 回合無法宣告攻擊，可部署角色與蓋放支援卡！$/, { ja: 'ルール：1ターン目は攻撃不可。キャラ登場やサポートセットを行えます。', en: 'Rule: No attacks on Turn 1. Summon Characters or Set Supports.' }],
      [/^(.+?) 抽了 (\d+) 張牌（手牌 (\d+) \/ 牌組 (\d+)）。$/, { ja: '$1 が $2 枚ドロー（手札 $3 ／ デッキ $4）。', en: '$1 drew $2 card(s) (Hand $3 / Deck $4).' }],
      [/^回合結束：所有存活角色傷害回復，回合增益效果清除。$/, { ja: 'ターン終了：生存キャラのダメージを回復し、ターン効果を終了。', en: 'End of turn: surviving Characters heal damage and turn buffs expire.' }],
      // Last Chance & Recovery
      [/^進入【最終反擊窗口 \(Last Chance\)】：(.+?) 可發動【速攻 \(Quick\)】支援！$/, { ja: 'ラストチャンス：$1 は【クイック】サポートを発動可能。', en: 'Last Chance: $1 may activate a [Quick] Support.' }],
      [/^(.+?) 橫置領袖《(.+?)》發動【查克拉恢復】：5 張查克拉全數翻回正面！$/, { ja: '$1 がリーダー《$2》をレストにしてチャクラ5枚すべてを回復！', en: '$1 rested Leader [$2] for Recovery: all 5 CHAKRA flipped face-up!' }],
      // Deck / Hand ops
      [/^(.+?) 將 1 張手牌放回牌組最上方。$/, { ja: '$1 は手札1枚をデッキの一番上に戻した。', en: '$1 placed 1 card from hand on top of deck.' }],
      [/^(.+?) 捨棄了《(.+?)》。$/, { ja: '$1 は《$2》をトラッシュに置いた。', en: '$1 trashed [$2].' }],
      [/^(.+?) 將《(.+?)》除外（Exile，共 (\d+) 張）。$/, { ja: '$1 は《$2》を除外した（除外計 $3 枚）。', en: '$1 exiled [$2] (Total exiled: $3).' }],
      [/^(.+?) 將《(.+?)》放回牌組最下方。$/, { ja: '$1 は《$2》をデッキの下に置いた。', en: '$1 placed [$2] on bottom of deck.' }],
      [/^(.+?) 將《(.+?)》保留於牌組最上方。$/, { ja: '$1 は《$2》をデッキの上に残した。', en: '$1 kept [$2] on top of deck.' }],
      // Summon & Set
      [/^(.+?) 橫置「登場卡」，召喚了《(.+?)》（DMG (\d+) \/ POW (\d+) \/ HP (\d+)）！$/, { ja: '$1 は登場カードをレストにし、《$2》（DMG $3 / POW $4 / HP $5）を登場！', en: '$1 rested Summon Card to summon [$2] (DMG $3 / POW $4 / HP $5).' }],
      [/^(.+?) 獻祭 (.+?)，EX 召喚了《(.+?)》（DMG (\d+) \/ POW (\d+) \/ HP (\d+)）！$/, { ja: '$1 は $2 をコストに《$3》（DMG $4 / POW $5 / HP $6）をEX登場！', en: '$1 trashed $2 to EX Summon [$3] (DMG $4 / POW $5 / HP $6)!' }],
      [/^(.+?) 在支援區蓋放了 1 張面朝下的支援卡（共 (\d+)\/5 格）。$/, { ja: '$1 はサポートエリアにカードを1枚セット（計 $2/5）。', en: '$1 set 1 Support card face-down ($2/5).' }],
      // Support Chain
      [/^【支援介入 Chain (\d+)】(.+?) (從手牌|翻開蓋牌)支付 (\d+) 查克拉發動《(.+?)》【(.+?)】！$/, { ja: '【チェーン$1】$2 がチャクラ$4を支払い《$5》【$6】を発動！', en: '[Chain $1] $2 paid $4 CHAKRA to activate [$5] ($6)!' }],
      [/^雙方結束連鎖宣言，開始【後進先出 \(LIFO\)】逆向結算（共 (\d+) 環）！$/, { ja: 'チェーン解決開始（逆順・計 $1 個）！', en: 'Resolving chain backwards (LIFO, $1 link(s)).' }],
      [/^【Chain (\d+)】《(.+?)》已被無效化，送至棄牌區！$/, { ja: '【チェーン$1】《$2》は無効化されトラッシュへ。', en: '[Chain $1] [$2] was negated and trashed.' }],
      // Battle & Damage & KO & Victory
      [/^(.+?) 的《(.+?)》向 對手領袖《(.+?)》 發動攻擊！$/, { ja: '$1 の《$2》が相手リーダー《$3》にアタック！', en: '$1\'s [$2] attacked Opponent Leader [$3]!' }],
      [/^(.+?) 的《(.+?)》向 對手橫置角色《(.+?)》 發動攻擊！$/, { ja: '$1 の《$2》がレスト中の《$3》にアタック！', en: '$1\'s [$2] attacked rested [$3]!' }],
      [/^進入【攻擊介入環節】：由 (.+?) 優先選擇是否介入支援或停止介入！$/, { ja: 'アタック介入確認：$1 から対応を選択します。', en: 'Attack Intervention: $1 has priority to respond or pass.' }],
      [/^攻擊已被忍術中斷，未造成戰鬥傷害。$/, { ja: 'アタックは中止され、ダメージは発生しませんでした。', en: 'Attack was cancelled — no battle damage dealt.' }],
      [/^攻擊者已離開戰場，攻擊落空！$/, { ja: '攻撃キャラが場を離れたためアタック終了。', en: 'Attacker left the field — attack fizzled.' }],
      [/^攻擊目標已離開戰場，攻擊落空！$/, { ja: '攻撃対象が場を離れたためアタック終了。', en: 'Target left the field — attack fizzled.' }],
      [/^《(.+?)》直接命中對手領袖，造成 (\d+) 點傷害！（(.+?) 剩餘 LIFE：(\d+)）$/, { ja: '《$1》がリーダーに $2 ダメージ！（$3 残りLIFE：$4）', en: '[$1] dealt $2 DMG to Leader! ($3 LIFE: $4)' }],
      [/^《(.+?)》\(POW (\d+)\) 攻擊《(.+?)》，累積傷害 (\d+)\/(\d+)！$/, { ja: '《$1》(POW $2) が《$3》に攻撃、累計ダメージ $4/$5！', en: '[$1] (POW $2) hit [$3] — damage $4/$5!' }],
      [/^(.+?) 的《(.+?)》被擊倒送至棄牌區（(.+?)）！$/, { ja: '$1 の《$2》がKOされトラッシュへ（$3）。', en: '$1\'s [$2] was K.O.\'d ($3).' }],
      [/^勝負已分！(.+?) 獲得勝利！（(.+?)）$/, { ja: '決着！$1 の勝利！（$2）', en: 'Game Over! $1 wins! ($2)' }],
      // Leader & Card Effects
      [/^(.+?) 發動《漩渦鳴人》領袖技：消耗 1 查克拉，使「(.+?)」本回合 POW \+3（現為 (\d+)）！$/, { ja: '$1 のリーダー効果：チャクラ1消費で《$2》のPOW+3（現在 $3）！', en: '$1\'s Leader Skill: spent 1 CHAKRA, [$2] gets +3 POW (now $3)!' }],
      [/^(.+?) 發動《宇智波佐助》領袖技：抽 1 張牌，需將 1 張手牌放回牌組頂！$/, { ja: '$1 のリーダー効果：1枚ドローし手札1枚をデッキトップへ。', en: '$1\'s Leader Skill: drew 1 card, place 1 from hand on top of deck.' }],
      [/^(.+?) 發動《宇智波佐助【ST02】》領袖技：消耗 1 查克拉抽 1 張牌，需將 1 張手牌除外（Exile）！$/, { ja: '$1 のリーダー効果：チャクラ1消費で1枚引き、手札1枚を除外。', en: '$1\'s Leader Skill: spent 1 CHAKRA, drew 1, exile 1 card from hand.' }],
      [/^(.+?) 發動《我愛羅【ST03】》領袖技：消耗 1 查克拉，場上角色 ≤ 1，重置「登場卡」為活躍狀態！$/, { ja: '$1 のリーダー効果：チャクラ1消費で登場カードをアクティブに！', en: '$1\'s Leader Skill: spent 1 CHAKRA to set Summon Card Active!' }],
      [/^《(.+?)》支援【(.+?)】結算：(.+)$/, { ja: '《$1》【$2】解決：$3', en: '[$1] ($2) resolved: $3' }],
      [/^《宇智波鼬》【登場時】公開牌組最上方：《(.+?)》（(.+?)）$/, { ja: '《うちはイタチ》登場時・デッキトップ公開：《$1》（$2）', en: '[Itachi] On Summon revealed top card: [$1] ($2)' }],
      [/^《宇智波鼬》發動月讀！對手領袖《(.+?)》下回合無法攻擊！$/, { ja: '《うちはイタチ》月読！相手リーダー《$1》は次のターン攻撃不可！', en: '[Itachi] Tsukuyomi! Opponent Leader [$1] cannot attack next turn!' }],
      [/^《宇智波鼬》發動月讀！對手《(.+?)》下回合無法攻擊！$/, { ja: '《うちはイタチ》月読！相手《$1》は次のターン攻撃不可！', en: '[Itachi] Tsukuyomi! Opponent [$1] cannot attack next turn!' }],
      [/^《宇智波佐助【EX】》【登場時】封鎖對手領袖《(.+?)》，下回合無法攻擊！$/, { ja: '《うちはサスケ(EX)》登場時：相手リーダー《$1》は次のターン攻撃不可！', en: '[Sasuke EX] On Summon: Opponent Leader [$1] cannot attack next turn!' }],
      [/^《宇智波佐助【EX】》【登場時】封鎖對手《(.+?)》，下回合無法攻擊！$/, { ja: '《うちはサスケ(EX)》登場時：相手《$1》は次のターン攻撃不可！', en: '[Sasuke EX] On Summon: Opponent [$1] cannot attack next turn!' }],
      [/^《萬蛇【EX】》【登場時】公開牌頂：《(.+?)》—非 EX 角色，直接登場！$/, { ja: '《マンダ(EX)》登場時・トップ公開：《$1》—EX以外のキャラのため登場！', en: '[Manda EX] On Summon revealed [$1] — non-EX Character summoned!' }],
      [/^《萬蛇【EX】》【登場時】公開牌頂：《(.+?)》—非一般角色卡，留於牌頂。$/, { ja: '《マンダ(EX)》登場時・トップ公開：《$1》—対象外のためデッキトップに残す。', en: '[Manda EX] On Summon revealed [$1] — not a non-EX Character, stays on top.' }],
      [/^《漩渦鳴人【EX】》【登場時】從(廢棄區|牌組)登場同名卡《(.+?)》（效果無效化）！$/, { ja: '《うずまきナルト(EX)》登場時：同名カード《$2》を効果無効で登場！', en: '[Naruto EX] On Summon: summoned same-name [$2] (effects negated)!' }],
      [/^《蛤蟆文太【EX】》【登場時】從(廢棄區|牌組)召喚了《(.+?)》！$/, { ja: '《ガマブン太(EX)》登場時：《$2》を登場させた！', en: '[Gamabunta EX] On Summon: summoned [$2]!' }],
    ];

    for (let i = 0; i < rules.length; i++) {
      const [re, tpl] = rules[i];
      if (re.test(clean)) {
        const replaced = clean.replace(re, tpl[l] || tpl.en);
        return mapEntities(replaced, l);
      }
    }
    return mapEntities(clean, l);
  };
})(window);
