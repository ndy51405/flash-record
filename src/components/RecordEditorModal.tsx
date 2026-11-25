import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { FavoriteLocation } from '../db/favoriteLocationRepository';
import { useTranslation } from '../i18n';
import { captureCurrentLocationOnce } from '../services/locationService';
import { useFavoriteLocationStore } from '../store/useFavoriteLocationStore';
import type { LocationStatus, RecordItem } from '../types/record';
import { formatTimeHHMM } from '../utils/dateGrouping';
import {
  formatGpsCoordinates,
  parseGpsCoordinateInput,
} from '../utils/gpsCoordinates';
import {
  ClipboardPasteGlyph,
  FavoriteBookmarkGlyph,
  GpsTargetGlyph,
  MapPinGlyph,
} from './GpsActionIcons';
import { MapPickerModal } from './MapPickerModal';

const MAX_CONTENT_LENGTH = 100;
const SNACKBAR_DURATION_MS = 3000;

export interface RecordEditorSavePayload {
  id?: string;
  content: string;
  occurredAt: number;
  isTimeSpecified: boolean;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  locationCapturedAt?: number | null;
  locationStatus?: LocationStatus;
}

export interface RecordEditorModalProps {
  visible: boolean;
  record: RecordItem | null;
  onClose: () => void;
  onSave: (payload: RecordEditorSavePayload) => Promise<void> | void;
  onDelete?: (id: string) => Promise<void> | void;
}

function formatDateYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

export function RecordEditorModal({
  visible,
  record,
  onClose,
  onSave,
  onDelete,
}: RecordEditorModalProps) {
  const { t, locale } = useTranslation();
  const insets = useSafeAreaInsets();
  const favorites = useFavoriteLocationStore((s) => s.favorites);
  const favoritesLoaded = useFavoriteLocationStore((s) => s.isLoaded);
  const loadFavorites = useFavoriteLocationStore((s) => s.loadFavorites);

  const [content, setContent] = useState('');
  const [occurredAt, setOccurredAt] = useState<Date>(() => new Date());
  const [hasTimeChanged, setHasTimeChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [draftLatitude, setDraftLatitude] = useState<number | null>(null);
  const [draftLongitude, setDraftLongitude] = useState<number | null>(null);
  const [draftAccuracy, setDraftAccuracy] = useState<number | null>(null);
  const [draftLocationCapturedAt, setDraftLocationCapturedAt] = useState<
    number | null
  >(null);
  const [draftLocationStatus, setDraftLocationStatus] =
    useState<LocationStatus>('unavailable');
  const [hasLocationChanged, setHasLocationChanged] = useState(false);
  const [isFetchingGps, setIsFetchingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsErrorReason, setGpsErrorReason] = useState<
    'permission_denied' | 'services_disabled' | 'unavailable' | null
  >(null);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);
  const [favoritesModalVisible, setFavoritesModalVisible] = useState(false);
  const [pasteSnackbarError, setPasteSnackbarError] = useState<string | null>(
    null,
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snackbarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      if (!favoritesLoaded) {
        void loadFavorites();
      }
      if (record) {
        setContent(record.content);
        setOccurredAt(new Date(record.occurredAt));
        setDraftLatitude(record.latitude);
        setDraftLongitude(record.longitude);
        setDraftAccuracy(record.accuracy);
        setDraftLocationCapturedAt(record.locationCapturedAt);
        setDraftLocationStatus(record.locationStatus);
      } else {
        setContent('');
        setOccurredAt(new Date());
        setDraftLatitude(null);
        setDraftLongitude(null);
        setDraftAccuracy(null);
        setDraftLocationCapturedAt(null);
        setDraftLocationStatus('unavailable');
      }
      setHasTimeChanged(false);
      setHasLocationChanged(false);
      setIsSaving(false);
      setCopiedCoords(false);
      setIsFetchingGps(false);
      setGpsError(null);
      setGpsErrorReason(null);
      setMapPickerVisible(false);
      setFavoritesModalVisible(false);
      setPasteSnackbarError(null);
    }
  }, [visible, record, favoritesLoaded, loadFavorites]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      if (snackbarTimerRef.current) {
        clearTimeout(snackbarTimerRef.current);
      }
    };
  }, []);

  const openAndroidPicker = (mode: 'date' | 'time') => {
    DateTimePickerAndroid.open({
      value: occurredAt,
      mode,
      is24Hour: true,
      onValueChange: (_event, selectedDate) => {
        if (!selectedDate) {
          return;
        }
        setOccurredAt((prev) => {
          const next = new Date(prev);
          if (mode === 'date') {
            next.setFullYear(
              selectedDate.getFullYear(),
              selectedDate.getMonth(),
              selectedDate.getDate(),
            );
          } else {
            next.setHours(
              selectedDate.getHours(),
              selectedDate.getMinutes(),
              0,
              0,
            );
          }
          return next;
        });
        setHasTimeChanged(true);
      },
    });
  };

  const handleSave = async () => {
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > MAX_CONTENT_LENGTH || isSaving) {
      return;
    }

    const resolvedLocationPatch = hasLocationChanged
      ? {
          latitude: draftLatitude,
          longitude: draftLongitude,
          accuracy: draftAccuracy,
          locationCapturedAt: draftLocationCapturedAt,
          locationStatus: draftLocationStatus,
        }
      : undefined;

    setIsSaving(true);
    try {
      await onSave({
        id: record?.id,
        content: trimmed,
        occurredAt: occurredAt.getTime(),
        isTimeSpecified: record
          ? record.isTimeSpecified || hasTimeChanged
          : hasTimeChanged,
        ...(resolvedLocationPatch ?? {}),
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!record || !onDelete) {
      return;
    }
    Alert.alert(
      t('editor.deleteConfirmTitle'),
      t('editor.deleteConfirmMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => {
            void Promise.resolve(onDelete(record.id)).then(() => {
              onClose();
            });
          },
        },
      ],
    );
  };

  const handleCopyCoords = async () => {
    if (draftLatitude === null || draftLongitude === null) {
      return;
    }
    const text = `${draftLatitude.toFixed(6)}, ${draftLongitude.toFixed(6)}`;
    await Clipboard.setStringAsync(text);
    setCopiedCoords(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedCoords(false);
    }, 1500);
  };

  const handleFetchCurrentGps = async () => {
    if (isFetchingGps) {
      return;
    }
    setIsFetchingGps(true);
    setGpsError(null);
    setGpsErrorReason(null);
    try {
      const result = await captureCurrentLocationOnce();
      if (
        result.ok &&
        result.snapshot.latitude !== null &&
        result.snapshot.longitude !== null
      ) {
        setDraftLatitude(result.snapshot.latitude);
        setDraftLongitude(result.snapshot.longitude);
        setDraftAccuracy(result.snapshot.accuracy);
        setDraftLocationCapturedAt(
          result.snapshot.locationCapturedAt ?? Date.now(),
        );
        setDraftLocationStatus(result.snapshot.locationStatus);
        setHasLocationChanged(true);
      } else {
        setGpsError(result.message ?? t('editor.fetchGpsFailed'));
        setGpsErrorReason(result.reason ?? 'unavailable');
      }
    } catch {
      setGpsError(t('editor.fetchGpsFailed'));
      setGpsErrorReason('unavailable');
    } finally {
      setIsFetchingGps(false);
    }
  };

  const showPasteSnackbar = (message: string) => {
    setPasteSnackbarError(message);
    if (snackbarTimerRef.current) {
      clearTimeout(snackbarTimerRef.current);
    }
    snackbarTimerRef.current = setTimeout(() => {
      setPasteSnackbarError(null);
    }, SNACKBAR_DURATION_MS);
  };

  const applyManualCoords = (lat: number, lng: number) => {
    setDraftLatitude(lat);
    setDraftLongitude(lng);
    setDraftAccuracy(null);
    setDraftLocationCapturedAt(Date.now());
    setDraftLocationStatus('manual');
    setHasLocationChanged(true);
    setGpsError(null);
    setGpsErrorReason(null);
  };

  const handleMapConfirm = (lat: number, lng: number) => {
    applyManualCoords(lat, lng);
    setMapPickerVisible(false);
  };

  const handleSelectFavorite = (fav: FavoriteLocation) => {
    applyManualCoords(fav.latitude, fav.longitude);
    setFavoritesModalVisible(false);
  };

  const handlePasteGps = async () => {
    const raw = await Clipboard.getStringAsync();
    const trimmed = raw.trim();
    if (!trimmed) {
      showPasteSnackbar(t('editor.pasteEmptyClipboard'));
      return;
    }
    const parsed = parseGpsCoordinateInput(trimmed);
    if (!parsed.valid) {
      showPasteSnackbar(parsed.error);
      return;
    }
    applyManualCoords(parsed.latitude, parsed.longitude);
  };

  const trimmedContentLength = content.trim().length;
  const canSave =
    trimmedContentLength > 0 &&
    trimmedContentLength <= MAX_CONTENT_LENGTH &&
    !isSaving;
  const hasCoords = draftLatitude !== null && draftLongitude !== null;
  const showPermissionSettings =
    !hasCoords &&
    (gpsErrorReason === 'permission_denied' ||
      (!hasLocationChanged && record?.locationStatus === 'denied'));

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView style={styles.overlay} behavior="padding">
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={onClose}
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 16) + 8 },
          ]}
        >
          <View style={styles.header}>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.headerCancel}>{t('common.cancel')}</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {record ? t('editor.editTitle') : t('editor.addTitle')}
            </Text>
            <TouchableOpacity
              onPress={() => {
                void handleSave();
              }}
              disabled={!canSave}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text
                style={[
                  styles.headerSave,
                  !canSave && styles.headerSaveDisabled,
                ]}
              >
                {t('common.save')}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.sheetBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={styles.contentInputWrapper}>
              <TextInput
                style={styles.textInput}
                value={content}
                onChangeText={setContent}
                placeholder={t('editor.contentPlaceholder')}
                placeholderTextColor="#9CA3AF"
                multiline
                maxLength={MAX_CONTENT_LENGTH}
                autoFocus={!record}
                textAlignVertical="top"
              />
              <Text
                style={[
                  styles.charCounter,
                  content.length >= MAX_CONTENT_LENGTH &&
                    styles.charCounterLimit,
                ]}
              >
                {content.length}/{MAX_CONTENT_LENGTH}
              </Text>
            </View>

          <View style={styles.row}>
            <Text style={styles.rowLabel}>{t('editor.eventTime')}</Text>
            {Platform.OS === 'android' ? (
              <View style={styles.pickerChips}>
                <TouchableOpacity
                  style={styles.chip}
                  onPress={() => openAndroidPicker('date')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.chipText}>
                    {formatDateYMD(occurredAt)}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.chip}
                  onPress={() => openAndroidPicker('time')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.chipText}>
                    {formatTimeHHMM(occurredAt.getTime())}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.pickerChips}>
                <DateTimePicker
                  value={occurredAt}
                  mode="date"
                  display="compact"
                  locale={locale}
                  onValueChange={(_event, date) => {
                    setOccurredAt((prev) => {
                      const next = new Date(prev);
                      next.setFullYear(
                        date.getFullYear(),
                        date.getMonth(),
                        date.getDate(),
                      );
                      return next;
                    });
                    setHasTimeChanged(true);
                  }}
                />
                <DateTimePicker
                  value={occurredAt}
                  mode="time"
                  display="compact"
                  locale={locale}
                  onValueChange={(_event, date) => {
                    setOccurredAt((prev) => {
                      const next = new Date(prev);
                      next.setHours(date.getHours(), date.getMinutes(), 0, 0);
                      return next;
                    });
                    setHasTimeChanged(true);
                  }}
                />
              </View>
            )}
          </View>

          <View style={styles.gpsSection}>
            <View style={styles.row}>
              <View style={styles.coordInfo}>
                <Text style={styles.rowLabel}>{t('editor.gpsCoordinates')}</Text>
                {hasCoords ? (
                  <Text style={styles.coordText}>
                    {draftLatitude!.toFixed(6)}, {draftLongitude!.toFixed(6)}
                    {draftAccuracy !== null
                      ? ` (±${Math.round(draftAccuracy)}m)`
                      : draftLocationStatus === 'manual'
                        ? t('editor.gpsManualSuffix')
                        : ''}
                  </Text>
                ) : (
                  <Text style={styles.mutedLabel}>
                    {t('editor.gpsNotRecorded')}
                  </Text>
                )}
              </View>
              {hasCoords ? (
                <TouchableOpacity
                  style={styles.chip}
                  onPress={() => {
                    void handleCopyCoords();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.chipText}>
                    {copiedCoords ? t('common.copied') : t('common.copy')}
                  </Text>
                </TouchableOpacity>
              ) : showPermissionSettings ? (
                <TouchableOpacity
                  style={styles.chip}
                  onPress={() => {
                    void Linking.openSettings();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.chipText}>{t('common.openSettings')}</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.gpsGrid}>
              <View style={styles.gpsActions}>
                <TouchableOpacity
                  style={[
                    styles.gpsActionButton,
                    isFetchingGps && styles.gpsActionButtonDisabled,
                  ]}
                  onPress={() => {
                    void handleFetchCurrentGps();
                  }}
                  disabled={isFetchingGps}
                  activeOpacity={0.75}
                >
                  {isFetchingGps ? (
                    <ActivityIndicator size="small" color="#2563EB" />
                  ) : (
                    <GpsTargetGlyph />
                  )}
                  <Text style={styles.gpsActionButtonText} numberOfLines={1}>
                    {isFetchingGps
                      ? t('editor.locating')
                      : t('editor.fetchCurrentGps')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.gpsActionButton}
                  onPress={() => setMapPickerVisible(true)}
                  activeOpacity={0.75}
                >
                  <MapPinGlyph />
                  <Text style={styles.gpsActionButtonText} numberOfLines={1}>
                    {t('editor.pickOnMap')}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.gpsActions}>
                <TouchableOpacity
                  style={styles.gpsActionButton}
                  onPress={() => setFavoritesModalVisible(true)}
                  activeOpacity={0.75}
                >
                  <FavoriteBookmarkGlyph />
                  <Text style={styles.gpsActionButtonText} numberOfLines={1}>
                    {t('editor.favoriteLocationsLabel')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.gpsActionButton}
                  onPress={() => {
                    void handlePasteGps();
                  }}
                  activeOpacity={0.75}
                >
                  <ClipboardPasteGlyph />
                  <Text style={styles.gpsActionButtonText} numberOfLines={1}>
                    {t('common.paste')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {gpsError ? (
              <Text style={styles.gpsErrorText}>{gpsError}</Text>
            ) : null}
          </View>

          {record && onDelete ? (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDeletePress}
              activeOpacity={0.75}
            >
              <Text style={styles.deleteButtonText}>
                {t('editor.deleteRecord')}
              </Text>
            </TouchableOpacity>
          ) : null}
          </ScrollView>
        </View>
        {pasteSnackbarError ? (
          <View
            style={[
              styles.snackbar,
              { bottom: Math.max(insets.bottom, 16) + 12 },
            ]}
            accessibilityLiveRegion="polite"
          >
            <Text style={styles.snackbarText}>{pasteSnackbarError}</Text>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      <Modal
        visible={favoritesModalVisible}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={() => setFavoritesModalVisible(false)}
      >
        <View style={styles.favModalOverlay}>
          <TouchableOpacity
            style={styles.dismissArea}
            activeOpacity={1}
            onPress={() => setFavoritesModalVisible(false)}
          />
          <View style={styles.favModalCard}>
            <View style={styles.favModalHeader}>
              <Text style={styles.favModalTitle}>
                {t('editor.selectFavoriteTitle')}
              </Text>
              <TouchableOpacity
                onPress={() => setFavoritesModalVisible(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.headerCancel}>{t('common.close')}</Text>
              </TouchableOpacity>
            </View>
            {favorites.length === 0 ? (
              <Text style={styles.favModalEmpty}>
                {t('editor.noFavorites')}
              </Text>
            ) : (
              <ScrollView
                style={styles.favModalList}
                contentContainerStyle={styles.favModalListContent}
                showsVerticalScrollIndicator={false}
              >
                {favorites.map((fav) => (
                  <TouchableOpacity
                    key={fav.id}
                    style={styles.favModalItem}
                    onPress={() => handleSelectFavorite(fav)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={t('editor.applyFavoriteA11y', {
                      name: fav.name,
                    })}
                  >
                    <Text style={styles.favModalItemName} numberOfLines={1}>
                      {fav.name}
                    </Text>
                    <Text style={styles.favModalItemCoords}>
                      {formatGpsCoordinates(fav.latitude, fav.longitude)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
          <TouchableOpacity
            style={styles.dismissArea}
            activeOpacity={1}
            onPress={() => setFavoritesModalVisible(false)}
          />
        </View>
      </Modal>

      <MapPickerModal
        visible={mapPickerVisible}
        initialLatitude={draftLatitude}
        initialLongitude={draftLongitude}
        onConfirm={handleMapConfirm}
        onCancel={() => setMapPickerVisible(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17, 24, 39, 0.35)',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
    maxHeight: '88%',
    gap: 16,
  },
  sheetBody: {
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerCancel: {
    fontSize: 16,
    color: '#6B7280',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  headerSave: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563EB',
  },
  headerSaveDisabled: {
    color: '#9CA3AF',
  },
  contentInputWrapper: {
    gap: 4,
  },
  textInput: {
    minHeight: 96,
    maxHeight: 180,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 22,
    color: '#111827',
  },
  charCounter: {
    alignSelf: 'flex-end',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    color: '#6B7280',
  },
  charCounterLimit: {
    color: '#DC2626',
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  mutedLabel: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  pickerChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: '#111827',
  },
  coordInfo: {
    flex: 1,
    gap: 2,
  },
  coordText: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    color: '#6B7280',
  },
  gpsSection: {
    gap: 10,
  },
  gpsGrid: {
    gap: 10,
  },
  gpsActions: {
    flexDirection: 'row',
    gap: 10,
  },
  gpsActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  gpsActionButtonDisabled: {
    opacity: 0.7,
  },
  gpsActionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  gpsErrorText: {
    fontSize: 12,
    color: '#DC2626',
  },
  snackbar: {
    position: 'absolute',
    left: 20,
    right: 20,
    borderRadius: 12,
    backgroundColor: '#991B1B',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  snackbarText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  favModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  favModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    maxHeight: '60%',
    gap: 12,
  },
  favModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  favModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  favModalEmpty: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 20,
  },
  favModalList: {
    maxHeight: 280,
  },
  favModalListContent: {
    gap: 8,
  },
  favModalItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 2,
  },
  favModalItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  favModalItemCoords: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    color: '#6B7280',
  },
  deleteButton: {
    marginTop: 4,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#DC2626',
  },
});
