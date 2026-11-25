/// <reference types="jest" />
import * as settingsRepository from '../src/db/settingsRepository';
import {
  DEFAULT_RECORDING_WAIT_SECONDS,
  getRecordingSilenceTimeoutMs,
  MAX_RECORDING_WAIT_SECONDS,
  MIN_RECORDING_WAIT_SECONDS,
  normalizeRecordingWaitSeconds,
  RECORDING_WAIT_OPTIONS,
  setSettingsStorageAdapter,
  SETTING_KEY_RECORDING_WAIT_SECONDS,
  useSettingsStore,
  type SettingsStorageAdapter,
} from '../src/store/useSettingsStore';

jest.mock('../src/db/settingsRepository', () => ({
  getSetting: jest.fn(),
  setSetting: jest.fn(),
}));

describe('useSettingsStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setSettingsStorageAdapter(null);
    useSettingsStore.setState({
      recordingWaitSeconds: DEFAULT_RECORDING_WAIT_SECONDS,
      isLoaded: false,
    });
  });

  it('uses settingsRepository by default to load and persist recordingWaitSeconds', async () => {
    (settingsRepository.getSetting as jest.Mock).mockResolvedValue('3');
    (settingsRepository.setSetting as jest.Mock).mockResolvedValue(undefined);

    await useSettingsStore.getState().loadSettings();

    expect(settingsRepository.getSetting).toHaveBeenCalledWith(
      SETTING_KEY_RECORDING_WAIT_SECONDS
    );
    expect(useSettingsStore.getState().recordingWaitSeconds).toBe(3);
    expect(useSettingsStore.getState().getRecordingSilenceTimeoutMs()).toBe(3000);
    expect(useSettingsStore.getState().isLoaded).toBe(true);

    await useSettingsStore.getState().setRecordingWaitSeconds(5);
    expect(settingsRepository.setSetting).toHaveBeenCalledWith(
      SETTING_KEY_RECORDING_WAIT_SECONDS,
      '5'
    );
    expect(useSettingsStore.getState().recordingWaitSeconds).toBe(5);
  });

  it('exposes expected default state and selectable wait options', () => {
    expect(RECORDING_WAIT_OPTIONS).toEqual([1, 1.5, 2, 3, 4, 5]);
    expect(useSettingsStore.getState().recordingWaitSeconds).toBe(2);
    expect(useSettingsStore.getState().isLoaded).toBe(false);
    expect(useSettingsStore.getState().getRecordingSilenceTimeoutMs()).toBe(2000);
    expect(getRecordingSilenceTimeoutMs()).toBe(2000);
  });

  it('normalizes and clamps wait seconds to [1, 10]', () => {
    expect(normalizeRecordingWaitSeconds(0)).toBe(MIN_RECORDING_WAIT_SECONDS);
    expect(normalizeRecordingWaitSeconds(-3)).toBe(MIN_RECORDING_WAIT_SECONDS);
    expect(normalizeRecordingWaitSeconds(1.5)).toBe(1.5);
    expect(normalizeRecordingWaitSeconds(15)).toBe(MAX_RECORDING_WAIT_SECONDS);
    expect(normalizeRecordingWaitSeconds(Number.NaN)).toBe(
      DEFAULT_RECORDING_WAIT_SECONDS
    );
    expect(normalizeRecordingWaitSeconds(Number.POSITIVE_INFINITY)).toBe(
      DEFAULT_RECORDING_WAIT_SECONDS
    );
  });

  it('updates recordingWaitSeconds and persists via storage adapter', async () => {
    const adapter: SettingsStorageAdapter = {
      getSetting: jest.fn().mockResolvedValue(null),
      setSetting: jest.fn().mockResolvedValue(undefined),
    };
    setSettingsStorageAdapter(adapter);

    await useSettingsStore.getState().setRecordingWaitSeconds(1.5);
    expect(useSettingsStore.getState().recordingWaitSeconds).toBe(1.5);
    expect(useSettingsStore.getState().getRecordingSilenceTimeoutMs()).toBe(1500);
    expect(adapter.setSetting).toHaveBeenCalledWith(
      SETTING_KEY_RECORDING_WAIT_SECONDS,
      '1.5'
    );

    await useSettingsStore.getState().setRecordingWaitSeconds(25);
    expect(useSettingsStore.getState().recordingWaitSeconds).toBe(10);
    expect(adapter.setSetting).toHaveBeenCalledWith(
      SETTING_KEY_RECORDING_WAIT_SECONDS,
      '10'
    );
  });

  it('loads persisted recordingWaitSeconds from storage adapter', async () => {
    const adapter: SettingsStorageAdapter = {
      getSetting: jest.fn().mockResolvedValue('4'),
      setSetting: jest.fn().mockResolvedValue(undefined),
    };
    setSettingsStorageAdapter(adapter);

    await useSettingsStore.getState().loadSettings();

    expect(adapter.getSetting).toHaveBeenCalledWith(
      SETTING_KEY_RECORDING_WAIT_SECONDS
    );
    expect(useSettingsStore.getState().recordingWaitSeconds).toBe(4);
    expect(useSettingsStore.getState().getRecordingSilenceTimeoutMs()).toBe(4000);
    expect(useSettingsStore.getState().isLoaded).toBe(true);
  });

  it('falls back to default when persisted value is missing or invalid', async () => {
    const adapter: SettingsStorageAdapter = {
      getSetting: jest.fn().mockResolvedValue('not-a-number'),
      setSetting: jest.fn().mockResolvedValue(undefined),
    };
    setSettingsStorageAdapter(adapter);

    await useSettingsStore.getState().loadSettings();

    expect(useSettingsStore.getState().recordingWaitSeconds).toBe(
      DEFAULT_RECORDING_WAIT_SECONDS
    );
    expect(useSettingsStore.getState().isLoaded).toBe(true);
  });
});
