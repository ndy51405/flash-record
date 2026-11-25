export type AppLocale = 'zh-TW' | 'en';

export const DEFAULT_LOCALE: AppLocale = 'zh-TW';

export const SUPPORTED_LOCALES: readonly AppLocale[] = ['zh-TW', 'en'] as const;

export type TranslationParams = Record<string, string | number>;

export function isAppLocale(value: unknown): value is AppLocale {
  return value === 'zh-TW' || value === 'en';
}
