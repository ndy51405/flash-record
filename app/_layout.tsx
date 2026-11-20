import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen
          name="help"
          options={{
            title: "使用說明",
            presentation: "modal",
          }}
        />
      </Stack>
    </>
  );
}
