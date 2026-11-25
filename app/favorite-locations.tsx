import React, { useEffect, useState } from 'react';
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
import { MapPickerModal } from '../src/components/MapPickerModal';
import type { FavoriteLocation } from '../src/db/favoriteLocationRepository';
import { captureCurrentLocationOnce } from '../src/services/locationService';
import { useFavoriteLocationStore } from '../src/store/useFavoriteLocationStore';
import {
  formatGpsCoordinates,
  parseGpsCoordinateInput,
} from '../src/utils/gpsCoordinates';

export default function FavoriteLocationsScreen() {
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

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  const openCreateModal = () => {
    setEditingItem(null);
    setNameInput('');
    setCoordsInput('');
    setFormError(null);
    setIsFetchingGps(false);
    setMapPickerVisible(false);
    setModalVisible(true);
  };

  const openEditModal = (item: FavoriteLocation) => {
    setEditingItem(item);
    setNameInput(item.name);
    setCoordsInput(formatGpsCoordinates(item.latitude, item.longitude));
    setFormError(null);
    setIsFetchingGps(false);
    setMapPickerVisible(false);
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
        setFormError(result.message ?? '無法取得目前 GPS 座標');
      }
    } catch {
      setFormError('無法取得目前 GPS 座標');
    } finally {
      setIsFetchingGps(false);
    }
  };

  const handleMapConfirm = (lat: number, lng: number) => {
    setCoordsInput(formatGpsCoordinates(lat, lng));
    setFormError(null);
    setMapPickerVisible(false);
  };

  const handleSave = async () => {
    if (isSaving) {
      return;
    }
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setFormError('請輸入常用位置名稱');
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
      setFormError('儲存常用位置失敗，請重試');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (item: FavoriteLocation) => {
    Alert.alert('刪除常用位置', `確定要刪除「${item.name}」嗎？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: () => {
          void removeFavorite(item.id);
        },
      },
    ]);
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
              accessibilityLabel={`編輯 ${item.name}`}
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
                <Text style={styles.editChipText}>編輯</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteChip}
                onPress={() => handleDelete(item)}
                activeOpacity={0.7}
              >
                <Text style={styles.deleteChipText}>刪除</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>尚未新增常用 GPS 座標</Text>
              <Text style={styles.emptySubtitle}>
                新增常用的地點（例如家、公司、常去車站），之後編輯紀錄時即可一鍵套用座標。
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
          accessibilityLabel="新增常用位置"
        >
          <Text style={styles.addButtonText}>+ 新增常用位置</Text>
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
                <Text style={styles.headerCancel}>取消</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>
                {editingItem ? '編輯常用位置' : '新增常用位置'}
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
                  儲存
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
                <Text style={styles.fieldLabel}>名稱</Text>
                <TextInput
                  style={styles.input}
                  value={nameInput}
                  onChangeText={(text) => {
                    setNameInput(text);
                    if (formError) setFormError(null);
                  }}
                  placeholder="例如：家、公司、台北車站"
                  placeholderTextColor="#9CA3AF"
                  maxLength={50}
                  autoFocus={!editingItem}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>GPS 座標</Text>
                <TextInput
                  style={[styles.input, styles.coordsInput]}
                  value={coordsInput}
                  onChangeText={(text) => {
                    setCoordsInput(text);
                    if (formError) setFormError(null);
                  }}
                  placeholder="例如：25.033000, 121.565400"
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
                  ) : null}
                  <Text style={styles.gpsActionButtonText}>
                    {isFetchingGps ? '定位中...' : '抓取目前 GPS'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.gpsActionButton}
                  onPress={() => setMapPickerVisible(true)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.gpsActionButtonText}>從地圖選擇</Text>
                </TouchableOpacity>
              </View>

              {formError ? (
                <Text style={styles.errorText}>{formError}</Text>
              ) : null}
            </ScrollView>
          </View>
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
  errorText: {
    fontSize: 13,
    color: '#DC2626',
  },
});
