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
      pageTitle: '火影忍者卡牌模擬器 — NARUTO CARD GAME',
      brandTitle: '火影卡牌模擬器',
      navHub: '首頁大廳',
      navArena: '對戰桌面',
      navSolo: '自我對戰',
      navGallery: '卡牌圖鑑',
      navDeckBuilder: '組牌組',
      navRules: '規則說明',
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
      qmTitle: '⚡ 隨機配對對戰（Quick Match）',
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
      lobbyTitle: '🌐 公開對戰大廳（Public Lobby）',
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
      friendsTitle: '🤝 好友名單與直接挑戰',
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

      chainAtkDefTitle: '🛡️ 攻擊介入環節（防守方）',
      chainAtkOffTitle: '⚔️ 攻擊介入環節（攻擊方）',
      chainLastChanceTitle: '⏳ 最終反擊窗口（Last Chance）',
      chainGenericTitle: '⛓️ 支援連鎖：是否追加介入？',
      chainResponder: '回應方：{name}（可用查克拉 {c}）',
      chainNoSupports: ' · 目前無可發動支援',
      chainActivateBtn: '介入：{name} ({c}查)',
      chainPassNext: '不介入（換對方確認）',
      chainPassResolve: '停止介入 / 結算傷害',
      chainPassChain: '停止介入 / 結算連鎖',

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
    },

    ja: {
      pageTitle: 'NARUTOカードゲーム オンラインシミュレーター',
      brandTitle: 'NARUTOカード対戦',
      navHub: 'ロビー',
      navArena: '対戦卓',
      navSolo: '一人回し',
      navGallery: 'カード図鑑',
      navDeckBuilder: 'デッキ構築',
      navRules: 'ルール説明',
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

      qmTitle: '⚡ ランダムマッチ（Quick Match）',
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

      lobbyTitle: '🌐 公開対戦ロビー（Public Lobby）',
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

      friendsTitle: '🤝 フレンドリスト＆直接対戦',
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

      chainAtkDefTitle: '🛡️ アタック時サポート介入（防御側）',
      chainAtkOffTitle: '⚔️ アタック時サポート介入（攻撃側）',
      chainLastChanceTitle: '⏳ ラストチャンス介入確認',
      chainGenericTitle: '⛓️ サポートチェーン：追加介入しますか？',
      chainResponder: '応答プレイヤー：{name}（使用可能チャクラ {c}）',
      chainNoSupports: ' ・ 発動可能なサポートなし',
      chainActivateBtn: '発動：{name} ({c})',
      chainPassNext: '介入しない（相手へ確認）',
      chainPassResolve: '介入終了／ダメージ処理へ',
      chainPassChain: '介入終了／チェーン解決',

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
    },

    en: {
      pageTitle: 'NARUTO CARD GAME — Online Simulator',
      brandTitle: 'NARUTO Card Sim',
      navHub: 'Lobby',
      navArena: 'Duel Table',
      navSolo: 'Solo 2P',
      navGallery: 'Card Library',
      navDeckBuilder: 'Deck Builder',
      navRules: 'Rules',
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

      qmTitle: '⚡ Quick Match (Random Matchmaking)',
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

      lobbyTitle: '🌐 Public Room Lobby',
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

      friendsTitle: '🤝 Friends & Direct Challenge',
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

      chainAtkDefTitle: '🛡️ Attack Intervention (Defender)',
      chainAtkOffTitle: '⚔️ Attack Intervention (Attacker)',
      chainLastChanceTitle: '⏳ Last Chance Window',
      chainGenericTitle: '⛓️ Support Chain: Respond?',
      chainResponder: 'Priority: {name} (Chakra: {c})',
      chainNoSupports: ' · No activatable supports',
      chainActivateBtn: 'Play: {name} ({c}C)',
      chainPassNext: 'Pass (Opponent Check)',
      chainPassResolve: 'Stop Intervening / Resolve',
      chainPassChain: 'Pass / Resolve Chain',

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
      <div class="rules-doc-grid">
        <div class="rules-card">
          <h3>0. 雙桌墊三排區域擺放配置</h3>
          <ul>
            <li><strong>最上排（第 1 排）：角色區</strong> — <strong>不限張數</strong>，正面朝上對陣對手。</li>
            <li><strong>第二排（由左到右）</strong>：<strong>覆蓋區 ×5（只限 5 張，背面蓋牌）</strong> → <strong>Leader 卡</strong> → <strong>牌組（背面疊放）</strong>。</li>
            <li><strong>最下排（由左到右）</strong>：<strong>查克拉卡 ×5（基本 C-001，消費翻橘色背面）</strong> → <strong>登場卡 ×1（S-001，通常登場橫置 90°）</strong> → <strong>廢棄區（點擊檢視）</strong>。</li>
            <li><strong>左欄</strong>：上方對手手牌、中間對戰對話框、下方單排橫向可選取的我方手牌；<strong>右欄</strong>：上方滑鼠預覽整張完整卡圖、右下角確認按鈕與回合控制。</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>1. 開局調度、回合流程與抽牌規則</h3>
          <ul>
            <li><strong>調度手牌（Mulligan）</strong>：開局抽 5 張，可選 1 次將原 5 張<strong>放回牌組最下方 → 抽出新 5 張 → 再重新洗牌</strong>。</li>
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
            <li><strong>每次攻擊皆有介入環節</strong>：防守方與攻擊方皆會依序確認是否介入或停止介入，由最後發動的支援開始倒序結算。</li>
            <li><strong>發動對象與效果登場</strong>：冒號（:）前標註對象的支援（丁次、雛田、小櫻）須有合法目標才可發動；效果登場角色會觸發【登場時】效果（除非標明效果無效化，如鳴人 EX）。ST02 佐助領袖會將手牌送入<strong>除外區 (Exile)</strong>。</li>
          </ul>
        </div>
      </div>
    `,
    ja: `
      <div class="rules-doc-grid">
        <div class="rules-card">
          <h3>0. プレイマット3段エリア配置</h3>
          <ul>
            <li><strong>最前列（1段目）：キャラエリア</strong> — <strong>枚数無制限</strong>、表向きで配置します。</li>
            <li><strong>2段目（左から右）</strong>：<strong>セットエリア ×5（最大5枚・裏向き）</strong> → <strong>リーダー</strong> → <strong>デッキ</strong>。</li>
            <li><strong>3段目（左から右）</strong>：<strong>チャクラカード ×5（消費時は裏向き）</strong> → <strong>登場カード ×1（通常登場でレスト）</strong> → <strong>トラッシュ（クリックで確認）</strong>。</li>
            <li><strong>左列</strong>：相手手札・チャット／ログ・自分の1列手札；<strong>右列</strong>：カード拡大プレビュー（上）と確定ボタン・ターン操作パネル（右下）。</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>1. マリガン・ターン進行・ドロー</h3>
          <ul>
            <li><strong>手札引き直し（マリガン）</strong>：初期手札5枚を確認し、1度だけ<strong>5枚をデッキの一番下に置く → 新たに5枚引く → シャッフル</strong>が可能。</li>
            <li><strong>リフレッシュ</strong>：レスト状態のリーダー・キャラ・登場カードをアクティブに戻す（<strong>チャクラは自動回復しない</strong>）。</li>
            <li><strong>ドロー</strong>：<strong>通常2枚ドロー</strong>（先攻1ターン目のみ1枚、後攻1ターン目は2枚）。</li>
            <li><strong>1ターン目攻撃不可</strong>：先攻・後攻とも各自の1ターン目は【速攻】持ちでもアタック不可。</li>
            <li><strong>チャクラ回復</strong>：自分の第2ターン以降、リーダーをレストにして全チャクラを表向きに回復可能。</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>2. バトル・ダメージ・勝利条件</h3>
          <ul>
            <li><strong>リーダーへのアタック</strong>：攻撃側の <strong>DMG</strong> 分だけ相手の LIFE を減らす。</li>
            <li><strong>レストキャラへのアタック</strong>：防御側の <strong>HP</strong> から攻撃側の <strong>POW</strong> を引き、0以下で KO（トラッシュ送り）。攻撃側は反撃ダメージを受けない。</li>
            <li><strong>ターン終了時回復</strong>：ターン終了時に生き残っている全キャラのダメージを回復。</li>
            <li><strong>勝利条件</strong>：相手の <strong>LIFE が 0</strong> になるか、<strong>相手デッキが 0 枚</strong>になった時点で勝利。</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>3. サポート介入と逆順解決（LIFO）</h3>
          <ul>
            <li><strong>自分のターンは手札からもサポート発動可能</strong>。<strong>相手ターンはセット済みのカードのみ発動可能</strong>。</li>
            <li><strong>アタックごとの介入確認</strong>：サポートの有無に関わらず、防御側・攻撃側の順で介入確認を行い、最後に発動した効果から逆順に解決します。</li>
            <li><strong>対象条件と除外（Exile）</strong>：コロン（:）前に選択対象があるカードは適正対象が必要。ST02 サスケのリーダー効果は手札をトラッシュではなく<strong>除外エリア</strong>に置きます。</li>
          </ul>
        </div>
      </div>
    `,
    en: `
      <div class="rules-doc-grid">
        <div class="rules-card">
          <h3>0. Dual Playmat 3-Row Layout</h3>
          <ul>
            <li><strong>Front Row: Character Area</strong> — <strong>Unlimited slots</strong>, face-up facing your opponent.</li>
            <li><strong>Row 2 (Left → Right)</strong>: <strong>Set Support Area ×5 (max 5, face-down)</strong> → <strong>Leader Card</strong> → <strong>Main Deck</strong>.</li>
            <li><strong>Row 3 (Left → Right)</strong>: <strong>5 Basic Chakra Cards</strong> (flip face-down when spent) → <strong>1 Summon Card</strong> (rests 90° to Normal Summon) → <strong>Trash Pile</strong> (click to view).</li>
            <li><strong>Left Column</strong>: Opponent hand, Chat & Battle Log, single-row overlapping Player Hand; <strong>Right Column</strong>: Full Card Hover Preview (top) + Bottom-Right Action & Confirmation Dock.</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>1. Mulligan, Turn Flow & Drawing</h3>
          <ul>
            <li><strong>Mulligan</strong>: Draw 5 starting cards; once, you may place all 5 on the <strong>bottom of your deck → draw 5 new cards → then shuffle your deck</strong>.</li>
            <li><strong>Refresh Phase</strong>: Set rested Leader, Characters, and Summon Card active. <em>(CHAKRA does NOT refresh automatically!)</em></li>
            <li><strong>Draw Phase</strong>: Normally <strong>draw 2 cards</strong> (First player draws <strong>1</strong> on Turn 1; Second player draws <strong>2</strong> on Turn 1).</li>
            <li><strong>Turn 1 No-Attack</strong>: Neither player may attack on their own first turn (even with <strong>[Rush]</strong>).</li>
            <li><strong>Leader Recovery</strong>: From your Turn 2 onward, rest your active Leader to flip all CHAKRA face-up.</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>2. Combat, Damage & Win Conditions</h3>
          <ul>
            <li><strong>Attacking Leader</strong>: Deal the attacker's <strong>DMG</strong> to opponent's Leader LIFE.</li>
            <li><strong>Attacking Rested Character</strong>: Subtract attacker's <strong>POW</strong> from defender's <strong>HP</strong>; damage accumulates during the turn and K.O.s at 0 or below. Attackers take no counter-damage.</li>
            <li><strong>End Phase Heal</strong>: Surviving Characters heal all damage at the end of each turn.</li>
            <li><strong>Victory</strong>: Reduce opponent's LIFE to <strong>0</strong>, OR reduce opponent's Deck to <strong>0 cards</strong>!</li>
          </ul>
        </div>
        <div class="rules-card">
          <h3>3. Support Intervention & LIFO Chains</h3>
          <ul>
            <li><strong>On your own turn</strong>, activate Supports from <strong>Hand OR Set Area</strong>; <strong>on opponent's turn</strong>, ONLY from your face-down Set Area.</li>
            <li><strong>Mandatory Attack Cut-In</strong>: Every attack opens an intervention window for Defender then Attacker; chains resolve backwards (Last In, First Out).</li>
            <li><strong>Targeting & Exile</strong>: Pre-colon targets (Choji, Hinata, Sakura) require a valid character on field. Effect summons trigger <strong>[On Summon]</strong> unless effects are negated (e.g. Naruto EX). ST02 Sasuke sends 1 hand card to the separate <strong>Exile</strong> zone.</li>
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
