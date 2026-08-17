import type { FireLogHazardType, FireLogSeverity } from "../types/vehicleManagement";
import { formatBrowserLocalDateTime, gregorianToJalali, isJalaliDateTimeValue } from "../utils/dateUtils";

export const FIRE_HAZARD_LABELS: Record<FireLogHazardType, string> = {
  fire: "حریق",
  smoke: "دود",
  fire_smoke: "حریق و دود",
};

export const FIRE_SEVERITY_LABELS: Record<FireLogSeverity, string> = {
  low: "کم",
  medium: "متوسط",
  high: "زیاد",
};

const pad = (value: number | string) => String(value).padStart(2, "0");

const tehranPartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const jalaliDateTimeParts = (value?: string | null) => {
  if (!value || !isJalaliDateTimeValue(value)) return null;
  const match = value.trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!match) return null;
  return {
    date: `${match[1]}/${pad(match[2])}/${pad(match[3])}`,
    time: match[4] === undefined ? "" : `${pad(match[4])}:${match[5]}${match[6] ? `:${match[6]}` : ""}`,
  };
};


const jalaliToGregorianExact = (jy: number, jm: number, jd: number): [number, number, number] => {
  const start = Date.UTC(jy + 621, 0, 1);
  for (let offset = 0; offset < 500; offset += 1) {
    const date = new Date(start + offset * 86_400_000);
    const gy = date.getUTCFullYear();
    const gm = date.getUTCMonth() + 1;
    const gd = date.getUTCDate();
    const [candidateYear, candidateMonth, candidateDay] = gregorianToJalali(gy, gm, gd);
    if (candidateYear === jy && candidateMonth === jm && candidateDay === jd) return [gy, gm, gd];
  }
  throw new Error("تاریخ جلالی واردشده معتبر نیست.");
};

const getTehranGregorianParts = (value: Date) => {
  const parts = tehranPartsFormatter.formatToParts(value);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: get("hour"),
    minute: get("minute"),
  };
};

export const toJalaliDateValue = (value?: string | null) => {
  const jalali = jalaliDateTimeParts(value);
  if (jalali) return jalali.date;
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  const parts = getTehranGregorianParts(date);
  const [jy, jm, jd] = gregorianToJalali(parts.year, parts.month, parts.day);
  return `${jy}/${pad(jm)}/${pad(jd)}`;
};

export const toTehranTimeValue = (value?: string | null) => {
  const jalali = jalaliDateTimeParts(value);
  if (jalali?.time) return jalali.time.slice(0, 5);
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  const parts = getTehranGregorianParts(date);
  return `${parts.hour}:${parts.minute}`;
};

export const jalaliLocalToTimezoneIso = (dateValue: string, timeValue: string) => {
  const dateMatch = dateValue.trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  const timeMatch = timeValue.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!dateMatch || !timeMatch) throw new Error("تاریخ و زمان واردشده معتبر نیست.");
  const [, jy, jm, jd] = dateMatch;
  const [, hourRaw, minuteRaw, secondRaw = "00"] = timeMatch;
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  const second = Number(secondRaw);
  if (hour > 23 || minute > 59 || second > 59) throw new Error("زمان واردشده معتبر نیست.");
  const [gy, gm, gd] = jalaliToGregorianExact(Number(jy), Number(jm), Number(jd));
  const localWithOffset = `${gy}-${pad(gm)}-${pad(gd)}T${pad(hour)}:${pad(minute)}:${pad(second)}+03:30`;
  const parsed = new Date(localWithOffset);
  if (Number.isNaN(parsed.getTime())) throw new Error("تاریخ و زمان واردشده معتبر نیست.");
  return parsed.toISOString();
};

export const formatFireLogDate = (value?: string | null) => {
  const jalali = jalaliDateTimeParts(value);
  if (jalali) return jalali.date;
  const formatted = formatBrowserLocalDateTime(value, { placeholder: "—" });
  return formatted === "—" ? formatted : formatted.split(/[ ,،]/)[0] || formatted;
};

export const formatFireLogTime = (value?: string | null) => {
  const jalali = jalaliDateTimeParts(value);
  if (jalali) return jalali.time || "—";
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
};

export const formatFireLogDateTime = (value?: string | null) =>
  formatBrowserLocalDateTime(value, { placeholder: "—" });

export const parseFireLogConfidence = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    throw new Error("میزان اطمینان باید عددی بین صفر و یک باشد.");
  }
  return parsed;
};

export const normalizeFireLogMediaUrl = (value: FormDataEntryValue | null): string | null => {
  const normalized = String(value ?? "").trim();
  return normalized || null;
};
