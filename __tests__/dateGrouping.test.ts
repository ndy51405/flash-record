/// <reference types="jest" />
import { RecordItem } from '../src/types/record';
import {
  formatDateTimeLabel,
  formatDayItineraryForClipboard,
  formatSectionDateHeader,
  formatTimeHHMM,
  groupRecordsByDate,
} from '../src/utils/dateGrouping';

function makeRecord(overrides: Partial<RecordItem> & { id: string; occurredAt: number }): RecordItem {
  return {
    content: `Record ${overrides.id}`,
    createdAt: overrides.occurredAt,
    updatedAt: overrides.occurredAt,
    isTimeSpecified: false,
    inputMethod: 'voice',
    latitude: null,
    longitude: null,
    accuracy: null,
    locationCapturedAt: null,
    locationStatus: 'pending',
    ...overrides,
  };
}

describe('dateGrouping', () => {
  describe('formatTimeHHMM', () => {
    it('formats midnight with leading zeros', () => {
      const ts = new Date(2026, 10, 20, 0, 0, 0).getTime();
      expect(formatTimeHHMM(ts)).toBe('00:00');
    });

    it('zero-pads single-digit hours and minutes', () => {
      const ts = new Date(2026, 10, 20, 8, 5, 0).getTime();
      expect(formatTimeHHMM(ts)).toBe('08:05');
    });

    it('formats afternoon and late night in 24-hour format', () => {
      expect(formatTimeHHMM(new Date(2026, 10, 20, 14, 25, 0).getTime())).toBe('14:25');
      expect(formatTimeHHMM(new Date(2026, 10, 20, 23, 59, 0).getTime())).toBe('23:59');
    });
  });

  describe('formatDateTimeLabel', () => {
    it('formats full date and time with zero-padding', () => {
      const ts = new Date(2026, 0, 5, 9, 3, 0).getTime();
      expect(formatDateTimeLabel(ts)).toBe('2026/01/05 09:03');
    });

    it('formats double-digit month, day, hour, and minute', () => {
      const ts = new Date(2026, 10, 18, 14, 25, 0).getTime();
      expect(formatDateTimeLabel(ts)).toBe('2026/11/18 14:25');
    });
  });

  describe('groupRecordsByDate', () => {
    const now = new Date(2026, 10, 20, 15, 30, 0); // 2026/11/20 (五)

    it('returns an empty array when given no records', () => {
      expect(groupRecordsByDate([], now)).toEqual([]);
    });

    it('groups records into 今天, 昨天, and YYYY/MM/DD (X)', () => {
      const rOlder = makeRecord({
        id: 'older',
        occurredAt: new Date(2026, 10, 18, 9, 0).getTime(), // 2026/11/18 (三)
      });
      const rYesterday = makeRecord({
        id: 'yesterday',
        occurredAt: new Date(2026, 10, 19, 20, 15).getTime(),
      });
      const rTodayMorning = makeRecord({
        id: 'today-am',
        occurredAt: new Date(2026, 10, 20, 8, 30).getTime(),
      });
      const rTodayAfternoon = makeRecord({
        id: 'today-pm',
        occurredAt: new Date(2026, 10, 20, 14, 45).getTime(),
      });

      const sections = groupRecordsByDate(
        [rOlder, rTodayMorning, rYesterday, rTodayAfternoon],
        now
      );

      expect(sections).toHaveLength(3);
      expect(sections[0]).toEqual({
        dateKey: '2026-11-20',
        title: '今天',
        data: [rTodayAfternoon, rTodayMorning],
      });
      expect(sections[1]).toEqual({
        dateKey: '2026-11-19',
        title: '昨天',
        data: [rYesterday],
      });
      expect(sections[2]).toEqual({
        dateKey: '2026-11-18',
        title: '2026/11/18 (三)',
        data: [rOlder],
      });
    });

    it('breaks ties on occurredAt using createdAt descending', () => {
      const sameOccurredAt = new Date(2026, 10, 20, 12, 0).getTime();
      const firstCreated = makeRecord({
        id: 'first',
        occurredAt: sameOccurredAt,
        createdAt: sameOccurredAt + 1000,
      });
      const secondCreated = makeRecord({
        id: 'second',
        occurredAt: sameOccurredAt,
        createdAt: sameOccurredAt + 5000,
      });

      const sections = groupRecordsByDate([firstCreated, secondCreated], now);
      expect(sections[0].data.map((r) => r.id)).toEqual(['second', 'first']);
    });

    it('does not mutate the input array', () => {
      const r1 = makeRecord({
        id: '1',
        occurredAt: new Date(2026, 10, 18, 10, 0).getTime(),
      });
      const r2 = makeRecord({
        id: '2',
        occurredAt: new Date(2026, 10, 20, 10, 0).getTime(),
      });
      const input = [r1, r2];
      groupRecordsByDate(input, now);
      expect(input.map((r) => r.id)).toEqual(['1', '2']);
    });

    it('handles midnight boundaries between adjacent days', () => {
      const endOfYesterday = makeRecord({
        id: 'end-yesterday',
        occurredAt: new Date(2026, 10, 19, 23, 59, 59, 999).getTime(),
      });
      const startOfToday = makeRecord({
        id: 'start-today',
        occurredAt: new Date(2026, 10, 20, 0, 0, 0, 0).getTime(),
      });

      const sections = groupRecordsByDate([endOfYesterday, startOfToday], now);
      expect(sections.map((s) => s.title)).toEqual(['今天', '昨天']);
      expect(sections[0].data[0].id).toBe('start-today');
      expect(sections[1].data[0].id).toBe('end-yesterday');
    });

    it('handles year boundary for 昨天 correctly', () => {
      const newYearsDay = new Date(2027, 0, 1, 9, 0, 0);
      const newYearsEveRecord = makeRecord({
        id: 'nye',
        occurredAt: new Date(2026, 11, 31, 22, 0, 0).getTime(),
      });
      const newYearsDayRecord = makeRecord({
        id: 'nyd',
        occurredAt: new Date(2027, 0, 1, 1, 0, 0).getTime(),
      });

      const sections = groupRecordsByDate(
        [newYearsEveRecord, newYearsDayRecord],
        newYearsDay
      );
      expect(sections[0].title).toBe('今天');
      expect(sections[0].dateKey).toBe('2027-01-01');
      expect(sections[1].title).toBe('昨天');
      expect(sections[1].dateKey).toBe('2026-12-31');
    });

    it('handles month boundary for 昨天 correctly (non-leap and leap year)', () => {
      const march1NonLeap = new Date(2026, 2, 1, 10, 0, 0);
      const feb28Record = makeRecord({
        id: 'feb28',
        occurredAt: new Date(2026, 1, 28, 18, 0, 0).getTime(),
      });
      expect(groupRecordsByDate([feb28Record], march1NonLeap)[0].title).toBe('昨天');

      const march1Leap = new Date(2028, 2, 1, 10, 0, 0);
      const feb29Record = makeRecord({
        id: 'feb29',
        occurredAt: new Date(2028, 1, 29, 18, 0, 0).getTime(),
      });
      expect(groupRecordsByDate([feb29Record], march1Leap)[0].title).toBe('昨天');
    });

    it('formats all seven Chinese weekday labels correctly', () => {
      // 2026-11-08 (Sun) through 2026-11-14 (Sat)
      const expected = [
        { day: 8, title: '2026/11/08 (日)' },
        { day: 9, title: '2026/11/09 (一)' },
        { day: 10, title: '2026/11/10 (二)' },
        { day: 11, title: '2026/11/11 (三)' },
        { day: 12, title: '2026/11/12 (四)' },
        { day: 13, title: '2026/11/13 (五)' },
        { day: 14, title: '2026/11/14 (六)' },
      ];

      const records = expected.map(({ day }) =>
        makeRecord({
          id: `day-${day}`,
          occurredAt: new Date(2026, 10, day, 12, 0, 0).getTime(),
        })
      );

      const sections = groupRecordsByDate(records, now);
      // Sections are newest-first
      expect(sections.map((s) => s.title)).toEqual(
        expected.map((e) => e.title).reverse()
      );
    });

    it('formats future dates using YYYY/MM/DD (X)', () => {
      const tomorrowRecord = makeRecord({
        id: 'tomorrow',
        occurredAt: new Date(2026, 10, 21, 9, 0, 0).getTime(), // 2026/11/21 (六)
      });

      const sections = groupRecordsByDate([tomorrowRecord], now);
      expect(sections[0].title).toBe('2026/11/21 (六)');
      expect(sections[0].dateKey).toBe('2026-11-21');
    });

    describe('English locale (en)', () => {
      it('groups records into Today, Yesterday, and YYYY/MM/DD (Weekday)', () => {
        const rOlder = makeRecord({
          id: 'older',
          occurredAt: new Date(2026, 10, 18, 9, 0).getTime(), // 2026/11/18 (Wed)
        });
        const rYesterday = makeRecord({
          id: 'yesterday',
          occurredAt: new Date(2026, 10, 19, 20, 15).getTime(),
        });
        const rToday = makeRecord({
          id: 'today',
          occurredAt: new Date(2026, 10, 20, 14, 45).getTime(),
        });

        const sections = groupRecordsByDate([rOlder, rYesterday, rToday], now, 'en');

        expect(sections.map((s) => s.title)).toEqual([
          'Today',
          'Yesterday',
          '2026/11/18 (Wed)',
        ]);
      });

      it('formats all seven English weekday labels correctly', () => {
        // 2026-11-08 (Sun) through 2026-11-14 (Sat)
        const expected = [
          { day: 8, title: '2026/11/08 (Sun)' },
          { day: 9, title: '2026/11/09 (Mon)' },
          { day: 10, title: '2026/11/10 (Tue)' },
          { day: 11, title: '2026/11/11 (Wed)' },
          { day: 12, title: '2026/11/12 (Thu)' },
          { day: 13, title: '2026/11/13 (Fri)' },
          { day: 14, title: '2026/11/14 (Sat)' },
        ];

        const records = expected.map(({ day }) =>
          makeRecord({
            id: `en-day-${day}`,
            occurredAt: new Date(2026, 10, day, 12, 0, 0).getTime(),
          })
        );

        const sections = groupRecordsByDate(records, now, 'en');
        expect(sections.map((s) => s.title)).toEqual(
          expected.map((e) => e.title).reverse()
        );
      });
    });
  });

  describe('formatSectionDateHeader', () => {
    const now = new Date(2026, 10, 20, 15, 30, 0);

    it('defaults to zh-TW', () => {
      expect(formatSectionDateHeader(new Date(2026, 10, 20, 8, 0), now)).toBe('今天');
      expect(formatSectionDateHeader(new Date(2026, 10, 19, 8, 0), now)).toBe('昨天');
      expect(formatSectionDateHeader(new Date(2026, 10, 18, 8, 0), now)).toBe('2026/11/18 (三)');
    });

    it('formats Today, Yesterday, and weekday in English', () => {
      expect(formatSectionDateHeader(new Date(2026, 10, 20, 8, 0), now, 'en')).toBe('Today');
      expect(formatSectionDateHeader(new Date(2026, 10, 19, 8, 0), now, 'en')).toBe('Yesterday');
      expect(formatSectionDateHeader(new Date(2026, 10, 18, 8, 0), now, 'en')).toBe('2026/11/18 (Wed)');
    });
  });

  describe('formatDayItineraryForClipboard', () => {
    it('formats records in ascending chronological order as "HH:mm content"', () => {
      const rLate = makeRecord({
        id: 'late',
        occurredAt: new Date(2026, 10, 20, 14, 5).getTime(),
        content: '拜訪客戶',
      });
      const rEarly = makeRecord({
        id: 'early',
        occurredAt: new Date(2026, 10, 20, 9, 56).getTime(),
        content: '抵達台北車站',
      });
      const rMid = makeRecord({
        id: 'mid',
        occurredAt: new Date(2026, 10, 20, 11, 30).getTime(),
        content: '吃早午餐',
      });

      expect(formatDayItineraryForClipboard([rLate, rEarly, rMid])).toBe(
        '09:56 抵達台北車站\n11:30 吃早午餐\n14:05 拜訪客戶'
      );
    });

    it('returns empty string for empty list', () => {
      expect(formatDayItineraryForClipboard([])).toBe('');
    });
  });
});
