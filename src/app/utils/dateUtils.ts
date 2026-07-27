// src/app/utils/dateUtils.ts

// Convert Gregorian to Jalali (Shamsi)
export function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const g_days_in_month = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const j_days_in_month = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];

  let gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_days_in_month.slice(0, gm - 1).reduce((a, b) => a + b, 0);
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let jm = 0;
  for (let i = 0; i < 11; i++) {
    if (days < j_days_in_month[i]) break;
    days -= j_days_in_month[i];
    jm++;
  }

  return [jy, jm + 1, days + 1];
}

// Convert Jalali to Gregorian
export function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  const j_days_in_month = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
  const g_days_in_month = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  let jy1 = jy + 1595;
  let days = -355668 + 365 * jy1 + Math.floor(jy1 / 33) * 8 + Math.floor(((jy1 % 33) + 3) / 4) + jd + j_days_in_month.slice(0, jm - 1).reduce((a, b) => a + b, 0);

  if (jy1 % 33 === 4 || (jy1 % 33) - 1 === 4) days--;

  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days > 36524) {
    days--;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let gm = 0;
  for (let i = 0; i < 11; i++) {
    if (days < g_days_in_month[i]) break;
    days -= g_days_in_month[i];
    gm++;
  }

  return [gy, gm + 1, days + 1];
}

// Get current Jalali date
export function getCurrentJalaliDate(): { year: number; month: number; day: number } {
  const today = new Date();
  const [jy, jm, jd] = gregorianToJalali(today.getFullYear(), today.getMonth() + 1, today.getDate());
  return { year: jy, month: jm, day: jd };
}

// Format Jalali date as YYYY/MM/DD string
export function formatJalaliDate(year: number, month: number, day: number, separator = "/"): string {
  return `${year}${separator}${String(month).padStart(2, "0")}${separator}${String(day).padStart(2, "0")}`;
}

// Get Gregorian date range for a Jalali month (ADD THIS FUNCTION)
export function getGregorianDateRangeForJalaliMonth(
  jalaliYear: number,
  jalaliMonth: number,
): {
  startDate: string;
  endDate: string;
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
} {
  // Get first day of Jalali month
  const [startYear, startMonth, startDay] = jalaliToGregorian(jalaliYear, jalaliMonth, 1);

  // Get last day of Jalali month
  let nextYear = jalaliYear;
  let nextMonth = jalaliMonth + 1;
  if (nextMonth > 12) {
    nextYear = jalaliYear + 1;
    nextMonth = 1;
  }

  // Get first day of next Jalali month
  const [endYear, endMonth, endDay] = jalaliToGregorian(nextYear, nextMonth, 1);

  // Last day of current month is one day before first day of next month
  const lastDate = new Date(endYear, endMonth - 1, endDay - 1);

  const startDateStr = `${startYear}-${String(startMonth).padStart(2, "0")}-${String(startDay).padStart(2, "0")}`;
  const endDateStr = `${lastDate.getFullYear()}-${String(lastDate.getMonth() + 1).padStart(2, "0")}-${String(lastDate.getDate()).padStart(2, "0")}`;

  return {
    startDate: startDateStr,
    endDate: endDateStr,
    startYear: startYear,
    startMonth: startMonth,
    endYear: lastDate.getFullYear(),
    endMonth: lastDate.getMonth() + 1,
  };
}

// Persian months array
export const persianMonths = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

// ============================================================
// Safe date-time parsing, display and sorting
// ============================================================

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?$/;
const JALALI_DATE_TIME_PATTERN =
  /^(1[2-5]\d{2})[/-](\d{1,2})[/-](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;
const ISO_DATE_TIME_PATTERN =
  /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})?$/;

type LocalDateTimeDisplayOptions = {
  locale?: string;
  placeholder?: string;
  options?: Intl.DateTimeFormatOptions;
};

const DATE_TIME_DISPLAY_CACHE_MAX_ENTRIES = 2048;
const dateTimeDisplayCache = new Map<string, string>();

const rememberDateTimeDisplay = (key: string, value: string): string => {
  dateTimeDisplayCache.delete(key);
  dateTimeDisplayCache.set(key, value);
  while (dateTimeDisplayCache.size > DATE_TIME_DISPLAY_CACHE_MAX_ENTRIES) {
    const oldestKey = dateTimeDisplayCache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    dateTimeDisplayCache.delete(oldestKey);
  }
  return value;
};

const isValidCalendarDate = (year: number, month: number, day: number): boolean => {
  const candidate = new Date(year, month - 1, day);
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
};

const createLocalDate = (
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  millisecond = 0,
): Date | null => {
  if (!isValidCalendarDate(year, month, day)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return null;
  }

  const candidate = new Date(year, month - 1, day, hour, minute, second, millisecond);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day ||
    candidate.getHours() !== hour ||
    candidate.getMinutes() !== minute ||
    candidate.getSeconds() !== second
  ) {
    return null;
  }
  return candidate;
};

const parseNumericTimestamp = (value: number): Date | null => {
  if (!Number.isFinite(value)) return null;
  const milliseconds = Math.abs(value) < 100_000_000_000 ? value * 1000 : value;
  const date = new Date(milliseconds);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const isDateOnlyValue = (value: unknown): boolean => {
  if (typeof value !== "string") return false;
  const match = value.trim().match(DATE_ONLY_PATTERN);
  if (!match) return false;
  return isValidCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));
};

export const isJalaliDateTimeValue = (value: unknown): boolean => {
  if (typeof value !== "string") return false;
  const match = value.trim().match(JALALI_DATE_TIME_PATTERN);
  if (!match) return false;
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] === undefined ? 0 : Number(match[4]);
  const minute = match[5] === undefined ? 0 : Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);
  const maxDay = month <= 6 ? 31 : month <= 11 ? 30 : 30;
  return (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= maxDay &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59 &&
    second >= 0 &&
    second <= 59
  );
};

/**
 * Parse an absolute or local Gregorian date-time safely.
 *
 * - ISO values carrying Z/offset are interpreted as absolute instants.
 * - Naive Gregorian date-times are interpreted as browser-local wall time.
 * - Date-only values are created at local midnight so their calendar day cannot shift.
 * - Jalali strings are intentionally not converted here; they are already display values.
 */
export function parseDateTimeValue(value: unknown): Date | null {
  if (value instanceof Date) {
    const clone = new Date(value.getTime());
    return Number.isNaN(clone.getTime()) ? null : clone;
  }
  if (typeof value === "number") return parseNumericTimestamp(value);
  if (typeof value !== "string") return null;

  const raw = value.trim();
  if (!raw || isJalaliDateTimeValue(raw)) return null;

  if (/^[+-]?\d+(?:\.\d+)?$/.test(raw)) {
    return parseNumericTimestamp(Number(raw));
  }

  const dateOnlyMatch = raw.match(DATE_ONLY_PATTERN);
  if (dateOnlyMatch) {
    return createLocalDate(
      Number(dateOnlyMatch[1]),
      Number(dateOnlyMatch[2]),
      Number(dateOnlyMatch[3]),
    );
  }

  const localMatch = raw.match(LOCAL_DATE_TIME_PATTERN);
  if (localMatch) {
    const fraction = localMatch[7] ?? "";
    const milliseconds = fraction
      ? Number(`0.${fraction}`) * 1000
      : 0;
    return createLocalDate(
      Number(localMatch[1]),
      Number(localMatch[2]),
      Number(localMatch[3]),
      Number(localMatch[4]),
      Number(localMatch[5]),
      Number(localMatch[6] ?? 0),
      Math.floor(milliseconds),
    );
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Format a timestamp in the user's browser timezone. Date-only and Jalali values are
 * returned without timezone conversion to prevent calendar-day shifts/double conversion.
 */
export function formatBrowserLocalDateTime(
  value: unknown,
  display: LocalDateTimeDisplayOptions = {},
): string {
  const { locale = "fa-IR", placeholder = "—", options } = display;
  if (value === null || value === undefined || value === "") return placeholder;

  if (typeof value === "string") {
    const raw = value.trim();
    if (!raw) return placeholder;
    if (isDateOnlyValue(raw)) return raw;
    if (isJalaliDateTimeValue(raw)) return raw.replace("T", " ");
  }

  const date = parseDateTimeValue(value);
  if (!date) return placeholder;

  try {
    const cacheKey = [
      date.getTime(),
      date.getTimezoneOffset(),
      locale,
      options ? JSON.stringify(options) : "",
    ].join("|");
    const cached = dateTimeDisplayCache.get(cacheKey);
    if (cached !== undefined) return cached;
    return rememberDateTimeDisplay(cacheKey, date.toLocaleString(locale, options));
  } catch {
    return placeholder;
  }
}

/** Preserve an explicitly labelled backend timezone value (for example *_local or *_utc). */
export function formatDateTimeLiteral(value: unknown, placeholder = "—"): string {
  if (value === null || value === undefined || value === "") return placeholder;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? placeholder : value.toISOString();
  }
  if (typeof value !== "string") return placeholder;

  const raw = value.trim();
  if (!raw) return placeholder;
  if (isDateOnlyValue(raw) || isJalaliDateTimeValue(raw)) return raw.replace("T", " ");

  const isoMatch = raw.match(ISO_DATE_TIME_PATTERN);
  if (isoMatch) {
    const parsed = parseDateTimeValue(raw);
    if (!parsed) return placeholder;
    return `${isoMatch[1]} ${isoMatch[2]}${isoMatch[3] ? ` ${isoMatch[3]}` : ""}`;
  }

  return parseDateTimeValue(raw) ? raw.replace("T", " ") : placeholder;
}

export function getDateTimeSortValue(value: unknown): number | null {
  if (typeof value === "string") {
    const raw = value.trim();
    const jalaliMatch = raw.match(JALALI_DATE_TIME_PATTERN);
    if (jalaliMatch) {
      const [, year, month, day, hour = "0", minute = "0", second = "0"] = jalaliMatch;
      return (
        Number(year) * 10_000_000_000 +
        Number(month) * 100_000_000 +
        Number(day) * 1_000_000 +
        Number(hour) * 10_000 +
        Number(minute) * 100 +
        Number(second)
      );
    }
  }

  const date = parseDateTimeValue(value);
  return date ? date.getTime() : null;
}

/** AG Grid-compatible chronological comparator with predictable empty/invalid handling. */
export function compareDateTimeValues(left: unknown, right: unknown): number {
  const leftValue = getDateTimeSortValue(left);
  const rightValue = getDateTimeSortValue(right);
  if (leftValue === null && rightValue === null) return 0;
  if (leftValue === null) return -1;
  if (rightValue === null) return 1;
  return leftValue - rightValue;
}
