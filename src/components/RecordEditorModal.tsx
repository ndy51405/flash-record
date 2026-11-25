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
import { MapPickerModal } from './MapPickerModal';

const MAX_CONTENT_LENGTH = 100;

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
  const [gpsInputText, setGpsInputText] = useState('');
  const [isManualGpsTextDirty, setIsManualGpsTextDirty] = useState(false);
  const [gpsInputError, setGpsInputError] = useState<string | null>(null);
  const [isFetchingGps, setIsFetchingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsErrorReason, setGpsErrorReason] = useState<
    'permission_denied' | 'services_disabled' | 'unavailable' | null
  >(null);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
        setGpsInputText(
          record.latitude !== null && record.longitude !== null
            ? formatGpsCoordinates(record.latitude, record.longitude)
            : '',
        );
      } else {
        setContent('');
        setOccurredAt(new Date());
        setDraftLatitude(null);
        setDraftLongitude(null);
        setDraftAccuracy(null);
        setDraftLocationCapturedAt(null);
        setDraftLocationStatus('unavailable');
        setGpsInputText('');
      }
      setHasTimeChanged(false);
      setHasLocationChanged(false);
      setIsManualGpsTextDirty(false);
      setGpsInputError(null);
      setIsSaving(false);
      setCopiedCoords(false);
      setIsFetchingGps(false);
      setGpsError(null);
      setGpsErrorReason(null);
      setMapPickerVisible(false);
    }
  }, [visible, record, favoritesLoaded, loadFavorites]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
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

    let resolvedLocationPatch:
      | {
          latitude: number | null;
          longitude: number | null;
          accuracy: number | null;
          locationCapturedAt: number | null;
          locationStatus: LocationStatus;
        }
      | undefined;

    if (isManualGpsTextDirty) {
      const trimmedGps = gpsInputText.trim();
      if (trimmedGps.length > 0) {
        const parsed = parseGpsCoordinateInput(trimmedGps);
        if (!parsed.valid) {
          setGpsInputError(parsed.error);
          return;
        }
        setGpsInputError(null);
        resolvedLocationPatch = {
          latitude: parsed.latitude,
          longitude: parsed.longitude,
          accuracy: null,
          locationCapturedAt: Date.now(),
          locationStatus: 'manual',
        };
      } else {
        setGpsInputError(null);
        resolvedLocationPatch = {
          latitude: null,
          longitude: null,
          accuracy: null,
          locationCapturedAt: null,
          locationStatus: 'unavailable',
        };
      }
    } else if (hasLocationChanged) {
      resolvedLocationPatch = {
        latitude: draftLatitude,
        longitude: draftLongitude,
        accuracy: draftAccuracy,
        locationCapturedAt: draftLocationCapturedAt,
        locationStatus: draftLocationStatus,
      };
    }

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
        setGpsInputText(
          formatGpsCoordinates(
            result.snapshot.latitude,
            result.snapshot.longitude,
          ),
        );
        setIsManualGpsTextDirty(false);
        setGpsInputError(null);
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

  const handleMapConfirm = (lat: number, lng: number) => {
    setDraftLatitude(lat);
    setDraftLongitude(lng);
    setDraftAccuracy(null);
    setDraftLocationCapturedAt(Date.now());
    setDraftLocationStatus('manual');
    setGpsInputText(formatGpsCoordinates(lat, lng));
    setIsManualGpsTextDirty(false);
    setGpsInputError(null);
    setHasLocationChanged(true);
    setGpsError(null);
    setGpsErrorReason(null);
    setMapPickerVisible(false);
  };

  const handleSelectFavorite = (fav: FavoriteLocation) => {
    setDraftLatitude(fav.latitude);
    setDraftLongitude(fav.longitude);
    setDraftAccuracy(null);
    setDraftLocationCapturedAt(Date.now());
    setDraftLocationStatus('manual');
    setGpsInputText(formatGpsCoordinates(fav.latitude, fav.longitude));
    setIsManualGpsTextDirty(false);
    setGpsInputError(null);
    setHasLocationChanged(true);
    setGpsError(null);
    setGpsErrorReason(null);
  };

  const handleManualGpsChange = (text: string) => {
    setGpsInputText(text);
    setIsManualGpsTextDirty(true);
    setHasLocationChanged(true);
    if (gpsInputError) {
      setGpsInputError(null);
    }
    const trimmed = text.trim();
    if (!trimmed) {
      setDraftLatitude(null);
      setDraftLongitude(null);
      setDraftAccuracy(null);
      setDraftLocationCapturedAt(null);
      setDraftLocationStatus('unavailable');
    } else {
      const parsed = parseGpsCoordinateInput(trimmed);
      if (parsed.valid) {
        setDraftLatitude(parsed.latitude);
        setDraftLongitude(parsed.longitude);
        setDraftAccuracy(null);
        setDraftLocationCapturedAt(Date.now());
        setDraftLocationStatus('manual');
      }
    }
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
                ) : null}
                <Text style={styles.gpsActionButtonText}>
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
                <Text style={styles.gpsActionButtonText}>
                  {t('editor.pickOnMap')}
                </Text>
              </TouchableOpacity>
            </View>

            {favorites.length > 0 ? (
              <View style={styles.favoritesSection}>
                <Text style={styles.favoritesLabel}>
                  {t('editor.favoriteLocationsLabel')}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.favoritesList}
                  keyboardShouldPersistTaps="handled"
                >
                  {favorites.map((fav) => (
                    <TouchableOpacity
                      key={fav.id}
                      style={styles.favoriteChip}
                      onPress={() => handleSelectFavorite(fav)}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={t('editor.applyFavoriteA11y', {
                        name: fav.name,
                      })}
                    >
                      <Text style={styles.favoriteChipText} numberOfLines={1}>
                        {fav.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <View style={styles.manualGpsGroup}>
              <TextInput
                style={[
                  styles.manualGpsInput,
                  gpsInputError ? styles.manualGpsInputError : null,
                ]}
                value={gpsInputText}
                onChangeText={handleManualGpsChange}
                placeholder={t('editor.gpsInputPlaceholder')}
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {gpsInputError ? (
                <Text style={styles.gpsErrorText}>{gpsInputError}</Text>
              ) : null}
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
      </KeyboardAvoidingView>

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
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  gpsActionButtonDisabled: {
    opacity: 0.7,
  },
  gpsActionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  gpsErrorText: {
    fontSize: 12,
    color: '#DC2626',
  },
  favoritesSection: {
    gap: 6,
  },
  favoritesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  favoritesList: {
    gap: 8,
    paddingVertical: 2,
  },
  favoriteChip: {
    maxWidth: 140,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  favoriteChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  manualGpsGroup: {
    gap: 4,
  },
  manualGpsInput: {
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    color: '#111827',
  },
  manualGpsInputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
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
