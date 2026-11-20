import React from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function HelpScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.section}>
        <Text style={styles.heading}>極速語音紀錄</Text>
        <View style={styles.card}>
          <Text style={styles.body}>
            • 開啟 APP 即自動進入錄音狀態，說完行程並停頓約 1.5～2 秒將自動結束並存檔。
          </Text>
          <Text style={styles.body}>
            • 若開啟後 5 秒未偵測到語音，錄音面板會自動關閉，不產生空白紀錄。
          </Text>
          <Text style={styles.body}>
            • 切換至背景超過 30 秒後再次回到 APP，將自動啟動錄音；30 秒內切回則可隨時點擊右下角麥克風按鈕開始錄音。
          </Text>
          <Text style={styles.body}>
            • 點擊任一紀錄可編輯文字、調整事件日期與時間或刪除；頂部「+」可手動打字補記。
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>中文口語時間範例</Text>
        <View style={styles.card}>
          <Text style={styles.subheading}>相對時間</Text>
          <Text style={styles.example}>
            • 「剛剛抵達台北車站」→ 約 1 分鐘前 · 抵達台北車站
          </Text>
          <Text style={styles.example}>
            • 「10分鐘前離開公司」→ 10 分鐘前 · 離開公司
          </Text>
          <Text style={styles.example}>
            • 「半小時前搭上高鐵」→ 30 分鐘前 · 搭上高鐵
          </Text>
          <Text style={styles.example}>
            • 「兩小時前吃午餐」→ 2 小時前 · 吃午餐
          </Text>

          <Text style={[styles.subheading, styles.subheadingSpacing]}>
            日期與時段
          </Text>
          <Text style={styles.example}>
            • 「今天8點出門」→ 智慧推斷最近過去的 08:00 或 20:00
          </Text>
          <Text style={styles.example}>
            • 「昨天晚上8點半到家」→ 昨日 20:30 · 到家
          </Text>
          <Text style={styles.example}>
            • 「前天中午12點開會」→ 前日 12:00 · 開會
          </Text>

          <Text style={[styles.subheading, styles.subheadingSpacing]}>
            明確日期與未指定時間
          </Text>
          <Text style={styles.example}>
            • 「11月18日下午2點抵達台中」→ 11/18 14:00 · 抵達台中
          </Text>
          <Text style={styles.example}>
            • 「抵達台北車站」→ 使用當下時間
          </Text>
          <Text style={styles.note}>
            時間以藍色與圓點標示，代表為語音解析或手動指定的事件時間。
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>GPS 定位標記說明</Text>
        <View style={styles.card}>
          <View style={styles.legendRow}>
            <View style={styles.legendBadge}>
              <View style={[styles.dot, styles.dotPrecise]} />
              <Text style={styles.legendBadgeText}>GPS</Text>
            </View>
            <Text style={styles.legendText}>
              精準定位完成（點擊標記可一鍵複製經緯度）
            </Text>
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendBadge}>
              <View style={[styles.dot, styles.dotCached]} />
              <Text style={styles.legendBadgeText}>GPS</Text>
            </View>
            <Text style={styles.legendText}>
              使用近期快取座標（不拖慢存檔速度）
            </Text>
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendPending}>
              <View style={[styles.dot, styles.dotPending]} />
            </View>
            <Text style={styles.legendText}>
              背景取得精準定位中，取得後將自動補寫
            </Text>
          </View>

          <Text style={styles.note}>
            若未授權定位或室內無訊號，將不顯示定位標記，且完全不影響錄音與存檔。
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>系統權限</Text>
        <View style={styles.card}>
          <Text style={styles.body}>
            語音紀錄需要「麥克風 / 語音辨識」權限；自動記錄地點則需要「使用期間定位」權限。可隨時前往系統設定調整。
          </Text>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => {
              void Linking.openSettings();
            }}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="前往系統設定"
          >
            <Text style={styles.settingsButtonText}>前往系統設定</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 20,
  },
  section: {
    gap: 8,
  },
  heading: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E7EB',
  },
  subheading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  subheadingSpacing: {
    marginTop: 6,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: '#4B5563',
  },
  example: {
    fontSize: 14,
    lineHeight: 21,
    color: '#374151',
  },
  note: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: '#6B7280',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    minWidth: 50,
    justifyContent: 'center',
  },
  legendPending: {
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotPrecise: {
    backgroundColor: '#10B981',
  },
  dotCached: {
    backgroundColor: '#F59E0B',
  },
  dotPending: {
    backgroundColor: '#D1D5DB',
  },
  legendText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#4B5563',
  },
  settingsButton: {
    marginTop: 6,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
