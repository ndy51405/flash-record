import { useCallback } from 'react';
import { useLocaleStore } from './localeState';
import { translate, type TranslationKey } from './translations';
import type { AppLocale, TranslationParams } from './types';

export function getCurrentLocale(): AppLocale {
  return useLocaleStore.getState().locale;
}

export function tStatic(
  key: TranslationKey,
  params?: TranslationParams,
): string {
  return translate(getCurrentLocale(), key, params);
}

export function useTranslation() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) =>
      translate(locale, key, params),
    [locale],
  );

  return { t, locale, setLocale };
}
