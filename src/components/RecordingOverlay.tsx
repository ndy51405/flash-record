import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from '../i18n';

export interface RecordingOverlayProps {
  visible: boolean;
  partialTranscript: string;
  volumeLevel: number;
  onCancel: () => void;
  onFinish: () => void;
}

const BAR_WEIGHTS = [0.45, 0.8, 1.0, 0.75, 0.5];
const MIN_BAR_HEIGHT = 6;
const MAX_BAR_HEIGHT = 28;

export function RecordingOverlay({
  visible,
  partialTranscript,
  volumeLevel,
  onCancel,
  onFinish,
}: RecordingOverlayProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const pulseAnim = useRef(new Animated.Value(0.4)).current;
  const barAnims = useRef(
    BAR_WEIGHTS.map(() => new Animated.Value(MIN_BAR_HEIGHT)),
  ).current;

  useEffect(() => {
    if (!visible) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, pulseAnim]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const clamped = Math.max(0, Math.min(1, Number.isFinite(volumeLevel) ? volumeLevel : 0));
    const animations = barAnims.map((anim, index) => {
      const target =
        MIN_BAR_HEIGHT +
        (MAX_BAR_HEIGHT - MIN_BAR_HEIGHT) *
          Math.max(0.12, clamped) *
          BAR_WEIGHTS[index];
      return Animated.timing(anim, {
        toValue: target,
        duration: 110,
        useNativeDriver: false,
      });
    });
    Animated.parallel(animations).start();
  }, [visible, volumeLevel, barAnims]);

  if (!visible) {
    return null;
  }

  const trimmed = partialTranscript.trim();

  return (
    <View style={styles.backdrop} pointerEvents="box-none">
      <View
        style={[
          styles.sheet,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
        ]}
      >
        <View style={styles.indicatorRow}>
          <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
          <View style={styles.barsContainer}>
            {barAnims.map((heightAnim, idx) => (
              <Animated.View
                key={idx}
                style={[styles.bar, { height: heightAnim }]}
              />
            ))}
          </View>
        </View>

        <View style={styles.transcriptBox}>
          <Text
            style={[
              styles.transcriptText,
              !trimmed && styles.transcriptPlaceholder,
            ]}
            numberOfLines={4}
          >
            {trimmed || t('recording.listening')}
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={onCancel}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={t('recording.cancelA11y')}
          >
            <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.finishButton]}
            onPress={onFinish}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={t('recording.finishA11y')}
          >
            <Text style={styles.finishButtonText}>{t('recording.finish')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17, 24, 39, 0.24)',
    zIndex: 30,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 16,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 32,
    marginBottom: 14,
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: MAX_BAR_HEIGHT,
  },
  bar: {
    width: 4,
    borderRadius: 2,
    backgroundColor: '#2563EB',
  },
  transcriptBox: {
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginBottom: 18,
  },
  transcriptText: {
    fontSize: 19,
    lineHeight: 28,
    fontWeight: '500',
    color: '#111827',
    textAlign: 'center',
  },
  transcriptPlaceholder: {
    color: '#9CA3AF',
    fontWeight: '400',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4B5563',
  },
  finishButton: {
    backgroundColor: '#2563EB',
  },
  finishButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
