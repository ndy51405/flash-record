/// <reference types="jest" />
import {
  createFavoriteLocation,
  deleteFavoriteLocation,
  listFavoriteLocations,
  updateFavoriteLocation,
} from '../src/db/favoriteLocationRepository';
import { initDatabase } from '../src/db/schema';

jest.mock('../src/db/schema', () => ({
  initDatabase: jest.fn(),
}));

describe('favoriteLocationRepository', () => {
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

  it('lists favorite locations mapped from database rows', async () => {
    mockGetAllAsync.mockResolvedValue([
      {
        id: 'fav-1',
        name: '公司',
        latitude: 25.033964,
        longitude: 121.564468,
        created_at: 1000,
        updated_at: 2000,
      },
      {
        id: 'fav-2',
        name: '家',
        latitude: 25.047924,
        longitude: 121.517081,
        created_at: 900,
        updated_at: 1500,
      },
    ]);

    const items = await listFavoriteLocations();

    expect(mockGetAllAsync).toHaveBeenCalledTimes(1);
    expect(items).toEqual([
      {
        id: 'fav-1',
        name: '公司',
        latitude: 25.033964,
        longitude: 121.564468,
        createdAt: 1000,
        updatedAt: 2000,
      },
      {
        id: 'fav-2',
        name: '家',
        latitude: 25.047924,
        longitude: 121.517081,
        createdAt: 900,
        updatedAt: 1500,
      },
    ]);
  });

  it('creates a favorite location with trimmed name and timestamps', async () => {
    const created = await createFavoriteLocation({
      id: 'fav-custom',
      name: '  台北車站  ',
      latitude: 25.047924,
      longitude: 121.517081,
    });

    expect(mockRunAsync).toHaveBeenCalledTimes(1);
    const [sql, params] = mockRunAsync.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('INSERT INTO favorite_locations');
    expect(params).toEqual([
      'fav-custom',
      '台北車站',
      25.047924,
      121.517081,
      expect.any(Number),
      expect.any(Number),
    ]);
    expect(created).toEqual({
      id: 'fav-custom',
      name: '台北車站',
      latitude: 25.047924,
      longitude: 121.517081,
      createdAt: expect.any(Number),
      updatedAt: expect.any(Number),
    });
  });

  it('updates a favorite location and returns the updated entity', async () => {
    mockGetFirstAsync.mockResolvedValue({
      id: 'fav-1',
      name: '新公司',
      latitude: 25.033,
      longitude: 121.5654,
      created_at: 1000,
      updated_at: 3000,
    });

    const updated = await updateFavoriteLocation('fav-1', {
      name: '  新公司 ',
      latitude: 25.033,
      longitude: 121.5654,
    });

    expect(mockRunAsync).toHaveBeenCalledTimes(1);
    const [sql, params] = mockRunAsync.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('UPDATE favorite_locations SET');
    expect(sql).toContain('name = ?');
    expect(sql).toContain('latitude = ?');
    expect(sql).toContain('longitude = ?');
    expect(params).toEqual([
      '新公司',
      25.033,
      121.5654,
      expect.any(Number),
      'fav-1',
    ]);
    expect(updated).toEqual({
      id: 'fav-1',
      name: '新公司',
      latitude: 25.033,
      longitude: 121.5654,
      createdAt: 1000,
      updatedAt: 3000,
    });
  });

  it('returns null when updating a non-existent favorite location', async () => {
    mockGetFirstAsync.mockResolvedValue(null);

    const updated = await updateFavoriteLocation('missing', { name: '無' });

    expect(updated).toBeNull();
  });

  it('deletes a favorite location by id', async () => {
    await deleteFavoriteLocation('fav-1');

    expect(mockRunAsync).toHaveBeenCalledWith(
      'DELETE FROM favorite_locations WHERE id = ?',
      ['fav-1'],
    );
  });
});
