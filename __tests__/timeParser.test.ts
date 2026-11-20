import { parseNumberToken, parseSpokenTime } from '../src/services/timeParser';

describe('parseNumberToken', () => {
  it('parses Arabic and Traditional Chinese numerals accurately', () => {
    expect(parseNumberToken('10')).toBe(10);
    expect(parseNumberToken('08')).toBe(8);
    expect(parseNumberToken('十')).toBe(10);
    expect(parseNumberToken('十五')).toBe(15);
    expect(parseNumberToken('兩')).toBe(2);
    expect(parseNumberToken('二')).toBe(2);
    expect(parseNumberToken('三十')).toBe(30);
    expect(parseNumberToken('四十五')).toBe(45);
    expect(parseNumberToken('零五')).toBe(5);
    expect(parseNumberToken('一百二十')).toBe(120);
    expect(parseNumberToken('abc')).toBeNull();
  });
});

describe('parseSpokenTime', () => {
  // Fixed reference time: 2026-11-20 14:00:00 local time
  const baseNow = new Date(2026, 10, 20, 14, 0, 0, 0);

  describe('relative past times', () => {
    it('parses 剛剛 as now - 1 minute', () => {
      const result = parseSpokenTime('剛剛抵達台北車站', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('抵達台北車站');
      expect(result.occurredAt.getTime()).toBe(baseNow.getTime() - 60 * 1000);
    });

    it('parses 剛才 as now - 1 minute', () => {
      const result = parseSpokenTime('剛才離開公司', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('離開公司');
      expect(result.occurredAt.getTime()).toBe(baseNow.getTime() - 60 * 1000);
    });

    it('parses 半小時前 and 半個小時前 as now - 30 minutes', () => {
      const r1 = parseSpokenTime('半小時前搭上高鐵', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('搭上高鐵');
      expect(r1.occurredAt.getTime()).toBe(baseNow.getTime() - 30 * 60 * 1000);

      const r2 = parseSpokenTime('半個小時前買完咖啡', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('買完咖啡');
      expect(r2.occurredAt.getTime()).toBe(baseNow.getTime() - 30 * 60 * 1000);
    });

    it('parses Arabic {N}分鐘前 and {N}分前', () => {
      const r1 = parseSpokenTime('10分鐘前抵達台北車站', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('抵達台北車站');
      expect(r1.occurredAt.getTime()).toBe(baseNow.getTime() - 10 * 60 * 1000);

      const r2 = parseSpokenTime('5分前上車', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('上車');
      expect(r2.occurredAt.getTime()).toBe(baseNow.getTime() - 5 * 60 * 1000);
    });

    it('parses Chinese numeral minutes ago (十分鐘前, 十五分鐘前, 三十分鐘前)', () => {
      const r1 = parseSpokenTime('十分鐘前到家', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('到家');
      expect(r1.occurredAt.getTime()).toBe(baseNow.getTime() - 10 * 60 * 1000);

      const r2 = parseSpokenTime('十五分鐘前出發', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('出發');
      expect(r2.occurredAt.getTime()).toBe(baseNow.getTime() - 15 * 60 * 1000);

      const r3 = parseSpokenTime('三十分鐘前吃午餐', baseNow);
      expect(r3.isTimeSpecified).toBe(true);
      expect(r3.content).toBe('吃午餐');
      expect(r3.occurredAt.getTime()).toBe(baseNow.getTime() - 30 * 60 * 1000);
    });

    it('parses Arabic and Chinese hours ago (2小時前, 兩小時前, 二個小時前, 一個半小時前)', () => {
      const r1 = parseSpokenTime('2小時前開完會', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('開完會');
      expect(r1.occurredAt.getTime()).toBe(baseNow.getTime() - 2 * 60 * 60 * 1000);

      const r2 = parseSpokenTime('兩小時前離開台南', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('離開台南');
      expect(r2.occurredAt.getTime()).toBe(baseNow.getTime() - 2 * 60 * 60 * 1000);

      const r3 = parseSpokenTime('二個小時前加油', baseNow);
      expect(r3.isTimeSpecified).toBe(true);
      expect(r3.content).toBe('加油');
      expect(r3.occurredAt.getTime()).toBe(baseNow.getTime() - 2 * 60 * 60 * 1000);

      const r4 = parseSpokenTime('一個半小時前開始下雨', baseNow);
      expect(r4.isTimeSpecified).toBe(true);
      expect(r4.content).toBe('開始下雨');
      expect(r4.occurredAt.getTime()).toBe(baseNow.getTime() - 90 * 60 * 1000);
    });
  });

  describe('day modifiers, periods, and clock formats', () => {
    it('parses 昨天晚上8點半離開公司', () => {
      const result = parseSpokenTime('昨天晚上8點半離開公司', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('離開公司');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 19, 20, 30, 0, 0));
    });

    it('parses 昨日上午8點15分打卡', () => {
      const result = parseSpokenTime('昨日上午8點15分打卡', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('打卡');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 19, 8, 15, 0, 0));
    });

    it('parses 前天下午3點抵達高雄', () => {
      const result = parseSpokenTime('前天下午3點抵達高雄', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('抵達高雄');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 18, 15, 0, 0, 0));
    });

    it('parses 凌晨 period (今天凌晨2點起床)', () => {
      const result = parseSpokenTime('今天凌晨2點起床', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('起床');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 20, 2, 0, 0, 0));
    });

    it('parses 中午 period (中午12點半吃午餐 and 中午1點午休)', () => {
      const r1 = parseSpokenTime('中午12點半吃午餐', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('吃午餐');
      expect(r1.occurredAt).toEqual(new Date(2026, 10, 20, 12, 30, 0, 0));

      const r2 = parseSpokenTime('中午1點午休', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('午休');
      expect(r2.occurredAt).toEqual(new Date(2026, 10, 20, 13, 0, 0, 0));
    });

    it('parses 傍晚 period (傍晚6點回家)', () => {
      const result = parseSpokenTime('傍晚6點回家', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('回家');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 20, 18, 0, 0, 0));
    });

    it('parses 今晚 and 晚上 periods (今晚9點半運動, 晚上9點半倒垃圾)', () => {
      const r1 = parseSpokenTime('今晚9點半運動', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('運動');
      expect(r1.occurredAt).toEqual(new Date(2026, 10, 20, 21, 30, 0, 0));

      const r2 = parseSpokenTime('晚上9點半倒垃圾', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('倒垃圾');
      expect(r2.occurredAt).toEqual(new Date(2026, 10, 20, 21, 30, 0, 0));
    });

    it('parses HH:MM and H:MM colon formats (08:30, 8:30)', () => {
      const r1 = parseSpokenTime('08:30搭捷運', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('搭捷運');
      expect(r1.occurredAt).toEqual(new Date(2026, 10, 20, 8, 30, 0, 0));

      const r2 = parseSpokenTime('8:30到辦公室', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('到辦公室');
      expect(r2.occurredAt).toEqual(new Date(2026, 10, 20, 8, 30, 0, 0));
    });

    it('parses Chinese numeral clock times (三點半, 九點二十分, 十二點, 八點零五分)', () => {
      const r1 = parseSpokenTime('下午三點半喝咖啡', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('喝咖啡');
      expect(r1.occurredAt).toEqual(new Date(2026, 10, 20, 15, 30, 0, 0));

      const r2 = parseSpokenTime('早上九點二十分到站', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('到站');
      expect(r2.occurredAt).toEqual(new Date(2026, 10, 20, 9, 20, 0, 0));

      const r3 = parseSpokenTime('十二點吃飯', baseNow);
      expect(r3.isTimeSpecified).toBe(true);
      expect(r3.content).toBe('吃飯');
      expect(r3.occurredAt).toEqual(new Date(2026, 10, 20, 12, 0, 0, 0));

      const r4 = parseSpokenTime('早上八點零五分出門', baseNow);
      expect(r4.isTimeSpecified).toBe(true);
      expect(r4.content).toBe('出門');
      expect(r4.occurredAt).toEqual(new Date(2026, 10, 20, 8, 5, 0, 0));
    });

    it('parses past day modifier without clock time (昨天去台中)', () => {
      const result = parseSpokenTime('昨天去台中', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('去台中');
      expect(result.occurredAt.getFullYear()).toBe(2026);
      expect(result.occurredAt.getMonth()).toBe(10);
      expect(result.occurredAt.getDate()).toBe(19);
    });

    it('parses day + period without clock time (昨天早上跑步)', () => {
      const result = parseSpokenTime('昨天早上跑步', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('跑步');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 19, 8, 0, 0, 0));
    });
  });

  describe('smart 12-hour inference', () => {
    it('infers 08:00 when now is 14:00 and user says 今天8點', () => {
      const now14 = new Date(2026, 10, 20, 14, 0, 0, 0);
      const result = parseSpokenTime('今天8點抵達公司', now14);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('抵達公司');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 20, 8, 0, 0, 0));
    });

    it('infers 20:00 (most recent past) when now is 21:00 and user says 8點', () => {
      const now21 = new Date(2026, 10, 20, 21, 0, 0, 0);
      const result = parseSpokenTime('8點離開健身房', now21);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('離開健身房');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 20, 20, 0, 0, 0));
    });

    it('keeps explicit 24-hour 08:30 as 08:30 even when now is 21:00', () => {
      const now21 = new Date(2026, 10, 20, 21, 0, 0, 0);
      const result = parseSpokenTime('08:30打卡', now21);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('打卡');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 20, 8, 30, 0, 0));
    });

    it('infers 15:30 when now is 16:00 and user says 三點半', () => {
      const now16 = new Date(2026, 10, 20, 16, 0, 0, 0);
      const result = parseSpokenTime('三點半離開客戶公司', now16);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('離開客戶公司');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 20, 15, 30, 0, 0));
    });
  });

  describe('explicit month/day dates', () => {
    it('parses 11月18日下午2點抵達台中', () => {
      const result = parseSpokenTime('11月18日下午2點抵達台中', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('抵達台中');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 18, 14, 0, 0, 0));
    });

    it('parses {M}月{D}號 format with period and clock time', () => {
      const result = parseSpokenTime('11月5號晚上8點半看電影', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('看電影');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 5, 20, 30, 0, 0));
    });

    it('parses explicit date without clock time (11月18日抵達台中)', () => {
      const result = parseSpokenTime('11月18日抵達台中', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('抵達台中');
      expect(result.occurredAt.getFullYear()).toBe(2026);
      expect(result.occurredAt.getMonth()).toBe(10);
      expect(result.occurredAt.getDate()).toBe(18);
    });

    it('parses Chinese numeral month/day (十一月十八日下午兩點抵達台中)', () => {
      const result = parseSpokenTime('十一月十八日下午兩點抵達台中', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('抵達台中');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 18, 14, 0, 0, 0));
    });

    it('rolls back year when December date is spoken in January', () => {
      const janNow = new Date(2027, 0, 3, 10, 0, 0, 0);
      const result = parseSpokenTime('12月30日晚上9點跨年聚餐', janNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('跨年聚餐');
      expect(result.occurredAt).toEqual(new Date(2026, 11, 30, 21, 0, 0, 0));
    });

    it('rejects impossible calendar dates like 2月31日', () => {
      const result = parseSpokenTime('2月31日出發', baseNow);
      expect(result.isTimeSpecified).toBe(false);
      expect(result.content).toBe('2月31日出發');
    });
  });

  describe('connector stripping, safeguards, and non-time sentences', () => {
    it('strips leading connectors 在 / 於 and adjacent punctuation', () => {
      const r1 = parseSpokenTime('在10分鐘前抵達台北車站', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('抵達台北車站');

      const r2 = parseSpokenTime('於昨天晚上8點半，離開公司', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('離開公司');

      const r3 = parseSpokenTime('剛剛，抵達台北車站', baseNow);
      expect(r3.isTimeSpecified).toBe(true);
      expect(r3.content).toBe('抵達台北車站');
    });

    it('preserves location preposition 在 after the time phrase', () => {
      const result = parseSpokenTime('下午3點在星巴克開會', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('在星巴克開會');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 20, 15, 0, 0, 0));
    });

    it('strips trailing time phrase with punctuation', () => {
      const result = parseSpokenTime('抵達台北車站，10分鐘前', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('抵達台北車站');
      expect(result.occurredAt.getTime()).toBe(baseNow.getTime() - 10 * 60 * 1000);
    });

    it('keeps trimmed original string when stripping would leave empty content', () => {
      const r1 = parseSpokenTime('10分鐘前', baseNow);
      expect(r1.isTimeSpecified).toBe(true);
      expect(r1.content).toBe('10分鐘前');
      expect(r1.occurredAt.getTime()).toBe(baseNow.getTime() - 10 * 60 * 1000);

      const r2 = parseSpokenTime('  在昨天晚上8點半  ', baseNow);
      expect(r2.isTimeSpecified).toBe(true);
      expect(r2.content).toBe('在昨天晚上8點半');
      expect(r2.occurredAt).toEqual(new Date(2026, 10, 19, 20, 30, 0, 0));
    });

    it('leaves non-time sentences unchanged with isTimeSpecified = false', () => {
      const r1 = parseSpokenTime('抵達台北車站', baseNow);
      expect(r1.isTimeSpecified).toBe(false);
      expect(r1.content).toBe('抵達台北車站');
      expect(r1.occurredAt.getTime()).toBe(baseNow.getTime());

      const r2 = parseSpokenTime('在台北車站2號出口等朋友', baseNow);
      expect(r2.isTimeSpecified).toBe(false);
      expect(r2.content).toBe('在台北車站2號出口等朋友');

      const r3 = parseSpokenTime('今天天氣很好', baseNow);
      expect(r3.isTimeSpecified).toBe(false);
      expect(r3.content).toBe('今天天氣很好');

      const r4 = parseSpokenTime('有一點累想休息', baseNow);
      expect(r4.isTimeSpecified).toBe(false);
      expect(r4.content).toBe('有一點累想休息');
    });

    it('does not misparse Chinese numeral after 點 without 分 as minutes', () => {
      const result = parseSpokenTime('8點一個人吃飯', baseNow);
      expect(result.isTimeSpecified).toBe(true);
      expect(result.content).toBe('一個人吃飯');
      expect(result.occurredAt).toEqual(new Date(2026, 10, 20, 8, 0, 0, 0));
    });

    it('handles empty / whitespace input without mutating now', () => {
      const originalTime = baseNow.getTime();
      const result = parseSpokenTime('   ', baseNow);
      expect(result.isTimeSpecified).toBe(false);
      expect(result.content).toBe('');
      expect(result.occurredAt.getTime()).toBe(originalTime);
      expect(result.occurredAt).not.toBe(baseNow);
    });
  });
});
