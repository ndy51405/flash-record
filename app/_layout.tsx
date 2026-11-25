import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { useFavoriteLocationStore } from '../src/store/useFavoriteLocationStore';
import { useRecordStore } from '../src/store/useRecordStore';

export default function RootLayout() {
  const initialize = useRecordStore((state) => state.initialize);
  const loadFavorites = useFavoriteLocationStore(
    (state) => state.loadFavorites,
  );

  useEffect(() => {
    void initialize();
    void loadFavorites();
  }, [initialize, loadFavorites]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="map" options={{ headerShown: false }} />
        <Stack.Screen
          name="help"
          options={{
            title: '使用說明',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            title: '設定',
          }}
        />
        <Stack.Screen
          name="favorite-locations"
          options={{
            title: '常用 GPS 座標',
          }}
        />
      </Stack>
    </>
  );
}
