# Flash Record 開發教學筆記（給網頁工程師的 APP 開發指南）

本文件記錄 Flash Record 每個開發階段的新增檔案與實作原理，專為熟悉前端/網頁開發（React、Next.js、瀏覽器 API）但尚未接觸過原生手機 APP 開發的工程師撰寫。

---

## Phase 0：專案初始化與原生建置環境

### 網頁開發 vs React Native (Expo) 的核心差異

在網頁開發中，你的程式碼跑在「瀏覽器」這個已經內建好所有能力（DOM、fetch、Geolocation）的容器裡；但在手機 APP 中：

1. **沒有瀏覽器與 DOM**：你寫的依然是 React + TypeScript，但畫面元件不是 `<div>`、`<p>`、`<button>`，而是 `<View>`、`<Text>`、`<TouchableOpacity>`，由 React Native 轉譯成 Android 與 iOS 的原生 UI 元件。
2. **原生硬體功能需要編譯進 APP**：瀏覽器裡呼叫麥克風或定位只要呼叫 Web API；在手機上，系統語音辨識（`expo-speech-recognition`）、GPS（`expo-location`）與本機 SQLite 資料庫（`expo-sqlite`）都包含 Kotlin/Swift 原生程式碼，必須透過 **Development Build** 打包進安裝檔裡，APP 才能呼叫它們。
3. **CNG（Continuous Native Generation）**：在傳統 React Native 專案中，工程師需要手動編輯 `android/` 與 `ios/` 裡的原生設定檔（XML / Info.plist）。在 Expo 中，我們只維護一份宣告式的 `app.json`，編譯時由 Expo 自動產生原生專案目錄（因此 `.gitignore` 會忽略 `/android` 與 `/ios`）。

---

### 本階段新增 / 修改的檔案與用途

| 檔案 | 網頁開發類比 | 角色與原理說明 |
| :--- | :--- | :--- |
| `package.json` | 同網頁專案 | 定義專案依賴與指令。重點在於 `"main": "expo-router/entry"`，這告訴打包器（Metro，類似 Vite/Webpack）啟動時把控制權交給 Expo Router。 |
| `app.json` | `manifest.json` + 伺服器/權限設定 | Expo 的核心設定檔。宣告 APP 名稱、深層連結協定 (`scheme`)、Android/iOS 套件識別碼 (`package` / `bundleIdentifier`)、作業系統權限提示文案（麥克風、語音辨識、GPS），以及 `plugins`（Config Plugins 會在編譯時自動把需要的原生權限與設定注入 AndroidManifest.xml 與 Info.plist）。 |
| `eas.json` | CI/CD 建置設定檔 (如 GitHub Actions) | 設定 Expo Application Services (EAS) 雲端打包的三種環境：`development`（含熱重載功能的開發版）、`preview`（可直接安裝的獨立 Android APK）、`production`（上架商店用）。讓 Windows 電腦免裝 Xcode 也能打包 iOS，或免裝 Android Studio 也能產出 APK。 |
| `tsconfig.json` | 同網頁專案 | 繼承 `expo/tsconfig.base` 並開啟 TypeScript `strict: true` 嚴格型別檢查。 |
| `app/_layout.tsx` | Next.js 的 `app/layout.tsx` | 根佈局與導航容器。使用 `expo-router` 的 `<Stack>` 定義「堆疊導航」（類似網頁的頁面跳轉，但帶有原生推入動畫與返回手勢），並將 `/help` 設為 `presentation: "modal"`（從底部彈出的原生視窗）。 |
| `app/index.tsx` | Next.js 的 `app/page.tsx` | APP 的首頁。使用 `SafeAreaView` 自動避開手機頂部瀏海/狀態列與底部操作條（網頁沒有這個問題，但手機畫面必須處理安全區域）。 |
| `app/help.tsx` | Next.js 的 `app/help/page.tsx` | 獨立的使用說明頁。透過 `<Link href="/help">` 跳轉，維持主畫面極簡無多餘教學文字。 |
| `assets/*` | `public/favicon.ico` 與圖片資源 | 存放 APP 桌面圖示、Android 自適應圖示與啟動畫面 (Splash Screen) 圖片。 |

---

### 本階段實作與驗證原理

1. **為什麼用 `npx expo install` 而不是 `npm install`？**
   - 網頁套件大多是純 JS，版本相容性較寬鬆；React Native 套件常綁定原生 C++/Java/Swift 介面，版本不合會導致 APP 啟動直接閃退。`npx expo install` 會對照目前的 Expo SDK 版本（本專案為 SDK 58），自動挑選相容的原生模組版本。
2. **Config Plugins 驗證 (`npx expo config --type introspect`)**
   - 在還沒有 Android Studio 或 Mac 的環境下，這個指令會在記憶體中模擬預建置 (Prebuild)，確認 `app.json` 中所有的原生套件插件都能正確合併設定而不報錯。
3. **單元測試環境 (`jest-expo` + `@react-native/jest-preset`)**
   - 讓純 TypeScript 邏輯（如之後 Phase 1 的中文時間解析引擎）不需開啟手機模擬器，直接在 Node.js 環境下秒速執行自動化測試。
