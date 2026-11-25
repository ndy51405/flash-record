import { create } from 'zustand';
import { getSetting, setSetting } from '../db/settingsRepository';
import {
  registerLocalePersister,
  syncLocaleState,
} from '../i18n/localeState';
import { DEFAULT_LOCALE, isAppLocale, type AppLocale } from '../i18n/types';

export const RECORDING_WAIT_OPTIONS = [1, 1.5, 2, 3, 4, 5] as const;
export const DEFAULT_RECORDING_WAIT_SECONDS = 2;
export const MIN_RECORDING_WAIT_SECONDS = 1;
export const MAX_RECORDING_WAIT_SECONDS = 10;
export const SETTING_KEY_RECORDING_WAIT_SECONDS = 'recording_wait_seconds';
export const SETTING_KEY_APP_LOCALE = 'app_locale';

export interface SettingsStorageAdapter {
  getSetting: (key: string) => Promise<string | null>;
  setSetting: (key: string, value: string) => Promise<void>;
}

const defaultStorageAdapter: SettingsStorageAdapter = {
  getSetting,
  setSetting,
};

let storageAdapter: SettingsStorageAdapter = defaultStorageAdapter;

export function setSettingsStorageAdapter(
  adapter: SettingsStorageAdapter | null
): void {
  storageAdapter = adapter ?? defaultStorageAdapter;
}

export function normalizeRecordingWaitSeconds(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_RECORDING_WAIT_SECONDS;
  }
  const clamped = Math.min(
    MAX_RECORDING_WAIT_SECONDS,
    Math.max(MIN_RECORDING_WAIT_SECONDS, value)
  );
  return Math.round(clamped * 10) / 10;
}

export interface SettingsStoreState {
  recordingWaitSeconds: number;
  locale: AppLocale;
  isLoaded: boolean;
  loadSettings: () => Promise<void>;
  setRecordingWaitSeconds: (seconds: number) => Promise<void>;
  setLocale: (locale: AppLocale) => Promise<void>;
  getRecordingSilenceTimeoutMs: () => number;
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  recordingWaitSeconds: DEFAULT_RECORDING_WAIT_SECONDS,
  locale: DEFAULT_LOCALE,
  isLoaded: false,

  loadSettings: async () => {
    if (!storageAdapter) {
      set({ isLoaded: true });
      return;
    }

    try {
      const [rawWait, rawLocale] = await Promise.all([
        storageAdapter.getSetting(SETTING_KEY_RECORDING_WAIT_SECONDS),
        storageAdapter.getSetting(SETTING_KEY_APP_LOCALE),
      ]);

      const patch: Partial<SettingsStoreState> = { isLoaded: true };

      if (rawWait !== null) {
        const parsed = Number(rawWait);
        if (Number.isFinite(parsed)) {
          patch.recordingWaitSeconds = normalizeRecordingWaitSeconds(parsed);
        }
      }

      if (rawLocale !== null && isAppLocale(rawLocale)) {
        patch.locale = rawLocale;
      }

      set(patch);
    } catch {
      set({ isLoaded: true });
    }
  },

  setRecordingWaitSeconds: async (seconds: number) => {
    const normalized = normalizeRecordingWaitSeconds(seconds);
    set({ recordingWaitSeconds: normalized });

    if (storageAdapter) {
      await storageAdapter.setSetting(
        SETTING_KEY_RECORDING_WAIT_SECONDS,
        String(normalized)
      );
    }
  },

  setLocale: async (locale: AppLocale) => {
    if (!isAppLocale(locale)) {
      return;
    }
    set({ locale });

    if (storageAdapter) {
      await storageAdapter.setSetting(SETTING_KEY_APP_LOCALE, locale);
    }
  },

  getRecordingSilenceTimeoutMs: () =>
    Math.round(get().recordingWaitSeconds * 1000),
}));

// Keep SQLite-free i18n locale state synchronized with useSettingsStore
useSettingsStore.subscribe((state) => {
  syncLocaleState(state.locale);
});

registerLocalePersister(async (locale) => {
  await useSettingsStore.getState().setLocale(locale);
});

export function getRecordingSilenceTimeoutMs(
  seconds: number = useSettingsStore.getState().recordingWaitSeconds
): number {
  return Math.round(normalizeRecordingWaitSeconds(seconds) * 1000);
}
