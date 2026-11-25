import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from '../i18n';
import type { RecordItem } from '../types/record';
import { formatTimeHHMM } from '../utils/dateGrouping';

export interface RecordCardProps {
  record: RecordItem;
  onPress: (record: RecordItem) => void;
  onPressLocation?: (record: RecordItem) => void;
}

export function RecordCard({
  record,
  onPress,
  onPressLocation,
}: RecordCardProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const hasCoords =
    record.latitude !== null && record.longitude !== null;
  const isAdjustedTime =
    record.isTimeSpecified ||
    Math.abs(record.occurredAt - record.createdAt) > 60_000;

  const handleLocationPress = async (e: GestureResponderEvent) => {
    e.stopPropagation();
    if (!hasCoords) {
      return;
    }
    if (onPressLocation) {
      onPressLocation(record);
      return;
    }
    const coordText = `${record.latitude!.toFixed(6)}, ${record.longitude!.toFixed(6)}`;
    await Clipboard.setStringAsync(coordText);
    setCopied(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setCopied(false);
    }, 1500);
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(record)}
      activeOpacity={0.7}
      accessibilityRole="button"
    >
      <View style={styles.timeColumn}>
        <Text
          style={[
            styles.timeText,
            isAdjustedTime && styles.timeTextSpecified,
          ]}
        >
          {formatTimeHHMM(record.occurredAt)}
        </Text>
        {isAdjustedTime ? <View style={styles.specifiedDot} /> : null}
      </View>

      <Text style={styles.contentText} numberOfLines={3}>
        {record.content}
      </Text>

      {hasCoords ? (
        <TouchableOpacity
          style={[styles.gpsBadge, copied && styles.gpsBadgeCopied]}
          onPress={handleLocationPress}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={t('recordCard.copyGpsA11y')}
        >
          <View
            style={[
              styles.gpsDot,
              record.locationStatus === 'precise'
                ? styles.gpsDotPrecise
                : styles.gpsDotCached,
            ]}
          />
          <Text
            style={[
              styles.gpsLabel,
              copied && styles.gpsLabelCopied,
            ]}
          >
            {copied ? t('common.copied') : t('common.gps')}
          </Text>
        </TouchableOpacity>
      ) : record.locationStatus === 'pending' ? (
        <View style={styles.pendingBadge} accessibilityLabel={t('recordCard.locatingA11y')}>
          <View style={styles.gpsDotPending} />
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  timeColumn: {
    width: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: '#6B7280',
  },
  timeTextSpecified: {
    color: '#2563EB',
  },
  specifiedDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#2563EB',
  },
  contentText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    color: '#111827',
  },
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  gpsBadgeCopied: {
    backgroundColor: '#DBEAFE',
  },
  gpsDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  gpsDotPrecise: {
    backgroundColor: '#10B981',
  },
  gpsDotCached: {
    backgroundColor: '#F59E0B',
  },
  gpsDotPending: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D5DB',
  },
  gpsLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
  },
  gpsLabelCopied: {
    color: '#1D4ED8',
  },
  pendingBadge: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
});
