/// <reference types="jest" />
import * as recordRepository from '../src/db/recordRepository';
import * as locationService from '../src/services/locationService';
import { useRecordStore } from '../src/store/useRecordStore';
import type { RecordItem } from '../src/types/record';

jest.mock('../src/db/schema', () => ({
  initDatabase: jest.fn().mockResolvedValue({}),
}));

jest.mock('../src/db/recordRepository', () => ({
  createRecord: jest.fn(),
  deleteRecord: jest.fn(),
  listRecords: jest.fn().mockResolvedValue([]),
  updateRecord: jest.fn(),
  updateRecordLocation: jest.fn(),
}));

jest.mock('../src/services/locationService', () => ({
  getLocationPermissionStatus: jest.fn(),
  requestLocationPermission: jest.fn(),
  startLocationWarmup: jest.fn(),
}));

jest.mock('../src/services/speechService', () => ({
  getSpeechPermissionStatus: jest.fn(),
  requestSpeechPermissions: jest.fn(),
  startSpeechSession: jest.fn(),
}));

describe('useRecordStore GPS backfill', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useRecordStore.setState({
      records: [],
      searchQuery: '',
      isInitialized: true,
      isLoading: false,
      recordingState: 'idle',
      partialTranscript: '',
      volumeLevel: 0,
      micPermissionDenied: false,
      speechError: null,
      lastSavedRecord: null,
    });
  });

  it('editRecord persists updated GPS coordinates and updates store state', async () => {
    const initial: RecordItem = {
      id: 'rec-1',
      content: '拜訪客戶',
      occurredAt: 1_700_000_000_000,
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
      isTimeSpecified: true,
      inputMethod: 'voice',
      latitude: null,
      longitude: null,
      accuracy: null,
      locationCapturedAt: null,
      locationStatus: 'unavailable',
    };

    const updatedRecord: RecordItem = {
      ...initial,
      latitude: 25.04776,
      longitude: 121.51705,
      accuracy: null,
      locationCapturedAt: 1_700_000_050_000,
      locationStatus: 'manual',
      updatedAt: 1_700_000_050_000,
    };

    useRecordStore.setState({ records: [initial], lastSavedRecord: initial });
    (recordRepository.updateRecord as jest.Mock).mockResolvedValue(updatedRecord);

    const result = await useRecordStore.getState().editRecord('rec-1', {
      content: '拜訪客戶',
      occurredAt: initial.occurredAt,
      isTimeSpecified: true,
      latitude: 25.04776,
      longitude: 121.51705,
      accuracy: null,
      locationCapturedAt: 1_700_000_050_000,
      locationStatus: 'manual',
    });

    expect(recordRepository.updateRecord).toHaveBeenCalledWith('rec-1', {
      content: '拜訪客戶',
      occurredAt: initial.occurredAt,
      isTimeSpecified: true,
      latitude: 25.04776,
      longitude: 121.51705,
      accuracy: null,
      locationCapturedAt: 1_700_000_050_000,
      locationStatus: 'manual',
    });
    expect(result).toEqual(updatedRecord);
    expect(useRecordStore.getState().records[0]).toEqual(updatedRecord);
    expect(useRecordStore.getState().lastSavedRecord).toEqual(updatedRecord);
  });

  it('addManualRecord uses provided location without starting warmup', async () => {
    const saved: RecordItem = {
      id: 'rec-2',
      content: '咖啡廳',
      occurredAt: 1_700_000_100_000,
      createdAt: 1_700_000_100_000,
      updatedAt: 1_700_000_100_000,
      isTimeSpecified: true,
      inputMethod: 'manual',
      latitude: 25.033964,
      longitude: 121.564468,
      accuracy: 12,
      locationCapturedAt: 1_700_000_099_000,
      locationStatus: 'precise',
    };
    (recordRepository.createRecord as jest.Mock).mockResolvedValue(saved);

    const result = await useRecordStore.getState().addManualRecord(
      '咖啡廳',
      1_700_000_100_000,
      true,
      {
        latitude: 25.033964,
        longitude: 121.564468,
        accuracy: 12,
        locationCapturedAt: 1_700_000_099_000,
        locationStatus: 'precise',
      }
    );

    expect(locationService.startLocationWarmup).not.toHaveBeenCalled();
    expect(recordRepository.createRecord).toHaveBeenCalledWith({
      content: '咖啡廳',
      occurredAt: 1_700_000_100_000,
      isTimeSpecified: true,
      inputMethod: 'manual',
      latitude: 25.033964,
      longitude: 121.564468,
      accuracy: 12,
      locationCapturedAt: 1_700_000_099_000,
      locationStatus: 'precise',
    });
    expect(result).toEqual(saved);
  });
});
