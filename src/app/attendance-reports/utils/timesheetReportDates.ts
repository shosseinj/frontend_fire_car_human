import { normalizeJalaliDate, type ReportDatePreset, type ReportDateRange } from "./timesheetReportExport";

export type TimeGranularity = "day" | "week" | "month";

const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const;

const parseJalaliDate = (value: string): [number, number, number] | null => {
  const normalized = normalizeJalaliDate(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
};

const formatJalaliDate = (year: number, month: number, day: number): string =>
  `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const gregorianToJalali = (gy: number, gm: number, gd: number): [number, number, number] => {
  const gregorianMonthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const jalaliMonthDays = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
  const adjustedYear = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((adjustedYear + 3) / 4) -
    Math.floor((adjustedYear + 99) / 100) +
    Math.floor((adjustedYear + 399) / 400) +
    gd +
    gregorianMonthDays.slice(0, gm - 1).reduce((sum, value) => sum + value, 0);

  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let jm = 0;
  while (jm < 11 && days >= jalaliMonthDays[jm]) {
    days -= jalaliMonthDays[jm];
    jm += 1;
  }
  return [jy, jm + 1, days + 1];
};

const jalaliToGregorian = (jy: number, jm: number, jd: number): [number, number, number] => {
  const jalaliMonthDays = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
  const gregorianMonthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const adjustedYear = jy + 1595;
  let days =
    -355668 +
    365 * adjustedYear +
    Math.floor(adjustedYear / 33) * 8 +
    Math.floor(((adjustedYear % 33) + 3) / 4) +
    jd +
    jalaliMonthDays.slice(0, jm - 1).reduce((sum, value) => sum + value, 0);

  if (adjustedYear % 33 === 4 || (adjustedYear % 33) - 1 === 4) days -= 1;
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days -= 1;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days += 1;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = gy % 4 === 0 && gy % 100 !== 0 ? 1 : gy % 400 === 0 ? 1 : 0;
  let gm = 0;
  while (gm < 12) {
    const monthDays = gregorianMonthDays[gm] + (gm === 1 ? leap : 0);
    if (gd <= monthDays) break;
    gd -= monthDays;
    gm += 1;
  }
  return [gy, gm + 1, gd];
};

const jalaliToUtcMs = (value: string): number | null => {
  const parsed = parseJalaliDate(value);
  if (!parsed) return null;
  const [gy, gm, gd] = jalaliToGregorian(...parsed);
  return Date.UTC(gy, gm - 1, gd);
};

export const getJalaliDateRangeSpanDays = (range: Pick<ReportDateRange, "from" | "to">): number => {
  const from = jalaliToUtcMs(range.from);
  const to = jalaliToUtcMs(range.to);
  if (from === null || to === null || to < from) return 0;
  return Math.floor((to - from) / 86_400_000) + 1;
};

export const getTimesheetReportTimeGranularity = (range: Pick<ReportDateRange, "from" | "to">): TimeGranularity => {
  const spanDays = getJalaliDateRangeSpanDays(range);
  if (spanDays <= 31) return "day";
  if (spanDays <= 120) return "week";
  return "month";
};

export const getTimeGranularityLabel = (granularity: TimeGranularity): string =>
  granularity === "day" ? "نمایش روزانه" : granularity === "week" ? "تجمیع هفتگی" : "تجمیع ماهانه";

export const getJalaliMonthLabel = (value: string): string => {
  const parsed = parseJalaliDate(value);
  if (!parsed) return normalizeJalaliDate(value);
  const [year, month] = parsed;
  return `${PERSIAN_MONTHS[Math.max(0, Math.min(11, month - 1))]} ${year}`;
};

export const getJalaliWeekBucket = (
  value: string,
  rangeStart: string,
): { key: string; label: string; from: string; to: string } => {
  const valueMs = jalaliToUtcMs(value);
  const startMs = jalaliToUtcMs(rangeStart);
  if (valueMs === null || startMs === null) {
    const normalized = normalizeJalaliDate(value);
    return { key: normalized, label: normalized, from: normalized, to: normalized };
  }
  const offset = Math.max(0, Math.floor((valueMs - startMs) / 86_400_000));
  const weekIndex = Math.floor(offset / 7);
  const from = addDaysToJalali(rangeStart, weekIndex * 7);
  const to = addDaysToJalali(from, 6);
  return {
    key: from,
    label: `${from} تا ${to}`,
    from,
    to,
  };
};

export const addDaysToJalali = (value: string, offset: number): string => {
  const parsed = parseJalaliDate(value);
  if (!parsed) return normalizeJalaliDate(value);
  const [gy, gm, gd] = jalaliToGregorian(...parsed);
  const date = new Date(Date.UTC(gy, gm - 1, gd));
  date.setUTCDate(date.getUTCDate() + offset);
  return formatJalaliDate(...gregorianToJalali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()));
};

const getSaturdayOffset = (jalaliDate: string): number => {
  const parsed = parseJalaliDate(jalaliDate);
  if (!parsed) return 0;
  const [gy, gm, gd] = jalaliToGregorian(...parsed);
  const weekday = new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay();
  return (weekday + 1) % 7;
};

export const resolveTimesheetReportDatePreset = (
  preset: ReportDatePreset,
  currentDate: string,
  previous: ReportDateRange,
): ReportDateRange => {
  const normalizedCurrent = normalizeJalaliDate(currentDate);
  const parsed = parseJalaliDate(normalizedCurrent);
  if (!parsed) return { preset, from: previous.from, to: previous.to };
  const [year, month] = parsed;
  if (preset === "custom") {
    return { preset, from: previous.from || normalizedCurrent, to: previous.to || normalizedCurrent };
  }
  if (preset === "today") return { preset, from: normalizedCurrent, to: normalizedCurrent };
  if (preset === "this_week") {
    const start = addDaysToJalali(normalizedCurrent, -getSaturdayOffset(normalizedCurrent));
    return { preset, from: start, to: normalizedCurrent };
  }
  if (preset === "previous_week") {
    const currentWeekStart = addDaysToJalali(normalizedCurrent, -getSaturdayOffset(normalizedCurrent));
    return { preset, from: addDaysToJalali(currentWeekStart, -7), to: addDaysToJalali(currentWeekStart, -1) };
  }
  if (preset === "this_month") {
    return { preset, from: formatJalaliDate(year, month, 1), to: normalizedCurrent };
  }
  const previousMonthYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  const currentMonthStart = formatJalaliDate(year, month, 1);
  return {
    preset,
    from: formatJalaliDate(previousMonthYear, previousMonth, 1),
    to: addDaysToJalali(currentMonthStart, -1),
  };
};
