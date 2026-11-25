import * as SQLite from 'expo-sqlite';

export const DATABASE_NAME = 'flash_record.db';

const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY NOT NULL,
  content TEXT NOT NULL,
  occurred_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  is_time_specified INTEGER NOT NULL DEFAULT 0,
  input_method TEXT NOT NULL DEFAULT 'voice',
  latitude REAL,
  longitude REAL,
  accuracy REAL,
  location_captured_at INTEGER,
  location_status TEXT NOT NULL DEFAULT 'pending'
);

CREATE INDEX IF NOT EXISTS idx_records_occurred_at
  ON records (occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_records_geo
  ON records (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE TABLE IF NOT EXISTS favorite_locations (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Opens the SQLite database and idempotently initializes the schema and indexes.
 * Concurrent calls share the same initialization promise.
 */
export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await db.execAsync(SCHEMA_SQL);
      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

/**
 * Returns the initialized SQLite database instance.
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  return initDatabase();
}
