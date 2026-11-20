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


---

## Phase 1：本機資料層 (SQLite) 與中文口語時間解析引擎

### 網頁開發 vs 手機本機資料儲存的核心差異

在網頁開發中，前端持久化通常會使用 `localStorage`（純字串、容量小、無查詢能力）或 `IndexedDB`（非同步物件儲存，但缺乏原生 SQL 查詢與複合索引）；而在手機 APP 中，作業系統原生內建了 **SQLite**：

1. **完整關聯式資料庫跑在手機本機**：`expo-sqlite` 直接呼叫 Android/iOS 原生 SQLite 引擎，沒有網路延遲，也不需架設後端伺服器即可支援 `ORDER BY`、`LIKE` 搜尋與複合索引。
2. **預先為未來功能設計索引**：除了按 `occurred_at DESC` 加速時間軸載入，我們也建立了部分索引 `idx_records_geo`（僅針對有座標的紀錄），未來 v2 實作地圖範圍查詢 (Bounding Box) 時不需重構資料庫。
3. **純 TypeScript 領域邏輯與平台解耦**：中文口語時間解析（`timeParser.ts`）與日期分組（`dateGrouping.ts`）完全不依賴原生模組，就像網頁前端的純函式工具一樣，可以直接在 Node.js 裡用 Jest 秒速跑完數十個單元測試。

---

### 本階段新增的檔案與用途

| 檔案 | 網頁開發類比 | 角色與原理說明 |
| :--- | :--- | :--- |
| `src/types/record.ts` | 前端共用的 `types/` DTO 定義 | 集中定義全專案共用的 TypeScript 型別：`RecordItem`、`CreateRecordInput`、`UpdateRecordInput`、`UpdateLocationInput`、`LocationStatus`、`InputMethod`、`ParsedTimeResult` 與 `RecordSection`。 |
| `src/db/schema.ts` | 後端 DB Migration / Prisma Schema | 使用 Expo SDK 58 的 `openDatabaseAsync('flash_record.db')` 開啟資料庫，啟用 WAL 模式（`PRAGMA journal_mode = WAL`）提升讀寫並行效能，並以冪等（idempotent）方式建立 `records` 資料表與兩個索引（`idx_records_occurred_at`、`idx_records_geo`）。同時快取初始化 Promise，避免多個元件同時呼叫時重複初始化。 |
| `src/db/recordRepository.ts` | 後端 DAO / Repository 層 | 封裝所有 SQL 操作：`generateRecordId()`（免外部套件的 RFC 4122 UUID v4 產生器）、`createRecord()`、`listRecords(searchQuery?)`（支援 `LIKE ... ESCAPE '\'` 避免使用者輸入 `%` 或 `_` 破壞查詢）、`updateRecord()`、`updateRecordLocation()`（供 GPS 背景回填）與 `deleteRecord()`。所有查詢皆採參數化綁定（`?`）防範 SQL Injection。 |
| `src/services/timeParser.ts` | 前端自然語言日期解析工具（類似中文版 Chrono.js） | 純 TypeScript 中文口語時間解析引擎 `parseSpokenTime(rawText, now)`。支援相對時間（`剛剛`、`半小時前`、`10分鐘前`、`兩小時前`）、日期與時段詞（`昨天晚上8點半`、`前天下午三點`）、智慧 12 小時推斷（未說早晚時優先推斷為最近的過去時間），以及明確日期（`11月18日下午2點`）。解析後自動剝離時間詞與前導連接詞（如「在」、「於」），並具備空字串防呆機制（若整句只有時間詞，則保留原文）。 |
| `src/utils/dateGrouping.ts` | `date-fns` / `dayjs` 列表分組工具 | 提供 `groupRecordsByDate(records, now)` 將紀錄依手機**本地日期**分組為 `今天`、`昨天` 或 `YYYY/MM/DD (三)`（供 `SectionList` 渲染），並提供 `formatTimeHHMM()` 與 `formatDateTimeLabel()` 格式化時間。 |
| `__tests__/timeParser.test.ts` | Jest 單元測試 | 涵蓋 35 組台灣中文口語時間與邊界案例（含中文數字、12 小時推斷、跨日/非法日期拒絕、空字串防呆）。 |
| `__tests__/dateGrouping.test.ts` | Jest 單元測試 | 涵蓋 14 組日期分組、跨月/跨年/閏年、午夜邊界與星期標籤格式化測試。 |

---

### 本階段實作原理重點

1. **為什麼用非同步 `openDatabaseAsync` 而不是同步 API？**
   - React Native 的 JavaScript 執行緒同時負責畫面渲染與互動（類似瀏覽器主執行緒）。使用 `expo-sqlite` 非同步 API（`runAsync`、`getAllAsync`、`getFirstAsync`）會將磁碟 I/O 丟到原生背景執行緒處理，確保列表滑動與錄音動畫維持流暢不卡頓。
2. **智慧 12 小時制推斷**
   - 行程紀錄絕大多數是在記錄「剛剛或過去發生的事」。當現在是 `21:00` 而使用者只說「8點吃晚餐」時，解析器會優先將其推斷為 `20:00` 而非 `08:00`；若現在是 `14:00` 說「今天8點」，則推斷為 `08:00`。

---

## Phase 2：極速錄音引擎、兩階段 GPS 預熱與狀態管理

### 網頁開發 vs 手機原生感測器與生命週期的核心差異

1. **原生語音辨識 vs 瀏覽器 Web Speech API**：
   - 瀏覽器的 `SpeechRecognition` 僅在部分瀏覽器支援且高度依賴雲端服務；手機上透過 `expo-speech-recognition` 直接呼叫 Android `SpeechRecognizer` 與 iOS `SFSpeechRecognizer`，不僅零 API 費用、支援即時局部辨識（partial results）與音量回報（volume change），還能降級使用系統內建的離線語音包。
2. **兩階段非同步 GPS 預熱 vs `navigator.geolocation`**：
   - 網頁呼叫 `navigator.geolocation.getCurrentPosition()` 通常需要等上好幾秒直到鎖定座標；但在 Flash Record 中，**存檔絕不能等 GPS**。因此我們採用「啟動預熱 + 快取保底 + 背景回填」策略。
3. **手機前景/背景切換 (`AppState`) vs 網頁 Page Visibility API (`document.visibilityState`)**：
   - 手機使用者會頻繁在各個 APP 之間切換。透過監聽 React Native 的 `AppState`（`active` / `background` / `inactive`），我們可以在冷啟動或離開背景超過 30 秒切回前台時自動進入錄音；若只是離開幾秒查資料切回來，則保持靜止不打擾使用者。

---

### 本階段新增的檔案與用途

| 檔案 | 網頁開發類比 | 角色與原理說明 |
| :--- | :--- | :--- |
| `src/services/speechService.ts` | 封裝 `window.SpeechRecognition` 的 Service | 封裝 `expo-speech-recognition`（SDK 58 事件訂閱 API）。提供權限檢查/請求（`getSpeechPermissionStatus`、`requestSpeechPermissions`）與錄音工作階段控制器 `startSpeechSession()`：設定 `lang: 'zh-TW'`、`interimResults: true`，正規化音量值（`0..1`）驅動波形動畫；內建雙重防呆計時器——**說話後靜音 1.8 秒自動結束並存檔**（搭配原生 `end` 事件作為保險），以及**開啟後 5 秒無語音自動取消**（不產生空白紀錄）；若遇網路錯誤會自動切換為裝置端離線辨識（`requiresOnDeviceRecognition: true`），並妥善忽略前一次失敗所觸發的殘留 `end` 事件。 |
| `src/services/locationService.ts` | 封裝 `navigator.geolocation` 的非同步定位 Service | 實作兩階段 GPS 預熱 `startLocationWarmup()`：1) 若無權限直接回傳 `denied` 且不阻擋錄音；2) 有權限時立即並行呼叫 `getLastKnownPositionAsync({ maxAge: 180000 })`（3 分鐘內快取，狀態 `cached`）與 `getCurrentPositionAsync({ accuracy: Balanced })`（上限 6 秒逾時，狀態 `precise`）。對外暴露同步讀取當下最佳結果的 `getBestSnapshot()`，以及供存檔後在背景等待精準座標回填的 `waitForPrecise()`。 |
| `src/store/useRecordStore.ts` | 前端 Zustand / Redux Store | 全域狀態中心，串聯 SQLite Repository、`timeParser`、`speechService` 與 `locationService`。管理錄音狀態機（`idle` → `listening` → `saving` → `idle`）、搜尋關鍵字、權限拒絕旗標、存檔後 Snackbar 狀態（`lastSavedRecord`）與 `handleAppStateChange()` 生命週期邏輯。 |

---

### 本階段實作原理重點

1. **零等待存檔與背景回填流程**：
   - 使用者一打開 APP（`T = 0s`），Store 立刻並行啟動語音辨識與 `startLocationWarmup()`。
   - 使用者說完話存檔瞬間，Store 直接呼叫 `locationHandle.getBestSnapshot()` 寫入 SQLite（此時可能是 `precise`、`cached` 或 `pending`），畫面**零延遲**顯示新紀錄。
   - 若存檔時尚未拿到 `precise` 座標，Store 會在背景繼續 `await locationHandle.waitForPrecise()`；只要 6 秒內成功鎖定，就呼叫 `updateRecordLocation(id, ...)` 更新 SQLite 並同步刷新畫面上的 GPS 圖示；若逾時則將 `pending` 轉為 `unavailable`（若已有 `cached` 則保留快取座標）。
2. **權限降級不崩潰**：
   - 拒絕定位權限：靜默標記 `denied`，語音錄音與文字存檔完全不受影響。
   - 拒絕麥克風權限：切換 `micPermissionDenied = true`，不彈出錯誤閃退，畫面引導使用者前往系統設定或改用手動打字補記。

---

## Phase 3：極簡核心 UI、互動元件與獨立使用說明頁

### 網頁開發 vs React Native UI 開發的核心差異

1. **`SectionList` vs 網頁 `.map()` 渲染長列表**：
   - 網頁常直接對陣列 `.map()` 輸出 `<div>`；但在手機上，一次渲染數百筆紀錄會消耗大量記憶體並導致掉幀。React Native 的 `<SectionList>` 內建虛擬化（Virtualization，類似網頁的 `react-window`），只渲染螢幕可視範圍內的卡片，並原生支援日期分組標頭（`renderSectionHeader`）。
2. **跨平台日期時間選擇器 (`@react-native-community/datetimepicker`)**：
   - 網頁用 `<input type="datetime-local">` 一行搞定；但在手機上 Android 與 iOS 的原生 Picker 行為不同：Android 使用命令式彈窗（`DateTimePickerAndroid.open()`，分開選日期與時間），iOS 則直接內嵌宣告式 `<DateTimePicker display="compact" />` 元件。我們在 `RecordEditorModal.tsx` 內透過 `Platform.OS` 妥善處理雙平台差異。
3. **極簡介面原則與獨立說明頁**：
   - 主畫面與錄音面板不放任何長篇教學文字，維持單手極速操作體驗；所有操作提示、口語時間範例、GPS 狀態圖例與系統設定捷徑，一律集中到 `/help` Modal 頁面。

---

### 本階段新增 / 修改的檔案與用途

| 檔案 | 網頁開發類比 | 角色與原理說明 |
| :--- | :--- | :--- |
| `src/components/RecordingOverlay.tsx` | 底部浮動 Drawer / Toast 錄音面板 | 當 `recordingState === 'listening'` 時覆蓋於主畫面底部的輕量面板。使用 React Native `Animated` 驅動呼吸錄音指示燈與 5 條即時音量波形柱（綁定 `volumeLevel`），即時顯示 `partialTranscript`，並僅提供「取消」與「立即完成」兩顆明確按鈕。 |
| `src/components/RecordCard.tsx` | 列表單筆卡片元件 | 顯示事件時間（`HH:mm`，若為口語解析或手動指定的時間，以藍色與圓點微標示）、已清理的紀錄內容，以及精簡 GPS 狀態徽章（綠色 = 精準定位、琥珀色 = 快取座標、灰色圓點 = 定位中）。點擊 GPS 徽章透過 `expo-clipboard` 一鍵複製 `lat, lng` 並短暫提示「已複製」，同時預留 `onPressLocation?(record)` 介面供 v2 跳轉地圖。 |
| `src/components/RecordEditorModal.tsx` | 編輯 / 新增表單 Modal | 使用 React Native `<Modal>` 與 `<KeyboardAvoidingView>`（自動避開手機虛擬鍵盤遮擋輸入框）。支援編輯既有紀錄與點擊 `+` 手動新增紀錄，整合雙平台日期時間選擇器、座標檢視/複製（權限被拒時提供前往系統設定按鈕），以及透過原生 `Alert.alert` 二次確認刪除。 |
| `src/components/EmptyState.tsx` | 空狀態提示元件 | 極簡處理三種狀態：尚無紀錄（`empty`）、搜尋無結果（`search`）、麥克風權限被拒（`micDenied`，提供「開啟設定」與「手動輸入」快捷鍵）。 |
| `app/_layout.tsx` | Next.js Root Layout | 啟動時呼叫 `useRecordStore.getState().initialize()` 初始化 SQLite 並觸發冷啟動錄音，並設定 `<Stack>` 導航（主頁隱藏預設標題列、`/help` 以原生 Modal 形式呈現）。 |
| `app/index.tsx` | 主頁容器元件 | 整合頂部防抖 150ms 搜尋列、`+` 手動新增按鈕、`?` 說明頁連結、`SectionList` 日期分組時間軸、右下角浮動麥克風按鈕（FAB）、`RecordingOverlay`、`RecordEditorModal`、存檔後 3 秒自動消失的底部 Snackbar（附帶「編輯」快捷鍵），以及 `AppState` 前後台切換監聽。 |
| `app/help.tsx` | 獨立使用說明頁 | 以 `<ScrollView>` 排版收納完整操作方式、台灣中文口語時間範例、GPS 圖示意義對照表，以及呼叫 `Linking.openSettings()` 一鍵前往手機系統權限設定的按鈕。 |
