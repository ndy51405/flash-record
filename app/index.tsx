import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Linking,
  Platform,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '../src/components/EmptyState';
import { RecordCard } from '../src/components/RecordCard';
import {
  RecordEditorModal,
  type RecordEditorSavePayload,
} from '../src/components/RecordEditorModal';
import { RecordingOverlay } from '../src/components/RecordingOverlay';
import { ViewModeSwitcher } from '../src/components/ViewModeSwitcher';
import { useTranslation } from '../src/i18n';
import { useRecordStore } from '../src/store/useRecordStore';
import type { RecordItem, RecordSection } from '../src/types/record';
import {
  formatDayItineraryForClipboard,
  formatTimeHHMM,
  groupRecordsByDate,
} from '../src/utils/dateGrouping';

const SEARCH_DEBOUNCE_MS = 150;
const SNACKBAR_DURATION_MS = 3000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toLocalDateKey(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateKeyShort(dateKey: string): string {
  const [, m, d] = dateKey.split('-');
  return `${m}/${d}`;
}

function dateKeyToDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function MicGlyph() {
  return (
    <View style={styles.micGlyph}>
      <View style={styles.micHead} />
      <View style={styles.micArc} />
      <View style={styles.micStem} />
    </View>
  );
}

function GearGlyph() {
  return (
    <View style={styles.gearGlyph}>
      <View style={styles.gearTooth} />
      <View
        style={[styles.gearTooth, { transform: [{ rotate: '45deg' }] }]}
      />
      <View
        style={[styles.gearTooth, { transform: [{ rotate: '90deg' }] }]}
      />
      <View
        style={[styles.gearTooth, { transform: [{ rotate: '135deg' }] }]}
      />
      <View style={styles.gearBody} />
      <View style={styles.gearHole} />
    </View>
  );
}

function FunnelGlyph({ color = '#374151' }: { color?: string }) {
  return (
    <View style={styles.funnelGlyph}>
      <View style={[styles.funnelRim, { backgroundColor: color }]} />
      <View style={[styles.funnelCone, { borderTopColor: color }]} />
      <View style={[styles.funnelStem, { backgroundColor: color }]} />
    </View>
  );
}

function CopyGlyph({ color = '#374151' }: { color?: string }) {
  return (
    <View style={styles.copyGlyph}>
      <View style={[styles.copyBack, { borderColor: color }]} />
      <View style={[styles.copyFront, { borderColor: color }]} />
    </View>
  );
}

function CheckGlyph({ color = '#15803D' }: { color?: string }) {
  return (
    <View style={styles.checkGlyph}>
      <View style={[styles.checkMark, { borderColor: color }]} />
    </View>
  );
}

export default function HomeScreen() {
  const { t, locale } = useTranslation();
  const insets = useSafeAreaInsets();

  const records = useRecordStore((s) => s.records);
  const searchQuery = useRecordStore((s) => s.searchQuery);
  const isLoading = useRecordStore((s) => s.isLoading);
  const recordingState = useRecordStore((s) => s.recordingState);
  const partialTranscript = useRecordStore((s) => s.partialTranscript);
  const volumeLevel = useRecordStore((s) => s.volumeLevel);
  const micPermissionDenied = useRecordStore((s) => s.micPermissionDenied);
  const speechError = useRecordStore((s) => s.speechError);
  const lastSavedRecord = useRecordStore((s) => s.lastSavedRecord);

  const loadRecords = useRecordStore((s) => s.loadRecords);
  const setSearchQuery = useRecordStore((s) => s.setSearchQuery);
  const startVoiceSession = useRecordStore((s) => s.startVoiceSession);
  const finishVoiceSession = useRecordStore((s) => s.finishVoiceSession);
  const cancelVoiceSession = useRecordStore((s) => s.cancelVoiceSession);
  const addManualRecord = useRecordStore((s) => s.addManualRecord);
  const editRecord = useRecordStore((s) => s.editRecord);
  const removeRecord = useRecordStore((s) => s.removeRecord);
  const dismissSnackbar = useRecordStore((s) => s.dismissSnackbar);
  const clearSpeechError = useRecordStore((s) => s.clearSpeechError);
  const handleAppStateChange = useRecordStore((s) => s.handleAppStateChange);

  const [inputQuery, setInputQuery] = useState(searchQuery);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [showIosDatePicker, setShowIosDatePicker] = useState(false);
  const [collapsedDateKeys, setCollapsedDateKeys] = useState<
    Record<string, boolean>
  >({});
  const [copiedSectionKey, setCopiedSectionKey] = useState<string | null>(null);
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RecordItem | null>(null);
  const didMountSearchRef = useRef(false);
  const copySectionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // AppState lifecycle listener for warm resume (>30s background -> auto-record)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      handleAppStateChange(nextState);
    });
    return () => {
      subscription.remove();
    };
  }, [handleAppStateChange]);

  // Debounced search (150ms)
  useEffect(() => {
    if (!didMountSearchRef.current) {
      didMountSearchRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      setSearchQuery(inputQuery);
      void loadRecords(inputQuery);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [inputQuery, setSearchQuery, loadRecords]);

  // Auto-dismiss snackbar after 3s
  useEffect(() => {
    if (!lastSavedRecord) {
      return;
    }
    const timer = setTimeout(() => {
      dismissSnackbar();
    }, SNACKBAR_DURATION_MS);
    return () => clearTimeout(timer);
  }, [lastSavedRecord, dismissSnackbar]);

  const filteredRecords = useMemo(() => {
    if (!selectedDateKey) {
      return records;
    }
    return records.filter((r) => toLocalDateKey(r.occurredAt) === selectedDateKey);
  }, [records, selectedDateKey]);

  const rawSections: RecordSection[] = useMemo(
    () => groupRecordsByDate(filteredRecords, undefined, locale),
    [filteredRecords, locale],
  );

  const sections: RecordSection[] = useMemo(
    () =>
      rawSections.map((section) =>
        collapsedDateKeys[section.dateKey]
          ? { ...section, data: [] }
          : section,
      ),
    [rawSections, collapsedDateKeys],
  );

  useEffect(() => {
    return () => {
      if (copySectionTimerRef.current) {
        clearTimeout(copySectionTimerRef.current);
      }
    };
  }, []);

  const handleToggleSectionCollapse = useCallback((dateKey: string) => {
    setCollapsedDateKeys((prev) => ({
      ...prev,
      [dateKey]: !prev[dateKey],
    }));
  }, []);

  const handleCopySection = useCallback(
    async (dateKey: string) => {
      const target = rawSections.find((s) => s.dateKey === dateKey);
      if (!target || target.data.length === 0) {
        return;
      }
      const formatted = formatDayItineraryForClipboard(target.data);
      await Clipboard.setStringAsync(formatted);
      setCopiedSectionKey(dateKey);
      if (copySectionTimerRef.current) {
        clearTimeout(copySectionTimerRef.current);
      }
      copySectionTimerRef.current = setTimeout(() => {
        setCopiedSectionKey(null);
      }, 1500);
    },
    [rawSections],
  );

  const handleOpenDatePicker = useCallback(() => {
    const current = selectedDateKey ? dateKeyToDate(selectedDateKey) : new Date();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        onValueChange: (_event, date) => {
          if (date) {
            setSelectedDateKey(toLocalDateKey(date.getTime()));
          }
        },
      });
    } else {
      setShowIosDatePicker((prev) => !prev);
    }
  }, [selectedDateKey]);

  const handleOpenManualAdd = useCallback(() => {
    if (recordingState === 'listening') {
      cancelVoiceSession();
    }
    clearSpeechError();
    setEditingRecord(null);
    setEditorVisible(true);
  }, [recordingState, cancelVoiceSession, clearSpeechError]);

  const handleOpenEdit = useCallback((record: RecordItem) => {
    setEditingRecord(record);
    setEditorVisible(true);
  }, []);

  const handleSaveEditor = useCallback(
    async (payload: RecordEditorSavePayload) => {
      const locationPatch =
        payload.locationStatus !== undefined
          ? {
              latitude: payload.latitude ?? null,
              longitude: payload.longitude ?? null,
              accuracy: payload.accuracy ?? null,
              locationCapturedAt: payload.locationCapturedAt ?? null,
              locationStatus: payload.locationStatus,
            }
          : undefined;

      if (payload.id) {
        await editRecord(payload.id, {
          content: payload.content,
          occurredAt: payload.occurredAt,
          isTimeSpecified: payload.isTimeSpecified,
          ...locationPatch,
        });
      } else {
        await addManualRecord(
          payload.content,
          payload.occurredAt,
          payload.isTimeSpecified,
          locationPatch,
        );
      }
    },
    [editRecord, addManualRecord],
  );

  const handleEditFromSnackbar = useCallback(() => {
    if (!lastSavedRecord) {
      return;
    }
    const target = lastSavedRecord;
    dismissSnackbar();
    setEditingRecord(target);
    setEditorVisible(true);
  }, [lastSavedRecord, dismissSnackbar]);

  const emptyVariant =
    searchQuery.trim().length > 0 || selectedDateKey !== null
      ? 'search'
      : micPermissionDenied
        ? 'micDenied'
        : 'empty';

  const showListeningOverlay = recordingState === 'listening';
  const showSnackbar = lastSavedRecord !== null && !showListeningOverlay;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Minimal top search & action bar */}
      <View style={styles.topBar}>
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            value={inputQuery}
            onChangeText={setInputQuery}
            placeholder={t('home.searchPlaceholder')}
            placeholderTextColor="#9CA3AF"
            returnKeyType="search"
            clearButtonMode="never"
          />
          {inputQuery.length > 0 ? (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setInputQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel={t('home.clearSearchA11y')}
            >
              <Text style={styles.clearButtonText}>×</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View
          style={[
            styles.dateFilterGroup,
            selectedDateKey !== null && styles.dateFilterGroupActive,
          ]}
        >
          <TouchableOpacity
            style={styles.dateFilterButton}
            onPress={handleOpenDatePicker}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={t('home.dateFilterA11y')}
          >
            <FunnelGlyph color={selectedDateKey !== null ? '#2563EB' : '#374151'} />
            {selectedDateKey ? (
              <Text
                style={[styles.dateFilterText, styles.dateFilterTextActive]}
                numberOfLines={1}
              >
                {formatDateKeyShort(selectedDateKey)}
              </Text>
            ) : null}
          </TouchableOpacity>
          {selectedDateKey !== null ? (
            <TouchableOpacity
              style={styles.dateFilterClearButton}
              onPress={() => {
                setSelectedDateKey(null);
                setShowIosDatePicker(false);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={t('home.clearDateFilterA11y')}
            >
              <Text style={styles.dateFilterClearText}>×</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleOpenManualAdd}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={t('home.manualAddA11y')}
        >
          <Text style={styles.iconText}>+</Text>
        </TouchableOpacity>
      </View>

      {Platform.OS === 'ios' && showIosDatePicker ? (
        <View style={styles.iosDatePickerBar}>
          <DateTimePicker
            value={selectedDateKey ? dateKeyToDate(selectedDateKey) : new Date()}
            mode="date"
            display="compact"
            locale={locale}
            onChange={(_event, date) => {
              if (date) {
                setSelectedDateKey(toLocalDateKey(date.getTime()));
              }
            }}
          />
          <TouchableOpacity
            onPress={() => setShowIosDatePicker(false)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.iosDatePickerDone}>{t('common.done')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Compact mic denied strip when records already exist */}
      {micPermissionDenied && records.length > 0 ? (
        <View style={styles.compactBanner}>
          <Text style={styles.compactBannerText}>{t('home.micDeniedBanner')}</Text>
          <TouchableOpacity
            style={styles.compactBannerAction}
            onPress={() => {
              void Linking.openSettings();
            }}
            activeOpacity={0.75}
          >
            <Text style={styles.compactBannerActionText}>{t('common.settings')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Compact speech error strip */}
      {speechError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText} numberOfLines={2}>
            {speechError}
          </Text>
          <TouchableOpacity
            style={styles.errorAction}
            onPress={handleOpenManualAdd}
            activeOpacity={0.75}
          >
            <Text style={styles.errorActionText}>{t('common.manualInput')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={clearSpeechError}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel={t('home.dismissErrorA11y')}
          >
            <Text style={styles.errorDismissText}>×</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Timeline */}
      <SectionList<RecordItem, RecordSection>
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <RecordCard record={item} onPress={handleOpenEdit} />
        )}
        renderSectionHeader={({ section }) => {
          const isCollapsed = !!collapsedDateKeys[section.dateKey];
          const isCopied = copiedSectionKey === section.dateKey;
          return (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>{section.title}</Text>
              <View style={styles.sectionHeaderActions}>
                <TouchableOpacity
                  style={styles.sectionActionChip}
                  onPress={() => {
                    void handleCopySection(section.dateKey);
                  }}
                  activeOpacity={0.6}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isCopied ? t('common.copied') : t('home.copyItineraryA11y')
                  }
                >
                  {isCopied ? (
                    <CheckGlyph color="#15803D" />
                  ) : (
                    <CopyGlyph color="#4B5563" />
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.sectionActionChip}
                  onPress={() => handleToggleSectionCollapse(section.dateKey)}
                  activeOpacity={0.6}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isCollapsed
                      ? t('home.expandSectionA11y')
                      : t('home.collapseSectionA11y')
                  }
                >
                  <Text style={styles.sectionActionChipText}>
                    {isCollapsed ? '▸' : '▾'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          !isLoading ? (
            <EmptyState
              variant={emptyVariant}
              onOpenManualAdd={handleOpenManualAdd}
            />
          ) : undefined
        }
        contentContainerStyle={[
          styles.listContent,
          sections.length === 0 && styles.listContentEmpty,
        ]}
        stickySectionHeadersEnabled
        keyboardShouldPersistTaps="handled"
      />

      {/* Bottom Snackbar on save */}
      {showSnackbar ? (
        <View
          style={[
            styles.snackbar,
            { bottom: Math.max(insets.bottom, 16) + 8 },
          ]}
        >
          <Text style={styles.snackbarText} numberOfLines={1}>
            {t('home.savedSnackbar', { time: formatTimeHHMM(lastSavedRecord.occurredAt) })}
          </Text>
          <TouchableOpacity
            onPress={handleEditFromSnackbar}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.snackbarAction}>{t('common.edit')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Bottom-left Map / List switcher */}
      {!showListeningOverlay ? (
        <ViewModeSwitcher
          activeMode="list"
          bottomOffset={Math.max(insets.bottom, 16) + (showSnackbar ? 68 : 14)}
        />
      ) : null}

      {/* Floating Mic FAB */}
      {!showListeningOverlay ? (
        <TouchableOpacity
          style={[
            styles.fab,
            { bottom: Math.max(insets.bottom, 16) + (showSnackbar ? 68 : 8) },
          ]}
          onPress={() => {
            void startVoiceSession();
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={t('home.startVoiceA11y')}
        >
          <MicGlyph />
        </TouchableOpacity>
      ) : null}

      {/* Bottom-right Settings button */}
      {!showListeningOverlay ? (
        <TouchableOpacity
          style={[
            styles.settingsButton,
            { bottom: Math.max(insets.bottom, 16) + (showSnackbar ? 68 : 14) },
          ]}
          onPress={() => {
            router.push('/settings');
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={t('home.settingsA11y')}
        >
          <GearGlyph />
        </TouchableOpacity>
      ) : null}

      {/* Minimal Recording Overlay */}
      <RecordingOverlay
        visible={showListeningOverlay}
        partialTranscript={partialTranscript}
        volumeLevel={volumeLevel}
        onCancel={cancelVoiceSession}
        onFinish={finishVoiceSession}
      />

      {/* Edit / Manual Add Modal */}
      <RecordEditorModal
        visible={editorVisible}
        record={editingRecord}
        onClose={() => setEditorVisible(false)}
        onSave={handleSaveEditor}
        onDelete={removeRecord}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    paddingVertical: 0,
  },
  clearButton: {
    marginLeft: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    fontSize: 14,
    lineHeight: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 19,
    fontWeight: '600',
    color: '#374151',
  },
  dateFilterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    gap: 4,
  },
  dateFilterGroupActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
  },
  dateFilterButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    gap: 5,
  },
  dateFilterText: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: '#374151',
  },
  dateFilterTextActive: {
    color: '#2563EB',
  },
  dateFilterClearButton: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateFilterClearText: {
    fontSize: 13,
    lineHeight: 15,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  iosDatePickerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  iosDatePickerDone: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  compactBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FEF3C7',
  },
  compactBannerText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#92400E',
  },
  compactBannerAction: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F59E0B',
  },
  compactBannerActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#FEF2F2',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#991B1B',
  },
  errorAction: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#DC2626',
  },
  errorActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  errorDismissText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#991B1B',
    paddingHorizontal: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  sectionHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionActionChip: {
    minWidth: 28,
    height: 26,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionActionChipText: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '600',
    color: '#4B5563',
  },
  listContent: {
    paddingBottom: 112,
  },
  listContentEmpty: {
    flexGrow: 1,
  },
  snackbar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 20,
  },
  snackbarText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
    marginRight: 12,
  },
  snackbarAction: {
    fontSize: 14,
    fontWeight: '700',
    color: '#60A5FA',
  },
  fab: {
    position: 'absolute',
    alignSelf: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 15,
  },
  micGlyph: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  micHead: {
    width: 10,
    height: 15,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  micArc: {
    width: 18,
    height: 10,
    marginTop: -6,
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: '#FFFFFF',
  },
  micStem: {
    width: 2,
    height: 4,
    backgroundColor: '#FFFFFF',
  },
  settingsButton: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 15,
  },
  gearGlyph: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearTooth: {
    position: 'absolute',
    width: 4,
    height: 20,
    borderRadius: 1.5,
    backgroundColor: '#374151',
  },
  gearBody: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#374151',
  },
  gearHole: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  funnelGlyph: {
    width: 16,
    height: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  funnelRim: {
    width: 14,
    height: 2,
    borderRadius: 1,
  },
  funnelCone: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -0.5,
  },
  funnelStem: {
    width: 3,
    height: 5,
    marginTop: -1,
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 1,
  },
  copyGlyph: {
    width: 17,
    height: 17,
  },
  copyBack: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 10.5,
    height: 11.5,
    borderWidth: 1.7,
    borderRadius: 2,
  },
  copyFront: {
    position: 'absolute',
    bottom: 1,
    left: 1,
    width: 10.5,
    height: 11.5,
    borderWidth: 1.7,
    borderRadius: 2,
    backgroundColor: '#F9FAFB',
  },
  checkGlyph: {
    width: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    width: 11,
    height: 6,
    borderLeftWidth: 2.2,
    borderBottomWidth: 2.2,
    transform: [{ rotate: '-45deg' }],
    marginTop: -2,
  },
});
