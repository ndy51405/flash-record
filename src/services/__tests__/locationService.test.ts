import * as Location from 'expo-location';
import {
  captureCurrentLocationOnce,
  isLocationServicesEnabled,
  startLocationWarmup,
} from '../locationService';

jest.mock('expo-location', () => ({
  Accuracy: {
    Balanced: 3,
  },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

const mockGetForegroundPermissionsAsync =
  Location.getForegroundPermissionsAsync as jest.Mock;
const mockRequestForegroundPermissionsAsync =
  Location.requestForegroundPermissionsAsync as jest.Mock;
const mockHasServicesEnabledAsync =
  Location.hasServicesEnabledAsync as jest.Mock;
const mockGetLastKnownPositionAsync =
  Location.getLastKnownPositionAsync as jest.Mock;
const mockGetCurrentPositionAsync =
  Location.getCurrentPositionAsync as jest.Mock;

describe('locationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('isLocationServicesEnabled', () => {
    it('returns true when Location.hasServicesEnabledAsync resolves true', async () => {
      mockHasServicesEnabledAsync.mockResolvedValue(true);
      await expect(isLocationServicesEnabled()).resolves.toBe(true);
    });

    it('returns false when Location.hasServicesEnabledAsync resolves false', async () => {
      mockHasServicesEnabledAsync.mockResolvedValue(false);
      await expect(isLocationServicesEnabled()).resolves.toBe(false);
    });

    it('returns false when Location.hasServicesEnabledAsync throws', async () => {
      mockHasServicesEnabledAsync.mockRejectedValue(new Error('native error'));
      await expect(isLocationServicesEnabled()).resolves.toBe(false);
    });
  });

  describe('startLocationWarmup (FR-2: non-blocking, no system dialogs)', () => {
    it('returns denied and never requests permission or location when permission is denied', async () => {
      mockGetForegroundPermissionsAsync.mockResolvedValue({
        granted: false,
        canAskAgain: true,
        status: 'denied',
      });

      const warmup = startLocationWarmup();
      const snapshot = await warmup.waitForPrecise();

      expect(snapshot).toEqual({
        latitude: null,
        longitude: null,
        accuracy: null,
        locationCapturedAt: null,
        locationStatus: 'denied',
      });
      expect(warmup.getBestSnapshot().locationStatus).toBe('denied');
      expect(mockRequestForegroundPermissionsAsync).not.toHaveBeenCalled();
      expect(mockHasServicesEnabledAsync).not.toHaveBeenCalled();
      expect(mockGetLastKnownPositionAsync).not.toHaveBeenCalled();
      expect(mockGetCurrentPositionAsync).not.toHaveBeenCalled();
    });

    it('returns unavailable and never calls getLastKnownPositionAsync or getCurrentPositionAsync when GPS services are disabled', async () => {
      mockGetForegroundPermissionsAsync.mockResolvedValue({
        granted: true,
        canAskAgain: true,
        status: 'granted',
      });
      mockHasServicesEnabledAsync.mockResolvedValue(false);

      const warmup = startLocationWarmup();
      const snapshot = await warmup.waitForPrecise();

      expect(snapshot).toEqual({
        latitude: null,
        longitude: null,
        accuracy: null,
        locationCapturedAt: null,
        locationStatus: 'unavailable',
      });
      expect(warmup.getBestSnapshot().locationStatus).toBe('unavailable');
      expect(mockRequestForegroundPermissionsAsync).not.toHaveBeenCalled();
      expect(mockGetLastKnownPositionAsync).not.toHaveBeenCalled();
      expect(mockGetCurrentPositionAsync).not.toHaveBeenCalled();
    });

    it('returns precise snapshot when permission is granted and GPS services are enabled', async () => {
      mockGetForegroundPermissionsAsync.mockResolvedValue({
        granted: true,
        canAskAgain: true,
        status: 'granted',
      });
      mockHasServicesEnabledAsync.mockResolvedValue(true);
      mockGetLastKnownPositionAsync.mockResolvedValue(null);
      mockGetCurrentPositionAsync.mockResolvedValue({
        coords: {
          latitude: 25.033964,
          longitude: 121.564468,
          accuracy: 12.5,
        },
        timestamp: 1700000000000,
      });

      const warmup = startLocationWarmup();
      const snapshot = await warmup.waitForPrecise();

      expect(snapshot).toEqual({
        latitude: 25.033964,
        longitude: 121.564468,
        accuracy: 12.5,
        locationCapturedAt: 1700000000000,
        locationStatus: 'precise',
      });
      expect(mockRequestForegroundPermissionsAsync).not.toHaveBeenCalled();
    });
  });

  describe('captureCurrentLocationOnce (FR-1: on-demand GPS capture)', () => {
    it('requests permission when undetermined and returns precise location on success', async () => {
      mockGetForegroundPermissionsAsync.mockResolvedValue({
        granted: false,
        canAskAgain: true,
        status: 'undetermined',
      });
      mockRequestForegroundPermissionsAsync.mockResolvedValue({
        granted: true,
        canAskAgain: true,
        status: 'granted',
      });
      mockHasServicesEnabledAsync.mockResolvedValue(true);
      mockGetCurrentPositionAsync.mockResolvedValue({
        coords: {
          latitude: 25.04776,
          longitude: 121.51705,
          accuracy: 8,
        },
        timestamp: 1700000005000,
      });

      const result = await captureCurrentLocationOnce(1000);

      expect(mockRequestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        ok: true,
        snapshot: {
          latitude: 25.04776,
          longitude: 121.51705,
          accuracy: 8,
          locationCapturedAt: 1700000005000,
          locationStatus: 'precise',
        },
      });
    });

    it('returns permission_denied when permission is denied and cannot ask again', async () => {
      mockGetForegroundPermissionsAsync.mockResolvedValue({
        granted: false,
        canAskAgain: false,
        status: 'denied',
      });

      const result = await captureCurrentLocationOnce(1000);

      expect(mockRequestForegroundPermissionsAsync).not.toHaveBeenCalled();
      expect(mockHasServicesEnabledAsync).not.toHaveBeenCalled();
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('permission_denied');
      expect(result.snapshot.locationStatus).toBe('denied');
      expect(result.message).toBeTruthy();
    });

    it('returns services_disabled when GPS services are turned off', async () => {
      mockGetForegroundPermissionsAsync.mockResolvedValue({
        granted: true,
        canAskAgain: true,
        status: 'granted',
      });
      mockHasServicesEnabledAsync.mockResolvedValue(false);

      const result = await captureCurrentLocationOnce(1000);

      expect(mockGetCurrentPositionAsync).not.toHaveBeenCalled();
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('services_disabled');
      expect(result.snapshot.locationStatus).toBe('unavailable');
      expect(result.message).toBeTruthy();
    });

    it('returns unavailable when getCurrentPositionAsync fails', async () => {
      mockGetForegroundPermissionsAsync.mockResolvedValue({
        granted: true,
        canAskAgain: true,
        status: 'granted',
      });
      mockHasServicesEnabledAsync.mockResolvedValue(true);
      mockGetCurrentPositionAsync.mockRejectedValue(new Error('timeout'));

      const result = await captureCurrentLocationOnce(1000);

      expect(result.ok).toBe(false);
      expect(result.reason).toBe('unavailable');
      expect(result.snapshot.locationStatus).toBe('unavailable');
      expect(result.message).toBeTruthy();
    });
  });
});
