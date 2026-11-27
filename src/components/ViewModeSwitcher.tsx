import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTranslation } from '../i18n';

export interface ViewModeSwitcherProps {
  activeMode: 'list' | 'map';
  bottomOffset?: number;
}

function ListGlyph({ color }: { color: string }) {
  return (
    <View style={styles.listGlyph}>
      {[0, 1, 2].map((row) => (
        <View key={row} style={styles.listRow}>
          <View style={[styles.listDot, { backgroundColor: color }]} />
          <View style={[styles.listBar, { backgroundColor: color }]} />
        </View>
      ))}
    </View>
  );
}

function MapGlyph({ color }: { color: string }) {
  return (
    <View style={styles.mapGlyph}>
      <View
        style={[
          styles.mapPanelLeft,
          { borderColor: color, transform: [{ skewY: '-10deg' }] },
        ]}
      />
      <View
        style={[
          styles.mapPanelMid,
          { borderColor: color, transform: [{ skewY: '10deg' }] },
        ]}
      />
      <View
        style={[
          styles.mapPanelRight,
          { borderColor: color, transform: [{ skewY: '-10deg' }] },
        ]}
      />
    </View>
  );
}

export function ViewModeSwitcher({
  activeMode,
  bottomOffset = 16,
}: ViewModeSwitcherProps) {
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { bottom: bottomOffset }]}>
      <TouchableOpacity
        style={[
          styles.button,
          activeMode === 'list' ? styles.buttonActive : styles.buttonInactive,
        ]}
        onPress={() => {
          if (activeMode !== 'list') {
            router.replace('/');
          }
        }}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={t('viewMode.list')}
        accessibilityState={{ selected: activeMode === 'list' }}
      >
        <ListGlyph color={activeMode === 'list' ? '#FFFFFF' : '#4B5563'} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.button,
          activeMode === 'map' ? styles.buttonActive : styles.buttonInactive,
        ]}
        onPress={() => {
          if (activeMode !== 'map') {
            router.replace('/map');
          }
        }}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={t('viewMode.map')}
        accessibilityState={{ selected: activeMode === 'map' }}
      >
        <MapGlyph color={activeMode === 'map' ? '#FFFFFF' : '#4B5563'} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 15,
    gap: 2,
  },
  button: {
    width: 40,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: '#2563EB',
  },
  buttonInactive: {
    backgroundColor: 'transparent',
  },
  listGlyph: {
    width: 16,
    height: 14,
    justifyContent: 'space-between',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  listDot: {
    width: 2.5,
    height: 2.5,
    borderRadius: 1.25,
  },
  listBar: {
    flex: 1,
    height: 2,
    borderRadius: 1,
  },
  mapGlyph: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 16,
    height: 14,
  },
  mapPanelLeft: {
    width: 5.5,
    height: 12,
    borderWidth: 1.5,
    borderRightWidth: 0.75,
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
  },
  mapPanelMid: {
    width: 5,
    height: 12,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
  },
  mapPanelRight: {
    width: 5.5,
    height: 12,
    borderWidth: 1.5,
    borderLeftWidth: 0.75,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
});
