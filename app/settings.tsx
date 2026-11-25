import { router } from 'expo-router';
import React, { useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SUPPORTED_LOCALES, useTranslation, type AppLocale } from '../src/i18n';
import { useFavoriteLocationStore } from '../src/store/useFavoriteLocationStore';
import {
  RECORDING_WAIT_OPTIONS,
  useSettingsStore,
} from '../src/store/useSettingsStore';

const LOCALE_LABEL_KEYS: Record<AppLocale, 'settings.localeZhTW' | 'settings.localeEn'> = {
  'zh-TW': 'settings.localeZhTW',
  en: 'settings.localeEn',
};

export default function SettingsScreen() {
  const { t, locale, setLocale } = useTranslation();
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
        <Text style={styles.heading}>{t('settings.recordingSection')}</Text>
        <View style={styles.card}>
          <View style={styles.optionBlock}>
            <View style={styles.optionHeader}>
              <Text style={styles.rowTitle}>{t('settings.recordingWaitTime')}</Text>
              <Text style={styles.currentValue}>
                {t('settings.secondsUnit', { seconds: recordingWaitSeconds })}
              </Text>
            </View>
            <Text style={styles.rowSubtitle}>
              {t('settings.recordingWaitTimeDesc')}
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
                    accessibilityLabel={t('settings.recordingWaitA11y', { seconds })}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && styles.chipTextSelected,
                      ]}
                    >
                      {t('settings.secondsUnit', { seconds })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>{t('settings.locationSection')}</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push('/favorite-locations')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('settings.favoriteLocations')}
          >
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>{t('settings.favoriteLocations')}</Text>
              <Text style={styles.rowSubtitle}>
                {t('settings.favoriteLocationsDesc')}
              </Text>
            </View>
            <View style={styles.rowTrailing}>
              <Text style={styles.rowCount}>
                {favorites.length > 0
                  ? t('settings.favoriteCount', { count: favorites.length })
                  : t('settings.notConfigured')}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>{t('settings.languageSection')}</Text>
        <View style={styles.card}>
          <View style={styles.optionBlock}>
            <View style={styles.optionHeader}>
              <Text style={styles.rowTitle}>{t('settings.language')}</Text>
              <Text style={styles.currentValue}>
                {t(LOCALE_LABEL_KEYS[locale])}
              </Text>
            </View>
            <Text style={styles.rowSubtitle}>
              {t('settings.languageDesc')}
            </Text>
            <View style={styles.chipRow}>
              {SUPPORTED_LOCALES.map((optionLocale) => {
                const isSelected = locale === optionLocale;
                const label = t(LOCALE_LABEL_KEYS[optionLocale]);
                return (
                  <TouchableOpacity
                    key={optionLocale}
                    style={[
                      styles.chip,
                      isSelected && styles.chipSelected,
                    ]}
                    onPress={() => void setLocale(optionLocale)}
                    activeOpacity={0.75}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={label}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && styles.chipTextSelected,
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>{t('settings.helpSection')}</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push('/help')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('nav.help')}
          >
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>{t('nav.help')}</Text>
              <Text style={styles.rowSubtitle}>{t('settings.helpDesc')}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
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
