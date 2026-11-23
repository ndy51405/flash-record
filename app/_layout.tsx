import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { useRecordStore } from '../src/store/useRecordStore';

export default function RootLayout() {
  const initialize = useRecordStore((state) => state.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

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
      </Stack>
    </>
  );
}
