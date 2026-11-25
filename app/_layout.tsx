import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { useTranslation } from '../src/i18n';
import { useFavoriteLocationStore } from '../src/store/useFavoriteLocationStore';
import { useRecordStore } from '../src/store/useRecordStore';
import { useSettingsStore } from '../src/store/useSettingsStore';

export default function RootLayout() {
  const { t } = useTranslation();
  const initialize = useRecordStore((state) => state.initialize);
  const loadFavorites = useFavoriteLocationStore(
    (state) => state.loadFavorites,
  );
  const loadSettings = useSettingsStore((state) => state.loadSettings);

  useEffect(() => {
    void loadSettings();
    void initialize();
    void loadFavorites();
  }, [initialize, loadFavorites, loadSettings]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="map" options={{ headerShown: false }} />
        <Stack.Screen
          name="help"
          options={{
            title: t('nav.help'),
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            title: t('nav.settings'),
          }}
        />
        <Stack.Screen
          name="favorite-locations"
          options={{
            title: t('nav.favoriteLocations'),
          }}
        />
      </Stack>
    </>
  );
}
