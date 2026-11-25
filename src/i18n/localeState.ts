import { create } from 'zustand';
import { DEFAULT_LOCALE, isAppLocale, type AppLocale } from './types';

type LocalePersister = (locale: AppLocale) => Promise<void>;

let localePersister: LocalePersister | null = null;

export interface LocaleStoreState {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => Promise<void>;
}

/**
 * Lightweight, SQLite-free locale state used by `useTranslation` and `tStatic`.
 * `useSettingsStore` connects to this store on load to handle SQLite persistence
 * without forcing pure utilities/services to import `expo-sqlite`.
 */
export const useLocaleStore = create<LocaleStoreState>((set, get) => ({
  locale: DEFAULT_LOCALE,
  setLocale: async (locale: AppLocale) => {
    if (!isAppLocale(locale)) {
      return;
    }
    if (get().locale !== locale) {
      set({ locale });
    }
    if (localePersister) {
      await localePersister(locale);
    }
  },
}));

export function registerLocalePersister(persister: LocalePersister | null): void {
  localePersister = persister;
}

export function syncLocaleState(locale: AppLocale): void {
  if (!isAppLocale(locale)) {
    return;
  }
  if (useLocaleStore.getState().locale !== locale) {
    useLocaleStore.setState({ locale });
  }
}
