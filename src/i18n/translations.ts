import { DEFAULT_LOCALE, type AppLocale, type TranslationParams } from './types';

const zhTW = {
  // Navigation / Screen Titles
  'nav.help': '使用說明',
  'nav.settings': '設定',
  'nav.favoriteLocations': '常用 GPS 座標',

  // Common Actions
  'common.cancel': '取消',
  'common.confirm': '確認',
  'common.save': '儲存',
  'common.edit': '編輯',
  'common.delete': '刪除',
  'common.clear': '清除',
  'common.copy': '複製',
  'common.copied': '已複製',
  'common.paste': '貼上',
  'common.close': '關閉',
  'common.done': '完成',
  'common.settings': '設定',
  'common.openSettings': '開啟設定',
  'common.manualInput': '手動輸入',
  'common.gps': 'GPS',

  // Home Screen (app/index.tsx)
  'home.searchPlaceholder': '搜尋紀錄',
  'home.clearSearchA11y': '清除搜尋',
  'home.dateFilter': '日期',
  'home.dateFilterA11y': '依日期篩選',
  'home.clearDateFilterA11y': '清除日期篩選',
  'home.collapseSectionA11y': '摺疊行程',
  'home.expandSectionA11y': '展開行程',
  'home.copyItineraryA11y': '複製當日行程',
  'home.manualAddA11y': '手動新增',
  'home.helpA11y': '使用說明',
  'home.settingsA11y': '設定',
  'home.micDeniedBanner': '尚未開啟麥克風權限',
  'home.dismissErrorA11y': '關閉提示',
  'home.savedSnackbar': '已紀錄 · {time}',
  'home.startVoiceA11y': '開始語音錄音',

  // Empty State (src/components/EmptyState.tsx)
  'empty.micDeniedTitle': '尚未開啟麥克風權限',
  'empty.noSearchResults': '找不到相符的紀錄',
  'empty.noRecords': '尚無紀錄',

  // View Mode Switcher (src/components/ViewModeSwitcher.tsx)
  'viewMode.list': '清單',
  'viewMode.map': '地圖',

  // Record Card (src/components/RecordCard.tsx)
  'recordCard.copyGpsA11y': '複製 GPS 座標',
  'recordCard.locatingA11y': '定位中',

  // Recording Overlay (src/components/RecordingOverlay.tsx)
  'recording.listening': '聆聽中...',
  'recording.cancelA11y': '取消錄音',
  'recording.finish': '立即完成',
  'recording.finishA11y': '立即完成',

  // Record Editor Modal (src/components/RecordEditorModal.tsx)
  'editor.editTitle': '編輯紀錄',
  'editor.addTitle': '手動新增',
  'editor.contentPlaceholder': '輸入行程內容...',
  'editor.charCount': '{count}/{max}',
  'editor.charLimitError': '內容不可超過 {max} 字',
  'editor.eventTime': '事件時間',
  'editor.gpsCoordinates': 'GPS 座標',
  'editor.gpsManualSuffix': ' (手動選取)',
  'editor.gpsNotRecorded': '尚未紀錄 GPS',
  'editor.gpsInputPlaceholder': '手動輸入或貼上座標（例如 25.033000, 121.565400）',
  'editor.favoriteLocationsLabel': '常用位置',
  'editor.selectFavoriteTitle': '選擇常用位置',
  'editor.noFavorites': '尚未設定常用位置，請至設定中新增',
  'editor.pasteEmptyClipboard': '剪貼簿內沒有文字',
  'editor.applyFavoriteA11y': '套用常用位置 {name}',
  'editor.locating': '定位中...',
  'editor.fetchCurrentGps': '抓取目前 GPS',
  'editor.pickOnMap': '從地圖選擇',
  'editor.clearGps': '清除 GPS',
  'editor.fetchGpsFailed': '無法取得目前 GPS 座標',
  'editor.deleteRecord': '刪除紀錄',
  'editor.deleteConfirmTitle': '刪除紀錄',
  'editor.deleteConfirmMessage': '確定要刪除這筆紀錄嗎？',

  // Map Screen (app/map.tsx)
  'map.title': '地圖',
  'map.dayCount': '{date} · {count} 筆軌跡',
  'map.allDatesCount': '全部日期 · {count} 筆座標',
  'map.selectDate': '選擇日期',
  'map.clearDateFilterA11y': '清除日期篩選',
  'map.allDates': '全部日期',
  'map.emptyForDate': '此日期沒有包含 GPS 座標的紀錄',
  'map.emptyAll': '目前沒有包含 GPS 座標的紀錄',

  // Map Picker Modal (src/components/MapPickerModal.tsx)
  'mapPicker.cancelA11y': '取消選擇位置',
  'mapPicker.title': '選擇地點',
  'mapPicker.confirmA11y': '確認選擇位置',
  'mapPicker.selectedCoords': '已選座標：{lat}, {lng}（可點擊或拖曳圖釘調整）',
  'mapPicker.tapToPlacePin': '請點擊地圖上的位置來放置圖釘',
  'mapPicker.confirmLocation': '確認此位置',

  // Help Screen (app/help.tsx)
  'help.voiceSectionTitle': '極速語音紀錄',
  'help.voiceBullet1': '• 開啟 APP 即自動進入錄音狀態，說完行程並停頓約 1.5～2 秒將自動結束並存檔。',
  'help.voiceBullet2': '• 若開啟後 5 秒未偵測到語音，錄音面板會自動關閉，不產生空白紀錄。',
  'help.voiceBullet3': '• 切換至背景超過 30 秒後再次回到 APP，將自動啟動錄音；30 秒內切回則可隨時點擊底部麥克風按鈕開始錄音。',
  'help.voiceBullet4': '• 點擊任一紀錄可編輯文字、調整事件日期與時間或刪除；頂部「+」可手動打字補記。',
  'help.timeSectionTitle': '中文口語時間範例',
  'help.relativeTimeTitle': '相對時間',
  'help.relativeExample1': '• 「剛剛抵達台北車站」→ 約 1 分鐘前 · 抵達台北車站',
  'help.relativeExample2': '• 「10分鐘前離開公司」→ 10 分鐘前 · 離開公司',
  'help.relativeExample3': '• 「半小時前搭上高鐵」→ 30 分鐘前 · 搭上高鐵',
  'help.relativeExample4': '• 「兩小時前吃午餐」→ 2 小時前 · 吃午餐',
  'help.datePeriodTitle': '日期與時段',
  'help.datePeriodExample1': '• 「今天8點出門」→ 智慧推斷最近過去的 08:00 或 20:00',
  'help.datePeriodExample2': '• 「昨天晚上8點半到家」→ 昨日 20:30 · 到家',
  'help.datePeriodExample3': '• 「前天中午12點開會」→ 前日 12:00 · 開會',
  'help.explicitDateTitle': '明確日期與未指定時間',
  'help.explicitDateExample1': '• 「11月18日下午2點抵達台中」→ 11/18 14:00 · 抵達台中',
  'help.explicitDateExample2': '• 「抵達台北車站」→ 使用當下時間',
  'help.timeNote': '時間以藍色與圓點標示，代表為語音解析或手動指定的事件時間。',
  'help.gpsSectionTitle': 'GPS 定位標記說明',
  'help.gpsPreciseDesc': '精準定位完成（點擊標記可一鍵複製經緯度）',
  'help.gpsCachedDesc': '使用近期快取座標（不拖慢存檔速度）',
  'help.gpsPendingDesc': '背景取得精準定位中，取得後將自動補寫',
  'help.gpsNote': '若未授權定位或室內無訊號，將不顯示定位標記，且完全不影響錄音與存檔。',
  'help.permissionsSectionTitle': '系統權限',
  'help.permissionsBody': '語音紀錄需要「麥克風 / 語音辨識」權限；自動記錄地點則需要「使用期間定位」權限。可隨時前往系統設定調整。',
  'help.openSystemSettings': '前往系統設定',

  // Settings Screen (app/settings.tsx)
  'settings.title': '設定',
  'settings.recordingSection': '錄音設定',
  'settings.recordingWaitTime': '錄音等待時間',
  'settings.recordingWaitTimeDesc': '說完話後靜音超過設定時間，將自動結束並儲存紀錄，無須點擊「立即完成」。',
  'settings.recordingWaitA11y': '錄音等待時間 {seconds} 秒',
  'settings.secondsUnit': '{seconds} 秒',
  'settings.locationSection': '地點與座標',
  'settings.favoriteLocations': '常用 GPS 座標',
  'settings.favoriteLocationsDesc': '管理常用地點，編輯紀錄時可快速帶入座標',
  'settings.favoriteCount': '{count} 筆',
  'settings.notConfigured': '尚未設定',
  'settings.languageSection': '語系設定',
  'settings.language': '顯示語言',
  'settings.languageDesc': '切換介面顯示語言（不影響已紀錄的文字內容與常用位置名稱）',
  'settings.localeZhTW': '繁體中文',
  'settings.localeEn': 'English',
  'settings.helpSection': 'Help & Info',
  'settings.helpDesc': 'View voice recording, spoken time parsing, and GPS guide',

  // Favorite Locations Screen (app/favorite-locations.tsx)
  'favorites.title': '常用 GPS 座標',
  'favorites.empty': '尚未新增常用 GPS 座標',
  'favorites.emptySubtitle': '新增常用的地點（例如家、公司、常去車站），之後編輯紀錄時即可一鍵套用座標。',
  'favorites.add': '新增常用位置',
  'favorites.addButtonLabel': '+ 新增常用位置',
  'favorites.edit': '編輯常用位置',
  'favorites.editItemA11y': '編輯 {name}',
  'favorites.nameLabel': '名稱',
  'favorites.namePlaceholder': '例如：家、公司、台北車站',
  'favorites.coordsLabel': 'GPS 座標',
  'favorites.coordsPlaceholder': '例如：25.033000, 121.565400',
  'favorites.deleteTitle': '刪除常用位置',
  'favorites.deleteConfirm': '確定要刪除「{name}」嗎？',
  'favorites.nameRequired': '請輸入常用位置名稱',
  'favorites.coordsRequired': '請輸入 GPS 座標',
  'favorites.saveFailed': '儲存常用位置失敗，請重試',

  // GPS Coordinate Validation
  'gpsValidation.empty': '請輸入 GPS 座標（格式：緯度, 經度）',
  'gpsValidation.invalidFormat': '座標格式無效，請輸入「緯度, 經度」（例如 25.033000, 121.565400）',
  'gpsValidation.invalidNumber': '座標數值無效，請輸入有效的數字',
  'gpsValidation.latOutOfRange': '緯度必須介於 -90 與 90 之間',
  'gpsValidation.lngOutOfRange': '經度必須介於 -180 與 180 之間',

  // Speech Service Errors
  'speechError.notAllowed': '未取得麥克風或語音辨識權限，請至系統設定開啟。',
  'speechError.networkOfflineFailed': '離線語音辨識失敗，請確認已下載離線語音包或改用手動輸入。',
  'speechError.networkUnavailable': '無法連線語音辨識服務，且裝置未安裝離線語音包，請改用手動輸入。',
  'speechError.languageNotSupported': '裝置不支援此語言的語音辨識或尚未下載離線語音包，請改用手動輸入。',
  'speechError.serviceNotAllowed': '系統語音辨識服務目前無法使用，請改用手動輸入。',
  'speechError.audioCapture': '無法存取麥克風，請確認沒有其他應用程式正在錄音。',
  'speechError.busy': '語音辨識服務忙碌中，請稍後再試。',
  'speechError.interrupted': '錄音已被系統中斷。',
  'speechError.default': '語音辨識發生錯誤，請重試或改用手動輸入。',
  'speechError.unavailable': '此裝置目前無法使用語音辨識功能，請改用手動輸入。',
  'speechError.startFailed': '無法啟動語音辨識，請重試或改用手動輸入。',

  // Location Service Errors
  'locationError.permissionDenied': '未取得定位權限，請至系統設定開啟定位權限。',
  'locationError.servicesDisabled': '裝置未開啟 GPS / 定位服務，請開啟後再試。',
  'locationError.unavailable': '無法取得目前 GPS 位置，請確認訊號後再試。',

  // Store Errors
  'storeError.saveFailed': '儲存紀錄失敗，請重試。',
} as const;

export type TranslationKey = keyof typeof zhTW;

const en: Record<TranslationKey, string> = {
  // Navigation / Screen Titles
  'nav.help': 'Help',
  'nav.settings': 'Settings',
  'nav.favoriteLocations': 'Favorite GPS Locations',

  // Common Actions
  'common.cancel': 'Cancel',
  'common.confirm': 'Confirm',
  'common.save': 'Save',
  'common.edit': 'Edit',
  'common.delete': 'Delete',
  'common.clear': 'Clear',
  'common.copy': 'Copy',
  'common.copied': 'Copied',
  'common.paste': 'Paste',
  'common.close': 'Close',
  'common.done': 'Done',
  'common.settings': 'Settings',
  'common.openSettings': 'Open Settings',
  'common.manualInput': 'Manual Input',
  'common.gps': 'GPS',

  // Home Screen (app/index.tsx)
  'home.searchPlaceholder': 'Search records',
  'home.clearSearchA11y': 'Clear search',
  'home.dateFilter': 'Date',
  'home.dateFilterA11y': 'Filter by date',
  'home.clearDateFilterA11y': 'Clear date filter',
  'home.collapseSectionA11y': 'Collapse itinerary',
  'home.expandSectionA11y': 'Expand itinerary',
  'home.copyItineraryA11y': 'Copy day itinerary',
  'home.manualAddA11y': 'Add manually',
  'home.helpA11y': 'Help',
  'home.settingsA11y': 'Settings',
  'home.micDeniedBanner': 'Microphone permission is off',
  'home.dismissErrorA11y': 'Dismiss notice',
  'home.savedSnackbar': 'Saved · {time}',
  'home.startVoiceA11y': 'Start voice recording',

  // Empty State (src/components/EmptyState.tsx)
  'empty.micDeniedTitle': 'Microphone permission is off',
  'empty.noSearchResults': 'No matching records found',
  'empty.noRecords': 'No records yet',

  // View Mode Switcher (src/components/ViewModeSwitcher.tsx)
  'viewMode.list': 'List',
  'viewMode.map': 'Map',

  // Record Card (src/components/RecordCard.tsx)
  'recordCard.copyGpsA11y': 'Copy GPS coordinates',
  'recordCard.locatingA11y': 'Locating',

  // Recording Overlay (src/components/RecordingOverlay.tsx)
  'recording.listening': 'Listening...',
  'recording.cancelA11y': 'Cancel recording',
  'recording.finish': 'Done',
  'recording.finishA11y': 'Finish recording',

  // Record Editor Modal (src/components/RecordEditorModal.tsx)
  'editor.editTitle': 'Edit Record',
  'editor.addTitle': 'New Record',
  'editor.contentPlaceholder': 'Enter activity details...',
  'editor.charCount': '{count}/{max}',
  'editor.charLimitError': 'Content cannot exceed {max} characters',
  'editor.eventTime': 'Event Time',
  'editor.gpsCoordinates': 'GPS Coordinates',
  'editor.gpsManualSuffix': ' (Manual)',
  'editor.gpsNotRecorded': 'No GPS recorded',
  'editor.gpsInputPlaceholder': 'Enter or paste coordinates (e.g. 25.033000, 121.565400)',
  'editor.favoriteLocationsLabel': 'Favorite Locations',
  'editor.selectFavoriteTitle': 'Select Favorite Location',
  'editor.noFavorites': 'No favorite locations saved. Add one in Settings.',
  'editor.pasteEmptyClipboard': 'Clipboard is empty',
  'editor.applyFavoriteA11y': 'Apply favorite location {name}',
  'editor.locating': 'Locating...',
  'editor.fetchCurrentGps': 'Use Current GPS',
  'editor.pickOnMap': 'Pick on Map',
  'editor.clearGps': 'Clear GPS',
  'editor.fetchGpsFailed': 'Unable to get current GPS coordinates',
  'editor.deleteRecord': 'Delete Record',
  'editor.deleteConfirmTitle': 'Delete Record',
  'editor.deleteConfirmMessage': 'Are you sure you want to delete this record?',

  // Map Screen (app/map.tsx)
  'map.title': 'Map',
  'map.dayCount': '{date} · {count} points',
  'map.allDatesCount': 'All Dates · {count} locations',
  'map.selectDate': 'Select Date',
  'map.clearDateFilterA11y': 'Clear date filter',
  'map.allDates': 'All Dates',
  'map.emptyForDate': 'No records with GPS coordinates for this date',
  'map.emptyAll': 'No records with GPS coordinates yet',

  // Map Picker Modal (src/components/MapPickerModal.tsx)
  'mapPicker.cancelA11y': 'Cancel location selection',
  'mapPicker.title': 'Select Location',
  'mapPicker.confirmA11y': 'Confirm location selection',
  'mapPicker.selectedCoords': 'Selected: {lat}, {lng} (tap or drag pin to adjust)',
  'mapPicker.tapToPlacePin': 'Tap anywhere on the map to place a pin',
  'mapPicker.confirmLocation': 'Confirm Location',

  // Help Screen (app/help.tsx)
  'help.voiceSectionTitle': 'Quick Voice Recording',
  'help.voiceBullet1': '• Recording starts automatically when you open the app. Pause briefly after speaking and it will stop and save automatically.',
  'help.voiceBullet2': '• If no speech is detected within 5 seconds, the recording panel closes without creating an empty record.',
  'help.voiceBullet3': '• Returning after more than 30 seconds in the background starts recording automatically; within 30 seconds, tap the bottom microphone button anytime.',
  'help.voiceBullet4': '• Tap any record to edit text, adjust date/time, or delete it; tap "+" at the top to add a record manually.',
  'help.timeSectionTitle': 'Spoken Time Examples',
  'help.relativeTimeTitle': 'Relative Time',
  'help.relativeExample1': '• 「剛剛抵達台北車站」→ ~1 min ago · 抵達台北車站',
  'help.relativeExample2': '• 「10分鐘前離開公司」→ 10 min ago · 離開公司',
  'help.relativeExample3': '• 「半小時前搭上高鐵」→ 30 min ago · 搭上高鐵',
  'help.relativeExample4': '• 「兩小時前吃午餐」→ 2 hr ago · 吃午餐',
  'help.datePeriodTitle': 'Dates & Time of Day',
  'help.datePeriodExample1': '• 「今天8點出門」→ Infers the most recent past 08:00 or 20:00',
  'help.datePeriodExample2': '• 「昨天晚上8點半到家」→ Yesterday 20:30 · 到家',
  'help.datePeriodExample3': '• 「前天中午12點開會」→ 2 days ago 12:00 · 開會',
  'help.explicitDateTitle': 'Specific Dates & Unspecified Time',
  'help.explicitDateExample1': '• 「11月18日下午2點抵達台中」→ 11/18 14:00 · 抵達台中',
  'help.explicitDateExample2': '• 「抵達台北車站」→ Uses current time',
  'help.timeNote': 'Blue timestamps with a dot indicate event times parsed from speech or set manually.',
  'help.gpsSectionTitle': 'GPS Status Indicators',
  'help.gpsPreciseDesc': 'Precise location captured (tap badge to copy coordinates)',
  'help.gpsCachedDesc': 'Recent cached coordinates used (keeps saving instant)',
  'help.gpsPendingDesc': 'Fetching precise location in the background; will update automatically',
  'help.gpsNote': 'If location permission is denied or signal is unavailable indoors, no GPS badge is shown and recording/saving is unaffected.',
  'help.permissionsSectionTitle': 'System Permissions',
  'help.permissionsBody': 'Voice recording requires Microphone & Speech Recognition permissions; automatic location tagging requires While Using Location permission. You can adjust these anytime in System Settings.',
  'help.openSystemSettings': 'Open System Settings',

  // Settings Screen (app/settings.tsx)
  'settings.title': 'Settings',
  'settings.recordingSection': 'Recording',
  'settings.recordingWaitTime': 'Recording Wait Time',
  'settings.recordingWaitTimeDesc': 'Automatically stop and save after this many seconds of silence without tapping "Done".',
  'settings.recordingWaitA11y': 'Recording wait time {seconds} seconds',
  'settings.secondsUnit': '{seconds}s',
  'settings.locationSection': 'Locations & GPS',
  'settings.favoriteLocations': 'Favorite GPS Locations',
  'settings.favoriteLocationsDesc': 'Manage saved places for quick GPS tagging when editing records',
  'settings.favoriteCount': '{count} saved',
  'settings.notConfigured': 'Not set',
  'settings.languageSection': 'Language',
  'settings.language': 'Display Language',
  'settings.languageDesc': 'Switch interface language (your saved records and favorite location names stay unchanged)',
  'settings.localeZhTW': '繁體中文',
  'settings.localeEn': 'English',
  'settings.helpSection': 'Help & Info',
  'settings.helpDesc': 'View voice recording, spoken time parsing, and GPS guide',

  // Favorite Locations Screen (app/favorite-locations.tsx)
  'favorites.title': 'Favorite GPS Locations',
  'favorites.empty': 'No favorite GPS locations yet',
  'favorites.emptySubtitle': 'Add places you visit often (e.g. Home, Office, Station) to apply their coordinates with one tap when editing records.',
  'favorites.add': 'Add Favorite Location',
  'favorites.addButtonLabel': '+ Add Favorite Location',
  'favorites.edit': 'Edit Favorite Location',
  'favorites.editItemA11y': 'Edit {name}',
  'favorites.nameLabel': 'Name',
  'favorites.namePlaceholder': 'e.g., Home, Office, Taipei Main Station',
  'favorites.coordsLabel': 'GPS Coordinates',
  'favorites.coordsPlaceholder': 'e.g., 25.033000, 121.565400',
  'favorites.deleteTitle': 'Delete Favorite Location',
  'favorites.deleteConfirm': 'Are you sure you want to delete "{name}"?',
  'favorites.nameRequired': 'Please enter a location name',
  'favorites.coordsRequired': 'Please enter GPS coordinates',
  'favorites.saveFailed': 'Failed to save favorite location. Please try again.',

  // GPS Coordinate Validation
  'gpsValidation.empty': 'Please enter GPS coordinates (format: latitude, longitude)',
  'gpsValidation.invalidFormat': 'Invalid format. Use "latitude, longitude" (e.g. 25.033000, 121.565400)',
  'gpsValidation.invalidNumber': 'Invalid coordinate values. Please enter valid numbers.',
  'gpsValidation.latOutOfRange': 'Latitude must be between -90 and 90',
  'gpsValidation.lngOutOfRange': 'Longitude must be between -180 and 180',

  // Speech Service Errors
  'speechError.notAllowed': 'Microphone or speech recognition permission is denied. Please enable it in System Settings.',
  'speechError.networkOfflineFailed': 'Offline speech recognition failed. Please check that offline speech data is downloaded or use Manual Input.',
  'speechError.networkUnavailable': 'Cannot connect to speech recognition service and no offline speech pack is installed. Please use Manual Input.',
  'speechError.languageNotSupported': 'Speech recognition for this language is not supported or offline data is missing. Please use Manual Input.',
  'speechError.serviceNotAllowed': 'System speech recognition service is currently unavailable. Please use Manual Input.',
  'speechError.audioCapture': 'Unable to access microphone. Please make sure no other app is recording.',
  'speechError.busy': 'Speech recognition service is busy. Please try again shortly.',
  'speechError.interrupted': 'Recording was interrupted by the system.',
  'speechError.default': 'Speech recognition error. Please try again or use Manual Input.',
  'speechError.unavailable': 'Speech recognition is unavailable on this device. Please use Manual Input.',
  'speechError.startFailed': 'Unable to start speech recognition. Please try again or use Manual Input.',

  // Location Service Errors
  'locationError.permissionDenied': 'Location permission denied. Please enable it in System Settings.',
  'locationError.servicesDisabled': 'Device GPS / Location Services are disabled. Please turn them on and try again.',
  'locationError.unavailable': 'Unable to get current GPS location. Please check your signal and try again.',

  // Store Errors
  'storeError.saveFailed': 'Failed to save record. Please try again.',
};

export const translations: Record<AppLocale, Record<TranslationKey, string>> = {
  'zh-TW': zhTW,
  en,
};

/**
 * Translates a key for the given locale with optional `{param}` interpolation.
 * Falls back to DEFAULT_LOCALE ('zh-TW') if the locale or key is missing.
 */
export function translate(
  locale: AppLocale,
  key: TranslationKey,
  params?: TranslationParams,
): string {
  const dictionary = translations[locale] ?? translations[DEFAULT_LOCALE];
  let template = dictionary[key] ?? translations[DEFAULT_LOCALE][key] ?? key;

  if (params) {
    template = template.replace(/\{(\w+)\}/g, (match, paramKey: string) => {
      if (Object.prototype.hasOwnProperty.call(params, paramKey)) {
        return String(params[paramKey]);
      }
      return match;
    });
  }

  return template;
}
