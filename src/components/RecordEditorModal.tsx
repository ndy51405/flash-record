import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useRef, useState } from 'react';
import {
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
import type { RecordItem } from '../types/record';
import { formatTimeHHMM } from '../utils/dateGrouping';

export interface RecordEditorSavePayload {
  id?: string;
  content: string;
  occurredAt: number;
  isTimeSpecified: boolean;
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
  const insets = useSafeAreaInsets();
  const [content, setContent] = useState('');
  const [occurredAt, setOccurredAt] = useState<Date>(() => new Date());
  const [hasTimeChanged, setHasTimeChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      if (record) {
        setContent(record.content);
        setOccurredAt(new Date(record.occurredAt));
      } else {
        setContent('');
        setOccurredAt(new Date());
      }
      setHasTimeChanged(false);
      setIsSaving(false);
      setCopiedCoords(false);
    }
  }, [visible, record]);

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
    if (!trimmed || isSaving) {
      return;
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
    Alert.alert('刪除紀錄', '確定要刪除這筆紀錄嗎？', [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: () => {
          void Promise.resolve(onDelete(record.id)).then(() => {
            onClose();
          });
        },
      },
    ]);
  };

  const handleCopyCoords = async () => {
    if (!record || record.latitude === null || record.longitude === null) {
      return;
    }
    const text = `${record.latitude.toFixed(6)}, ${record.longitude.toFixed(6)}`;
    await Clipboard.setStringAsync(text);
    setCopiedCoords(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedCoords(false);
    }, 1500);
  };

  const canSave = content.trim().length > 0 && !isSaving;
  const hasCoords =
    record !== null && record.latitude !== null && record.longitude !== null;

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
              <Text style={styles.headerCancel}>取消</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {record ? '編輯紀錄' : '手動新增'}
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
            <TextInput
            style={styles.textInput}
            value={content}
            onChangeText={setContent}
            placeholder="輸入行程內容..."
            placeholderTextColor="#9CA3AF"
            multiline
            autoFocus={!record}
            textAlignVertical="top"
          />

          <View style={styles.row}>
            <Text style={styles.rowLabel}>事件時間</Text>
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
                  locale="zh-TW"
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
                  locale="zh-TW"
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

          {hasCoords ? (
            <View style={styles.row}>
              <View style={styles.coordInfo}>
                <Text style={styles.rowLabel}>GPS 座標</Text>
                <Text style={styles.coordText}>
                  {record.latitude!.toFixed(6)}, {record.longitude!.toFixed(6)}
                  {record.accuracy !== null
                    ? ` (±${Math.round(record.accuracy)}m)`
                    : ''}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.chip}
                onPress={() => {
                  void handleCopyCoords();
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.chipText}>
                  {copiedCoords ? '已複製' : '複製'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : record?.locationStatus === 'denied' ? (
            <View style={styles.row}>
              <Text style={styles.mutedLabel}>未開啟定位權限</Text>
              <TouchableOpacity
                style={styles.chip}
                onPress={() => {
                  void Linking.openSettings();
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.chipText}>開啟設定</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {record && onDelete ? (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDeletePress}
              activeOpacity={0.75}
            >
              <Text style={styles.deleteButtonText}>刪除紀錄</Text>
            </TouchableOpacity>
          ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
