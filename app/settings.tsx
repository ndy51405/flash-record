import { router } from 'expo-router';
import React, { useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFavoriteLocationStore } from '../src/store/useFavoriteLocationStore';
import {
  RECORDING_WAIT_OPTIONS,
  useSettingsStore,
} from '../src/store/useSettingsStore';

export default function SettingsScreen() {
  const favorites = useFavoriteLocationStore((s) => s.favorites);
  const isLoaded = useFavoriteLocationStore((s) => s.isLoaded);
  const loadFavorites = useFavoriteLocationStore((s) => s.loadFavorites);

  const recordingWaitSeconds = useSettingsStore((s) => s.recordingWaitSeconds);
  const isSettingsLoaded = useSettingsStore((s) => s.isLoaded);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const setRecordingWaitSeconds = useSettingsStore(
    (s) => s.setRecordingWaitSeconds,
  );

  useEffect(() => {
    if (!isLoaded) {
      void loadFavorites();
    }
  }, [isLoaded, loadFavorites]);

  useEffect(() => {
    if (!isSettingsLoaded) {
      void loadSettings();
    }
  }, [isSettingsLoaded, loadSettings]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.section}>
        <Text style={styles.heading}>錄音設定</Text>
        <View style={styles.card}>
          <View style={styles.optionBlock}>
            <View style={styles.optionHeader}>
              <Text style={styles.rowTitle}>錄音等待時間</Text>
              <Text style={styles.currentValue}>{recordingWaitSeconds} 秒</Text>
            </View>
            <Text style={styles.rowSubtitle}>
              說完話後靜音超過設定時間，將自動結束並儲存紀錄，無須點擊「立即完成」。
            </Text>
            <View style={styles.chipRow}>
              {RECORDING_WAIT_OPTIONS.map((seconds) => {
                const isSelected = recordingWaitSeconds === seconds;
                return (
                  <TouchableOpacity
                    key={seconds}
                    style={[
                      styles.chip,
                      isSelected && styles.chipSelected,
                    ]}
                    onPress={() => void setRecordingWaitSeconds(seconds)}
                    activeOpacity={0.75}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`錄音等待時間 ${seconds} 秒`}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && styles.chipTextSelected,
                      ]}
                    >
                      {seconds} 秒
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>地點與座標</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push('/favorite-locations')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="常用 GPS 座標"
          >
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>常用 GPS 座標</Text>
              <Text style={styles.rowSubtitle}>
                管理常用地點，編輯紀錄時可快速帶入座標
              </Text>
            </View>
            <View style={styles.rowTrailing}>
              <Text style={styles.rowCount}>
                {favorites.length > 0 ? `${favorites.length} 筆` : '尚未設定'}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </View>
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
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowTextGroup: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  rowSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  rowTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowCount: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  chevron: {
    fontSize: 22,
    lineHeight: 24,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  optionBlock: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  currentValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563EB',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
});
