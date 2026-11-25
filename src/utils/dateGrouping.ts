import type { AppLocale } from '../i18n/types';
import { RecordItem, RecordSection } from '../types/record';

const WEEKDAY_LABELS: Record<AppLocale, readonly string[]> = {
  'zh-TW': ['日', '一', '二', '三', '四', '五', '六'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const RELATIVE_DAY_LABELS: Record<AppLocale, { today: string; yesterday: string }> = {
  'zh-TW': { today: '今天', yesterday: '昨天' },
  en: { today: 'Today', yesterday: 'Yesterday' },
};

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

function formatDateHeaderWithKeys(
  date: Date,
  todayKey: string,
  yesterdayKey: string,
  locale: AppLocale = 'zh-TW'
): string {
  const effectiveLocale: AppLocale = locale === 'en' ? 'en' : 'zh-TW';
  const key = getLocalDateKey(date);
  if (key === todayKey) {
    return RELATIVE_DAY_LABELS[effectiveLocale].today;
  }
  if (key === yesterdayKey) {
    return RELATIVE_DAY_LABELS[effectiveLocale].yesterday;
  }
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const weekday = WEEKDAY_LABELS[effectiveLocale][date.getDay()];
  return `${year}/${month}/${day} (${weekday})`;
}

/**
 * Formats a section date header relative to `now` for the given locale.
 * - 'zh-TW': "今天", "昨天", or "YYYY/MM/DD (三)"
 * - 'en': "Today", "Yesterday", or "YYYY/MM/DD (Wed)"
 */
export function formatSectionDateHeader(
  date: Date,
  now: Date = new Date(),
  locale: AppLocale = 'zh-TW'
): string {
  const todayKey = getLocalDateKey(now);
  const yesterdayDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1
  );
  const yesterdayKey = getLocalDateKey(yesterdayDate);
  return formatDateHeaderWithKeys(date, todayKey, yesterdayKey, locale);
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
 * Section titles use "今天"/"Today", "昨天"/"Yesterday", or "YYYY/MM/DD (X)".
 */
export function groupRecordsByDate(
  records: RecordItem[],
  now: Date = new Date(),
  locale: AppLocale = 'zh-TW'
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
        title: formatDateHeaderWithKeys(date, todayKey, yesterdayKey, locale),
        data: [],
      };
      sectionMap.set(dateKey, section);
    }

    section.data.push(record);
  }

  return Array.from(sectionMap.values());
}

/**
 * Formats a day's records in ascending chronological order as
 * "HH:mm <content>" lines for clipboard sharing.
 */
export function formatDayItineraryForClipboard(records: RecordItem[]): string {
  return [...records]
    .sort((a, b) => a.occurredAt - b.occurredAt || a.createdAt - b.createdAt)
    .map((r) => `${formatTimeHHMM(r.occurredAt)} ${r.content}`)
    .join('\n');
}
