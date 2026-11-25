import { initDatabase } from './schema';

interface SettingRow {
  key: string;
  value: string;
  updated_at: number;
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await initDatabase();
  const row = await db.getFirstAsync<SettingRow>(
    'SELECT key, value, updated_at FROM app_settings WHERE key = ?',
    [key],
  );
  return row ? row.value : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await initDatabase();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = excluded.updated_at`,
    [key, value, now],
  );
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const db = await initDatabase();
  const rows = await db.getAllAsync<SettingRow>(
    'SELECT key, value, updated_at FROM app_settings',
  );
  const result: Record<string, string> = {};
  for (const row of rows) {
    result[row.key] = row.value;
  }
  return result;
}
