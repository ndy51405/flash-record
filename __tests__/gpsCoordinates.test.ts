/// <reference types="jest" />
import {
  formatGpsCoordinates,
  parseGpsCoordinateInput,
} from '../src/utils/gpsCoordinates';
import { useLocaleStore } from '../src/i18n';

describe('gpsCoordinates', () => {
  describe('parseGpsCoordinateInput', () => {
    it('parses standard comma-and-space separated coordinates', () => {
      const result = parseGpsCoordinateInput('25.033000, 121.565400');
      expect(result).toEqual({
        valid: true,
        latitude: 25.033,
        longitude: 121.5654,
      });
    });

    it('parses comma-separated coordinates without space', () => {
      const result = parseGpsCoordinateInput('25.033,121.5654');
      expect(result).toEqual({
        valid: true,
        latitude: 25.033,
        longitude: 121.5654,
      });
    });

    it('parses space-separated coordinates', () => {
      const result = parseGpsCoordinateInput('25.033 121.5654');
      expect(result).toEqual({
        valid: true,
        latitude: 25.033,
        longitude: 121.5654,
      });
    });

    it('trims leading/trailing spaces and supports signed decimals and boundary values', () => {
      expect(parseGpsCoordinateInput('  -33.8688 , +151.2093  ')).toEqual({
        valid: true,
        latitude: -33.8688,
        longitude: 151.2093,
      });
      expect(parseGpsCoordinateInput('-90, -180')).toEqual({
        valid: true,
        latitude: -90,
        longitude: -180,
      });
      expect(parseGpsCoordinateInput('90, 180')).toEqual({
        valid: true,
        latitude: 90,
        longitude: 180,
      });
      expect(parseGpsCoordinateInput('0, 0')).toEqual({
        valid: true,
        latitude: 0,
        longitude: 0,
      });
    });

    it('supports full-width Chinese comma separator', () => {
      expect(parseGpsCoordinateInput('25.033000，121.565400')).toEqual({
        valid: true,
        latitude: 25.033,
        longitude: 121.5654,
      });
    });

    it('rejects empty or whitespace-only input', () => {
      expect(parseGpsCoordinateInput('')).toEqual({
        valid: false,
        error: expect.any(String),
      });
      expect(parseGpsCoordinateInput('   ')).toEqual({
        valid: false,
        error: expect.any(String),
      });
    });

    it('rejects malformed strings', () => {
      const invalidInputs = [
        '25.033',
        'abc, def',
        '25.033, 121.5654, 10',
        '25.033,,121.5654',
        'NaN, 121.5654',
        'Infinity, 121.5654',
        '25.033N, 121.5654E',
      ];
      for (const value of invalidInputs) {
        expect(parseGpsCoordinateInput(value)).toEqual({
          valid: false,
          error: expect.any(String),
        });
      }
    });

    it('rejects out-of-range latitude', () => {
      expect(parseGpsCoordinateInput('90.0001, 121.5654')).toEqual({
        valid: false,
        error: expect.stringContaining('-90'),
      });
      expect(parseGpsCoordinateInput('-91, 121.5654')).toEqual({
        valid: false,
        error: expect.stringContaining('-90'),
      });
    });

    it('rejects out-of-range longitude', () => {
      expect(parseGpsCoordinateInput('25.033, 180.0001')).toEqual({
        valid: false,
        error: expect.stringContaining('-180'),
      });
      expect(parseGpsCoordinateInput('25.033, -181')).toEqual({
        valid: false,
        error: expect.stringContaining('-180'),
      });
    });

    it('returns English validation error messages when locale is en', () => {
      const prevLocale = useLocaleStore.getState().locale;
      useLocaleStore.setState({ locale: 'en' });
      try {
        expect(parseGpsCoordinateInput('')).toEqual({
          valid: false,
          error: expect.stringContaining('GPS coordinates'),
        });
        expect(parseGpsCoordinateInput('95, 121')).toEqual({
          valid: false,
          error: 'Latitude must be between -90 and 90',
        });
        expect(parseGpsCoordinateInput('25, 185')).toEqual({
          valid: false,
          error: 'Longitude must be between -180 and 180',
        });
      } finally {
        useLocaleStore.setState({ locale: prevLocale });
      }
    });
  });

  describe('formatGpsCoordinates', () => {
    it('formats coordinates to 6 decimal places', () => {
      expect(formatGpsCoordinates(25.033, 121.5654)).toBe(
        '25.033000, 121.565400',
      );
      expect(formatGpsCoordinates(-33.8688197, 151.2092956)).toBe(
        '-33.868820, 151.209296',
      );
    });
  });
});
