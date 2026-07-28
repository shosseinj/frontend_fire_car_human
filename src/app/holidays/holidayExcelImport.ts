import { gregorianToJalali, jalaliToGregorian } from "../utils/dateUtils";

export type HolidayImportType = "national" | "religious" | "company" | "other";

export type HolidayImportPayload = {
  name: string;
  date: string;
  description: string | null;
  holiday_type: HolidayImportType;
  every_year: boolean;
  is_active: boolean;
};

export type HolidayImportRow = {
  rowNumber: number;
  sourceDate: string;
  payload: HolidayImportPayload;
};

export type HolidayImportIssue = {
  rowNumber: number;
  field: keyof HolidayImportPayload | "row";
  message: string;
};

export type HolidayImportParseResult = {
  rows: HolidayImportRow[];
  issues: HolidayImportIssue[];
  ignoredRows: number;
};

const HEADER_ALIASES: Record<keyof HolidayImportPayload, string[]> = {
  name: ["name", "holiday name", "holiday_name", "نام", "نام تعطیلی", "عنوان"],
  date: ["date", "holiday date", "holiday_date", "تاریخ", "تاریخ تعطیلی"],
  description: ["description", "details", "توضیحات", "شرح"],
  holiday_type: ["holiday type", "holiday_type", "type", "نوع", "نوع تعطیلی"],
  every_year: ["every year", "every_year", "annual", "سالانه", "تکرار سالانه", "هر سال"],
  is_active: ["is active", "is_active", "active", "فعال", "وضعیت", "وضعیت فعال"],
};

const TYPE_ALIASES: Record<string, HolidayImportType> = {
  national: "national",
  official: "national",
  ملی: "national",
  رسمی: "national",
  religious: "religious",
  مذهبی: "religious",
  company: "company",
  organizational: "company",
  organisation: "company",
  سازمانی: "company",
  شرکتی: "company",
  other: "other",
  سایر: "other",
  متفرقه: "other",
};

const TRUE_VALUES = new Set(["1", "true", "yes", "y", "on", "بله", "بلی", "آری", "فعال"]);
const FALSE_VALUES = new Set(["0", "false", "no", "n", "off", "خیر", "نه", "غیرفعال", "غيرفعال"]);

const pad = (value: number) => String(value).padStart(2, "0");

export function normalizeImportText(value: unknown): string {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/\u200c/g, " ")
    .trim();
}

function normalizeKey(value: unknown): string {
  return normalizeImportText(value)
    .toLocaleLowerCase("fa-IR")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const NORMALIZED_HEADERS = Object.fromEntries(
  Object.entries(HEADER_ALIASES).flatMap(([field, aliases]) =>
    aliases.map((alias) => [normalizeKey(alias), field as keyof HolidayImportPayload]),
  ),
) as Record<string, keyof HolidayImportPayload>;

function resolveFields(source: Record<string, unknown>): Partial<Record<keyof HolidayImportPayload, unknown>> {
  const resolved: Partial<Record<keyof HolidayImportPayload, unknown>> = {};
  Object.entries(source).forEach(([header, value]) => {
    const field = NORMALIZED_HEADERS[normalizeKey(header)];
    if (field && resolved[field] === undefined) resolved[field] = value;
  });
  return resolved;
}

function isRowEmpty(source: Record<string, unknown>): boolean {
  return Object.values(source).every((value) => normalizeImportText(value) === "");
}

function isGregorianDate(year: number, month: number, day: number): boolean {
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

function isJalaliLeapYear(year: number): boolean {
  const mod = year % 33;
  return [1, 5, 9, 13, 17, 22, 26, 30].includes(mod);
}

function isJalaliDate(year: number, month: number, day: number): boolean {
  if (year < 1200 || year > 1500 || month < 1 || month > 12 || day < 1) return false;
  const maxDay = month <= 6 ? 31 : month <= 11 ? 30 : isJalaliLeapYear(year) ? 30 : 29;
  if (day > maxDay) return false;

  const [gy, gm, gd] = jalaliToGregorian(year, month, day);
  const [jy, jm, jd] = gregorianToJalali(gy, gm, gd);
  return jy === year && jm === month && jd === day;
}

function excelSerialToIso(value: number): string | null {
  if (!Number.isFinite(value) || value <= 0 || value > 2_958_465) return null;
  const epoch = Date.UTC(1899, 11, 30);
  const date = new Date(epoch + Math.floor(value) * 86_400_000);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function parseHolidayImportDate(value: unknown): { iso: string; source: string } | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return {
      iso: `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`,
      source: value.toISOString().slice(0, 10),
    };
  }

  if (typeof value === "number") {
    const iso = excelSerialToIso(value);
    return iso ? { iso, source: iso } : null;
  }

  const source = normalizeImportText(value).replace(/[.]/g, "/");
  const match = source.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year >= 1200 && year <= 1500) {
    if (!isJalaliDate(year, month, day)) return null;
    const [gy, gm, gd] = jalaliToGregorian(year, month, day);
    return { iso: `${gy}-${pad(gm)}-${pad(gd)}`, source: `${year}/${pad(month)}/${pad(day)}` };
  }

  if (!isGregorianDate(year, month, day)) return null;
  return { iso: `${year}-${pad(month)}-${pad(day)}`, source: `${year}-${pad(month)}-${pad(day)}` };
}

function parseHolidayType(value: unknown): HolidayImportType | null {
  const normalized = normalizeKey(value);
  if (!normalized) return "national";
  return TYPE_ALIASES[normalized] ?? null;
}

function parseBoolean(value: unknown, defaultValue: boolean): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (value === 1) return true;
    if (value === 0) return false;
  }

  const normalized = normalizeKey(value);
  if (!normalized) return defaultValue;
  if (TRUE_VALUES.has(normalized)) return true;
  if (FALSE_VALUES.has(normalized)) return false;
  return null;
}

export function parseHolidayImportRows(sourceRows: Record<string, unknown>[]): HolidayImportParseResult {
  const rows: HolidayImportRow[] = [];
  const issues: HolidayImportIssue[] = [];
  let ignoredRows = 0;
  const seen = new Map<string, number>();

  sourceRows.forEach((source, index) => {
    const rowNumber = index + 2;
    if (isRowEmpty(source)) {
      ignoredRows += 1;
      return;
    }

    const fields = resolveFields(source);
    const name = normalizeImportText(fields.name);
    const date = parseHolidayImportDate(fields.date);
    const holidayType = parseHolidayType(fields.holiday_type);
    const everyYear = parseBoolean(fields.every_year, false);
    const isActive = parseBoolean(fields.is_active, true);
    const rowIssues: HolidayImportIssue[] = [];

    if (!name) rowIssues.push({ rowNumber, field: "name", message: "نام تعطیلی الزامی است." });
    else if (name.length < 2) rowIssues.push({ rowNumber, field: "name", message: "نام تعطیلی باید حداقل ۲ کاراکتر باشد." });
    else if (name.length > 255) rowIssues.push({ rowNumber, field: "name", message: "نام تعطیلی نباید بیشتر از ۲۵۵ کاراکتر باشد." });

    if (!date) rowIssues.push({ rowNumber, field: "date", message: "تاریخ معتبر شمسی یا میلادی وارد کنید." });
    if (!holidayType) rowIssues.push({ rowNumber, field: "holiday_type", message: "نوع تعطیلی معتبر نیست." });
    if (everyYear === null) rowIssues.push({ rowNumber, field: "every_year", message: "مقدار تکرار سالانه باید بله/خیر یا ۱/۰ باشد." });
    if (isActive === null) rowIssues.push({ rowNumber, field: "is_active", message: "مقدار وضعیت باید فعال/غیرفعال یا ۱/۰ باشد." });

    if (date && everyYear !== null && rowIssues.length === 0) {
      const duplicateKey = `${date.iso}:${everyYear ? "annual" : "single"}`;
      const previousRow = seen.get(duplicateKey);
      if (previousRow) {
        rowIssues.push({
          rowNumber,
          field: "date",
          message: `این تاریخ با ردیف ${previousRow} و همان وضعیت تکرار، تکراری است.`,
        });
      } else {
        seen.set(duplicateKey, rowNumber);
      }
    }

    if (rowIssues.length || !date || !holidayType || everyYear === null || isActive === null) {
      issues.push(...rowIssues);
      return;
    }

    rows.push({
      rowNumber,
      sourceDate: date.source,
      payload: {
        name,
        date: date.iso,
        description: normalizeImportText(fields.description) || null,
        holiday_type: holidayType,
        every_year: everyYear,
        is_active: isActive,
      },
    });
  });

  return { rows, issues, ignoredRows };
}
