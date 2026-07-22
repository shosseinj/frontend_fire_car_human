// src/app/attendance-reports/utils/helpers.ts

export const JALALI_DAYS_IN_MONTH = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29] as const;

export const padMonth = (n: number) => String(n).padStart(2, "0");

export const monthLastDay = (month: number) => JALALI_DAYS_IN_MONTH[month - 1] ?? 30;

export function buildMonthRange(year: number, month: number) {
  return {
    from: `${year}-${padMonth(month)}-01`,
    to: `${year}-${padMonth(month)}-${monthLastDay(month)}`,
  };
}