# Flash Record

Flash Record is a cross-platform mobile application built with React Native and Expo. It is designed to start voice recording immediately on launch, parse spoken Traditional Chinese timestamps, capture GPS coordinates asynchronously in the background, and store trip logs locally on the device.

## Features (MVP)

- Instant voice recording on app launch with automatic silence detection
- Native speech-to-text via Android `SpeechRecognizer` and iOS `SFSpeechRecognizer`
- Spoken Traditional Chinese time parsing (e.g., "10分鐘前抵達台北車站") with automatic time-phrase stripping
- Non-blocking asynchronous GPS capture and background backfill
- Local SQLite storage with date-grouped timeline, keyword search, editing, deletion, and manual text entry
- Minimalist main screen with a dedicated Help screen

## Tech Stack

- React Native + Expo SDK 58 (TypeScript, Expo Router)
- `expo-speech-recognition`
- `expo-location`
- `expo-sqlite`
- `zustand`
- `jest` + `jest-expo`

## Getting Started

Because this app uses native speech recognition and location modules, it requires an Expo Development Build (Expo Go is not supported).

```bash
npm install
npm run typecheck
npm test
```

### Run on Android (Local Build)

```bash
npx expo run:android
```

### Build via EAS (Cloud Build)

```bash
# Development build
npx eas-cli build --profile development --platform android

# Standalone preview APK
npx eas-cli build --profile preview --platform android
```

## Documentation

- [PLAN.md](./PLAN.md): Full product specification, architecture, schema, and phased roadmap
- [TUTORIAL.md](./TUTORIAL.md): Phase-by-phase engineering guide written for web developers new to mobile development
