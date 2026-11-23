import {
  CreateRecordInput,
  InputMethod,
  LocationStatus,
  RecordItem,
  UpdateLocationInput,
  UpdateRecordInput,
} from '../types/record';
import { initDatabase } from './schema';

interface RecordRow {
  id: string;
  content: string;
  occurred_at: number;
  created_at: number;
  updated_at: number;
  is_time_specified: number;
  input_method: string;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  location_captured_at: number | null;
  location_status: string;
}

const VALID_LOCATION_STATUSES: ReadonlySet<string> = new Set<LocationStatus>([
  'pending',
  'cached',
  'precise',
  'manual',
  'denied',
  'unavailable',
]);

function mapRowToRecord(row: RecordRow): RecordItem {
  const inputMethod: InputMethod =
    row.input_method === 'manual' ? 'manual' : 'voice';
  const locationStatus: LocationStatus = VALID_LOCATION_STATUSES.has(
    row.location_status
  )
    ? (row.location_status as LocationStatus)
    : 'unavailable';

  return {
    id: row.id,
    content: row.content,
    occurredAt: row.occurred_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isTimeSpecified: row.is_time_specified === 1,
    inputMethod,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    accuracy: row.accuracy ?? null,
    locationCapturedAt: row.location_captured_at ?? null,
    locationStatus,
  };
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

/**
 * Generates an RFC 4122 UUID v4 string without external dependencies.
 */
export function generateRecordId(): string {
  const bytes = new Uint8Array(16);
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
    ''
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function createRecord(
  input: CreateRecordInput
): Promise<RecordItem> {
  const db = await initDatabase();
  const now = Date.now();
  const id = input.id ?? generateRecordId();
  const createdAt = input.createdAt ?? now;
  const updatedAt = createdAt;
  const latitude = input.latitude ?? null;
  const longitude = input.longitude ?? null;
  const accuracy = input.accuracy ?? null;
  const locationCapturedAt = input.locationCapturedAt ?? null;

  await db.runAsync(
    `INSERT INTO records (
      id,
      content,
      occurred_at,
      created_at,
      updated_at,
      is_time_specified,
      input_method,
      latitude,
      longitude,
      accuracy,
      location_captured_at,
      location_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.content,
      input.occurredAt,
      createdAt,
      updatedAt,
      input.isTimeSpecified ? 1 : 0,
      input.inputMethod,
      latitude,
      longitude,
      accuracy,
      locationCapturedAt,
      input.locationStatus,
    ]
  );

  return {
    id,
    content: input.content,
    occurredAt: input.occurredAt,
    createdAt,
    updatedAt,
    isTimeSpecified: input.isTimeSpecified,
    inputMethod: input.inputMethod,
    latitude,
    longitude,
    accuracy,
    locationCapturedAt,
    locationStatus: input.locationStatus,
  };
}

export async function listRecords(searchQuery?: string): Promise<RecordItem[]> {
  const db = await initDatabase();
  const trimmed = searchQuery?.trim();

  if (trimmed) {
    const pattern = `%${escapeLikePattern(trimmed)}%`;
    const rows = await db.getAllAsync<RecordRow>(
      `SELECT
        id,
        content,
        occurred_at,
        created_at,
        updated_at,
        is_time_specified,
        input_method,
        latitude,
        longitude,
        accuracy,
        location_captured_at,
        location_status
      FROM records
      WHERE content LIKE ? ESCAPE '\\'
      ORDER BY occurred_at DESC, created_at DESC`,
      [pattern]
    );
    return rows.map(mapRowToRecord);
  }

  const rows = await db.getAllAsync<RecordRow>(
    `SELECT
      id,
      content,
      occurred_at,
      created_at,
      updated_at,
      is_time_specified,
      input_method,
      latitude,
      longitude,
      accuracy,
      location_captured_at,
      location_status
    FROM records
    ORDER BY occurred_at DESC, created_at DESC`
  );
  return rows.map(mapRowToRecord);
}

export async function updateRecord(
  id: string,
  patch: UpdateRecordInput
): Promise<RecordItem | null> {
  const db = await initDatabase();
  const setClauses: string[] = [];
  const params: (string | number | null)[] = [];

  if (patch.content !== undefined) {
    setClauses.push('content = ?');
    params.push(patch.content);
  }
  if (patch.occurredAt !== undefined) {
    setClauses.push('occurred_at = ?');
    params.push(patch.occurredAt);
  }
  if (patch.isTimeSpecified !== undefined) {
    setClauses.push('is_time_specified = ?');
    params.push(patch.isTimeSpecified ? 1 : 0);
  }
  if (patch.latitude !== undefined) {
    setClauses.push('latitude = ?');
    params.push(patch.latitude);
  }
  if (patch.longitude !== undefined) {
    setClauses.push('longitude = ?');
    params.push(patch.longitude);
  }
  if (patch.accuracy !== undefined) {
    setClauses.push('accuracy = ?');
    params.push(patch.accuracy);
  }
  if (patch.locationCapturedAt !== undefined) {
    setClauses.push('location_captured_at = ?');
    params.push(patch.locationCapturedAt);
  }
  if (patch.locationStatus !== undefined) {
    setClauses.push('location_status = ?');
    params.push(patch.locationStatus);
  }

  if (setClauses.length > 0) {
    setClauses.push('updated_at = ?');
    params.push(Date.now());
    params.push(id);

    await db.runAsync(
      `UPDATE records SET ${setClauses.join(', ')} WHERE id = ?`,
      params
    );
  }

  const row = await db.getFirstAsync<RecordRow>(
    `SELECT
      id,
      content,
      occurred_at,
      created_at,
      updated_at,
      is_time_specified,
      input_method,
      latitude,
      longitude,
      accuracy,
      location_captured_at,
      location_status
    FROM records
    WHERE id = ?`,
    [id]
  );

  return row ? mapRowToRecord(row) : null;
}

export async function updateRecordLocation(
  id: string,
  location: UpdateLocationInput
): Promise<void> {
  const db = await initDatabase();
  await db.runAsync(
    `UPDATE records
    SET
      latitude = ?,
      longitude = ?,
      accuracy = ?,
      location_captured_at = ?,
      location_status = ?,
      updated_at = ?
    WHERE id = ?`,
    [
      location.latitude,
      location.longitude,
      location.accuracy,
      location.locationCapturedAt,
      location.locationStatus,
      Date.now(),
      id,
    ]
  );
}

export async function deleteRecord(id: string): Promise<void> {
  const db = await initDatabase();
  await db.runAsync('DELETE FROM records WHERE id = ?', [id]);
}
