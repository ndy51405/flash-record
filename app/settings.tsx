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

export default function SettingsScreen() {
  const favorites = useFavoriteLocationStore((s) => s.favorites);
  const isLoaded = useFavoriteLocationStore((s) => s.isLoaded);
  const loadFavorites = useFavoriteLocationStore((s) => s.loadFavorites);

  useEffect(() => {
    if (!isLoaded) {
      void loadFavorites();
    }
  }, [isLoaded, loadFavorites]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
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
});
