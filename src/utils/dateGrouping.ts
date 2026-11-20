import { RecordItem, RecordSection } from '../types/record';

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'] as const;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

function formatDateHeader(date: Date, todayKey: string, yesterdayKey: string): string {
  const key = getLocalDateKey(date);
  if (key === todayKey) {
    return '今天';
  }
  if (key === yesterdayKey) {
    return '昨天';
  }
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const weekday = WEEKDAY_LABELS[date.getDay()];
  return `${year}/${month}/${day} (${weekday})`;
}

/**
 * Formats a Unix timestamp (ms) into local "HH:mm" (24-hour).
 */
export function formatTimeHHMM(timestampMs: number): string {
  const date = new Date(timestampMs);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Formats a Unix timestamp (ms) into local "YYYY/MM/DD HH:mm".
 */
export function formatDateTimeLabel(timestampMs: number): string {
  const date = new Date(timestampMs);
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}/${month}/${day} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Groups records by local calendar day into sections ordered newest-first.
 * Section titles use "今天", "昨天", or "YYYY/MM/DD (X)" (e.g. "2026/11/18 (三)").
 */
export function groupRecordsByDate(
  records: RecordItem[],
  now: Date = new Date()
): RecordSection[] {
  if (records.length === 0) {
    return [];
  }

  const todayKey = getLocalDateKey(now);
  const yesterdayDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1
  );
  const yesterdayKey = getLocalDateKey(yesterdayDate);

  const sorted = [...records].sort(
    (a, b) => b.occurredAt - a.occurredAt || b.createdAt - a.createdAt
  );

  const sectionMap = new Map<string, RecordSection>();

  for (const record of sorted) {
    const date = new Date(record.occurredAt);
    const dateKey = getLocalDateKey(date);
    let section = sectionMap.get(dateKey);

    if (!section) {
      section = {
        dateKey,
        title: formatDateHeader(date, todayKey, yesterdayKey),
        data: [],
      };
      sectionMap.set(dateKey, section);
    }

    section.data.push(record);
  }

  return Array.from(sectionMap.values());
}
