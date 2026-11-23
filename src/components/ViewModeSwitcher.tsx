import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export interface ViewModeSwitcherProps {
  activeMode: 'list' | 'map';
  bottomOffset?: number;
}

export function ViewModeSwitcher({
  activeMode,
  bottomOffset = 16,
}: ViewModeSwitcherProps) {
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
        accessibilityLabel="清單"
        accessibilityState={{ selected: activeMode === 'list' }}
      >
        <Text
          style={[
            styles.label,
            activeMode === 'list' ? styles.labelActive : styles.labelInactive,
          ]}
        >
          清單
        </Text>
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
        accessibilityLabel="地圖"
        accessibilityState={{ selected: activeMode === 'map' }}
      >
        <Text
          style={[
            styles.label,
            activeMode === 'map' ? styles.labelActive : styles.labelInactive,
          ]}
        >
          地圖
        </Text>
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
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 18,
  },
  buttonActive: {
    backgroundColor: '#2563EB',
  },
  buttonInactive: {
    backgroundColor: 'transparent',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  labelActive: {
    color: '#FFFFFF',
  },
  labelInactive: {
    color: '#4B5563',
  },
});
