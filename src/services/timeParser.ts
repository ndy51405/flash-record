import type { ParsedTimeResult } from '../types/record';

export type { ParsedTimeResult };

const CHINESE_DIGIT_MAP: Record<string, number> = {
  零: 0,
  〇: 0,
  一: 1,
  二: 2,
  兩: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

type PeriodKey = 'dawn' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'night';

interface PeriodInfo {
  period: PeriodKey;
  defaultHour: number;
  dayOffset?: number;
}

const PERIOD_MAP: Record<string, PeriodInfo> = {
  凌晨: { period: 'dawn', defaultHour: 3 },
  清晨: { period: 'morning', defaultHour: 7 },
  早上: { period: 'morning', defaultHour: 8 },
  上午: { period: 'morning', defaultHour: 9 },
  今早: { period: 'morning', defaultHour: 8, dayOffset: 0 },
  昨早: { period: 'morning', defaultHour: 8, dayOffset: -1 },
  中午: { period: 'noon', defaultHour: 12 },
  下午: { period: 'afternoon', defaultHour: 14 },
  傍晚: { period: 'evening', defaultHour: 18 },
  晚上: { period: 'night', defaultHour: 20 },
  晚間: { period: 'night', defaultHour: 20 },
  今晚: { period: 'night', defaultHour: 20, dayOffset: 0 },
  昨晚: { period: 'night', defaultHour: 20, dayOffset: -1 },
};

const DAY_OFFSET_MAP: Record<string, number> = {
  今天: 0,
  今日: 0,
  昨天: -1,
  昨日: -1,
  前天: -2,
  前日: -2,
};

const NUM_TOKEN = '(?:\\d+|[零〇一二兩两三四五六七八九十百]+)';
const HOUR_TOKEN = '(?:\\d{1,2}|[零〇一二兩两三四五六七八九十]+)';
const MIN_CHINESE_TOKEN = '(?:[零〇]?[一二兩两三四五六七八九]|(?:[二三四五]?十[一二兩两三四五六七八九]?))';
const PERIOD_PATTERN = '(凌晨|清晨|早上|上午|今早|昨早|中午|下午|傍晚|晚上|晚間|今晚|昨晚)';
const DAY_PATTERN = '(今天|今日|昨天|昨日|前天|前日)';

// Matches either HH:MM / H:MM (half-width or full-width colon) or N點[半|整|M分|MM]
const CLOCK_PATTERN =
  `(?:(\\d{1,2})[:：](\\d{2})|(${HOUR_TOKEN})點(?:(半|整)|(\\d{1,2}|${MIN_CHINESE_TOKEN})分|(\\d{2})(?!\\d))?)`;

/**
 * Parse an Arabic or Traditional Chinese numeral token (0..999) into a number.
 */
export function parseNumberToken(token: string): number | null {
  if (!token) {
    return null;
  }

  if (/^\d+$/.test(token)) {
    const val = parseInt(token, 10);
    return Number.isNaN(val) ? null : val;
  }

  // Handle "零五" style two-char zero-prefixed digits
  if (token.length === 2 && (token[0] === '零' || token[0] === '〇')) {
    const ones = CHINESE_DIGIT_MAP[token[1]];
    return ones !== undefined ? ones : null;
  }

  let total = 0;
  let remaining = token;

  const hundredIdx = remaining.indexOf('百');
  if (hundredIdx !== -1) {
    const hundredPart = remaining.slice(0, hundredIdx);
    const hundredDigit = hundredPart === '' ? 1 : CHINESE_DIGIT_MAP[hundredPart];
    if (hundredDigit === undefined) {
      return null;
    }
    total += hundredDigit * 100;
    remaining = remaining.slice(hundredIdx + 1);
    if (remaining === '') {
      return total;
    }
    if (remaining.startsWith('零') || remaining.startsWith('〇')) {
      remaining = remaining.slice(1);
    }
  }

  const tenIdx = remaining.indexOf('十');
  if (tenIdx !== -1) {
    const tenPart = remaining.slice(0, tenIdx);
    const onesPart = remaining.slice(tenIdx + 1);
    const tenDigit = tenPart === '' ? 1 : CHINESE_DIGIT_MAP[tenPart];
    if (tenDigit === undefined) {
      return null;
    }
    total += tenDigit * 10;
    if (onesPart !== '') {
      const onesDigit = CHINESE_DIGIT_MAP[onesPart];
      if (onesDigit === undefined) {
        return null;
      }
      total += onesDigit;
    }
    return total;
  }

  if (remaining.length === 1) {
    const digit = CHINESE_DIGIT_MAP[remaining];
    if (digit !== undefined) {
      return total + digit;
    }
  }

  return null;
}

interface ClockMatch {
  hour: number;
  minute: number;
  isExplicit24h: boolean;
  isBareOneOClock: boolean;
}

function extractClock(
  colonHourStr?: string,
  colonMinStr?: string,
  dianHourStr?: string,
  halfOrExact?: string,
  minWithFenStr?: string,
  minTwoDigitStr?: string,
): ClockMatch | null {
  if (colonHourStr !== undefined && colonMinStr !== undefined) {
    const hour = parseInt(colonHourStr, 10);
    const minute = parseInt(colonMinStr, 10);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      return null;
    }
    const isExplicit24h =
      hour >= 13 || hour === 0 || (colonHourStr.length === 2 && colonHourStr.startsWith('0'));
    return { hour, minute, isExplicit24h, isBareOneOClock: false };
  }

  if (dianHourStr !== undefined) {
    const hour = parseNumberToken(dianHourStr);
    if (hour === null || hour < 0 || hour > 24) {
      return null;
    }

    let minute = 0;
    let hasSuffix = false;
    if (halfOrExact === '半') {
      minute = 30;
      hasSuffix = true;
    } else if (halfOrExact === '整') {
      minute = 0;
      hasSuffix = true;
    } else if (minWithFenStr !== undefined) {
      const parsedMin = parseNumberToken(minWithFenStr);
      if (parsedMin === null || parsedMin < 0 || parsedMin > 59) {
        return null;
      }
      minute = parsedMin;
      hasSuffix = true;
    } else if (minTwoDigitStr !== undefined) {
      const parsedMin = parseInt(minTwoDigitStr, 10);
      if (Number.isNaN(parsedMin) || parsedMin < 0 || parsedMin > 59) {
        return null;
      }
      minute = parsedMin;
      hasSuffix = true;
    }

    const isExplicit24h = hour >= 13 || hour === 0;
    const isBareOneOClock = dianHourStr === '一' && !hasSuffix;
    return { hour, minute, isExplicit24h, isBareOneOClock };
  }

  return null;
}

function resolveHour(
  clock: ClockMatch,
  periodInfo: PeriodInfo | null,
  baseDate: Date,
  isSameDayAsNow: boolean,
  now: Date,
): { hour: number; extraDays: number } {
  const { hour, minute, isExplicit24h } = clock;

  if (hour === 24) {
    return { hour: 0, extraDays: 1 };
  }

  if (isExplicit24h) {
    return { hour, extraDays: 0 };
  }

  if (periodInfo) {
    switch (periodInfo.period) {
      case 'dawn':
      case 'morning':
        return { hour: hour === 12 ? 0 : hour, extraDays: 0 };
      case 'noon':
        if (hour >= 1 && hour <= 2) {
          return { hour: hour + 12, extraDays: 0 };
        }
        return { hour, extraDays: 0 };
      case 'afternoon':
      case 'evening':
        return { hour: hour >= 1 && hour <= 11 ? hour + 12 : hour, extraDays: 0 };
      case 'night':
        if (hour === 12) {
          return { hour: 0, extraDays: 0 };
        }
        return { hour: hour >= 1 && hour <= 11 ? hour + 12 : hour, extraDays: 0 };
    }
  }

  // No period specified and hour is in 1..12: apply smart 12-hour inference for today
  if (isSameDayAsNow && hour >= 1 && hour <= 12) {
    const amHour = hour === 12 ? 0 : hour;
    const pmHour = hour === 12 ? 12 : hour + 12;

    const amCandidate = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate(),
      amHour,
      minute,
      0,
      0,
    );
    const pmCandidate = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate(),
      pmHour,
      minute,
      0,
      0,
    );

    if (pmCandidate.getTime() <= now.getTime()) {
      return { hour: pmHour, extraDays: 0 };
    }
    if (amCandidate.getTime() <= now.getTime()) {
      return { hour: amHour, extraDays: 0 };
    }
    return { hour: amHour, extraDays: 0 };
  }

  return { hour, extraDays: 0 };
}

function stripTimePhrase(rawText: string, matchIndex: number, matchLength: number): string {
  let before = rawText.slice(0, matchIndex);
  let after = rawText.slice(matchIndex + matchLength);

  before = before.replace(/\s+$/, '');
  after = after.replace(/^\s+/, '');

  // Strip leading connector 「在」 or 「於」 immediately preceding the time phrase
  before = before.replace(/[在於]$/, '');
  before = before.replace(/[\s,，、：:]+$/, '');

  if (before.length === 0) {
    after = after.replace(/^[\s,，、：:。！？!?.]+/, '');
  } else if (after.length === 0) {
    before = before.replace(/[\s,，、：:]+$/, '');
  } else {
    after = after.replace(/^[\s,，、：:]+/, '');
  }

  const cleaned = (before + after).trim();
  return cleaned.length > 0 ? cleaned : rawText.trim();
}

const BARE_ONE_OCLOCK_BLOCK_PREV = /[有這那多稍微快慢好大重特早晚了給加]/;

/**
 * Parse Taiwanese Traditional Chinese colloquial time expressions from spoken text,
 * compute the occurredAt timestamp, and strip the time phrase from content.
 */
export function parseSpokenTime(rawText: string, now: Date = new Date()): ParsedTimeResult {
  const trimmed = rawText.trim();
  const baseNow = new Date(now.getTime());

  if (!trimmed) {
    return {
      content: '',
      occurredAt: baseNow,
      isTimeSpecified: false,
    };
  }

  // 1. Relative N.5 hours ago (must run before 半小時前 so 一個半小時前 isn't partially matched)
  const hoursHalfRegex = new RegExp(`(${NUM_TOKEN})(?:個|个)?半小時(?:以)?前`);
  const hoursHalfMatch = hoursHalfRegex.exec(trimmed);
  if (hoursHalfMatch) {
    const hours = parseNumberToken(hoursHalfMatch[1]);
    if (hours !== null && hours >= 0) {
      const occurredAt = new Date(baseNow.getTime() - (hours + 0.5) * 60 * 60 * 1000);
      return {
        content: stripTimePhrase(trimmed, hoursHalfMatch.index, hoursHalfMatch[0].length),
        occurredAt,
        isTimeSpecified: true,
      };
    }
  }

  // 2. Relative half-hour: 半小時前 / 半個小時前
  const halfHourRegex = /半(?:個|个)?小時(?:以)?前/;
  const halfHourMatch = halfHourRegex.exec(trimmed);
  if (halfHourMatch) {
    const occurredAt = new Date(baseNow.getTime() - 30 * 60 * 1000);
    return {
      content: stripTimePhrase(trimmed, halfHourMatch.index, halfHourMatch[0].length),
      occurredAt,
      isTimeSpecified: true,
    };
  }

  // 3. Relative N hours ago: 2小時前 / 兩小時前 / 二個小時前 / 1.5小時前
  const hoursRegex = new RegExp(`(\\d+\\.\\d+|${NUM_TOKEN})\\s*(?:個|个)?小時(?:以)?前`);
  const hoursMatch = hoursRegex.exec(trimmed);
  if (hoursMatch) {
    const rawNum = hoursMatch[1];
    const hours = rawNum.includes('.') ? parseFloat(rawNum) : parseNumberToken(rawNum);
    if (hours !== null && !Number.isNaN(hours) && hours >= 0) {
      const occurredAt = new Date(baseNow.getTime() - Math.round(hours * 60) * 60 * 1000);
      return {
        content: stripTimePhrase(trimmed, hoursMatch.index, hoursMatch[0].length),
        occurredAt,
        isTimeSpecified: true,
      };
    }
  }

  // 3. Relative N minutes ago: 10分鐘前 / 10分前 / 十分鐘前 / 十五分鐘前 / 三十分鐘前
  const minutesRegex = new RegExp(`(${NUM_TOKEN})\\s*分鐘?(?:以)?前`);
  const minutesMatch = minutesRegex.exec(trimmed);
  if (minutesMatch) {
    const minutes = parseNumberToken(minutesMatch[1]);
    if (minutes !== null && minutes >= 0) {
      const occurredAt = new Date(baseNow.getTime() - minutes * 60 * 1000);
      return {
        content: stripTimePhrase(trimmed, minutesMatch.index, minutesMatch[0].length),
        occurredAt,
        isTimeSpecified: true,
      };
    }
  }

  // 4. Explicit Month/Day + optional Period + optional Clock: 11月18日下午2點抵達台中
  const explicitDateRegex = new RegExp(
    `(${HOUR_TOKEN})月(${HOUR_TOKEN})(?:日|號|号)(?:\\s*${PERIOD_PATTERN})?(?:\\s*${CLOCK_PATTERN})?`,
  );
  const explicitDateMatch = explicitDateRegex.exec(trimmed);
  if (explicitDateMatch) {
    const month = parseNumberToken(explicitDateMatch[1]);
    const day = parseNumberToken(explicitDateMatch[2]);
    if (month !== null && day !== null && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const periodToken = explicitDateMatch[3];
      const periodInfo = periodToken ? PERIOD_MAP[periodToken] ?? null : null;
      const clock = extractClock(
        explicitDateMatch[4],
        explicitDateMatch[5],
        explicitDateMatch[6],
        explicitDateMatch[7],
        explicitDateMatch[8],
        explicitDateMatch[9],
      );

      let year = baseNow.getFullYear();
      const tentative = new Date(year, month - 1, day);
      // Validate actual calendar date (e.g., reject Feb 31)
      if (tentative.getMonth() === month - 1 && tentative.getDate() === day) {
        // If spoken date is in a future month relative to now (e.g., Dec spoken in Jan), use previous year
        if (month > baseNow.getMonth() + 1) {
          const prevYearCheck = new Date(year - 1, month - 1, day);
          if (prevYearCheck.getMonth() === month - 1 && prevYearCheck.getDate() === day) {
            year -= 1;
          }
        }

        const isSameDayAsNow =
          year === baseNow.getFullYear() &&
          month - 1 === baseNow.getMonth() &&
          day === baseNow.getDate();
        const targetBase = new Date(year, month - 1, day);

        let hour = baseNow.getHours();
        let minute = baseNow.getMinutes();
        let extraDays = 0;

        if (clock) {
          const resolved = resolveHour(clock, periodInfo, targetBase, isSameDayAsNow, baseNow);
          hour = resolved.hour;
          minute = clock.minute;
          extraDays = resolved.extraDays;
        } else if (periodInfo) {
          hour = periodInfo.defaultHour;
          minute = 0;
        }

        const occurredAt = new Date(year, month - 1, day + extraDays, hour, minute, 0, 0);
        return {
          content: stripTimePhrase(trimmed, explicitDateMatch.index, explicitDateMatch[0].length),
          occurredAt,
          isTimeSpecified: true,
        };
      }
    }
  }

  // 5. Day modifier + Period + Clock time
  // Require at least a clock, a period, or a past day modifier (昨天/昨日/前天/前日)
  const dayPeriodClockRegex = new RegExp(
    `(?:${DAY_PATTERN}\\s*)?(?:${PERIOD_PATTERN}\\s*)?${CLOCK_PATTERN}` +
      `|${DAY_PATTERN}\\s*${PERIOD_PATTERN}` +
      `|(昨天|昨日|前天|前日)` +
      `|${PERIOD_PATTERN}`,
    'g',
  );

  let match: RegExpExecArray | null;
  while ((match = dayPeriodClockRegex.exec(trimmed)) !== null) {
    const fullMatch = match[0];
    const matchIndex = match.index;

    // Branch 1: has clock (groups 1..8)
    const clock = extractClock(
      match[3],
      match[4],
      match[5],
      match[6],
      match[7],
      match[8],
    );

    if (clock) {
      const dayToken = match[1];
      const periodToken = match[2];
      const periodInfo = periodToken ? PERIOD_MAP[periodToken] ?? null : null;

      // Guard against false-positive bare "一點" in phrases like "有一點累" / "買了一點水果"
      if (clock.isBareOneOClock && !dayToken && !periodInfo && matchIndex > 0) {
        const prevChar = trimmed[matchIndex - 1];
        if (BARE_ONE_OCLOCK_BLOCK_PREV.test(prevChar)) {
          continue;
        }
      }

      const dayOffset =
        dayToken !== undefined
          ? DAY_OFFSET_MAP[dayToken]
          : periodInfo?.dayOffset !== undefined
            ? periodInfo.dayOffset
            : 0;

      const targetBase = new Date(
        baseNow.getFullYear(),
        baseNow.getMonth(),
        baseNow.getDate() + dayOffset,
      );
      const isSameDayAsNow = dayOffset === 0;
      const resolved = resolveHour(clock, periodInfo, targetBase, isSameDayAsNow, baseNow);

      const occurredAt = new Date(
        targetBase.getFullYear(),
        targetBase.getMonth(),
        targetBase.getDate() + resolved.extraDays,
        resolved.hour,
        clock.minute,
        0,
        0,
      );

      return {
        content: stripTimePhrase(trimmed, matchIndex, fullMatch.length),
        occurredAt,
        isTimeSpecified: true,
      };
    }

    // Branch 2: day + period (groups 9, 10)
    if (match[9] && match[10]) {
      const dayOffset = DAY_OFFSET_MAP[match[9]];
      const periodInfo = PERIOD_MAP[match[10]];
      const occurredAt = new Date(
        baseNow.getFullYear(),
        baseNow.getMonth(),
        baseNow.getDate() + dayOffset,
        periodInfo.defaultHour,
        0,
        0,
        0,
      );
      return {
        content: stripTimePhrase(trimmed, matchIndex, fullMatch.length),
        occurredAt,
        isTimeSpecified: true,
      };
    }

    // Branch 3: past day only (group 11: 昨天/昨日/前天/前日)
    if (match[11]) {
      const dayOffset = DAY_OFFSET_MAP[match[11]];
      const occurredAt = new Date(
        baseNow.getFullYear(),
        baseNow.getMonth(),
        baseNow.getDate() + dayOffset,
        baseNow.getHours(),
        baseNow.getMinutes(),
        0,
        0,
      );
      return {
        content: stripTimePhrase(trimmed, matchIndex, fullMatch.length),
        occurredAt,
        isTimeSpecified: true,
      };
    }

    // Branch 4: period only (group 12: 早上/下午/今晚/昨晚...)
    if (match[12]) {
      const periodInfo = PERIOD_MAP[match[12]];
      const dayOffset = periodInfo.dayOffset ?? 0;
      const occurredAt = new Date(
        baseNow.getFullYear(),
        baseNow.getMonth(),
        baseNow.getDate() + dayOffset,
        periodInfo.defaultHour,
        0,
        0,
        0,
      );
      return {
        content: stripTimePhrase(trimmed, matchIndex, fullMatch.length),
        occurredAt,
        isTimeSpecified: true,
      };
    }
  }

  // 6. Relative "just now": 剛剛 / 剛才 -> now - 1 minute
  const justNowRegex = /剛剛|剛才/;
  const justNowMatch = justNowRegex.exec(trimmed);
  if (justNowMatch) {
    const occurredAt = new Date(baseNow.getTime() - 60 * 1000);
    return {
      content: stripTimePhrase(trimmed, justNowMatch.index, justNowMatch[0].length),
      occurredAt,
      isTimeSpecified: true,
    };
  }

  // No time expression detected
  return {
    content: trimmed,
    occurredAt: baseNow,
    isTimeSpecified: false,
  };
}
