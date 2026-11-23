/// <reference types="jest" />
import { updateRecord } from '../src/db/recordRepository';
import { initDatabase } from '../src/db/schema';

jest.mock('../src/db/schema', () => ({
  initDatabase: jest.fn(),
}));

describe('recordRepository.updateRecord GPS backfill', () => {
  const mockRunAsync = jest.fn();
  const mockGetFirstAsync = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (initDatabase as jest.Mock).mockResolvedValue({
      runAsync: mockRunAsync,
      getFirstAsync: mockGetFirstAsync,
    });
  });

  it('updates GPS coordinates and manual locationStatus alongside content', async () => {
    const now = 1_700_000_000_000;
    mockGetFirstAsync.mockResolvedValue({
      id: 'rec-1',
      content: '午餐',
      occurred_at: now,
      created_at: now,
      updated_at: now + 1000,
      is_time_specified: 1,
      input_method: 'voice',
      latitude: 25.033964,
      longitude: 121.564468,
      accuracy: null,
      location_captured_at: now + 500,
      location_status: 'manual',
    });

    const updated = await updateRecord('rec-1', {
      content: '午餐',
      latitude: 25.033964,
      longitude: 121.564468,
      accuracy: null,
      locationCapturedAt: now + 500,
      locationStatus: 'manual',
    });

    expect(mockRunAsync).toHaveBeenCalledTimes(1);
    const [sql, params] = mockRunAsync.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('content = ?');
    expect(sql).toContain('latitude = ?');
    expect(sql).toContain('longitude = ?');
    expect(sql).toContain('accuracy = ?');
    expect(sql).toContain('location_captured_at = ?');
    expect(sql).toContain('location_status = ?');
    expect(params).toEqual([
      '午餐',
      25.033964,
      121.564468,
      null,
      now + 500,
      'manual',
      expect.any(Number),
      'rec-1',
    ]);

    expect(updated).not.toBeNull();
    expect(updated?.latitude).toBe(25.033964);
    expect(updated?.longitude).toBe(121.564468);
    expect(updated?.accuracy).toBeNull();
    expect(updated?.locationStatus).toBe('manual');
  });

  it('updates only content when location fields are omitted', async () => {
    const now = 1_700_000_000_000;
    mockGetFirstAsync.mockResolvedValue({
      id: 'rec-2',
      content: '開會',
      occurred_at: now,
      created_at: now,
      updated_at: now + 1000,
      is_time_specified: 0,
      input_method: 'manual',
      latitude: null,
      longitude: null,
      accuracy: null,
      location_captured_at: null,
      location_status: 'unavailable',
    });

    await updateRecord('rec-2', { content: '開會' });

    const [sql] = mockRunAsync.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('content = ?');
    expect(sql).not.toContain('latitude = ?');
    expect(sql).not.toContain('location_status = ?');
  });
});
