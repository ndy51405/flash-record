import React from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export interface EmptyStateProps {
  variant: 'empty' | 'search' | 'micDenied';
  onOpenManualAdd?: () => void;
}

export function EmptyState({ variant, onOpenManualAdd }: EmptyStateProps) {
  if (variant === 'micDenied') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>尚未開啟麥克風權限</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => {
              void Linking.openSettings();
            }}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="開啟設定"
          >
            <Text style={styles.secondaryButtonText}>開啟設定</Text>
          </TouchableOpacity>
          {onOpenManualAdd ? (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={onOpenManualAdd}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="手動輸入"
            >
              <Text style={styles.primaryButtonText}>手動輸入</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.mutedText}>
        {variant === 'search' ? '找不到相符的紀錄' : '尚無紀錄'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 64,
    gap: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  mutedText: {
    fontSize: 15,
    color: '#9CA3AF',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
});
