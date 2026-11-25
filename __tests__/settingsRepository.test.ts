/// <reference types="jest" />
import { initDatabase } from '../src/db/schema';
import {
  getAllSettings,
  getSetting,
  setSetting,
} from '../src/db/settingsRepository';

jest.mock('../src/db/schema', () => ({
  initDatabase: jest.fn(),
}));

describe('settingsRepository', () => {
  const mockRunAsync = jest.fn();
  const mockGetFirstAsync = jest.fn();
  const mockGetAllAsync = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (initDatabase as jest.Mock).mockResolvedValue({
      runAsync: mockRunAsync,
      getFirstAsync: mockGetFirstAsync,
      getAllAsync: mockGetAllAsync,
    });
  });

  it('returns setting value when key exists', async () => {
    mockGetFirstAsync.mockResolvedValue({
      key: 'theme',
      value: 'dark',
      updated_at: 1000,
    });

    const value = await getSetting('theme');

    expect(mockGetFirstAsync).toHaveBeenCalledWith(
      'SELECT key, value, updated_at FROM app_settings WHERE key = ?',
      ['theme'],
    );
    expect(value).toBe('dark');
  });

  it('returns null when setting key does not exist', async () => {
    mockGetFirstAsync.mockResolvedValue(null);

    const value = await getSetting('missing_key');

    expect(value).toBeNull();
  });

  it('upserts a setting via setSetting', async () => {
    await setSetting('auto_record', 'true');

    expect(mockRunAsync).toHaveBeenCalledTimes(1);
    const [sql, params] = mockRunAsync.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('INSERT INTO app_settings');
    expect(sql).toContain('ON CONFLICT(key) DO UPDATE');
    expect(params).toEqual(['auto_record', 'true', expect.any(Number)]);
  });

  it('returns all settings as a key-value map', async () => {
    mockGetAllAsync.mockResolvedValue([
      { key: 'auto_record', value: 'true', updated_at: 1000 },
      { key: 'silence_ms', value: '2000', updated_at: 2000 },
    ]);

    const settings = await getAllSettings();

    expect(mockGetAllAsync).toHaveBeenCalledTimes(1);
    expect(settings).toEqual({
      auto_record: 'true',
      silence_ms: '2000',
    });
  });
});
