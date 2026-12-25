# NARUTO CARD GAME — 萬代火影忍者卡牌遊戲線上模擬器

專為萬代（BANDAI CARD GAMES）最新推出的 **《NARUTO CARD GAME》**（2026 公開試玩 / Jump Festa 2027 平衡修正 / 2027 全球發售）打造的零依賴線上對戰模擬器。

## 功能特色
1. **完整官方規則引擎 (`src/engine/gameEngine.js`)**：
   - 支援 **Jump Festa 2027 最新平衡版** 與 **Gen Con 2026 經典試玩版** 即時切換。
   - 完整實作 1 領袖（15 / 20 LIFE）、5 查克拉、1 登場卡（Summon Card）、5 角色格、5 支援蓋牌格、Mulligan 調度手牌、首回合抽牌與禁攻規則、查克拉恢復（Recovery）、後進先出支援連鎖（LIFO Chain）、最終反擊窗口（Last Chance）、角色累積傷害與回合結束回血。
2. **全已知公開卡牌資料庫與可執行效果程式碼 (`src/data/cards.js`, `src/data/cards.json`, `src/effects/cardEffects.js`)**：
   - 完整收錄 **紅・鳴人試玩牌組 (`N-001`–`N-011`)**、**藍・佐助試玩牌組 (`N-012`–`N-022`)**、Jump Festa 2027 公開的三張正式版領袖（**`ST01-001` 鳴人 / `ST02-001` 佐助 / `ST03-001` 我愛羅**），以及查克拉卡（`C-001`–`C-005`）與登場卡（`S-001`）。
   - 每張卡的效果都已轉寫為模組化、可擴充的 JavaScript 效果處理函式。
3. **場地與忍術視覺特效引擎 (`src/vfx/arenaVfx.js`)**：
   - 3 種可切換主題戰場與環境粒子（終末之谷、木葉演習場、砂隱荒漠）。
   - 內建 14 種以上專屬忍術動畫與 Cut-In 特寫（螺旋丸、千鳥、雷切、別天神寫輪眼、火遁・蝦蟇油炎彈、影真似之術、八卦空掌、倍化之術、水化之術、潛影蛇手、口寄せ召喚陣、EX 降臨、斬擊與震動）。
4. **忍界 AI 對手 + 雙人沙盒模式 + 牌組構築器 + 卡牌圖鑑效果檢視器**。

## 快速啟動（無需安裝 Node.js 或任何套件！）
- **方式一（最簡單）**：直接用 Chrome / Edge 雙擊開啟 `index.html` 即可立即遊玩！
- **方式二（本機伺服器）**：雙擊執行 `start_server.bat`，會自動在 `http://localhost:8765/` 開啟模擬器。
- **執行規則自動化測試**：開啟 `tests/engine.test.html`（或 `http://localhost:8765/tests/engine.test.html`）即可一鍵驗證 12 組規則引擎與全卡牌效果測試。

## 專案目錄結構
```text
naruto-card-game-sim/
├── index.html                 # 模擬器主介面入口
├── styles.css                 # 戰場、卡牌與特效動畫樣式
├── start_server.ps1 / .bat    # 零依賴本機啟動腳本
├── docs/
│   └── RULES.md               # 萬代 NARUTO CARD GAME 規則書
├── src/
│   ├── data/
│   │   ├── cards.js           # 已知全卡牌資料庫與預設牌組
│   │   └── cards.json         # 純 JSON 格式卡牌資料匯出
│   ├── engine/
│   │   ├── constants.js       # 規則常數、階段與場地主題定義
│   │   └── gameEngine.js      # 核心對戰狀態機與連鎖規則引擎
│   ├── effects/
│   │   └── cardEffects.js     # 所有卡牌的效果實作登錄表
│   ├── ai/
│   │   └── shinobiAi.js       # 忍界 AI 決策引擎
│   ├── vfx/
│   │   └── arenaVfx.js        # HTML5 Canvas 場地與忍術特效引擎
│   └── ui/
│       ├── cardRenderer.js    # 卡牌視覺元件渲染器
│       └── app.js             # 對戰、圖鑑、構築器與規則頁控制器
└── tests/
    └── engine.test.html       # 12 組自動化引擎與卡牌效果測試
```

## 後續新增新卡方式（ST01–ST03 / BT01 公開時）
1. 在 `src/data/cards.js`（以及 `src/data/cards.json`）的 `RAW_CARDS` 陣列中加入新卡資料並指定一個 `effectId`。
2. 在 `src/effects/cardEffects.js` 的 `NCG.CARD_EFFECTS` 登錄該 `effectId` 的處理邏輯，即可自動支援對戰、AI 與圖鑑檢視！
