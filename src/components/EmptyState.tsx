import React from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from '../i18n';

export interface EmptyStateProps {
  variant: 'empty' | 'search' | 'micDenied';
  onOpenManualAdd?: () => void;
}

export function EmptyState({ variant, onOpenManualAdd }: EmptyStateProps) {
  const { t } = useTranslation();

  if (variant === 'micDenied') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{t('empty.micDeniedTitle')}</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => {
              void Linking.openSettings();
            }}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={t('common.openSettings')}
          >
            <Text style={styles.secondaryButtonText}>
              {t('common.openSettings')}
            </Text>
          </TouchableOpacity>
          {onOpenManualAdd ? (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={onOpenManualAdd}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={t('common.manualInput')}
            >
              <Text style={styles.primaryButtonText}>
                {t('common.manualInput')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.mutedText}>
        {variant === 'search' ? t('empty.noSearchResults') : t('empty.noRecords')}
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
