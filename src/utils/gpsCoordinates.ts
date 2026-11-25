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
      error: '請輸入 GPS 座標（格式：緯度, 經度）',
    };
  }

  const match = GPS_PAIR_REGEX.exec(trimmed);
  if (!match) {
    return {
      valid: false,
      error: '座標格式無效，請輸入「緯度, 經度」（例如 25.033000, 121.565400）',
    };
  }

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return {
      valid: false,
      error: '座標數值無效，請輸入有效的數字',
    };
  }

  if (latitude < -90 || latitude > 90) {
    return {
      valid: false,
      error: '緯度必須介於 -90 與 90 之間',
    };
  }

  if (longitude < -180 || longitude > 180) {
    return {
      valid: false,
      error: '經度必須介於 -180 與 180 之間',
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
