import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ClipboardPasteGlyph,
  GpsTargetGlyph,
  MapPinGlyph,
} from '../src/components/GpsActionIcons';
import { MapPickerModal } from '../src/components/MapPickerModal';
import type { FavoriteLocation } from '../src/db/favoriteLocationRepository';
import { useTranslation } from '../src/i18n';
import { captureCurrentLocationOnce } from '../src/services/locationService';
import { useFavoriteLocationStore } from '../src/store/useFavoriteLocationStore';
import {
  formatGpsCoordinates,
  parseGpsCoordinateInput,
} from '../src/utils/gpsCoordinates';

const SNACKBAR_DURATION_MS = 3000;

export default function FavoriteLocationsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const favorites = useFavoriteLocationStore((s) => s.favorites);
  const isLoading = useFavoriteLocationStore((s) => s.isLoading);
  const loadFavorites = useFavoriteLocationStore((s) => s.loadFavorites);
  const addFavorite = useFavoriteLocationStore((s) => s.addFavorite);
  const editFavorite = useFavoriteLocationStore((s) => s.editFavorite);
  const removeFavorite = useFavoriteLocationStore((s) => s.removeFavorite);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<FavoriteLocation | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [coordsInput, setCoordsInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isFetchingGps, setIsFetchingGps] = useState(false);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);
  const [pasteSnackbarError, setPasteSnackbarError] = useState<string | null>(
    null,
  );
  const snackbarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  useEffect(() => {
    return () => {
      if (snackbarTimerRef.current) {
        clearTimeout(snackbarTimerRef.current);
      }
    };
  }, []);

  const showPasteSnackbar = (message: string) => {
    setPasteSnackbarError(message);
    if (snackbarTimerRef.current) {
      clearTimeout(snackbarTimerRef.current);
    }
    snackbarTimerRef.current = setTimeout(() => {
      setPasteSnackbarError(null);
    }, SNACKBAR_DURATION_MS);
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setNameInput('');
    setCoordsInput('');
    setFormError(null);
    setIsFetchingGps(false);
    setMapPickerVisible(false);
    setPasteSnackbarError(null);
    setModalVisible(true);
  };

  const openEditModal = (item: FavoriteLocation) => {
    setEditingItem(item);
    setNameInput(item.name);
    setCoordsInput(formatGpsCoordinates(item.latitude, item.longitude));
    setFormError(null);
    setIsFetchingGps(false);
    setMapPickerVisible(false);
    setPasteSnackbarError(null);
    setModalVisible(true);
  };

  const handleFetchCurrentGps = async () => {
    if (isFetchingGps) {
      return;
    }
    setIsFetchingGps(true);
    setFormError(null);
    try {
      const result = await captureCurrentLocationOnce();
      if (
        result.ok &&
        result.snapshot.latitude !== null &&
        result.snapshot.longitude !== null
      ) {
        setCoordsInput(
          formatGpsCoordinates(
            result.snapshot.latitude,
            result.snapshot.longitude,
          ),
        );
      } else {
        setFormError(result.message ?? t('editor.fetchGpsFailed'));
      }
    } catch {
      setFormError(t('editor.fetchGpsFailed'));
    } finally {
      setIsFetchingGps(false);
    }
  };

  const handleMapConfirm = (lat: number, lng: number) => {
    setCoordsInput(formatGpsCoordinates(lat, lng));
    setFormError(null);
    setMapPickerVisible(false);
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
    setCoordsInput(formatGpsCoordinates(parsed.latitude, parsed.longitude));
    setFormError(null);
  };

  const handleSave = async () => {
    if (isSaving) {
      return;
    }
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setFormError(t('favorites.nameRequired'));
      return;
    }

    const parsed = parseGpsCoordinateInput(coordsInput);
    if (!parsed.valid) {
      setFormError(parsed.error);
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      if (editingItem) {
        await editFavorite(editingItem.id, {
          name: trimmedName,
          latitude: parsed.latitude,
          longitude: parsed.longitude,
        });
      } else {
        await addFavorite({
          name: trimmedName,
          latitude: parsed.latitude,
          longitude: parsed.longitude,
        });
      }
      setModalVisible(false);
    } catch {
      setFormError(t('favorites.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (item: FavoriteLocation) => {
    Alert.alert(
      t('favorites.deleteTitle'),
      t('favorites.deleteConfirm', { name: item.name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => {
            void removeFavorite(item.id);
          },
        },
      ],
    );
  };

  const parsedCurrentCoords = parseGpsCoordinateInput(coordsInput);
  const mapInitialLat = parsedCurrentCoords.valid
    ? parsedCurrentCoords.latitude
    : (editingItem?.latitude ?? null);
  const mapInitialLng = parsedCurrentCoords.valid
    ? parsedCurrentCoords.longitude
    : (editingItem?.longitude ?? null);

  return (
    <View style={styles.container}>
      <FlatList
        data={favorites}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          favorites.length === 0 && styles.listContentEmpty,
          { paddingBottom: Math.max(insets.bottom, 16) + 84 },
        ]}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.cardMain}
              onPress={() => openEditModal(item)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={t('favorites.editItemA11y', { name: item.name })}
            >
              <Text style={styles.cardName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.cardCoords}>
                {formatGpsCoordinates(item.latitude, item.longitude)}
              </Text>
            </TouchableOpacity>
            <View style={styles.cardActions}>
              <TouchableOpacity
                style={styles.editChip}
                onPress={() => openEditModal(item)}
                activeOpacity={0.7}
              >
                <Text style={styles.editChipText}>{t('common.edit')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteChip}
                onPress={() => handleDelete(item)}
                activeOpacity={0.7}
              >
                <Text style={styles.deleteChipText}>{t('common.delete')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>{t('favorites.empty')}</Text>
              <Text style={styles.emptySubtitle}>
                {t('favorites.emptySubtitle')}
              </Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <ActivityIndicator size="small" color="#2563EB" />
            </View>
          )
        }
      />

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        <TouchableOpacity
          style={styles.addButton}
          onPress={openCreateModal}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={t('favorites.add')}
        >
          <Text style={styles.addButtonText}>{t('favorites.addButtonLabel')}</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView style={styles.overlay} behavior="padding">
          <TouchableOpacity
            style={styles.dismissArea}
            activeOpacity={1}
            onPress={() => setModalVisible(false)}
          />

          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <View style={styles.sheetHeader}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.headerCancel}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>
                {editingItem ? t('favorites.edit') : t('favorites.add')}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  void handleSave();
                }}
                disabled={isSaving}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text
                  style={[
                    styles.headerSave,
                    isSaving && styles.headerSaveDisabled,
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
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{t('favorites.nameLabel')}</Text>
                <TextInput
                  style={styles.input}
                  value={nameInput}
                  onChangeText={(text) => {
                    setNameInput(text);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t('favorites.namePlaceholder')}
                  placeholderTextColor="#9CA3AF"
                  maxLength={50}
                  autoFocus={!editingItem}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{t('favorites.coordsLabel')}</Text>
                <TextInput
                  style={[styles.input, styles.coordsInput]}
                  value={coordsInput}
                  onChangeText={(text) => {
                    setCoordsInput(text);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t('favorites.coordsPlaceholder')}
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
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
                  ) : (
                    <GpsTargetGlyph />
                  )}
                  <Text style={styles.gpsActionButtonText} numberOfLines={1}>
                    {isFetchingGps ? t('editor.locating') : t('editor.fetchCurrentGps')}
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

              {formError ? (
                <Text style={styles.errorText}>{formError}</Text>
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

        <MapPickerModal
          visible={mapPickerVisible}
          initialLatitude={mapInitialLat}
          initialLongitude={mapInitialLng}
          onConfirm={handleMapConfirm}
          onCancel={() => setMapPickerVisible(false)}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E7EB',
    gap: 10,
  },
  cardMain: {
    flex: 1,
    gap: 3,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  cardCoords: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    color: '#6B7280',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },
  editChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  deleteChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
  deleteChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#DC2626',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 28,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#6B7280',
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#F9FAFB',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
  },
  addButton: {
    height: 46,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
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
    maxHeight: '85%',
    gap: 16,
  },
  sheetHeader: {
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
  sheetBody: {
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#111827',
  },
  coordsInput: {
    fontVariant: ['tabular-nums'],
  },
  gpsActions: {
    flexDirection: 'row',
    gap: 8,
  },
  gpsActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 40,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  gpsActionButtonDisabled: {
    opacity: 0.7,
  },
  gpsActionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },
  errorText: {
    fontSize: 13,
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
});
