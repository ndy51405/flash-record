import React from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from '../src/i18n';

export default function HelpScreen() {
  const { t } = useTranslation();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.section}>
        <Text style={styles.heading}>{t('help.voiceSectionTitle')}</Text>
        <View style={styles.card}>
          <Text style={styles.body}>{t('help.voiceBullet1')}</Text>
          <Text style={styles.body}>{t('help.voiceBullet2')}</Text>
          <Text style={styles.body}>{t('help.voiceBullet3')}</Text>
          <Text style={styles.body}>{t('help.voiceBullet4')}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>{t('help.timeSectionTitle')}</Text>
        <View style={styles.card}>
          <Text style={styles.subheading}>{t('help.relativeTimeTitle')}</Text>
          <Text style={styles.example}>{t('help.relativeExample1')}</Text>
          <Text style={styles.example}>{t('help.relativeExample2')}</Text>
          <Text style={styles.example}>{t('help.relativeExample3')}</Text>
          <Text style={styles.example}>{t('help.relativeExample4')}</Text>

          <Text style={[styles.subheading, styles.subheadingSpacing]}>
            {t('help.datePeriodTitle')}
          </Text>
          <Text style={styles.example}>{t('help.datePeriodExample1')}</Text>
          <Text style={styles.example}>{t('help.datePeriodExample2')}</Text>
          <Text style={styles.example}>{t('help.datePeriodExample3')}</Text>

          <Text style={[styles.subheading, styles.subheadingSpacing]}>
            {t('help.explicitDateTitle')}
          </Text>
          <Text style={styles.example}>{t('help.explicitDateExample1')}</Text>
          <Text style={styles.example}>{t('help.explicitDateExample2')}</Text>
          <Text style={styles.note}>{t('help.timeNote')}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>{t('help.gpsSectionTitle')}</Text>
        <View style={styles.card}>
          <View style={styles.legendRow}>
            <View style={styles.legendBadge}>
              <View style={[styles.dot, styles.dotPrecise]} />
              <Text style={styles.legendBadgeText}>{t('common.gps')}</Text>
            </View>
            <Text style={styles.legendText}>{t('help.gpsPreciseDesc')}</Text>
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendBadge}>
              <View style={[styles.dot, styles.dotCached]} />
              <Text style={styles.legendBadgeText}>{t('common.gps')}</Text>
            </View>
            <Text style={styles.legendText}>{t('help.gpsCachedDesc')}</Text>
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendPending}>
              <View style={[styles.dot, styles.dotPending]} />
            </View>
            <Text style={styles.legendText}>{t('help.gpsPendingDesc')}</Text>
          </View>

          <Text style={styles.note}>{t('help.gpsNote')}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>{t('help.permissionsSectionTitle')}</Text>
        <View style={styles.card}>
          <Text style={styles.body}>{t('help.permissionsBody')}</Text>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => {
              void Linking.openSettings();
            }}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={t('help.openSystemSettings')}
          >
            <Text style={styles.settingsButtonText}>
              {t('help.openSystemSettings')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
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
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E7EB',
  },
  subheading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  subheadingSpacing: {
    marginTop: 6,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: '#4B5563',
  },
  example: {
    fontSize: 14,
    lineHeight: 21,
    color: '#374151',
  },
  note: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: '#6B7280',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    minWidth: 50,
    justifyContent: 'center',
  },
  legendPending: {
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotPrecise: {
    backgroundColor: '#10B981',
  },
  dotCached: {
    backgroundColor: '#F59E0B',
  },
  dotPending: {
    backgroundColor: '#D1D5DB',
  },
  legendText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#4B5563',
  },
  settingsButton: {
    marginTop: 6,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
