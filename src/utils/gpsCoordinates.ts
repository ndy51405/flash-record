import { tStatic } from '../i18n/useTranslation';

export type ParseGpsCoordinateResult =
  | { valid: true; latitude: number; longitude: number }
  | { valid: false; error: string };

const GPS_PAIR_REGEX =
  /^([+-]?(?:\d+\.?\d*|\.\d+))\s*(?:[,，]\s*|\s+)([+-]?(?:\d+\.?\d*|\.\d+))$/;

/**
 * Parses and validates a GPS coordinate string such as:
 * - "25.033000, 121.565400"
 * - "25.033,121.5654"
 * - "25.033 121.5654"
 */
export function parseGpsCoordinateInput(
  input: string,
): ParseGpsCoordinateResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: tStatic('gpsValidation.empty'),
    };
  }

  const match = GPS_PAIR_REGEX.exec(trimmed);
  if (!match) {
    return {
      valid: false,
      error: tStatic('gpsValidation.invalidFormat'),
    };
  }

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return {
      valid: false,
      error: tStatic('gpsValidation.invalidNumber'),
    };
  }

  if (latitude < -90 || latitude > 90) {
    return {
      valid: false,
      error: tStatic('gpsValidation.latOutOfRange'),
    };
  }

  if (longitude < -180 || longitude > 180) {
    return {
      valid: false,
      error: tStatic('gpsValidation.lngOutOfRange'),
    };
  }

  return {
    valid: true,
    latitude,
    longitude,
  };
}

/**
 * Formats latitude and longitude to a standardized 6-decimal coordinate string.
 */
export function formatGpsCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}
