"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";

type JalaliDate = [year: number, month: number, day: number];
type CalendarView = "calendar" | "months" | "years";
interface CalendarDay {
  date: JalaliDate;
  dateKey: string;
  isCurrentMonth: boolean;
  weekdayIndex: number;
  isFriday: boolean;
}

export interface PersianDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  label?: string;
  disabled?: boolean;
}

interface HolidayCalendarIndex {
  exactDates: ReadonlySet<string>;
  annualDates: ReadonlySet<string>;
}

interface HolidayApiRecord {
  date?: unknown;
  every_year?: unknown;
  is_active?: unknown;
}

const EMPTY_HOLIDAY_INDEX: HolidayCalendarIndex = {
  exactDates: new Set<string>(),
  annualDates: new Set<string>(),
};
const HOLIDAY_CACHE_TTL_MS = 60_000;
let holidayIndexCache = EMPTY_HOLIDAY_INDEX;
let holidayIndexCachedAt = 0;
let holidayIndexRequest: Promise<HolidayCalendarIndex> | null = null;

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

const WEEKDAY_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"] as const;
const WEEKDAY_FULL = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
] as const;

function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDate {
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
}

function buildHolidayCalendarIndex(payload: unknown): HolidayCalendarIndex {
  const records = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as { items?: unknown }).items)
      ? (payload as { items: unknown[] }).items
      : [];
  const exactDates = new Set<string>();
  const annualDates = new Set<string>();

  records.forEach((record) => {
    if (!record || typeof record !== "object") return;
    const holiday = record as HolidayApiRecord;
    if (holiday.is_active === false || typeof holiday.date !== "string") return;

    const datePart = holiday.date.trim().split(/[T ]/, 1)[0];
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(datePart);
    if (!match) return;

    const [jy, jm, jd] = gregorianToJalali(Number(match[1]), Number(match[2]), Number(match[3]));
    if (holiday.every_year === true) {
      annualDates.add(`${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`);
      return;
    }
    exactDates.add(formatJalaliDate(jy, jm, jd));
  });

  return { exactDates, annualDates };
}

async function loadHolidayCalendarIndex(): Promise<HolidayCalendarIndex> {
  const now = Date.now();
  if (holidayIndexCachedAt > 0 && now - holidayIndexCachedAt < HOLIDAY_CACHE_TTL_MS) {
    return holidayIndexCache;
  }
  if (holidayIndexRequest) return holidayIndexRequest;

  holidayIndexRequest = (async () => {
    try {
      const response = await authFetch(`${URLs.fastapi.holidays}/?is_active=true`, { cache: "no-store" });
      if (!response.ok) return holidayIndexCache;
      const nextIndex = buildHolidayCalendarIndex(await response.json());
      holidayIndexCache = nextIndex;
      holidayIndexCachedAt = Date.now();
      return nextIndex;
    } catch {
      return holidayIndexCache;
    } finally {
      holidayIndexRequest = null;
    }
  })();

  return holidayIndexRequest;
}

function useHolidayCalendarIndex(enabled: boolean): HolidayCalendarIndex {
  const [holidayIndex, setHolidayIndex] = useState<HolidayCalendarIndex>(holidayIndexCache);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void loadHolidayCalendarIndex().then((nextIndex) => {
      if (active) setHolidayIndex(nextIndex);
    });
    return () => {
      active = false;
    };
  }, [enabled]);

  return holidayIndex;
}

function isHolidayDate(date: JalaliDate, index: HolidayCalendarIndex): boolean {
  const exactKey = formatJalaliDate(...date);
  const annualKey = `${String(date[1]).padStart(2, "0")}/${String(date[2]).padStart(2, "0")}`;
  return index.exactDates.has(exactKey) || index.annualDates.has(annualKey);
}

function jalaliToGregorian(jy: number, jm: number, jd: number): JalaliDate {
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

  let gm = 0;
  while (gm < 11 && days >= gregorianMonthDays[gm]) {
    days -= gregorianMonthDays[gm];
    gm += 1;
  }

  return [gy, gm + 1, days + 1];
}

function isLeapYear(jy: number): boolean {
  const remainder = ((jy % 33) + 33) % 33;
  return [1, 5, 9, 13, 17, 22, 26, 30].includes(remainder);
}

function getDaysInMonth(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapYear(jy) ? 30 : 29;
}

function formatJalaliDate(jy: number, jm: number, jd: number, separator = "/"): string {
  return `${jy}${separator}${String(jm).padStart(2, "0")}${separator}${String(jd).padStart(2, "0")}`;
}

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function sanitizeDateInput(value: string): string {
  const normalized = normalizeDigits(value)
    .replace(/[-.]/g, "/")
    .replace(/[^\d/]/g, "");

  if (normalized.includes("/")) {
    const parts = normalized.split("/").slice(0, 3);
    const year = (parts[0] ?? "").slice(0, 4);
    const month = (parts[1] ?? "").slice(0, 2);
    const day = (parts[2] ?? "").slice(0, 2);

    let result = year;
    if (parts.length >= 2) result += `/${month}`;
    if (parts.length >= 3) result += `/${day}`;
    return result.slice(0, 10);
  }

  const digits = normalized.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}/${digits.slice(4)}`;
  return `${digits.slice(0, 4)}/${digits.slice(4, 6)}/${digits.slice(6)}`;
}

function parseJalaliDate(value: string): JalaliDate | null {
  if (!value) return null;
  const parts = normalizeDigits(value.trim()).replace(/[-.]/g, "/").split("/");
  if (parts.length !== 3) return null;

  const [year, month, day] = parts.map((part) => Number.parseInt(part, 10));
  if (![year, month, day].every(Number.isFinite)) return null;
  if (year < 1 || month < 1 || month > 12 || day < 1) return null;
  if (day > getDaysInMonth(year, month)) return null;
  return [year, month, day];
}

function getTodayJalali(): JalaliDate {
  const now = new Date();
  return gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function isSameDate(first: JalaliDate | null, second: JalaliDate | null): boolean {
  return Boolean(
    first &&
      second &&
      first[0] === second[0] &&
      first[1] === second[1] &&
      first[2] === second[2],
  );
}

function addDays(date: JalaliDate, amount: number): JalaliDate {
  const [gy, gm, gd] = jalaliToGregorian(...date);
  const next = new Date(Date.UTC(gy, gm - 1, gd));
  next.setUTCDate(next.getUTCDate() + amount);
  return gregorianToJalali(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
}

function addMonths(date: JalaliDate, amount: number): JalaliDate {
  const absoluteMonth = date[0] * 12 + (date[1] - 1) + amount;
  const year = Math.floor(absoluteMonth / 12);
  const month = ((absoluteMonth % 12) + 12) % 12 + 1;
  return [year, month, Math.min(date[2], getDaysInMonth(year, month))];
}

function getPersianWeekdayIndex(date: JalaliDate): number {
  const [gy, gm, gd] = jalaliToGregorian(...date);
  const gregorianWeekday = new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay();
  return (gregorianWeekday + 1) % 7;
}

function buildCalendarDays(year: number, month: number): CalendarDay[] {
  const firstDate: JalaliDate = [year, month, 1];
  const firstWeekday = getPersianWeekdayIndex(firstDate);
  const gridStart = addDays(firstDate, -firstWeekday);

  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index);
    const weekdayIndex = getPersianWeekdayIndex(date);
    return {
      date,
      dateKey: formatJalaliDate(...date),
      isCurrentMonth: date[0] === year && date[1] === month,
      weekdayIndex,
      isFriday: weekdayIndex === 6,
    };
  });
}

function formatPersianNumber(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function getDateAriaLabel(day: CalendarDay): string {
  return `${WEEKDAY_FULL[day.weekdayIndex]} ${formatPersianNumber(day.date[2])} ${PERSIAN_MONTHS[day.date[1] - 1]} ${formatPersianNumber(day.date[0])}`;
}

function CalendarIcon({ size = 23 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="3"
        y="4.5"
        width="18"
        height="16.5"
        rx="3.25"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M3.5 9.25h17"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M7.5 2.75v3.5M16.5 2.75v3.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect x="6.5" y="12" width="3.25" height="3.25" rx=".8" fill="currentColor" />
      <rect x="10.9" y="12" width="3.25" height="3.25" rx=".8" fill="currentColor" opacity=".72" />
      <rect x="15.3" y="12" width="2.2" height="3.25" rx=".7" fill="currentColor" opacity=".45" />
      <rect x="6.5" y="16.4" width="3.25" height="2.2" rx=".7" fill="currentColor" opacity=".45" />
      <rect x="10.9" y="16.4" width="3.25" height="2.2" rx=".7" fill="currentColor" opacity=".45" />
    </svg>
  );
}

function ChevronIcon({ direction, double = false }: { direction: "left" | "right"; double?: boolean }) {
  const path = direction === "left" ? "M14.5 6 8.5 12l6 6" : "m9.5 6 6 6-6 6";
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={path} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      {double && (
        <path
          d={direction === "left" ? "M19 6l-6 6 6 6" : "M5 6l6 6-6 6"}
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

const CALENDAR_STYLES = `
  .pdp-root { width: 100%; position: relative; direction: rtl; }
  .pdp-label { display: block; margin-bottom: 6px; font-size: .82rem; font-weight: 650; color: var(--pdp-secondary); }
  .pdp-field { width: 100%; min-height: 42px; padding: 0 6px 0 52px; border-radius: 10px; border: 1px solid var(--pdp-border); background: var(--pdp-trigger-bg); color: var(--pdp-primary); position: relative; display: flex; align-items: center; transition: border-color .16s ease, box-shadow .16s ease, background .16s ease; }
  .pdp-field:hover:not([data-disabled='true']) { border-color: rgba(var(--accent-rgb), .48); background: var(--pdp-trigger-hover); }
  .pdp-field:focus-within:not([data-disabled='true']) { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(var(--accent-rgb), .17); }
  .pdp-field[data-disabled='true'] { cursor: not-allowed; opacity: .58; }
  .pdp-input { width: 100%; min-width: 0; height: 40px; padding: 7px 6px; border: 0; outline: 0; background: transparent; color: var(--pdp-primary); font: inherit; font-size: .9rem; direction: ltr; text-align: right; }
  .pdp-input::placeholder { color: var(--pdp-secondary); opacity: 1; }
  .pdp-input:disabled { cursor: not-allowed; }
  .pdp-calendar-button { position: absolute; left: 5px; top: 50%; transform: translateY(-50%); z-index: 2; width: 40px; height: 34px; flex: 0 0 auto; border: 1px solid rgba(var(--accent-rgb), .42); border-radius: 9px; background: linear-gradient(145deg, rgba(var(--accent-rgb), .18), rgba(var(--accent-rgb), .09)); color: var(--accent, #2563eb); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 2px 7px rgba(var(--accent-rgb), .14), inset 0 1px 0 rgba(255,255,255,.18); transition: background .15s ease, color .15s ease, border-color .15s ease, box-shadow .15s ease, transform .15s ease; }
  .pdp-calendar-button svg { display: block; width: 23px; height: 23px; overflow: visible; }
  .pdp-calendar-button:hover:not(:disabled) { transform: translateY(-50%) scale(1.03); background: linear-gradient(145deg, rgba(var(--accent-rgb), .26), rgba(var(--accent-rgb), .14)); border-color: rgba(var(--accent-rgb), .68); box-shadow: 0 4px 12px rgba(var(--accent-rgb), .2), inset 0 1px 0 rgba(255,255,255,.2); }
  .pdp-calendar-button:focus-visible { outline: none; border-color: var(--accent, #2563eb); box-shadow: 0 0 0 3px rgba(var(--accent-rgb), .18); }
  .pdp-calendar-button:disabled { cursor: not-allowed; opacity: .65; }
  .pdp-popup { position: fixed; z-index: 999999; box-sizing: border-box; direction: rtl; border: 1px solid var(--pdp-border); border-radius: 16px; background: var(--pdp-popup-bg); color: var(--pdp-primary); box-shadow: var(--pdp-shadow); padding: 14px; font-family: inherit; }
  .pdp-popup * { box-sizing: border-box; }
  .pdp-header { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto auto; align-items: center; gap: 4px; margin-bottom: 12px; }
  .pdp-icon-button { width: 34px; height: 34px; border: 0; border-radius: 9px; background: transparent; color: var(--pdp-secondary); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: background .15s ease, color .15s ease; }
  .pdp-icon-button:hover { background: var(--pdp-hover); color: var(--accent); }
  .pdp-icon-button:focus-visible, .pdp-title-button:focus-visible, .pdp-today:focus-visible, .pdp-panel-button:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(var(--accent-rgb), .18); }
  .pdp-title-button { min-width: 0; border: 0; border-radius: 10px; background: transparent; color: var(--pdp-primary); padding: 7px 8px; font: inherit; font-size: .95rem; font-weight: 750; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pdp-title-button:hover { background: var(--pdp-hover); color: var(--accent); }
  .pdp-weekdays, .pdp-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); direction: rtl; }
  .pdp-weekdays { margin-bottom: 5px; }
  .pdp-weekday { height: 28px; display: flex; align-items: center; justify-content: center; color: var(--pdp-secondary); font-size: .76rem; font-weight: 700; }
  .pdp-weekday:last-child { color: var(--pdp-holiday); }
  .pdp-days { gap: 3px; }
  .pdp-day-wrap { position: relative; min-width: 0; }
  .pdp-day { position: relative; width: 100%; height: 36px; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--pdp-primary); font: inherit; font-size: .84rem; cursor: pointer; display: flex; align-items: center; justify-content: center; isolation: isolate; transition: background .13s ease, border-color .13s ease, color .13s ease, transform .13s ease; }
  .pdp-day:hover { background: var(--pdp-hover); border-color: var(--pdp-border); }
  .pdp-day:focus-visible { outline: none; border-color: var(--accent); box-shadow: 0 0 0 2px rgba(var(--accent-rgb), .2); z-index: 4; }
  .pdp-day[data-outside='true'] { color: var(--pdp-muted); opacity: .66; }
  .pdp-day[data-friday='true']:not([data-selected='true']) { color: var(--pdp-holiday); }
  .pdp-day[data-today='true']:not([data-selected='true']) { border-color: rgba(var(--accent-rgb), .72); background: rgba(var(--accent-rgb), .08); color: var(--accent); font-weight: 750; }
  .pdp-day[data-holiday='true']:not([data-selected='true']) { color: var(--pdp-holiday); }
  .pdp-day[data-selected='true'] { color: #fff; border-color: transparent; background: var(--accent-gradient); font-weight: 800; box-shadow: 0 5px 14px rgba(var(--accent-rgb), .24); }
  .pdp-footer { display: flex; justify-content: center; margin-top: 12px; padding-top: 11px; border-top: 1px solid var(--pdp-border); }
  .pdp-today { border: 1px solid rgba(var(--accent-rgb), .22); border-radius: 999px; background: rgba(var(--accent-rgb), .08); color: var(--accent); padding: 7px 18px; font: inherit; font-size: .83rem; font-weight: 750; cursor: pointer; transition: background .15s ease, border-color .15s ease; }
  .pdp-today:hover { background: rgba(var(--accent-rgb), .15); border-color: rgba(var(--accent-rgb), .4); }
  .pdp-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
  .pdp-panel-title { font-size: .93rem; font-weight: 800; }
  .pdp-panel-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
  .pdp-panel-button { min-height: 38px; border: 1px solid var(--pdp-border); border-radius: 10px; background: var(--pdp-soft); color: var(--pdp-primary); font: inherit; font-size: .82rem; font-weight: 650; cursor: pointer; transition: background .15s ease, color .15s ease, border-color .15s ease; }
  .pdp-panel-button:hover { border-color: rgba(var(--accent-rgb), .35); background: rgba(var(--accent-rgb), .08); color: var(--accent); }
  .pdp-panel-button[data-active='true'] { border-color: transparent; background: var(--accent-gradient); color: #fff; }
  @media (prefers-reduced-motion: reduce) { .pdp-field, .pdp-calendar-button, .pdp-day, .pdp-icon-button, .pdp-panel-button, .pdp-today { transition: none !important; } }
`;


function getThemeVariables(isDark: boolean): React.CSSProperties {
  return {
    "--pdp-primary": isDark ? "#f8fafc" : "#172033",
    "--pdp-secondary": isDark ? "#a8b3c7" : "#667085",
    "--pdp-muted": isDark ? "#758096" : "#98a2b3",
    "--pdp-border": isDark ? "rgba(255,255,255,.11)" : "rgba(15,23,42,.12)",
    "--pdp-trigger-bg": isDark ? "rgba(255,255,255,.055)" : "rgba(255,255,255,.92)",
    "--pdp-trigger-hover": isDark ? "rgba(255,255,255,.075)" : "#ffffff",
    "--pdp-popup-bg": isDark ? "#171b26" : "#ffffff",
    "--pdp-hover": isDark ? "rgba(255,255,255,.07)" : "rgba(15,23,42,.055)",
    "--pdp-soft": isDark ? "rgba(255,255,255,.04)" : "rgba(15,23,42,.025)",
    "--pdp-holiday": isDark ? "#fb7185" : "#e11d48",
    "--pdp-shadow": isDark
      ? "0 22px 70px rgba(0,0,0,.54), 0 0 0 1px rgba(var(--accent-rgb),.06)"
      : "0 22px 70px rgba(15,23,42,.18), 0 0 0 1px rgba(var(--accent-rgb),.05)",
  } as React.CSSProperties;
}

function usePopupPosition(
  isOpen: boolean,
  triggerRef: React.RefObject<HTMLElement | null>,
  popupRef: React.RefObject<HTMLDivElement | null>,
  preferredWidth: number,
) {
  const [style, setStyle] = useState<React.CSSProperties>({
    top: 0,
    left: 0,
    width: preferredWidth,
    visibility: "hidden",
  });

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const popup = popupRef.current;
    if (!trigger || !popup) return;

    const margin = 10;
    const gap = 8;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(preferredWidth, window.innerWidth - margin * 2);
    const measuredHeight = popup.offsetHeight || 400;
    const availableBelow = window.innerHeight - rect.bottom - margin;
    const availableAbove = rect.top - margin;
    const placeAbove = availableBelow < measuredHeight + gap && availableAbove > availableBelow;

    const top = placeAbove
      ? Math.max(margin, rect.top - measuredHeight - gap)
      : Math.min(window.innerHeight - measuredHeight - margin, rect.bottom + gap);

    const rightAlignedLeft = rect.right - width;
    const left = Math.min(
      window.innerWidth - width - margin,
      Math.max(margin, rightAlignedLeft),
    );

    setStyle({
      top: Math.max(margin, top),
      left,
      width,
      visibility: "visible",
    });
  }, [popupRef, preferredWidth, triggerRef]);

  useEffect(() => {
    if (!isOpen) return;
    const frame = window.requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  return style;
}

function useOutsideClose(
  isOpen: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
  popupRef: React.RefObject<HTMLElement | null>,
  close: () => void,
) {
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const inContainer = containerRef.current?.contains(target);
      const inPopup = popupRef.current?.contains(target);
      if (!inContainer && !inPopup) close();
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [close, containerRef, isOpen, popupRef]);
}

interface MonthGridProps {
  year: number;
  month: number;
  today: JalaliDate;
  selectedDate?: JalaliDate | null;
  holidayIndex: HolidayCalendarIndex;
  focusedDate: JalaliDate | null;
  dayRefs: React.MutableRefObject<Map<string, HTMLButtonElement>>;
  onSelect: (date: JalaliDate) => void;
  onFocusDate: (date: JalaliDate) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>, date: JalaliDate) => void;
}

function MonthGrid({
  year,
  month,
  today,
  selectedDate = null,
  holidayIndex,
  focusedDate,
  dayRefs,
  onSelect,
  onFocusDate,
  onKeyDown,
}: MonthGridProps) {
  const days = useMemo(() => buildCalendarDays(year, month), [month, year]);

  return (
    <>
      <div className="pdp-weekdays" role="row">
        {WEEKDAY_SHORT.map((weekday, index) => (
          <div className="pdp-weekday" role="columnheader" aria-label={WEEKDAY_FULL[index]} key={weekday}>
            {weekday}
          </div>
        ))}
      </div>

      <div className="pdp-days" role="grid" aria-label={`${PERSIAN_MONTHS[month - 1]} ${year}`}>
        {days.map((day) => {
          const selected = isSameDate(day.date, selectedDate);
          const todayFlag = isSameDate(day.date, today);
          const holidayFlag = isHolidayDate(day.date, holidayIndex);

          return (
            <div className="pdp-day-wrap" role="presentation" key={day.dateKey}>
              <button
                ref={(element) => {
                  if (element) dayRefs.current.set(day.dateKey, element);
                  else dayRefs.current.delete(day.dateKey);
                }}
                type="button"
                className="pdp-day"
                role="gridcell"
                tabIndex={isSameDate(day.date, focusedDate) ? 0 : -1}
                aria-label={getDateAriaLabel(day)}
                aria-selected={selected}
                aria-current={todayFlag ? "date" : undefined}
                data-outside={!day.isCurrentMonth}
                data-friday={day.isFriday}
                data-holiday={holidayFlag}
                data-today={todayFlag}
                data-selected={selected}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelect(day.date);
                }}
                onFocus={() => onFocusDate(day.date)}
                onKeyDown={(event) => onKeyDown(event, day.date)}
              >
                <span>{formatPersianNumber(day.date[2])}</span>
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}

interface CalendarPanelProps {
  viewYear: number;
  viewMonth: number;
  setView: (year: number, month: number) => void;
  panelView: CalendarView;
  setPanelView: React.Dispatch<React.SetStateAction<CalendarView>>;
  today: JalaliDate;
}

function CalendarChooserPanel({
  viewYear,
  viewMonth,
  setView,
  panelView,
  setPanelView,
  today,
}: CalendarPanelProps) {
  const [yearPageStart, setYearPageStart] = useState(() => Math.floor(viewYear / 12) * 12);

  useEffect(() => {
    setYearPageStart(Math.floor(viewYear / 12) * 12);
  }, [viewYear]);

  if (panelView === "calendar") return null;

  if (panelView === "months") {
    return (
      <div>
        <div className="pdp-panel-head">
          <button type="button" className="pdp-icon-button" aria-label="سال قبل" onClick={() => setView(viewYear - 1, viewMonth)}>
            <ChevronIcon direction="right" />
          </button>
          <button type="button" className="pdp-title-button" onClick={() => setPanelView("years")}>{formatPersianNumber(viewYear)}</button>
          <button type="button" className="pdp-icon-button" aria-label="سال بعد" onClick={() => setView(viewYear + 1, viewMonth)}>
            <ChevronIcon direction="left" />
          </button>
        </div>
        <div className="pdp-panel-grid">
          {PERSIAN_MONTHS.map((monthName, index) => (
            <button
              type="button"
              className="pdp-panel-button"
              data-active={viewMonth === index + 1}
              key={monthName}
              onClick={() => {
                setView(viewYear, index + 1);
                setPanelView("calendar");
              }}
            >
              {monthName}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="pdp-panel-head">
        <button type="button" className="pdp-icon-button" aria-label="سال‌های قبل" onClick={() => setYearPageStart((year) => year - 12)}>
          <ChevronIcon direction="right" />
        </button>
        <span className="pdp-panel-title">انتخاب سال</span>
        <button type="button" className="pdp-icon-button" aria-label="سال‌های بعد" onClick={() => setYearPageStart((year) => year + 12)}>
          <ChevronIcon direction="left" />
        </button>
      </div>
      <div className="pdp-panel-grid">
        {Array.from({ length: 12 }, (_, index) => yearPageStart + index).map((year) => (
          <button
            type="button"
            className="pdp-panel-button"
            data-active={year === viewYear}
            key={year}
            onClick={() => {
              setView(year, viewMonth);
              setPanelView("months");
            }}
          >
            {formatPersianNumber(year)}
            {year === today[0] ? " •" : ""}
          </button>
        ))}
      </div>
    </div>
  );
}

function getInitialFocusedDate(selected: JalaliDate | null, today: JalaliDate, year: number, month: number): JalaliDate {
  if (selected && selected[0] === year && selected[1] === month) return selected;
  if (today[0] === year && today[1] === month) return today;
  return [year, month, 1];
}

const PersianDatePicker: React.FC<PersianDatePickerProps> = ({
  value,
  onChange,
  placeholder = "انتخاب تاریخ",
  className = "",
  label,
  disabled = false,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const today = useMemo(getTodayJalali, []);
  const selectedDate = useMemo(() => parseJalaliDate(value), [value]);
  const [inputValue, setInputValue] = useState(() => sanitizeDateInput(value));

  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedDate?.[0] ?? today[0]);
  const [viewMonth, setViewMonth] = useState(selectedDate?.[1] ?? today[1]);
  const [panelView, setPanelView] = useState<CalendarView>("calendar");
  const [focusedDate, setFocusedDate] = useState<JalaliDate | null>(null);
  const holidayIndex = useHolidayCalendarIndex(isOpen);

  const inputId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const dayRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const popupStyle = usePopupPosition(isOpen, fieldRef, popupRef, 340);
  const themeVariables = useMemo(() => getThemeVariables(isDark), [isDark]);

  useEffect(() => {
    setInputValue(sanitizeDateInput(value));
  }, [value]);

  useEffect(() => {
    if (!selectedDate) return;
    setViewYear(selectedDate[0]);
    setViewMonth(selectedDate[1]);
  }, [selectedDate?.[0], selectedDate?.[1], selectedDate?.[2]]);

  const closePopup = useCallback((restoreFocus = true) => {
    setIsOpen(false);
    setPanelView("calendar");
    if (restoreFocus) window.requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  useOutsideClose(isOpen, containerRef, popupRef, () => closePopup(false));

  useEffect(() => {
    if (!isOpen) return;
    const date = getInitialFocusedDate(selectedDate, today, viewYear, viewMonth);
    setFocusedDate(date);
    const frame = window.requestAnimationFrame(() => dayRefs.current.get(formatJalaliDate(...date))?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !focusedDate || panelView !== "calendar") return;
    const frame = window.requestAnimationFrame(() => dayRefs.current.get(formatJalaliDate(...focusedDate))?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [focusedDate, isOpen, panelView, viewMonth, viewYear]);

  useEffect(() => {
    if (!isOpen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePopup();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [closePopup, isOpen]);

  const setView = useCallback((year: number, month: number) => {
    setViewYear(year);
    setViewMonth(month);
    setFocusedDate([year, month, 1]);
  }, []);

  const moveMonth = useCallback((amount: number) => {
    const next = addMonths([viewYear, viewMonth, 1], amount);
    setView(next[0], next[1]);
  }, [setView, viewMonth, viewYear]);

  const moveYear = useCallback((amount: number) => setView(viewYear + amount, viewMonth), [setView, viewMonth, viewYear]);

  const selectDate = useCallback((date: JalaliDate) => {
    const formatted = formatJalaliDate(...date);
    setInputValue(formatted);
    onChange(formatted);
    closePopup();
  }, [closePopup, onChange]);

  const moveFocusedDate = useCallback((date: JalaliDate) => {
    setFocusedDate(date);
    if (date[0] !== viewYear || date[1] !== viewMonth) {
      setViewYear(date[0]);
      setViewMonth(date[1]);
    }
  }, [viewMonth, viewYear]);

  const handleDayKeyDown = useCallback((event: React.KeyboardEvent<HTMLButtonElement>, date: JalaliDate) => {
    let next: JalaliDate | null = null;
    if (event.key === "ArrowLeft") next = addDays(date, 1);
    if (event.key === "ArrowRight") next = addDays(date, -1);
    if (event.key === "ArrowUp") next = addDays(date, -7);
    if (event.key === "ArrowDown") next = addDays(date, 7);
    if (event.key === "Home") next = addDays(date, -getPersianWeekdayIndex(date));
    if (event.key === "End") next = addDays(date, 6 - getPersianWeekdayIndex(date));
    if (event.key === "PageUp") next = addMonths(date, event.shiftKey ? -12 : -1);
    if (event.key === "PageDown") next = addMonths(date, event.shiftKey ? 12 : 1);
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectDate(date);
      return;
    }
    if (next) {
      event.preventDefault();
      moveFocusedDate(next);
    }
  }, [moveFocusedDate, selectDate]);


  const openPopup = () => {
    if (disabled) return;
    const typedDate = parseJalaliDate(inputValue);
    const base = typedDate ?? selectedDate ?? today;
    setViewYear(base[0]);
    setViewMonth(base[1]);
    setPanelView("calendar");
    setIsOpen((open) => !open);
  };

  const commitManualInput = useCallback(() => {
    if (!inputValue) {
      if (value) onChange("");
      return;
    }

    const parsed = parseJalaliDate(inputValue);
    if (!parsed) {
      setInputValue(selectedDate ? formatJalaliDate(...selectedDate) : "");
      return;
    }

    const formatted = formatJalaliDate(...parsed);
    setInputValue(formatted);
    setViewYear(parsed[0]);
    setViewMonth(parsed[1]);
    if (formatted !== value) onChange(formatted);
  }, [inputValue, onChange, selectedDate, value]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = sanitizeDateInput(event.target.value);
    setInputValue(nextValue);

    if (!nextValue) {
      onChange("");
      return;
    }

    // While the user is typing, keep the raw sanitized value as-is.
    // Do not pad/format month or day yet; final validation and formatting
    // happen on blur or Enter inside commitManualInput().
    const parsed = parseJalaliDate(nextValue);
    if (!parsed) return;

    setViewYear(parsed[0]);
    setViewMonth(parsed[1]);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitManualInput();
      closePopup(false);
    }

    if (event.key === "ArrowDown" && event.altKey) {
      event.preventDefault();
      openPopup();
    }
  };

  const displayValue = formatPersianNumber(inputValue);

  const popup = isOpen && !disabled ? (
    <div
      ref={popupRef}
      className="pdp-popup"
      role="dialog"
      aria-modal="false"
      aria-label="انتخاب تاریخ شمسی"
      style={{ ...themeVariables, ...popupStyle }}
      onClick={(event) => event.stopPropagation()}
    >
      {panelView === "calendar" ? (
        <>
          <div className="pdp-header">
            <button type="button" className="pdp-icon-button" aria-label="سال قبل" onClick={() => moveYear(-1)}>
              ▶▶
            </button>
            <button type="button" className="pdp-icon-button" aria-label="ماه قبل" onClick={() => moveMonth(-1)}>
             ▶
            </button>
            <button type="button" className="pdp-title-button" aria-label="انتخاب سریع ماه و سال" onClick={() => setPanelView("months")}>
              {PERSIAN_MONTHS[viewMonth - 1]} {formatPersianNumber(viewYear)}
            </button>
            <button type="button" className="pdp-icon-button" aria-label="ماه بعد" onClick={() => moveMonth(1)}>
              ◀
            </button>
            <button type="button" className="pdp-icon-button" aria-label="سال بعد" onClick={() => moveYear(1)}>
              ◀◀
            </button>
          </div>

          <MonthGrid
            year={viewYear}
            month={viewMonth}
            today={today}
            selectedDate={selectedDate}
            holidayIndex={holidayIndex}
            focusedDate={focusedDate}
            dayRefs={dayRefs}
            onSelect={selectDate}
            onFocusDate={setFocusedDate}
            onKeyDown={handleDayKeyDown}
          />

          <div className="pdp-footer">
            <button type="button" className="pdp-today" onClick={() => selectDate(today)}>
              امروز، {formatPersianNumber(formatJalaliDate(...today))}
            </button>
          </div>
        </>
      ) : (
        <CalendarChooserPanel
          viewYear={viewYear}
          viewMonth={viewMonth}
          setView={setView}
          panelView={panelView}
          setPanelView={setPanelView}
          today={today}
        />
      )}
    </div>
  ) : null;

  return (
    <div ref={containerRef} className={`pdp-root ${className}`} style={themeVariables}>
      <style>{CALENDAR_STYLES}</style>
      {label && <label className="pdp-label" htmlFor={inputId}>{label}</label>}
      <div ref={fieldRef} className="pdp-field" data-disabled={disabled}>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          className="pdp-input"
          value={displayValue}
          disabled={disabled}
          placeholder={placeholder}
          inputMode="text"
          autoComplete="off"
          maxLength={10}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label={label ?? "تاریخ شمسی"}
          onChange={handleInputChange}
          onBlur={commitManualInput}
          onKeyDown={handleInputKeyDown}
        />
        <button
          type="button"
          className="pdp-calendar-button"
          disabled={disabled}
          aria-label={label ? `${label}؛ بازکردن تقویم` : "بازکردن تقویم شمسی"}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onMouseDown={(event) => event.preventDefault()}
          onClick={openPopup}
        >
          <CalendarIcon />
        </button>
      </div>
      {isOpen && typeof document !== "undefined" && createPortal(popup, document.body)}
    </div>
  );
};

export default PersianDatePicker;