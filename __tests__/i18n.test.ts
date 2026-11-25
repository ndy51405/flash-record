/// <reference types="jest" />
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  getCurrentLocale,
  isAppLocale,
  tStatic,
  translate,
  translations,
  useLocaleStore,
  type AppLocale,
  type TranslationKey,
} from '../src/i18n';

describe('i18n', () => {
  beforeEach(() => {
    useLocaleStore.setState({ locale: DEFAULT_LOCALE });
  });

  describe('types & locale guard', () => {
    it('supports zh-TW and en with zh-TW as default', () => {
      expect(DEFAULT_LOCALE).toBe('zh-TW');
      expect(SUPPORTED_LOCALES).toEqual(['zh-TW', 'en']);
    });

    it('validates supported locales via isAppLocale', () => {
      expect(isAppLocale('zh-TW')).toBe(true);
      expect(isAppLocale('en')).toBe(true);
      expect(isAppLocale('ja')).toBe(false);
      expect(isAppLocale('')).toBe(false);
      expect(isAppLocale(null)).toBe(false);
      expect(isAppLocale(undefined)).toBe(false);
      expect(isAppLocale(123)).toBe(false);
    });
  });

  describe('dictionary parity & completeness', () => {
    const zhKeys = Object.keys(translations['zh-TW']).sort();
    const enKeys = Object.keys(translations.en).sort();

    it('has 100% key parity between zh-TW and en', () => {
      expect(enKeys).toEqual(zhKeys);
      expect(zhKeys.length).toBeGreaterThan(0);
    });

    it('has non-empty string values for every key in every locale', () => {
      for (const locale of SUPPORTED_LOCALES) {
        for (const key of zhKeys as TranslationKey[]) {
          const val = translations[locale][key];
          expect(typeof val).toBe('string');
          expect(val.trim().length).toBeGreaterThan(0);
        }
      }
    });

    it('keeps interpolation placeholders consistent between zh-TW and en', () => {
      const extractPlaceholders = (text: string) =>
        Array.from(text.matchAll(/\{(\w+)\}/g))
          .map((m) => m[1])
          .sort();

      for (const key of zhKeys as TranslationKey[]) {
        const zhPlaceholders = extractPlaceholders(translations['zh-TW'][key]);
        const enPlaceholders = extractPlaceholders(translations.en[key]);
        expect(enPlaceholders).toEqual(zhPlaceholders);
      }
    });
  });

  describe('translate()', () => {
    it('returns Traditional Chinese strings for zh-TW', () => {
      expect(translate('zh-TW', 'nav.settings')).toBe('設定');
      expect(translate('zh-TW', 'viewMode.list')).toBe('清單');
      expect(translate('zh-TW', 'viewMode.map')).toBe('地圖');
    });

    it('returns English strings for en', () => {
      expect(translate('en', 'nav.settings')).toBe('Settings');
      expect(translate('en', 'viewMode.list')).toBe('List');
      expect(translate('en', 'viewMode.map')).toBe('Map');
    });

    it('interpolates single and multiple parameters', () => {
      expect(translate('zh-TW', 'home.savedSnackbar', { time: '14:25' })).toBe(
        '已紀錄 · 14:25',
      );
      expect(translate('en', 'home.savedSnackbar', { time: '14:25' })).toBe(
        'Saved · 14:25',
      );
      expect(
        translate('en', 'map.dayCount', { date: '2026/11/20', count: 3 }),
      ).toBe('2026/11/20 · 3 points');
      expect(
        translate('zh-TW', 'mapPicker.selectedCoords', {
          lat: '25.033000',
          lng: '121.565400',
        }),
      ).toBe('已選座標：25.033000, 121.565400（可點擊或拖曳圖釘調整）');
      expect(
        translate('en', 'favorites.deleteConfirm', { name: '台北車站' }),
      ).toBe('Are you sure you want to delete "台北車站"?');
    });

    it('leaves unmatched placeholders untouched when param is omitted', () => {
      expect(translate('en', 'home.savedSnackbar', {})).toBe('Saved · {time}');
    });

    it('falls back to zh-TW when given an unknown locale at runtime', () => {
      expect(
        translate('fr' as AppLocale, 'nav.settings'),
      ).toBe('設定');
    });

    it('returns the key itself when given an unknown key at runtime', () => {
      expect(
        translate('en', 'nonexistent.key' as TranslationKey),
      ).toBe('nonexistent.key');
    });
  });

  describe('useLocaleStore & tStatic()', () => {
    it('switches locale and updates tStatic output', async () => {
      expect(getCurrentLocale()).toBe('zh-TW');
      expect(tStatic('settings.languageSection')).toBe('語系設定');

      await useLocaleStore.getState().setLocale('en');
      expect(getCurrentLocale()).toBe('en');
      expect(tStatic('settings.languageSection')).toBe('Language');
    });

    it('ignores invalid locale values in setLocale', async () => {
      await useLocaleStore.getState().setLocale('invalid' as AppLocale);
      expect(getCurrentLocale()).toBe('zh-TW');
    });
  });
});
