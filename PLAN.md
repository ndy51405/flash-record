# Flash Record — 極速語音行程紀錄 APP 開發計畫與規格書 (MVP)

## 1. 產品願景與核心定位

**Flash Record** 是一款主打「**開啟即錄音、說完即存檔**」的跨平台原生行動應用程式。
針對通勤、旅遊、外勤或日常移動情境，使用者只需點開 APP 並說出一句話（例如：「抵達台北車站」或「10分鐘前離開公司」），系統便會自動完成：

1. **語音轉文字 (STT)** 與 **中文口語時間解析**（自動剝離時間詞並換算為事件發生時間；若未指定則使用當下時間）。
2. **背景非同步取得 GPS 座標**（有權限且可取得時自動寫入，不阻塞錄音與存檔速度）。
3. **寫入本機資料庫**，並在歷史時間軸中快速瀏覽、搜尋與編輯。

> **設計最高指導原則**：冷啟動速度與單手極速操作優先，所有網路依賴、GPS 等待或複雜設定皆不得拖慢「開啟 → 說話 → 存檔」的主路徑。

---

## 2. MVP 範圍與 Non-Goals

### MVP 包含項目
- **極速啟動自動錄音**：冷啟動 APP 後直接進入錄音狀態。
- **系統原生語音辨識**：使用 Android `SpeechRecognizer` / iOS `SFSpeechRecognizer`，免 API 成本、支援中英混合與系統離線語音包。
- **靜音自動結束與存檔**：說話停頓約 1.5～2 秒自動結束辨識並直接存檔，同時畫面提供「立即完成」與「取消」按鈕；存檔後停留於歷史紀錄列表並支援快速編輯。
- **中文口語時間解析與文字清理**：自動從語句中解析時間詞並寫入事件時間，將時間詞從紀錄內容中剝離（不保留原始語音檔與冗餘原始句備份）。
- **非同步預熱 GPS 定位**：僅記錄經緯度與定位精度，不因等待定位或網路反查地址而延遲存檔。
- **本機儲存與歷史時間軸**：依日期分組（今天 / 昨天 / 日期標頭）、頂部關鍵字搜尋、GPS 座標標記（點擊可複製座標，並預留未來跳轉地圖介面）。
- **完整 CRUD 與手動補記**：支援事後編輯文字與時間、刪除紀錄，以及不方便說話時的手動打字新增。

### MVP 明確不做項目 (Non-Goals / 留待 v2+)
- 不保存原始錄音檔 (`.m4a` / `.wav`)。
- 不做帳號登入、雲端同步、後端伺服器。
- 不做即時地圖渲染與軌跡繪製（但資料結構完整相容未來地圖功能）。
- 不做線上逆地理編碼（座標轉行政區/地址）。
- 不做 JSON/CSV 匯出與背景持續軌跡追蹤。

---

## 3. 技術架構與選型

| 層級 | 技術選型 | 選型理由 |
| :--- | :--- | :--- |
| **框架** | **React Native (Expo SDK + Prebuild / Development Build)** + **TypeScript** | 跨平台支援 Android / iOS；透過 Expo Prebuild (CNG) 可無痛整合原生語音模組並維持高速開發體驗，同時保留完整原生客製能力（註：不可使用 Expo Go，須建置 Development Build）。 |
| **JS 引擎** | **Hermes** (預設啟用) | 大幅縮短冷啟動時間 (TTI) 與降低記憶體佔用。 |
| **語音辨識 (STT)** | `expo-speech-recognition` | 封裝 Android `SpeechRecognizer` 與 iOS `SFSpeechRecognizer`，支援即時局部結果 (partial results)、語音結束偵測與離線辨識選項。 |
| **定位服務** | `expo-location` | 支援 `getLastKnownPositionAsync` 與 `getCurrentPositionAsync`，便於實作「快取保底 + 背景精準回填」。 |
| **本機資料庫** | `expo-sqlite` | 輕量、高效、支援 SQL 索引與全文關鍵字查詢；未來擴充地圖區域查詢 (Bounding Box) 與日期區間軌跡時無需遷移架構。 |
| **路由導航** | `expo-router` | 檔案式路由，結構清晰；MVP 保持極簡單頁架構以減少首屏載入開銷。 |
| **狀態管理** | React Hooks + 輕量 Store (`zustand`) | 避免過重框架拖累啟動；管理錄音狀態機與紀錄列表更新。 |
| **測試框架** | `jest` + `@testing-library/react-native` | 重點覆蓋中文口語時間解析引擎與 SQLite Repository 層。 |

---

## 4. 核心使用者流程與互動規格

### 4.1 極速啟動與錄音狀態機

```
[APP 冷啟動]
   ├── 並行觸發 1：檢查權限 → 立即啟動原生語音辨識 (Listening)
   ├── 並行觸發 2：GPS 定位預熱 (先抓 LastKnown + 背景請求精準定位)
   └── 畫面：直接顯示「歷史時間軸」為底層，上方浮出輕量「錄音中面板 (Bottom Sheet / Overlay)」
```

#### 錄音面板互動細節
- **錄音中狀態 (`listening`)**：
  - 顯示即時辨識出的動態文字 (partial transcript) 與音量波形回饋。
  - 提供兩個明確按鈕：**「取消」**（放棄本次錄音）與 **「立即完成」**（手動提早結束並存檔）。
- **自動結束條件 (VAD / 靜音偵測)**：
  - 偵測到使用者開始說話後，若持續靜音約 **1.5～2.0 秒**（結合系統 `end` 事件與自訂靜音計時器作為保險），自動觸發結束並存檔。
  - 若開啟後超過 **5 秒**完全未偵測到語音輸入，自動關閉錄音面板回到歷史列表（不產生空白紀錄）。
- **存檔後回饋 (`saved`)**：
  - 錄音面板收起，新紀錄立即出現在「今天」分組的最上方（或依解析後的 `occurred_at` 插入對應日期位置）。
  - 底部顯示輕量 Snackbar（例如：「已紀錄 · 10分鐘前」，附帶 **「編輯」** 快捷按鈕，3 秒後自動消失）。

#### 冷啟動 vs 背景喚醒 (Cold Start vs Warm Resume)
- **冷啟動**：一律自動進入錄音狀態（若已取得麥克風權限）。
- **從背景切回前台**：
  - 若離開背景超過 **30 秒**，自動進入錄音狀態（方便使用者再次快速記一筆）。
  - 若在 30 秒內短暫切出又切回（例如查看其他資訊），不強制彈出錄音，使用者可點擊畫面右下角醒目的 **浮動麥克風按鈕 (FAB)** 隨時開始錄音。

### 4.2 非同步 GPS 預熱與回填策略

為確保「存檔零等待」，定位流程採兩階段非同步設計：

1. **T = 0s（APP 啟動 / 開始錄音時）**：
   - 若使用者未授權定位，直接標記 `location_status = 'denied'`，結束定位流程。
   - 若已授權，立即呼叫 `getLastKnownPositionAsync({ maxAge: 180000 })`（3 分鐘內快取）作為暫存保底座標。
   - 同時背景發起 `getCurrentPositionAsync({ accuracy: Balanced })`（逾時上限 6 秒）。
2. **T = 存檔瞬間**：
   - **不等待 GPS**，直接將紀錄寫入 SQLite：
     - 若精準定位已完成 → 直接寫入精準座標，`location_status = 'precise'`。
     - 若僅有快取座標 → 先寫入快取座標，`location_status = 'cached'`。
     - 若兩者皆無 → 座標暫存 `NULL`，`location_status = 'pending'`。
3. **T = 存檔後 0~6s（背景回填）**：
   - 若背景精準定位在 6 秒內回傳，以該筆紀錄的 `id` 自動 `UPDATE` 經緯度、精度與 `location_status = 'precise'`，並即時刷新列表上的定位圖示。
   - 若逾時或失敗，將 `pending` 更新為 `'unavailable'`（若是 `cached` 則維持 `'cached'`）。

### 4.3 權限與離線降級策略

| 情境 | 系統行為 |
| :--- | :--- |
| **首次開啟 APP** | 簡潔說明並依序請求「麥克風 / 語音辨識」與「使用期間定位」權限；授權完成後立即開始錄音。 |
| **拒絕定位權限** | 完全不阻擋錄音與存檔，座標欄留空並標記 `denied`；不在每次啟動重複煩擾，僅於設定或單筆詳情提供「前往開啟權限」。 |
| **拒絕麥克風權限** | 不彈出錯誤崩潰；顯示清楚提示卡片（含前往系統設定按鈕），並自動聚焦「手動輸入」入口。 |
| **無網路 / 飛航模式** | 優先呼叫系統支援的離線語音辨識（`requiresOnDeviceRecognition` 視裝置支援降級）；若裝置未下載離線語音包導致辨識失敗，友善提示並保留手動打字補記。 |

### 4.4 歷史紀錄頁面與操作規格

> **極簡介面原則**：主畫面與錄音面板**不放置任何多餘的說明文字、教學段落或長篇提示**，僅保留核心資料與直覺圖示/按鈕；所有操作指南、支援的口語時間範例、權限狀態與 GPS 圖示意義，一律收納至獨立的「使用說明頁 (`app/help.tsx`)」。

- **頂部列**：
  - 搜尋框：即時篩選紀錄內容（SQL `LIKE` 查詢，防抖 150ms）。
  - 右側快捷按鈕：「手動新增 (`+`)」與「使用說明 (`?`)」。
- **日期分組時間軸 (`SectionList`)**：
  - 依 `occurred_at` 降冪排序並按本地日期分組，標頭顯示：`今天`、`昨天`、`2026/11/18 (三)`。
  - 每筆卡片顯示：
    - **事件時間**（如 `14:25`，若與實際錄音時間差距超過 1 分鐘，以細微圖示或色調標示為指定時間）。
    - **紀錄內容**（已剝離時間詞後的乾淨文字）。
    - **GPS 狀態標記**：有座標時僅顯示精簡定位圖示（點擊可一鍵複製 `lat, lng`，並於程式碼介面預留 `onPressLocation(record)` 供 v2 跳轉地圖）。
- **編輯與刪除**：
  - 點擊任一筆紀錄開啟編輯 Modal：可修改「文字內容」、「事件日期與時間 (DateTime Picker)」、檢視/複製座標，或「刪除紀錄」（附確認提示）。
- **右下角 FAB**：隨時點擊再次啟動語音錄音。
- **獨立使用說明頁 (`app/help.tsx`)**：
  - 由頂部 `?` 圖示進入，集中收納：錄音與自動存檔方式、中文口語時間範例（如「10分鐘前」、「昨天晚上8點半」）、GPS 標記圖示說明、以及快速前往系統權限設定的入口。

---

## 5. 中文口語時間解析引擎規格

建立獨立的純 TypeScript 模組 `src/services/timeParser.ts`，輸入 `(rawText: string, now: Date)`，輸出：

```ts
export interface ParsedTimeResult {
  content: string;        // 剝離時間詞並修剪標點/空白後的乾淨內容
  occurredAt: Date;       // 解析後的事件時間（未指定時等於 now）
  isTimeSpecified: boolean; // 是否成功解析出使用者指定時間
}
```

### 5.1 支援的語法模式 (MVP)

1. **相對時間（往前推算）**：
   - `剛剛` / `剛才` → `now - 1 分鐘`（或維持 `now`，標記已剝離詞彙）
   - `半小時前` / `半個小時前` → `now - 30 分鐘`
   - `{N}分鐘前` / `{N}分前`（支援阿拉伯數字與中文數字，如 `10分鐘前`、`十五分鐘前`）→ `now - N 分鐘`
   - `{N}小時前` / `{N}個小時前` → `now - N 小時`
2. **日期修飾 + 時刻**：
   - 日期詞：`今天`（預設）、`昨天` / `昨日`（-1 天）、`前天`（-2 天）
   - 時段詞：`凌晨` (00–05)、`早上` / `上午` (06–11)、`中午` (11–13)、`下午` (13–17)、`傍晚` (17–19)、`晚上` / `今晚` (18–23)
   - 時刻格式：`8點`、`8點半`、`8點15分`、`08:30`、`下午3點`、`晚上9點半`（支援中文數字如 `三點半`、`九點二十分`）
   - **智慧 12 小時制推斷**：若使用者只說「今天8點」未加早晚，且當下時間為 14:00，推斷為 `08:00`；若當下時間為 21:00 且說「8點」，優先推斷為最近的過去時間 `20:00`（行程紀錄多為剛發生或過去事件）。
3. **明確日期**：
   - `{M}月{D}日` / `{M}月{D}號` + 可選時刻（例如：`11月18日下午2點抵達台中`）。

### 5.2 時間詞剝離與防呆規則
- **剝離規則**：移除匹配到的時間片語及其相鄰連接詞/贅字（例如句首的「在」、「於」或逗號空白）。
  - 範例 1：`"10分鐘前抵達台北車站"` → `occurredAt = now - 10m`, `content = "抵達台北車站"`
  - 範例 2：`"昨天晚上8點半離開公司"` → `occurredAt = 昨日 20:30`, `content = "離開公司"`
  - 範例 3：`"抵達台北車站"` → `occurredAt = now`, `content = "抵達台北車站"`, `isTimeSpecified = false`
- **防呆機制**：若剝離後 `content.trim()` 為空字串（例如使用者只說了「10分鐘前」），則**保留原始字串**作為 `content`，避免存入空白紀錄。

---

## 6. 本機資料模型設計 (SQLite — 預留未來地圖擴充)

資料庫檔案名稱：`flash_record.db`

```sql
CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY NOT NULL,           -- UUID v4
  content TEXT NOT NULL,                  -- 紀錄內容（已剝離時間詞）
  occurred_at INTEGER NOT NULL,           -- 事件發生時間 (Unix timestamp ms)
  created_at INTEGER NOT NULL,            -- 實際建立/錄音時間 (Unix timestamp ms)
  updated_at INTEGER NOT NULL,            -- 最後編輯時間 (Unix timestamp ms)
  is_time_specified INTEGER NOT NULL DEFAULT 0, -- 0: 預設當下時間, 1: 語音解析或手動指定
  input_method TEXT NOT NULL DEFAULT 'voice',   -- 'voice' | 'manual'

  -- GPS 定位欄位（完整支援未來 v2 地圖與軌跡繪製）
  latitude REAL,                          -- 緯度 (WGS84), 無座標時為 NULL
  longitude REAL,                         -- 經度 (WGS84), 無座標時為 NULL
  accuracy REAL,                          -- 定位誤差半徑（公尺）
  location_captured_at INTEGER,           -- 座標取得時間 (Unix timestamp ms)
  location_status TEXT NOT NULL DEFAULT 'pending'
    -- 'pending' | 'cached' | 'precise' | 'denied' | 'unavailable'
);

-- 時間軸排序與日期區間查詢索引
CREATE INDEX IF NOT EXISTS idx_records_occurred_at
  ON records (occurred_at DESC);

-- 未來 v2 地圖範圍查詢 (Bounding Box) 索引
CREATE INDEX IF NOT EXISTS idx_records_geo
  ON records (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
```

> **未來 v2 地圖擴充相容性說明**：
> - `occurred_at` + `(latitude, longitude)` 可直接依日期撈出有序座標點繪製每日移動軌跡 (Polyline) 與標記點 (Marker)。
> - `accuracy` 可供地圖過濾低精度飄移點或顯示誤差圓圈。
> - `location_status` 可區分「沒有權限」、「室內無訊號」與「精準定位」。

---

## 7. 專案目錄結構

```text
flash-record/
├── app/                          # expo-router 頁面
│   ├── _layout.tsx               # 根佈局（DB 初始化、主題設定）
│   ├── index.tsx                 # 主畫面（極簡歷史時間軸 + 啟動錄音覆蓋層）
│   └── help.tsx                  # 獨立使用說明頁（語音時間範例、圖示說明、權限入口）
├── src/
│   ├── components/
│   │   ├── RecordingOverlay.tsx  # 極速錄音面板（波形、即時文字、完成/取消）
│   │   ├── RecordCard.tsx        # 單筆行程卡片（時間、內容、GPS 標記）
│   │   ├── RecordEditorModal.tsx # 編輯 / 手動新增 Modal（含時間選擇器）
│   │   └── EmptyState.tsx        # 無紀錄 / 搜尋無結果 / 無權限引導
│   ├── db/
│   │   ├── schema.ts             # SQLite 建表與未來 migration 版本管理
│   │   └── recordRepository.ts   # CRUD、搜尋、GPS 非同步回填更新
│   ├── services/
│   │   ├── speechService.ts      # 封裝 expo-speech-recognition 與靜音自動停止
│   │   ├── locationService.ts    # GPS 預熱、LastKnown 保底與精準背景回填
│   │   └── timeParser.ts         # 中文口語時間解析與時間詞剝離引擎
│   ├── store/
│   │   └── useRecordStore.ts     # Zustand 狀態管理
│   ├── types/
│   │   └── record.ts             # TypeScript 型別定義
│   └── utils/
│       └── dateGrouping.ts       # 日期分組（今天/昨天/日期）與格式化
├── __tests__/
│   ├── timeParser.test.ts        # 中文時間解析完整單元測試
│   └── dateGrouping.test.ts      # 時間軸分組測試
├── app.json / app.config.ts      # Expo 設定（麥克風、語音辨識、定位權限宣告）
├── package.json
└── PLAN.md
```

---

## 8. 分階段開發計畫與里程碑

### Phase 0：環境建置與原生模組驗證 (Day 1)
- [x] 使用 `create-expo-app` (TypeScript 模板) 建立專案。
- [x] 安裝核心依賴：`expo-speech-recognition`、`expo-location`、`expo-sqlite`、`expo-router`、`zustand`、`@react-native-community/datetimepicker`、`expo-dev-client`、`expo-clipboard`、`jest-expo`。
- [x] 設定 `app.json` 之 Android (`RECORD_AUDIO`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`) 與 iOS (`NSSpeechRecognitionUsageDescription`, `NSMicrophoneUsageDescription`, `NSLocationWhenInUseUsageDescription`) 權限字串，並建立 `eas.json`。
- [ ] 執行 `npx expo prebuild` / `eas build --profile development` 並於 Android 實機或模擬器跑通 Development Build，確認原生語音辨識與定位 API 可正常呼叫（需 Android SDK 或 EAS 雲端打包）。

### Phase 1：資料層與中文時間解析引擎 (Day 2)
- [ ] 實作 `src/db/schema.ts` 與 `src/db/recordRepository.ts`（支援新增、列表、關鍵字搜尋、編輯、刪除、座標背景回填）。
- [ ] 實作 `src/services/timeParser.ts`（涵蓋相對時間、中文數字轉換、時段推斷、時間詞剝離與空字串防呆）。
- [ ] 撰寫 `timeParser.test.ts`（至少 20 組常見台灣中文口語與邊界案例），確保測試全數通過。

### Phase 2：極速錄音引擎與 GPS 預熱服務 (Day 3–4)
- [ ] 實作 `src/services/speechService.ts`：支援 `zh-TW` 辨識、partial results 串流、靜音 1.5~2 秒自動結束、5 秒無語音自動關閉。
- [ ] 實作 `src/services/locationService.ts`：啟動預熱、LastKnown 保底、6 秒背景精準回填與逾時處理。
- [ ] 串接 AppState 生命週期（冷啟動自動錄音、背景逾 30 秒喚醒自動錄音）。

### Phase 3：核心 UI 與使用者體驗打磨 (Day 5–6)
- [ ] 實作主畫面極簡日期分組時間軸 (`SectionList`)、頂部即時搜尋列、`+` 手動新增與 `?` 說明頁入口（主畫面無多餘教學文字）。
- [ ] 實作 `RecordingOverlay`（動態聲波回饋、即時轉錄文字、立即完成/取消按鈕）。
- [ ] 實作 `RecordEditorModal`（支援編輯文字、調整事件日期時間、手動打字新增、刪除確認）。
- [ ] 實作獨立使用說明頁 `app/help.tsx`（收納操作指南、口語時間範例、GPS 狀態圖示說明與權限設定入口）。
- [ ] 實作存檔後 Snackbar（附帶「編輯」快捷鍵）與點擊座標複製功能。

### Phase 4：效能調校與實機邊界測試 (Day 7)
- [ ] 量測冷啟動至開始收音之延遲（目標：中階手機 < 1.2 秒進入可說話狀態）。
- [ ] 實機測試權限矩陣：全允許 / 僅允許麥克風 / 全拒絕 / 系統設定中途撤銷權限。
- [ ] 實機測試離線與弱訊號環境（地下室/捷運站無 GPS 訊號時是否流暢存檔）。

### Future Roadmap (v2+ 規劃)
- **地圖歷程檢視**：整合 `react-native-maps` 或 MapLibre，依日期顯示軌跡折線與事件大頭針，點擊大頭針預覽當時紀錄。
- **系統快捷啟動**：Android Home Widget / App Shortcuts 與 iOS Action Button / Shortcuts 整合。
- **資料匯出與備份**：一鍵匯出 JSON / CSV / GPX 軌跡檔。

---

## 9. MVP 驗收標準 (Acceptance Criteria)

1. **極速啟動**：在已授權狀態下，點擊 APP 圖示後自動進入錄音狀態並開始收音，無須額外點擊任何按鈕。
2. **自動結束與零等待存檔**：說出「抵達台北車站」並停頓約 2 秒後，自動結束錄音並於列表頂部出現該筆紀錄；即使當下 GPS 尚未鎖定也不卡頓。
3. **時間解析正確**：說出「10分鐘前抵達台北車站」時，紀錄內容為「抵達台北車站」，且顯示時間為當下時間減 10 分鐘。
4. **GPS 非同步補寫**：戶外環境下存檔後，數秒內紀錄卡片自動顯示定位成功標記，點擊可複製經緯度；拒絕定位權限時仍可正常儲存文字與時間。
5. **資料持久化與管理**：完全關閉 APP 再重開，過往紀錄完整保留；可透過關鍵字搜尋、手動新增、編輯文字與時間、以及刪除紀錄。

---

## 10. 開發偵錯與正式安裝部署指南 (Windows PC & 手機)

> **核心前提**：由於本專案使用原生語音辨識 (`expo-speech-recognition`) 與定位模組，無法在受限的 Expo Go 內執行，需採用 **Expo Development Build**。一旦安裝好開發版 APP，日常修改 TypeScript/UI 皆支援 **Fast Refresh（即時熱重載）**，無需每次重新編譯原生碼。

### 10.1 Windows PC 開發與偵錯方式

#### 方案 A：Android 實機 USB 偵錯（最推薦，麥克風與 GPS 體驗最真實）
1. **本機環境準備**：安裝 Node.js (LTS)、JDK 17 與 Android Studio（勾選 Android SDK、Platform-Tools `adb`）。
2. **手機設定**：開啟「開發人員選項」→ 啟用「USB 偵錯」，以傳輸線連接 Windows PC。
3. **首次編譯與安裝**：
   ```powershell
   npx expo run:android
   ```
   指令會自動執行原生編譯、安裝開發版 APP 到手機，並啟動 Metro 開發伺服器。
4. **日常開發**：若未增減原生套件，後續僅需執行 `npx expo start --dev-client` 即可即時熱重載。

#### 方案 B：免裝 Android Studio（透過 Expo EAS 雲端編譯 Development Build）
1. 安裝並登入 EAS CLI：`npm install -g eas-cli` → `eas login`。
2. 雲端打包開發版 APK：
   ```powershell
   eas build --profile development --platform android
   ```
3. 手機掃描雲端產出的 QR Code 下載安裝開發版 APP。
4. 在 Windows 執行 `npx expo start --dev-client`，手機（連同一個 Wi-Fi）開啟該 APP 即可進行熱重載偵錯。

#### 方案 C：Windows 本機 Android 模擬器 (AVD)
- 透過 Android Studio Device Manager 建立虛擬機後執行 `npx expo run:android`。
- 可使用模擬器右側選單 (`...` → **Location**) 自由模擬任意 GPS 經緯度，適合測試定位狀態機與未來地圖功能。
- *注意*：模擬器對中文語音辨識穩定度不如實機，語音流暢度與冷啟動延遲以實機測試為準。

#### 方案 D：在 Windows 上測試 iPhone (iOS)
- Windows 無法本機執行 Xcode 編譯 iOS，需使用 **EAS Build** 雲端建置 iOS Development Build（需 Apple Developer 帳號，年費 $99 USD）。
- 安裝至 iPhone 後，同樣可連線至 Windows PC 的 `npx expo start --dev-client` 進行熱重載開發。

#### 偵錯工具與技巧
- **React Native DevTools**：在 Metro 終端機按下 **`j`** 開啟 DevTools，支援 `console.log` 檢視、JS 中斷點除錯、元件樹檢查與效能剖析。
- **原生層日誌（排解閃退/語音權限問題）**：
  ```powershell
  adb logcat *:E
  ```
- **核心邏輯單元測試**：時間解析引擎與日期分組不需手機，直接在 Windows 執行 `npm test` (Jest) 即可快速驗證。

---

### 10.2 正式安裝到手機上獨立使用（脫離電腦）

開發版 APP 須連線 Metro 伺服器才能執行；若要產出**完全獨立、擁有真實冷啟動速度**的正式版本：

#### Android 正式安裝（免費）
- **方法 1：本機直接打包 Release APK**
  ```powershell
  npx expo run:android --variant release
  ```
  或於 `android/` 目錄執行 `.\gradlew assembleRelease`，於 `android/app/build/outputs/apk/release/app-release.apk` 取得安裝檔，傳至手機點擊安裝（須允許安裝未知來源應用）。
- **方法 2：EAS 雲端打包可分享 APK（推薦自用/親友測試）**
  於 `eas.json` 設定 `preview`（`distribution: "internal"`, `buildType: "apk"`）後執行：
  ```powershell
  eas build --platform android --profile preview
  ```
  掃描產出的 QR Code 即可直接下載安裝至手機。
- **上架 Google Play（選用）**：改以 `--profile production` 打包 `.aab` 檔上傳至 Google Play Console（一次性註冊費 $25 USD）。

#### iOS 正式安裝（需 Apple Developer 帳號）
1. 雲端打包正式版 `.ipa`：
   ```powershell
   eas build --platform ios --profile production
   ```
2. 提交至 **TestFlight**（推薦給個人自用與小規模測試，免接線且可透過官方 TestFlight APP 更新）：
   ```powershell
   eas submit --platform ios
   ```
3. 確認穩定後，可於 App Store Connect 直接送審上架 App Store。

#### 建議 `eas.json` 設定範本
```json
{
  "cli": { "version": ">= 12.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {}
  }
}
```
