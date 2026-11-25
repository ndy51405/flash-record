import { generateRecordId } from './recordRepository';
import { initDatabase } from './schema';

export interface FavoriteLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  createdAt: number;
  updatedAt: number;
}

export interface CreateFavoriteLocationInput {
  id?: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface UpdateFavoriteLocationInput {
  name?: string;
  latitude?: number;
  longitude?: number;
}

interface FavoriteLocationRow {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  created_at: number;
  updated_at: number;
}

function mapRowToFavoriteLocation(row: FavoriteLocationRow): FavoriteLocation {
  return {
    id: row.id,
    name: row.name,
    latitude: row.latitude,
    longitude: row.longitude,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listFavoriteLocations(): Promise<FavoriteLocation[]> {
  const db = await initDatabase();
  const rows = await db.getAllAsync<FavoriteLocationRow>(
    `SELECT id, name, latitude, longitude, created_at, updated_at
     FROM favorite_locations
     ORDER BY updated_at DESC, created_at DESC`,
  );
  return rows.map(mapRowToFavoriteLocation);
}

export async function createFavoriteLocation(
  input: CreateFavoriteLocationInput,
): Promise<FavoriteLocation> {
  const db = await initDatabase();
  const now = Date.now();
  const id = input.id ?? generateRecordId();
  const trimmedName = input.name.trim();

  await db.runAsync(
    `INSERT INTO favorite_locations (
       id,
       name,
       latitude,
       longitude,
       created_at,
       updated_at
     ) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, trimmedName, input.latitude, input.longitude, now, now],
  );

  return {
    id,
    name: trimmedName,
    latitude: input.latitude,
    longitude: input.longitude,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateFavoriteLocation(
  id: string,
  patch: UpdateFavoriteLocationInput,
): Promise<FavoriteLocation | null> {
  const db = await initDatabase();
  const setClauses: string[] = [];
  const params: (string | number)[] = [];

  if (patch.name !== undefined) {
    setClauses.push('name = ?');
    params.push(patch.name.trim());
  }
  if (patch.latitude !== undefined) {
    setClauses.push('latitude = ?');
    params.push(patch.latitude);
  }
  if (patch.longitude !== undefined) {
    setClauses.push('longitude = ?');
    params.push(patch.longitude);
  }

  if (setClauses.length > 0) {
    setClauses.push('updated_at = ?');
    params.push(Date.now());
    params.push(id);

    await db.runAsync(
      `UPDATE favorite_locations SET ${setClauses.join(', ')} WHERE id = ?`,
      params,
    );
  }

  const row = await db.getFirstAsync<FavoriteLocationRow>(
    `SELECT id, name, latitude, longitude, created_at, updated_at
     FROM favorite_locations
     WHERE id = ?`,
    [id],
  );

  return row ? mapRowToFavoriteLocation(row) : null;
}

export async function deleteFavoriteLocation(id: string): Promise<void> {
  const db = await initDatabase();
  await db.runAsync('DELETE FROM favorite_locations WHERE id = ?', [id]);
}
