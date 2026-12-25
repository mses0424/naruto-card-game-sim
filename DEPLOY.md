# 上架與多人連線部署指南 (Deployment Guide)

本專案支援**兩種上架模式**，可依需求擇一直接上線讓全球玩家連線對戰：

## 方式一：純靜態免費上架（Vercel / Netlify / GitHub Pages / Cloudflare Pages）— 最快速！
本模擬器前端已內建 **WebRTC P2P（PeerJS）跨網路對戰房間系統**，不需自架後端伺服器即可跨裝置連線：
1. 將整個 `naruto-card-game-sim` 資料夾推送至 GitHub Repository。
2. 至 **Vercel / Netlify / Cloudflare Pages** 匯入該 Repository（Build Command 留空，Output Directory 填 `.`）。
3. 部署完成後，打開網址進入「**對戰大廳**」→ 點擊「**建立線上房間**」→ 複製 **6 碼房號** 或 **邀請連結** 傳給朋友，朋友打開連結即可跨網路即時對戰！

## 方式二：自架 WebSocket 房間伺服器（Render / Railway / Fly.io / VPS）— 最穩定！
若希望支援企業防火牆環境或更高連線穩定度，可直接部署內附的 `server/ws-server.js`：
1. 在 Render / Railway / Fly.io 建立 Node.js Web Service，指向本專案。
2. Build Command：`npm install`
3. Start Command：`npm start`
4. 部署後即可同時提供網頁靜態檔案與 WebSocket 房間中繼服務（在對戰大廳「進階伺服器設定」填入 `wss://你的網域` 即可）。
