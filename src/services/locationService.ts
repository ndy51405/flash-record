import * as Location from 'expo-location';
import { tStatic } from '../i18n/useTranslation';
import type { UpdateLocationInput } from '../types/record';

export const LAST_KNOWN_MAX_AGE_MS = 180_000; // 3 minutes
export const PRECISE_LOCATION_TIMEOUT_MS = 6_000; // 6 seconds

export interface LocationPermissionResult {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
}

export type LocationSnapshot = UpdateLocationInput;

export type CaptureLocationErrorReason =
  | 'permission_denied'
  | 'services_disabled'
  | 'unavailable';

export interface CaptureLocationResult {
  ok: boolean;
  snapshot: LocationSnapshot;
  reason?: CaptureLocationErrorReason;
  message?: string;
}

export interface LocationWarmupHandle {
  /** Synchronous read of the best location snapshot available right now. */
  getBestSnapshot: () => LocationSnapshot;
  /**
   * Resolves when the precise location lookup finishes or times out (max 6s).
   * Returns null if cancelled before completion.
   */
  waitForPrecise: () => Promise<LocationSnapshot | null>;
  /** Cancel pending timeout timers (e.g. if voice session is cancelled). */
  cancel: () => void;
}

function emptySnapshot(
  locationStatus: LocationSnapshot['locationStatus']
): LocationSnapshot {
  return {
    latitude: null,
    longitude: null,
    accuracy: null,
    locationCapturedAt: null,
    locationStatus,
  };
}

function toSnapshot(
  location: Location.LocationObject,
  status: 'cached' | 'precise'
): LocationSnapshot {
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracy: location.coords.accuracy ?? null,
    locationCapturedAt: location.timestamp ?? Date.now(),
    locationStatus: status,
  };
}

export async function getLocationPermissionStatus(): Promise<LocationPermissionResult> {
  try {
    const res = await Location.getForegroundPermissionsAsync();
    return {
      granted: res.granted,
      canAskAgain: res.canAskAgain,
      status: res.status,
    };
  } catch {
    return { granted: false, canAskAgain: false, status: 'undetermined' };
  }
}

export async function requestLocationPermission(): Promise<LocationPermissionResult> {
  try {
    const res = await Location.requestForegroundPermissionsAsync();
    return {
      granted: res.granted,
      canAskAgain: res.canAskAgain,
      status: res.status,
    };
  } catch {
    return { granted: false, canAskAgain: false, status: 'denied' };
  }
}

export async function isLocationServicesEnabled(): Promise<boolean> {
  try {
    return await Location.hasServicesEnabledAsync();
  } catch {
    return false;
  }
}

/**
 * Two-phase non-blocking GPS warmup per PLAN.md Section 4.2:
 * 1. Checks foreground location permission (if denied -> status 'denied', no dialog).
 * 2. Checks device location services (if disabled -> status 'unavailable', no dialog).
 * 3. In parallel fetches getLastKnownPositionAsync({ maxAge: 180000 }) ('cached')
 *    and getCurrentPositionAsync({ accuracy: Balanced }) with a 6s timeout ('precise').
 */
export function startLocationWarmup(): LocationWarmupHandle {
  let cancelled = false;
  let bestSnapshot: LocationSnapshot = emptySnapshot('pending');
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const clearTimer = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  const precisePromise: Promise<LocationSnapshot | null> = (async () => {
    const perm = await getLocationPermissionStatus();
    if (cancelled) return null;

    if (!perm.granted) {
      bestSnapshot = emptySnapshot('denied');
      return bestSnapshot;
    }

    const servicesEnabled = await isLocationServicesEnabled();
    if (cancelled) return null;

    if (!servicesEnabled) {
      bestSnapshot = emptySnapshot('unavailable');
      return bestSnapshot;
    }

    // Phase 1: Instant fallback from recent cached location
    const cachedTask = Location.getLastKnownPositionAsync({
      maxAge: LAST_KNOWN_MAX_AGE_MS,
    })
      .then((loc) => {
        if (cancelled || !loc) return;
        if (bestSnapshot.locationStatus !== 'precise') {
          bestSnapshot = toSnapshot(loc, 'cached');
        }
      })
      .catch(() => {
        // Ignore last-known failures; precise task is still running
      });

    // Phase 2: Balanced accuracy current position with 6-second timeout
    const preciseTask = new Promise<Location.LocationObject | null>((resolve) => {
      let settled = false;

      timeoutId = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, PRECISE_LOCATION_TIMEOUT_MS);

      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      })
        .then((loc) => {
          if (!settled) {
            settled = true;
            clearTimer();
            resolve(loc);
          }
        })
        .catch(() => {
          if (!settled) {
            settled = true;
            clearTimer();
            resolve(null);
          }
        });
    });

    const preciseLoc = await preciseTask;
    if (cancelled) return null;

    if (preciseLoc) {
      bestSnapshot = toSnapshot(preciseLoc, 'precise');
      return bestSnapshot;
    }

    // Ensure cachedTask has had a chance to settle if precise failed/timed out quickly
    await cachedTask;
    if (cancelled) return null;

    if (bestSnapshot.locationStatus === 'cached') {
      return bestSnapshot;
    }

    bestSnapshot = emptySnapshot('unavailable');
    return bestSnapshot;
  })();

  return {
    getBestSnapshot: () => ({ ...bestSnapshot }),
    waitForPrecise: () => precisePromise,
    cancel: () => {
      cancelled = true;
      clearTimer();
    },
  };
}

/**
 * On-demand single GPS capture for FR-1 ("一鍵抓取當下GPS" in editor modal).
 * Unlike startLocationWarmup(), this may request foreground permission if needed,
 * checks whether device location services are enabled, and returns a structured
 * CaptureLocationResult with a LocationSnapshot or clear error reason/message.
 */
export async function captureCurrentLocationOnce(
  timeoutMs: number = PRECISE_LOCATION_TIMEOUT_MS
): Promise<CaptureLocationResult> {
  let perm = await getLocationPermissionStatus();
  if (!perm.granted && perm.canAskAgain) {
    perm = await requestLocationPermission();
  }

  if (!perm.granted) {
    return {
      ok: false,
      snapshot: emptySnapshot('denied'),
      reason: 'permission_denied',
      message: tStatic('locationError.permissionDenied'),
    };
  }

  const servicesEnabled = await isLocationServicesEnabled();
  if (!servicesEnabled) {
    return {
      ok: false,
      snapshot: emptySnapshot('unavailable'),
      reason: 'services_disabled',
      message: tStatic('locationError.servicesDisabled'),
    };
  }

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const loc = await new Promise<Location.LocationObject | null>((resolve) => {
    let settled = false;

    timeoutId = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    })
      .then((result) => {
        if (!settled) {
          settled = true;
          if (timeoutId !== null) clearTimeout(timeoutId);
          resolve(result);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          if (timeoutId !== null) clearTimeout(timeoutId);
          resolve(null);
        }
      });
  });

  if (loc) {
    return {
      ok: true,
      snapshot: toSnapshot(loc, 'precise'),
    };
  }

  return {
    ok: false,
    snapshot: emptySnapshot('unavailable'),
    reason: 'unavailable',
    message: tStatic('locationError.unavailable'),
  };
}
