import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Modal,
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

type ActivePicker = 'waitTime' | 'language' | null;

interface PickerOption<T extends string | number> {
  value: T;
  label: string;
  accessibilityLabel?: string;
}

interface OptionPickerModalProps<T extends string | number> {
  visible: boolean;
  title: string;
  closeLabel: string;
  options: PickerOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
  onClose: () => void;
}

function OptionPickerModal<T extends string | number>({
  visible,
  title,
  closeLabel,
  options,
  selectedValue,
  onSelect,
  onClose,
}: OptionPickerModalProps<T>) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.modalClose}>{closeLabel}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.modalOptionList}>
            {options.map((opt) => {
              const isSelected = opt.value === selectedValue;
              return (
                <TouchableOpacity
                  key={String(opt.value)}
                  style={[
                    styles.modalOptionItem,
                    isSelected && styles.modalOptionItemSelected,
                  ]}
                  onPress={() => onSelect(opt.value)}
                  activeOpacity={0.7}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={opt.accessibilityLabel ?? opt.label}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      isSelected && styles.modalOptionTextSelected,
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {isSelected ? (
                    <Text style={styles.modalOptionCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={onClose}
        />
      </View>
    </Modal>
  );
}

export default function SettingsScreen() {
  const { t, locale, setLocale } = useTranslation();
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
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
          <TouchableOpacity
            style={styles.row}
            onPress={() => setActivePicker('waitTime')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('settings.recordingWaitTime')}
          >
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>{t('settings.recordingWaitTime')}</Text>
              <Text style={styles.rowSubtitle}>
                {t('settings.recordingWaitTimeDesc')}
              </Text>
            </View>
            <View style={styles.rowTrailing}>
              <Text style={styles.currentValue}>
                {t('settings.secondsUnit', { seconds: recordingWaitSeconds })}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>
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
          <TouchableOpacity
            style={styles.row}
            onPress={() => setActivePicker('language')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('settings.language')}
          >
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>{t('settings.language')}</Text>
              <Text style={styles.rowSubtitle}>
                {t('settings.languageDesc')}
              </Text>
            </View>
            <View style={styles.rowTrailing}>
              <Text style={styles.currentValue}>
                {t(LOCALE_LABEL_KEYS[locale])}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>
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

      <OptionPickerModal
        visible={activePicker === 'waitTime'}
        title={t('settings.recordingWaitTime')}
        closeLabel={t('common.close')}
        options={RECORDING_WAIT_OPTIONS.map((seconds) => ({
          value: seconds,
          label: t('settings.secondsUnit', { seconds }),
          accessibilityLabel: t('settings.recordingWaitA11y', { seconds }),
        }))}
        selectedValue={recordingWaitSeconds}
        onSelect={(seconds) => {
          void setRecordingWaitSeconds(seconds);
          setActivePicker(null);
        }}
        onClose={() => setActivePicker(null)}
      />

      <OptionPickerModal
        visible={activePicker === 'language'}
        title={t('settings.language')}
        closeLabel={t('common.close')}
        options={SUPPORTED_LOCALES.map((optionLocale) => ({
          value: optionLocale,
          label: t(LOCALE_LABEL_KEYS[optionLocale]),
        }))}
        selectedValue={locale}
        onSelect={(optionLocale) => {
          void setLocale(optionLocale);
          setActivePicker(null);
        }}
        onClose={() => setActivePicker(null)}
      />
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
  currentValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563EB',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalBackdrop: {
    flex: 1,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  modalClose: {
    fontSize: 15,
    color: '#6B7280',
  },
  modalOptionList: {
    gap: 8,
  },
  modalOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalOptionItemSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  modalOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  modalOptionTextSelected: {
    color: '#2563EB',
  },
  modalOptionCheck: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563EB',
  },
});
