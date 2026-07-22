'use strict';

// ../../../utils/dateUtils.ts
var DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
var LOCAL_DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?$/;
var JALALI_DATE_TIME_PATTERN = /^(1[2-5]\d{2})[/-](\d{1,2})[/-](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;
var isValidCalendarDate = (year, month, day) => {
  const candidate = new Date(year, month - 1, day);
  return candidate.getFullYear() === year && candidate.getMonth() === month - 1 && candidate.getDate() === day;
};
var createLocalDate = (year, month, day, hour = 0, minute = 0, second = 0, millisecond = 0) => {
  if (!isValidCalendarDate(year, month, day)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return null;
  }
  const candidate = new Date(year, month - 1, day, hour, minute, second, millisecond);
  if (candidate.getFullYear() !== year || candidate.getMonth() !== month - 1 || candidate.getDate() !== day || candidate.getHours() !== hour || candidate.getMinutes() !== minute || candidate.getSeconds() !== second) {
    return null;
  }
  return candidate;
};
var parseNumericTimestamp = (value) => {
  if (!Number.isFinite(value)) return null;
  const milliseconds = Math.abs(value) < 1e11 ? value * 1e3 : value;
  const date = new Date(milliseconds);
  return Number.isNaN(date.getTime()) ? null : date;
};
var isDateOnlyValue = (value) => {
  if (typeof value !== "string") return false;
  const match = value.trim().match(DATE_ONLY_PATTERN);
  if (!match) return false;
  return isValidCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));
};
var isJalaliDateTimeValue = (value) => {
  if (typeof value !== "string") return false;
  const match = value.trim().match(JALALI_DATE_TIME_PATTERN);
  if (!match) return false;
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] === void 0 ? 0 : Number(match[4]);
  const minute = match[5] === void 0 ? 0 : Number(match[5]);
  const second = match[6] === void 0 ? 0 : Number(match[6]);
  const maxDay = month <= 6 ? 31 : month <= 11 ? 30 : 30;
  return month >= 1 && month <= 12 && day >= 1 && day <= maxDay && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59 && second >= 0 && second <= 59;
};
function parseDateTimeValue(value) {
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
      Number(dateOnlyMatch[3])
    );
  }
  const localMatch = raw.match(LOCAL_DATE_TIME_PATTERN);
  if (localMatch) {
    const fraction = localMatch[7] ?? "";
    const milliseconds = fraction ? Number(`0.${fraction}`) * 1e3 : 0;
    return createLocalDate(
      Number(localMatch[1]),
      Number(localMatch[2]),
      Number(localMatch[3]),
      Number(localMatch[4]),
      Number(localMatch[5]),
      Number(localMatch[6] ?? 0),
      Math.floor(milliseconds)
    );
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
function formatBrowserLocalDateTime(value, display = {}) {
  const { locale = "fa-IR", placeholder = "\u2014", options } = display;
  if (value === null || value === void 0 || value === "") return placeholder;
  if (typeof value === "string") {
    const raw = value.trim();
    if (!raw) return placeholder;
    if (isDateOnlyValue(raw)) return raw;
    if (isJalaliDateTimeValue(raw)) return raw.replace("T", " ");
  }
  const date = parseDateTimeValue(value);
  if (!date) return placeholder;
  try {
    return date.toLocaleString(locale, options);
  } catch {
    return placeholder;
  }
}
function getDateTimeSortValue(value) {
  if (typeof value === "string") {
    const raw = value.trim();
    const jalaliMatch = raw.match(JALALI_DATE_TIME_PATTERN);
    if (jalaliMatch) {
      const [, year, month, day, hour = "0", minute = "0", second = "0"] = jalaliMatch;
      return Number(year) * 1e10 + Number(month) * 1e8 + Number(day) * 1e6 + Number(hour) * 1e4 + Number(minute) * 100 + Number(second);
    }
  }
  const date = parseDateTimeValue(value);
  return date ? date.getTime() : null;
}
function compareDateTimeValues(left, right) {
  const leftValue = getDateTimeSortValue(left);
  const rightValue = getDateTimeSortValue(right);
  if (leftValue === null && rightValue === null) return 0;
  if (leftValue === null) return -1;
  if (rightValue === null) return 1;
  return leftValue - rightValue;
}

// utils.ts
function toJalali(gy, gm, gd) {
  const g_d_no = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (gy > 1600) gy -= 1600;
  else gy -= 621;
  const gy2 = gy - 1;
  let g_day_no = 365 * gy2 + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400);
  if (gy % 4 === 0 && (gy % 100 !== 0 || gy % 400 === 0)) g_d_no[1] = 29;
  for (let i = 0; i < gm - 1; ++i) g_day_no += g_d_no[i];
  g_day_no += gd - 1;
  let j_day_no = g_day_no - 79;
  const j_np = Math.floor(j_day_no / 12053);
  j_day_no %= 12053;
  let jy = 979 + 33 * j_np + 4 * Math.floor(j_day_no / 1461);
  j_day_no %= 1461;
  if (j_day_no >= 366) {
    jy += Math.floor((j_day_no - 1) / 365);
    j_day_no = (j_day_no - 1) % 365;
  }
  const j_d_no = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
  let jm = 0;
  for (jm = 0; jm < 11 && j_day_no >= j_d_no[jm]; ++jm) j_day_no -= j_d_no[jm];
  return { jy, jm: jm + 1, jd: j_day_no + 1 };
}
function fromJalali(jy, jm, jd) {
  const jy2 = jy - 979;
  const jm2 = jm - 1;
  let j_day_no = 365 * jy2 + Math.floor(jy2 / 33) * 8 + Math.floor((jy2 % 33 + 3) / 4);
  const j_d_no = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
  for (let i = 0; i < jm2; ++i) j_day_no += j_d_no[i];
  j_day_no += jd - 1;
  const g_day_no = j_day_no + 79;
  let gy = 1600 + 400 * Math.floor(g_day_no / 146097);
  let g_day_no2 = g_day_no % 146097;
  let leap = true;
  if (g_day_no2 >= 36525) {
    g_day_no2--;
    gy += 100 * Math.floor(g_day_no2 / 36524);
    g_day_no2 %= 36524;
    if (g_day_no2 >= 365) g_day_no2++;
    else leap = false;
  }
  gy += 4 * Math.floor(g_day_no2 / 1461);
  g_day_no2 %= 1461;
  if (g_day_no2 >= 366) {
    leap = false;
    g_day_no2--;
    gy += Math.floor(g_day_no2 / 365);
    g_day_no2 %= 365;
  }
  const g_d_no = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 0; g_day_no2 >= g_d_no[gm]; gm++) g_day_no2 -= g_d_no[gm];
  return new Date(gy, gm, g_day_no2 + 1);
}
function formatJalali(date) {
  const j = toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return `${j.jy}/${String(j.jm).padStart(2, "0")}/${String(j.jd).padStart(2, "0")}`;
}
var toPersianDigits = (num) => {
  const persian = {
    "0": "\u06F0",
    "1": "\u06F1",
    "2": "\u06F2",
    "3": "\u06F3",
    "4": "\u06F4",
    "5": "\u06F5",
    "6": "\u06F6",
    "7": "\u06F7",
    "8": "\u06F8",
    "9": "\u06F9"
  };
  return num.toString().replace(/\d/g, (d) => persian[d]);
};
var getPersianLocaleText = () => ({
  page: "\u0635\u0641\u062D\u0647",
  more: "\u0628\u06CC\u0634\u062A\u0631",
  to: "\u062A\u0627",
  of: "\u0627\u0632",
  next: "\u0628\u0639\u062F\u06CC",
  last: "\u0622\u062E\u0631\u06CC\u0646",
  first: "\u0627\u0648\u0644\u06CC\u0646",
  previous: "\u0642\u0628\u0644\u06CC",
  applyFilter: "\u0627\u0639\u0645\u0627\u0644 \u0641\u06CC\u0644\u062A\u0631",
  clearFilter: "\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646 \u0641\u06CC\u0644\u062A\u0631",
  resetFilter: "\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC",
  cancelFilter: "\u0627\u0646\u0635\u0631\u0627\u0641",
  filterOoo: "\u0641\u06CC\u0644\u062A\u0631...",
  empty: "\u062E\u0627\u0644\u06CC",
  equals: "\u0645\u0633\u0627\u0648\u06CC",
  notEqual: "\u0646\u0627\u0645\u0633\u0627\u0648\u06CC",
  lessThan: "\u06A9\u0645\u062A\u0631 \u0627\u0632",
  greaterThan: "\u0628\u06CC\u0634\u062A\u0631 \u0627\u0632",
  inRange: "\u062F\u0631 \u0645\u062D\u062F\u0648\u062F\u0647",
  contains: "\u0634\u0627\u0645\u0644",
  notContains: "\u0634\u0627\u0645\u0644 \u0646\u0628\u0627\u0634\u062F",
  startsWith: "\u0634\u0631\u0648\u0639 \u0628\u0627",
  endsWith: "\u062E\u0627\u062A\u0645\u0647 \u0628\u0627",
  andCondition: "\u0648",
  orCondition: "\u06CC\u0627",
  condition1: "\u0634\u0631\u0637 \u06F1",
  condition2: "\u0634\u0631\u0637 \u06F2",
  numberFilter: "\u0641\u06CC\u0644\u062A\u0631 \u0639\u062F\u062F\u06CC",
  textFilter: "\u0641\u06CC\u0644\u062A\u0631 \u0645\u062A\u0646\u06CC",
  dateFilter: "\u0641\u06CC\u0644\u062A\u0631 \u062A\u0627\u0631\u06CC\u062E \u0634\u0645\u0633\u06CC",
  setFilter: "\u0641\u06CC\u0644\u062A\u0631 \u0645\u062C\u0645\u0648\u0639\u0647",
  searchOoo: "\u062C\u0633\u062A\u062C\u0648...",
  rowGroupColumns: "\u06AF\u0631\u0648\u0647\u200C\u0647\u0627\u06CC \u0631\u062F\u06CC\u0641",
  rowGroupColumnsEmptyMessage: "\u0633\u062A\u0648\u0646 \u0631\u0627 \u0627\u06CC\u0646\u062C\u0627 \u0628\u06A9\u0634\u06CC\u062F \u0628\u0631\u0627\u06CC \u0633\u0627\u062E\u062A \u06AF\u0631\u0648\u0647\u200C\u0647\u0627\u06CC \u0631\u062F\u06CC\u0641",
  valueColumns: "\u0645\u0642\u0627\u062F\u06CC\u0631",
  valueColumnsEmptyMessage: "\u0633\u062A\u0648\u0646 \u0631\u0627 \u0627\u06CC\u0646\u062C\u0627 \u0628\u06A9\u0634\u06CC\u062F \u0628\u0631\u0627\u06CC \u062A\u062C\u0645\u06CC\u0639",
  pivotMode: "\u062D\u0627\u0644\u062A Pivot",
  pivotColumns: "\u0628\u0631\u0686\u0633\u0628\u200C\u0647\u0627\u06CC \u0633\u062A\u0648\u0646",
  pivotColumnsEmptyMessage: "\u0633\u062A\u0648\u0646 \u0631\u0627 \u0627\u06CC\u0646\u062C\u0627 \u0628\u06A9\u0634\u06CC\u062F \u0628\u0631\u0627\u06CC \u0633\u0627\u062E\u062A \u0628\u0631\u0686\u0633\u0628\u200C\u0647\u0627\u06CC \u0633\u062A\u0648\u0646",
  values: "\u0645\u0642\u0627\u062F\u06CC\u0631",
  valuesEmptyMessage: "\u0633\u062A\u0648\u0646 \u0631\u0627 \u0627\u06CC\u0646\u062C\u0627 \u0628\u06A9\u0634\u06CC\u062F \u0628\u0631\u0627\u06CC \u062A\u062C\u0645\u06CC\u0639",
  valueAggregation: "\u062A\u062C\u0645\u06CC\u0639 \u0645\u0642\u062F\u0627\u0631",
  group: "\u06AF\u0631\u0648\u0647",
  groups: "\u06AF\u0631\u0648\u0647\u200C\u0647\u0627",
  rowGroups: "\u06AF\u0631\u0648\u0647\u200C\u0647\u0627\u06CC \u0631\u062F\u06CC\u0641",
  rows: "\u0631\u062F\u06CC\u0641\u200C\u0647\u0627",
  rowLabels: "\u0628\u0631\u0686\u0633\u0628 \u0631\u062F\u06CC\u0641\u200C\u0647\u0627",
  columns: "\u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  columnLabels: "\u0628\u0631\u0686\u0633\u0628 \u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  columnsLabel: "\u0628\u0631\u0686\u0633\u0628 \u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  filters: "\u0641\u06CC\u0644\u062A\u0631\u0647\u0627",
  pivots: "\u0628\u0631\u0686\u0633\u0628\u200C\u0647\u0627\u06CC \u0633\u062A\u0648\u0646",
  pivot: "\u0628\u0631\u0686\u0633\u0628\u200C\u0647\u0627\u06CC \u0633\u062A\u0648\u0646",
  agSideColumnsTab: "\u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  agSideFiltersTab: "\u0641\u06CC\u0644\u062A\u0631\u0647\u0627",
  agSidePivotTab: "\u0628\u0631\u0686\u0633\u0628\u200C\u0647\u0627\u06CC \u0633\u062A\u0648\u0646",
  sortAscending: "\u0645\u0631\u062A\u0628\u200C\u0633\u0627\u0632\u06CC \u0635\u0639\u0648\u062F\u06CC",
  sortDescending: "\u0645\u0631\u062A\u0628\u200C\u0633\u0627\u0632\u06CC \u0646\u0632\u0648\u0644\u06CC",
  sortUnSort: "\u062D\u0630\u0641 \u0645\u0631\u062A\u0628\u200C\u0633\u0627\u0632\u06CC",
  noRowsToShow: "\u0631\u06A9\u0648\u0631\u062F\u06CC \u0628\u0631\u0627\u06CC \u0646\u0645\u0627\u06CC\u0634 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F",
  loadingError: "\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC",
  chartRange: "\u0633\u0627\u062E\u062A \u0646\u0645\u0648\u062F\u0627\u0631 \u0627\u0632 \u0645\u062D\u062F\u0648\u062F\u0647",
  chartSettingsToolbarTooltip: "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0646\u0645\u0648\u062F\u0627\u0631",
  noDataToChart: "\u062F\u0627\u062F\u0647\u200C\u0627\u06CC \u0628\u0631\u0627\u06CC \u0631\u0633\u0645 \u0646\u0645\u0648\u062F\u0627\u0631 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F",
  noDataAvailableToBeCharted: "\u062F\u0627\u062F\u0647\u200C\u0627\u06CC \u0628\u0631\u0627\u06CC \u0631\u0633\u0645 \u0646\u0645\u0648\u062F\u0627\u0631 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F",
  copy: "\u06A9\u067E\u06CC",
  copyWithHeaders: "\u06A9\u067E\u06CC \u0628\u0627 \u0647\u062F\u0631",
  copyWithGroupHeaders: "\u06A9\u067E\u06CC \u0628\u0627 \u06AF\u0631\u0648\u0647 \u0647\u062F\u0631",
  cut: "\u0628\u0631\u0634",
  paste: "\u0686\u0633\u0628\u0627\u0646\u062F\u0646",
  export: "\u062E\u0631\u0648\u062C\u06CC",
  csvExport: "\u062E\u0631\u0648\u062C\u06CC CSV",
  excelExport: "\u062E\u0631\u0648\u062C\u06CC Excel",
  selectAll: "\u0627\u0646\u062A\u062E\u0627\u0628 \u0647\u0645\u0647",
  pinColumn: "\u067E\u06CC\u0646 \u0633\u062A\u0648\u0646",
  pinLeft: "\u067E\u06CC\u0646 \u0628\u0647 \u0686\u067E",
  pinRight: "\u067E\u06CC\u0646 \u0628\u0647 \u0631\u0627\u0633\u062A",
  autosizeThiscolumn: "\u062A\u0646\u0638\u06CC\u0645 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0639\u0631\u0636 \u0627\u06CC\u0646 \u0633\u062A\u0648\u0646",
  autosizeThisColumn: "\u062A\u0646\u0638\u06CC\u0645 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0639\u0631\u0636 \u0627\u06CC\u0646 \u0633\u062A\u0648\u0646",
  autoSizeThisColumn: "\u062A\u0646\u0638\u06CC\u0645 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0639\u0631\u0636 \u0627\u06CC\u0646 \u0633\u062A\u0648\u0646",
  autosizeAllColumns: "\u062A\u0646\u0638\u06CC\u0645 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0639\u0631\u0636 \u0647\u0645\u0647 \u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  autoSizeAllColumns: "\u062A\u0646\u0638\u06CC\u0645 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0639\u0631\u0636 \u0647\u0645\u0647 \u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  groupBy: "\u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC \u0628\u0631 \u0627\u0633\u0627\u0633",
  ungroupBy: "\u0644\u063A\u0648 \u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC",
  resetColumns: "\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  chooseColumns: "\u0627\u0646\u062A\u062E\u0627\u0628 \u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  columnChooser: "\u0627\u0646\u062A\u062E\u0627\u0628 \u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  columnsMenuTab: "\u0633\u062A\u0648\u0646\u200C\u0647\u0627",
  expandAll: "\u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u0647\u0645\u0647",
  collapseAll: "\u0628\u0633\u062A\u0646 \u0647\u0645\u0647",
  copyValue: "\u06A9\u067E\u06CC \u0645\u0642\u062F\u0627\u0631",
  copyRow: "\u06A9\u067E\u06CC \u0631\u062F\u06CC\u0641",
  pivotColumnGroupTotals: "\u062C\u0645\u0639 \u06A9\u0644 \u0633\u062A\u0648\u0646",
  pivotRowTotals: "\u062C\u0645\u0639 \u06A9\u0644 \u0631\u062F\u06CC\u0641",
  loadingOoo: "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC...",
  dragToGroup: "\u0628\u0631\u0627\u06CC \u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC \u0628\u06A9\u0634\u06CC\u062F",
  dragToPivot: "\u0628\u0631\u0627\u06CC \u0633\u0627\u062E\u062A \u0628\u0631\u0686\u0633\u0628\u200C\u0647\u0627\u06CC \u0633\u062A\u0648\u0646 \u0628\u06A9\u0634\u06CC\u062F",
  dragToValue: "\u0628\u0631\u0627\u06CC \u062C\u0645\u0639\u200C\u0622\u0648\u0631\u06CC \u0628\u06A9\u0634\u06CC\u062F",
  sum: "\u062C\u0645\u0639",
  min: "\u06A9\u0645\u06CC\u0646\u0647",
  max: "\u0628\u06CC\u0634\u06CC\u0646\u0647",
  avg: "\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646",
  count: "\u062A\u0639\u062F\u0627\u062F",
  chart: "\u0646\u0645\u0648\u062F\u0627\u0631",
  chartType: "\u0646\u0648\u0639 \u0646\u0645\u0648\u062F\u0627\u0631",
  chartTypes: "\u0646\u0648\u0639 \u0646\u0645\u0648\u062F\u0627\u0631\u0647\u0627",
  chartSettings: "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0646\u0645\u0648\u062F\u0627\u0631",
  chartData: "\u062F\u0627\u062F\u0647\u200C\u0647\u0627\u06CC \u0646\u0645\u0648\u062F\u0627\u0631",
  chartFormat: "\u0642\u0627\u0644\u0628\u200C\u0628\u0646\u062F\u06CC \u0646\u0645\u0648\u062F\u0627\u0631",
  chartToolbar: "\u0646\u0648\u0627\u0631 \u0627\u0628\u0632\u0627\u0631 \u0646\u0645\u0648\u062F\u0627\u0631",
  columnChart: "\u0646\u0645\u0648\u062F\u0627\u0631 \u0633\u062A\u0648\u0646\u06CC",
  barChart: "\u0646\u0645\u0648\u062F\u0627\u0631 \u0645\u06CC\u0644\u0647\u200C\u0627\u06CC",
  pieChart: "\u0646\u0645\u0648\u062F\u0627\u0631 \u062F\u0627\u06CC\u0631\u0647\u200C\u0627\u06CC",
  lineChart: "\u0646\u0645\u0648\u062F\u0627\u0631 \u062E\u0637\u06CC",
  areaChart: "\u0646\u0645\u0648\u062F\u0627\u0631 \u0646\u0627\u062D\u06CC\u0647\u200C\u0627\u06CC",
  scatterChart: "\u0646\u0645\u0648\u062F\u0627\u0631 \u067E\u0631\u0627\u06A9\u0646\u062F\u06AF\u06CC",
  histogramChart: "\u0647\u06CC\u0633\u062A\u0648\u06AF\u0631\u0627\u0645",
  comboChart: "\u0646\u0645\u0648\u062F\u0627\u0631 \u062A\u0631\u06A9\u06CC\u0628\u06CC",
  categories: "\u062F\u0633\u062A\u0647\u200C\u0647\u0627",
  category: "\u062F\u0633\u062A\u0647",
  series: "\u0633\u0631\u06CC\u200C\u0647\u0627",
  axes: "\u0645\u062D\u0648\u0631\u0647\u0627",
  axis: "\u0645\u062D\u0648\u0631",
  legend: "\u0631\u0627\u0647\u0646\u0645\u0627",
  title: "\u0639\u0646\u0648\u0627\u0646",
  subtitle: "\u0632\u06CC\u0631\u0639\u0646\u0648\u0627\u0646",
  labels: "\u0628\u0631\u0686\u0633\u0628\u200C\u0647\u0627",
  label: "\u0628\u0631\u0686\u0633\u0628",
  tooltip: "\u0631\u0627\u0647\u0646\u0645\u0627",
  background: "\u067E\u0633\u200C\u0632\u0645\u06CC\u0646\u0647",
  padding: "\u0641\u0627\u0635\u0644\u0647 \u062F\u0627\u062E\u0644\u06CC",
  font: "\u0641\u0648\u0646\u062A",
  size: "\u0627\u0646\u062F\u0627\u0632\u0647",
  color: "\u0631\u0646\u06AF",
  thickness: "\u0636\u062E\u0627\u0645\u062A",
  enabled: "\u0641\u0639\u0627\u0644",
  disabled: "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644",
  data: "\u062F\u0627\u062F\u0647\u200C\u0647\u0627",
  format: "\u0642\u0627\u0644\u0628\u200C\u0628\u0646\u062F\u06CC",
  settings: "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A",
  pageSize: "\u0627\u0646\u062F\u0627\u0632\u0647 \u0635\u0641\u062D\u0647",
  rowsPerPage: "\u0631\u062F\u06CC\u0641 \u062F\u0631 \u0647\u0631 \u0635\u0641\u062D\u0647",
  firstPage: "\u0635\u0641\u062D\u0647 \u0627\u0648\u0644",
  lastPage: "\u0635\u0641\u062D\u0647 \u0622\u062E\u0631",
  nextPage: "\u0635\u0641\u062D\u0647 \u0628\u0639\u062F\u06CC",
  previousPage: "\u0635\u0641\u062D\u0647 \u0642\u0628\u0644\u06CC"
});
var avgRoundedAggFunc = (params) => {
  const values = params.values.filter((v) => typeof v === "number" && !isNaN(v));
  if (values.length === 0) return null;
  const sum = values.reduce((acc, val) => acc + val, 0);
  return Math.round(sum / values.length);
};
function createJalaliDateFilter() {
  return class JalaliDateFilter {
    constructor() {
      this.state = { type: "equals", dateFrom: "", dateTo: "" };
    }
    init(params) {
      this.params = params;
      this.gui = document.createElement("div");
      this.gui.style.cssText = "padding:12px;min-width:280px;direction:rtl";
      this.renderUI();
    }
    renderUI() {
      const now = /* @__PURE__ */ new Date();
      const j = toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
      const months = ["\u0641\u0631\u0648\u0631\u062F\u06CC\u0646", "\u0627\u0631\u062F\u06CC\u0628\u0647\u0634\u062A", "\u062E\u0631\u062F\u0627\u062F", "\u062A\u06CC\u0631", "\u0645\u0631\u062F\u0627\u062F", "\u0634\u0647\u0631\u06CC\u0648\u0631", "\u0645\u0647\u0631", "\u0622\u0628\u0627\u0646", "\u0622\u0630\u0631", "\u062F\u06CC", "\u0628\u0647\u0645\u0646", "\u0627\u0633\u0641\u0646\u062F"];
      this.gui.innerHTML = `
<style>
.jf-label{font-size:11px;color:#64748b;margin-bottom:4px;display:block}
.jf-select,.jf-input{width:100%;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-size:13px;outline:none;background:#fff;color:#1e293b}
.jf-select:focus,.jf-input:focus{border-color:#6366f1}
.jf-row{margin-bottom:12px}
.jf-mini{display:flex;gap:4px}
.jf-mini input{width:60px;text-align:center;padding:4px;border:1px solid #e2e8f0;border-radius:6px;font-size:13px}
.jf-btn{padding:6px 12px;border-radius:6px;font-size:12px;cursor:pointer;border:none}
.jf-apply{background:#6366f1;color:#fff}
.jf-reset{background:#f1f5f9;color:#475569}
.jf-btns{display:flex;gap:8px;margin-top:16px}
</style>
<div class="jf-row">
  <label class="jf-label">\u0646\u0648\u0639 \u0641\u06CC\u0644\u062A\u0631</label>
  <select class="jf-select" id="jf-type">
    <option value="equals">\u0628\u0631\u0627\u0628\u0631 \u0628\u0627</option>
    <option value="before">\u0642\u0628\u0644 \u0627\u0632</option>
    <option value="after">\u0628\u0639\u062F \u0627\u0632</option>
    <option value="inRange">\u0628\u06CC\u0646 \u062F\u0648 \u062A\u0627\u0631\u06CC\u062E</option>
  </select>
</div>
<div class="jf-row" id="jf-single-row">
  <label class="jf-label">\u062A\u0627\u0631\u06CC\u062E (\u0634\u0645\u0633\u06CC)</label>
  <div class="jf-mini">
    <input id="jf-year" type="number" placeholder="\u0633\u0627\u0644" value="${j.jy}" min="1300" max="1499"/>
    <select id="jf-month" style="flex:1;padding:4px;border:1px solid #e2e8f0;border-radius:6px;font-size:12px">
      ${months.map((m, i) => `<option value="${i + 1}"${i + 1 === j.jm ? " selected" : ""}>${m}</option>`).join("")}
    </select>
    <input id="jf-day" type="number" placeholder="\u0631\u0648\u0632" value="${j.jd}" min="1" max="31"/>
  </div>
</div>
<div class="jf-row" id="jf-range-row" style="display:none">
  <label class="jf-label">\u062A\u0627\u0631\u06CC\u062E \u067E\u0627\u06CC\u0627\u0646 (\u0634\u0645\u0633\u06CC)</label>
  <div class="jf-mini">
    <input id="jf-year2" type="number" placeholder="\u0633\u0627\u0644" value="${j.jy}" min="1300" max="1499"/>
    <select id="jf-month2" style="flex:1;padding:4px;border:1px solid #e2e8f0;border-radius:6px;font-size:12px">
      ${months.map((m, i) => `<option value="${i + 1}"${i + 1 === j.jm ? " selected" : ""}>${m}</option>`).join("")}
    </select>
    <input id="jf-day2" type="number" placeholder="\u0631\u0648\u0632" value="${j.jd}" min="1" max="31"/>
  </div>
</div>
<div class="jf-btns">
  <button class="jf-btn jf-apply" id="jf-apply">\u0627\u0639\u0645\u0627\u0644</button>
  <button class="jf-btn jf-reset" id="jf-reset">\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646</button>
</div>`;
      const typeEl = this.gui.querySelector("#jf-type");
      const singleRow = this.gui.querySelector("#jf-single-row");
      const rangeRow = this.gui.querySelector("#jf-range-row");
      typeEl.addEventListener("change", () => {
        const isRange = typeEl.value === "inRange";
        singleRow.style.display = isRange ? "none" : "block";
        rangeRow.style.display = isRange ? "block" : "none";
      });
      this.gui.querySelector("#jf-apply")?.addEventListener("click", () => {
        const y = parseInt(this.gui.querySelector("#jf-year").value);
        const m = parseInt(this.gui.querySelector("#jf-month").value);
        const d = parseInt(this.gui.querySelector("#jf-day").value);
        if (isNaN(y) || isNaN(m) || isNaN(d)) return;
        this.state.type = typeEl.value;
        this.state.dateFrom = `${y}/${m}/${d}`;
        if (this.state.type === "inRange") {
          const y2 = parseInt(this.gui.querySelector("#jf-year2").value);
          const m2 = parseInt(this.gui.querySelector("#jf-month2").value);
          const d2 = parseInt(this.gui.querySelector("#jf-day2").value);
          if (!isNaN(y2) && !isNaN(m2) && !isNaN(d2)) this.state.dateTo = `${y2}/${m2}/${d2}`;
        }
        this.params.filterChangedCallback();
      });
      this.gui.querySelector("#jf-reset")?.addEventListener("click", () => {
        this.state = { type: "equals", dateFrom: "", dateTo: "" };
        this.params.filterChangedCallback();
      });
    }
    getGui() {
      return this.gui;
    }
    isFilterActive() {
      return !!this.state.dateFrom;
    }
    doesFilterPass(params) {
      const rawValue = this.params.getValue(params.node);
      if (!rawValue) return false;
      const cellDate = parseDateTimeValue(rawValue);
      if (!cellDate) return false;
      const [fy, fm, fd] = this.state.dateFrom.split("/").map(Number);
      const filterFrom = fromJalali(fy, fm, fd);
      if (this.state.type === "equals") return formatJalali(cellDate) === this.state.dateFrom;
      if (this.state.type === "before") return cellDate < filterFrom;
      if (this.state.type === "after") return cellDate > filterFrom;
      if (this.state.type === "inRange" && this.state.dateTo) {
        const [ty, tm, td] = this.state.dateTo.split("/").map(Number);
        return cellDate >= filterFrom && cellDate <= fromJalali(ty, tm, td);
      }
      return false;
    }
    getModel() {
      return this.state.dateFrom ? { ...this.state } : null;
    }
    setModel(model) {
      this.state = model || { type: "equals", dateFrom: "", dateTo: "" };
    }
  };
}
var pivotCache = /* @__PURE__ */ new Map();
function hashString(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
function getPivotCacheKey(data, config, showRowTotals, showColTotals, dataVersion) {
  const fields = [...config.rowFields, ...config.colFields, config.valueField];
  const fingerprint = dataVersion !== void 0 ? String(dataVersion) : data.map((item) => fields.map((field) => String(item[field] ?? "")).join("")).join("");
  return JSON.stringify({
    dataLength: data.length,
    dataHash: hashString(fingerprint),
    config,
    showRowTotals,
    showColTotals
  });
}
var getHeatmapColor = (value, minVal, maxVal) => {
  if (minVal === maxVal || value === 0) return "rgba(99, 102, 241, 0.08)";
  const ratio = (value - minVal) / (maxVal - minVal);
  const r = Math.min(255, Math.floor(255 * ratio));
  const g = Math.min(255, Math.floor(255 * (1 - ratio)));
  return `rgba(${r}, ${g}, 100, 0.28)`;
};
function getSelectedCellValues(api) {
  const ranges = api.getCellRanges();
  if (!ranges || ranges.length === 0) return [];
  const allValues = [];
  for (const range of ranges) {
    const startRow = range.startRow?.rowIndex ?? 0;
    const endRow = range.endRow?.rowIndex ?? 0;
    const minRow = Math.min(startRow, endRow);
    const maxRow = Math.max(startRow, endRow);
    const rangeCols = range.columns || [];
    for (let r = minRow; r <= maxRow; r++) {
      const node = api.getDisplayedRowAtIndex(r);
      if (!node || !node.data) continue;
      for (const col of rangeCols) {
        const colId = col.getColId();
        const value = api.getCellValue({ rowNode: node, colKey: colId });
        allValues.push(value);
      }
    }
  }
  return allValues;
}
function getNumericValuesFromSelectedRanges(api) {
  const allValues = getSelectedCellValues(api);
  const numericValues = [];
  for (const value of allValues) {
    if (typeof value === "number" && !isNaN(value)) {
      numericValues.push(value);
    } else if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed !== "") {
        const parsed = Number(trimmed);
        if (!isNaN(parsed)) numericValues.push(parsed);
      }
    }
  }
  return numericValues;
}
function computeSelectionMetrics(api) {
  const allValues = getSelectedCellValues(api);
  const totalCells = allValues.length;
  const numericValues = getNumericValuesFromSelectedRanges(api);
  const numericCount = numericValues.length;
  if (numericCount === 0) {
    return { totalCells, numericCount: 0, sum: null, avg: null, min: null, max: null };
  }
  let sum = 0;
  let min = numericValues[0];
  let max = numericValues[0];
  for (const val of numericValues) {
    sum += val;
    if (val < min) min = val;
    if (val > max) max = val;
  }
  return {
    totalCells,
    numericCount,
    sum,
    avg: Math.round(sum / numericCount),
    min,
    max
  };
}
var autoFitRuntime = /* @__PURE__ */ new WeakMap();
function getAutoFitRuntimeState(api) {
  let state = autoFitRuntime.get(api);
  if (!state) {
    state = {
      running: false,
      lastRunAt: 0,
      lastSignature: "",
      lastViewportWidth: 0,
      pendingMeasureContent: false
    };
    autoFitRuntime.set(api, state);
  }
  return state;
}
function getGridViewportWidth(api, container) {
  const centerViewport = container?.querySelector?.(".ag-center-cols-viewport");
  if (centerViewport?.clientWidth) return centerViewport.clientWidth;
  const rootWrapper = container?.querySelector?.(".ag-root-wrapper");
  if (rootWrapper?.clientWidth) return rootWrapper.clientWidth;
  if (container?.clientWidth) return container.clientWidth;
  const gui = api?.getGui?.();
  const guiViewport = gui?.querySelector?.(".ag-center-cols-viewport");
  if (guiViewport?.clientWidth) return guiViewport.clientWidth;
  return gui?.clientWidth ?? 0;
}
function getDisplayedColumns(api) {
  return api?.getAllDisplayedColumns?.() ?? [];
}
function getDisplayedCenterColumns(api) {
  const centerColumns = api?.getDisplayedCenterColumns?.();
  if (Array.isArray(centerColumns)) return centerColumns;
  return getDisplayedColumns(api).filter((column) => !column?.getPinned?.());
}
function getDisplayedColumnIds(api) {
  return getDisplayedColumns(api).map((column) => column?.getColId?.()).filter(Boolean);
}
function getColumnsWidth(columns, fallback = 110) {
  return columns.reduce((total, column) => total + (column?.getActualWidth?.() ?? fallback), 0);
}
function getColumnId(column) {
  return String(column?.getColId?.() ?? column?.getColDef?.()?.colId ?? column?.getColDef?.()?.field ?? "");
}
function isUtilityColumn(column) {
  const colDef = column?.getColDef?.() ?? {};
  const colId = getColumnId(column).toLowerCase();
  const field = String(colDef.field ?? "").toLowerCase();
  const header = String(colDef.headerName ?? "").trim().toLowerCase();
  const cellClass = String(colDef.cellClass ?? "").toLowerCase();
  const headerClass = String(colDef.headerClass ?? "").toLowerCase();
  return Boolean(
    colDef.checkboxSelection || colDef.headerCheckboxSelection || colId.includes("selection") || colId.includes("action") || field.includes("action") || header === "actions" || header === "\u0639\u0645\u0644\u06CC\u0627\u062A" || cellClass.includes("selection-column") || headerClass.includes("selection-column") || cellClass.includes("action") || headerClass.includes("action")
  );
}
function hasExplicitFixedWidth(column) {
  const colDef = column?.getColDef?.() ?? {};
  const minWidth = Number(colDef.minWidth);
  const maxWidth = Number(colDef.maxWidth);
  return Boolean(
    colDef.suppressSizeToFit === true || colDef.resizable === false || Number.isFinite(minWidth) && minWidth > 0 && Number.isFinite(maxWidth) && maxWidth === minWidth
  );
}
function getColumnHeaderText(api, column) {
  try {
    const displayName = api?.getDisplayNameForColumn?.(column, "header");
    if (displayName != null && String(displayName).trim()) return String(displayName).trim();
  } catch {
  }
  const colDef = column?.getColDef?.() ?? {};
  return String(colDef.headerName ?? colDef.field ?? getColumnId(column)).trim();
}
function getHeaderFont(container) {
  if (typeof getComputedStyle !== "function") return "600 14px sans-serif";
  const sample = container?.querySelector?.(".ag-header-cell-text");
  if (!sample) return "600 14px sans-serif";
  const style = getComputedStyle(sample);
  if (style.font) return style.font;
  return [style.fontStyle, style.fontVariant, style.fontWeight, style.fontSize, style.fontFamily].filter(Boolean).join(" ");
}
function getHeaderChromeWidth(container) {
  if (typeof getComputedStyle !== "function") return 56;
  const cell = container?.querySelector?.(".ag-header-cell");
  const label = container?.querySelector?.(".ag-header-cell-label");
  if (!cell && !label) return 56;
  const numeric = (value) => {
    const parsed = Number.parseFloat(value ?? "0");
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const cellStyle = cell ? getComputedStyle(cell) : void 0;
  const labelStyle = label ? getComputedStyle(label) : void 0;
  const measuredPadding = numeric(cellStyle?.paddingInlineStart) + numeric(cellStyle?.paddingInlineEnd) + numeric(labelStyle?.paddingInlineStart) + numeric(labelStyle?.paddingInlineEnd) + numeric(labelStyle?.columnGap || labelStyle?.gap);
  return Math.max(48, Math.ceil(measuredPadding + 42));
}
function measureHeaderText(text, font) {
  if (!text) return 0;
  if (typeof document !== "undefined" && typeof CanvasRenderingContext2D !== "undefined") {
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (context) {
        context.font = font;
        return context.measureText(text).width;
      }
    } catch {
    }
  }
  return Array.from(text).reduce((total, character) => {
    const code = character.codePointAt(0) ?? 0;
    return total + (code > 255 ? 8.8 : 7.2);
  }, 0);
}
function enforceReadableHeaderWidths(api, columns, protectedIds, container) {
  const font = getHeaderFont(container);
  const chromeWidth = getHeaderChromeWidth(container);
  const updates = [];
  for (const column of columns) {
    if (!canMeasureContent(column, protectedIds)) continue;
    const colId = getColumnId(column);
    if (!colId) continue;
    const colDef = column?.getColDef?.() ?? {};
    const headerText = getColumnHeaderText(api, column);
    if (!headerText) continue;
    const currentWidth = Number(column?.getActualWidth?.() ?? 0);
    const minWidth = Number(colDef.minWidth);
    const maxWidth = Number(colDef.maxWidth);
    const measuredWidth = Math.ceil(measureHeaderText(headerText, font) + chromeWidth);
    const lowerBound = Number.isFinite(minWidth) && minWidth > 0 ? minWidth : 0;
    const upperBound = Number.isFinite(maxWidth) && maxWidth > 0 ? maxWidth : Number.POSITIVE_INFINITY;
    const targetWidth = Math.min(upperBound, Math.max(lowerBound, measuredWidth));
    if (targetWidth > currentWidth + 1) {
      updates.push({ key: colId, newWidth: targetWidth });
    }
  }
  if (updates.length === 0) return false;
  try {
    if (typeof api?.setColumnWidths === "function") {
      api.setColumnWidths(updates, true);
    } else {
      updates.forEach((update, index) => {
        api?.setColumnWidth?.(update.key, update.newWidth, index === updates.length - 1);
      });
    }
    return true;
  } catch {
    return false;
  }
}
function isNarrowIdentifierColumn(column) {
  const colDef = column?.getColDef?.() ?? {};
  const colId = getColumnId(column).toLowerCase();
  const field = String(colDef.field ?? "").toLowerCase();
  const maxWidth = Number(colDef.maxWidth);
  return Boolean(
    colId === "id" || colId.endsWith("_id") || colId.endsWith(".id") || field === "id" || field.endsWith("_id") || Number.isFinite(maxWidth) && maxWidth > 0 && maxWidth <= 180
  );
}
function canMeasureContent(column, protectedIds) {
  const colId = getColumnId(column);
  if (!colId || protectedIds.has(colId)) return false;
  return !isUtilityColumn(column) && !hasExplicitFixedWidth(column);
}
function canReceiveFillWidth(column, protectedIds) {
  const colId = getColumnId(column);
  if (!colId || protectedIds.has(colId)) return false;
  if (column?.getPinned?.()) return false;
  return !isUtilityColumn(column) && !hasExplicitFixedWidth(column) && !isNarrowIdentifierColumn(column);
}
function fillRemainingCenterWidth(api, centerColumns, viewportWidth, protectedIds, fallbackWidth) {
  const currentTotal = getColumnsWidth(centerColumns, fallbackWidth);
  let remaining = Math.floor(viewportWidth - currentTotal);
  if (remaining <= 8) return false;
  const widths = /* @__PURE__ */ new Map();
  let candidates = centerColumns.filter((column) => canReceiveFillWidth(column, protectedIds)).map((column) => {
    const colId = getColumnId(column);
    const colDef = column?.getColDef?.() ?? {};
    const currentWidth = Number(column?.getActualWidth?.() ?? fallbackWidth);
    const maxWidth = Number(colDef.maxWidth);
    widths.set(colId, currentWidth);
    return {
      column,
      colId,
      maxWidth: Number.isFinite(maxWidth) && maxWidth > 0 ? maxWidth : Number.POSITIVE_INFINITY
    };
  });
  while (remaining > 1 && candidates.length > 0) {
    const share = Math.max(1, Math.floor(remaining / candidates.length));
    let distributed = 0;
    const nextCandidates = [];
    for (const candidate of candidates) {
      const currentWidth = widths.get(candidate.colId) ?? fallbackWidth;
      const capacity = candidate.maxWidth - currentWidth;
      if (capacity <= 0) continue;
      const increase = Math.min(capacity, share, remaining - distributed);
      if (increase <= 0) continue;
      widths.set(candidate.colId, currentWidth + increase);
      distributed += increase;
      if (currentWidth + increase < candidate.maxWidth - 0.5) nextCandidates.push(candidate);
      if (distributed >= remaining) break;
    }
    if (distributed <= 0) break;
    remaining -= distributed;
    candidates = nextCandidates;
  }
  const updates = Array.from(widths.entries()).map(([key, newWidth]) => ({ key, newWidth: Math.round(newWidth) })).filter(({ key, newWidth }) => {
    const column = centerColumns.find((item) => getColumnId(item) === key);
    return newWidth > Number(column?.getActualWidth?.() ?? fallbackWidth);
  });
  if (updates.length === 0) return false;
  try {
    if (typeof api?.setColumnWidths === "function") {
      api.setColumnWidths(updates, true);
    } else {
      updates.forEach((update, index) => api?.setColumnWidth?.(update.key, update.newWidth, index === updates.length - 1));
    }
    return true;
  } catch {
    return false;
  }
}
function scheduleAutoFitGridColumns(api, options = {}) {
  if (!api) return () => void 0;
  const gridApi = api;
  const runtimeKey = api;
  const state = getAutoFitRuntimeState(runtimeKey);
  const now = Date.now();
  const {
    container,
    minColumnWidth = 110,
    reason = "layout",
    force = false,
    stretchToFill = true,
    minIntervalMs = 0,
    onComplete
  } = options;
  const measureContent = options.measureContent === true;
  const protectedColumnIds = new Set(Array.from(options.protectedColumnIds ?? [], String));
  if (!force) {
    if (state.running) return () => void 0;
    if (now - state.lastRunAt < minIntervalMs) return () => void 0;
  }
  if (state.frame !== void 0) {
    if (state.pendingMeasureContent && !measureContent && !force) {
      return () => void 0;
    }
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(state.frame);
    state.pendingComplete?.(false);
    state.pendingComplete = void 0;
  }
  let cancelled = false;
  let completed = false;
  state.pendingMeasureContent = measureContent;
  state.pendingComplete = onComplete;
  const run = () => {
    if (cancelled) return;
    if (state.running && !force) return;
    state.running = true;
    try {
      const displayedColumnIds = getDisplayedColumnIds(gridApi);
      if (displayedColumnIds.length === 0) return;
      const viewportWidth = getGridViewportWidth(gridApi, container);
      if (viewportWidth <= 0) return;
      const columnKey = displayedColumnIds.join(",");
      const protectedKey = Array.from(protectedColumnIds).sort().join(",");
      const signature = `${reason}|${Math.round(viewportWidth)}|${columnKey}|${protectedKey}|${measureContent ? "measure" : "fill"}`;
      if (!force && reason === "resize" && Math.abs(viewportWidth - state.lastViewportWidth) < 48) {
        return;
      }
      if (!force && signature === state.lastSignature && Date.now() - state.lastRunAt < 800) {
        return;
      }
      state.lastSignature = signature;
      state.lastViewportWidth = viewportWidth;
      state.lastRunAt = Date.now();
      completed = true;
      if (measureContent) {
        const displayedColumns = getDisplayedColumns(gridApi);
        const contentColumnIds = displayedColumns.filter((column) => canMeasureContent(column, protectedColumnIds)).map(getColumnId).filter(Boolean);
        if (contentColumnIds.length > 0) {
          try {
            gridApi.autoSizeColumns?.(contentColumnIds, false);
          } catch {
          }
        }
        enforceReadableHeaderWidths(
          gridApi,
          displayedColumns,
          protectedColumnIds,
          container
        );
      }
      if (stretchToFill) {
        const centerColumns = getDisplayedCenterColumns(gridApi);
        fillRemainingCenterWidth(
          gridApi,
          centerColumns,
          viewportWidth,
          protectedColumnIds,
          minColumnWidth
        );
      }
    } catch {
    } finally {
      state.running = false;
      state.frame = void 0;
      state.pendingMeasureContent = false;
      if (state.pendingComplete === onComplete) state.pendingComplete = void 0;
      onComplete?.(completed);
    }
  };
  if (typeof requestAnimationFrame === "function") {
    state.frame = requestAnimationFrame(run);
  } else {
    run();
  }
  return () => {
    cancelled = true;
    if (state.frame !== void 0 && typeof cancelAnimationFrame === "function") cancelAnimationFrame(state.frame);
    state.frame = void 0;
    state.pendingMeasureContent = false;
    if (state.pendingComplete === onComplete) state.pendingComplete = void 0;
  };
}

// pivotAnalytics.ts
var PIVOT_ANALYTICS_VERSION = "22.0.0";
var PIVOT_KEY_SEPARATOR = "";
var PIVOT_CELL_SEPARATOR = "";
var PIVOT_EMPTY_VALUE = "\u2205";
function toDisplayToken(value) {
  const text = String(value ?? "").trim();
  return text.length ? text : PIVOT_EMPTY_VALUE;
}
function getPivotCompositeKey(row, fields) {
  return fields.map((field) => toDisplayToken(row?.[field])).join(PIVOT_KEY_SEPARATOR);
}
function getPivotCellKey(rowKey, colKey) {
  return `${rowKey}${PIVOT_CELL_SEPARATOR}${colKey}`;
}
function createAccumulator(aggFn) {
  return {
    count: 0,
    numericCount: 0,
    sum: 0,
    min: null,
    max: null,
    sumSquares: 0,
    values: aggFn === "median" ? [] : void 0,
    distinctValues: aggFn === "distinct" ? /* @__PURE__ */ new Set() : void 0
  };
}
function addToAccumulator(acc, rawValue, aggFn) {
  acc.count += 1;
  if (aggFn === "distinct") acc.distinctValues?.add(toDisplayToken(rawValue));
  const numericValue = typeof rawValue === "number" ? rawValue : Number(rawValue);
  if (!Number.isFinite(numericValue)) return;
  acc.numericCount += 1;
  acc.sum += numericValue;
  acc.sumSquares += numericValue * numericValue;
  acc.min = acc.min === null ? numericValue : Math.min(acc.min, numericValue);
  acc.max = acc.max === null ? numericValue : Math.max(acc.max, numericValue);
  if (aggFn === "median") acc.values?.push(numericValue);
}
function mergeAccumulator(target, source, aggFn) {
  target.count += source.count;
  target.numericCount += source.numericCount;
  target.sum += source.sum;
  target.sumSquares += source.sumSquares;
  if (source.min !== null) target.min = target.min === null ? source.min : Math.min(target.min, source.min);
  if (source.max !== null) target.max = target.max === null ? source.max : Math.max(target.max, source.max);
  if (aggFn === "median" && source.values?.length) {
    if (!target.values) target.values = [];
    target.values.push(...source.values);
  }
  if (aggFn === "distinct" && source.distinctValues?.size) {
    if (!target.distinctValues) target.distinctValues = /* @__PURE__ */ new Set();
    for (const value of source.distinctValues) target.distinctValues.add(value);
  }
}
function roundMetric(value, decimalPlaces = 2) {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimalPlaces;
  return Math.round(value * factor) / factor;
}
function finalizePivotAccumulator(acc, aggFn, decimalPlaces = 2) {
  switch (aggFn) {
    case "count":
      return acc.count;
    case "avg":
      return acc.numericCount === 0 ? 0 : roundMetric(acc.sum / acc.numericCount, decimalPlaces);
    case "min":
      return acc.min ?? 0;
    case "max":
      return acc.max ?? 0;
    case "variance": {
      if (acc.numericCount < 2) return 0;
      const mean = acc.sum / acc.numericCount;
      return roundMetric(acc.sumSquares / acc.numericCount - mean * mean, decimalPlaces);
    }
    case "stdDev": {
      if (acc.numericCount < 2) return 0;
      const mean = acc.sum / acc.numericCount;
      const variance = acc.sumSquares / acc.numericCount - mean * mean;
      return roundMetric(Math.sqrt(Math.max(0, variance)), decimalPlaces);
    }
    case "median": {
      const values = [...acc.values ?? []].sort((a, b) => a - b);
      if (!values.length) return 0;
      const mid = Math.floor(values.length / 2);
      return values.length % 2 === 0 ? roundMetric((values[mid - 1] + values[mid]) / 2, decimalPlaces) : values[mid];
    }
    case "distinct":
      return acc.distinctValues?.size ?? 0;
    case "sum":
    default:
      return roundMetric(acc.sum, decimalPlaces);
  }
}
function estimatePivotMemoryMb(rowGroups, columnGroups, sourceRows, aggFn, keepDrillDownIndex) {
  const cellCount = rowGroups * columnGroups;
  const accumulatorMb = cellCount * 96 / 1024 / 1024;
  const drilldownMb = keepDrillDownIndex ? sourceRows * 8 / 1024 / 1024 : 0;
  const medianMb = aggFn === "median" ? sourceRows * 8 / 1024 / 1024 : 0;
  const distinctMb = aggFn === "distinct" ? sourceRows * 24 / 1024 / 1024 : 0;
  return roundMetric(accumulatorMb + drilldownMb + medianMb + distinctMb, 2);
}
function computeOptimizedPivotResult(data, config, showRowTotals, showColTotals, options = {}) {
  if (!config.rowFields.length || !config.colFields.length || !config.valueField) return null;
  const keepDrillDownIndex = options.keepDrillDownIndex !== false;
  const decimalPlaces = options.decimalPlaces ?? 2;
  const rowOrder = [];
  const colOrder = [];
  const rowIndexMap = /* @__PURE__ */ new Map();
  const colIndexMap = /* @__PURE__ */ new Map();
  const rowLabels = /* @__PURE__ */ new Map();
  const colLabels = /* @__PURE__ */ new Map();
  const rowKeyParts = {};
  const colKeyParts = {};
  const pendingRows = [];
  for (let sourceIndex = 0; sourceIndex < data.length; sourceIndex += 1) {
    const item = data[sourceIndex];
    const rowKey = getPivotCompositeKey(item, config.rowFields);
    const colKey = getPivotCompositeKey(item, config.colFields);
    if (!rowIndexMap.has(rowKey)) {
      rowIndexMap.set(rowKey, rowOrder.length);
      rowOrder.push(rowKey);
      const parts = rowKey.split(PIVOT_KEY_SEPARATOR);
      rowKeyParts[rowKey] = parts;
      rowLabels.set(rowKey, parts.join(" \u2192 "));
    }
    if (!colIndexMap.has(colKey)) {
      colIndexMap.set(colKey, colOrder.length);
      colOrder.push(colKey);
      const parts = colKey.split(PIVOT_KEY_SEPARATOR);
      colKeyParts[colKey] = parts;
      colLabels.set(colKey, parts.join(" \u2192 "));
    }
    pendingRows.push({ rowKey, colKey, rawValue: item?.[config.valueField], sourceIndex });
  }
  const cellAccumulators = Array.from(
    { length: rowOrder.length },
    () => Array.from({ length: colOrder.length }, () => createAccumulator(config.aggFn))
  );
  const drillDownIndex = keepDrillDownIndex ? {} : void 0;
  for (const item of pendingRows) {
    const ri = rowIndexMap.get(item.rowKey);
    const ci = colIndexMap.get(item.colKey);
    if (ri === void 0 || ci === void 0) continue;
    addToAccumulator(cellAccumulators[ri][ci], item.rawValue, config.aggFn);
    if (drillDownIndex) {
      const key = getPivotCellKey(item.rowKey, item.colKey);
      if (!drillDownIndex[key]) drillDownIndex[key] = [];
      drillDownIndex[key].push(item.sourceIndex);
    }
  }
  let nonEmptyCells = 0;
  let numericValues = 0;
  const rows = rowOrder.map((rowKey, ri) => {
    const cells = colOrder.map((_, ci) => {
      const acc = cellAccumulators[ri][ci];
      if (acc.count > 0) nonEmptyCells += 1;
      numericValues += acc.numericCount;
      return finalizePivotAccumulator(acc, config.aggFn, decimalPlaces);
    });
    const totalAccumulator = createAccumulator(config.aggFn);
    for (let ci = 0; ci < colOrder.length; ci += 1) mergeAccumulator(totalAccumulator, cellAccumulators[ri][ci], config.aggFn);
    return {
      row: rowLabels.get(rowKey) || rowKey,
      cells,
      total: showRowTotals ? finalizePivotAccumulator(totalAccumulator, config.aggFn, decimalPlaces) : 0,
      rawKey: rowKey,
      rawParts: rowKeyParts[rowKey]
    };
  });
  const colTotals = showColTotals ? colOrder.map((_, ci) => {
    const totalAccumulator = createAccumulator(config.aggFn);
    for (let ri = 0; ri < rowOrder.length; ri += 1) mergeAccumulator(totalAccumulator, cellAccumulators[ri][ci], config.aggFn);
    return finalizePivotAccumulator(totalAccumulator, config.aggFn, decimalPlaces);
  }) : [];
  const grandAccumulator = createAccumulator(config.aggFn);
  for (let ri = 0; ri < rowOrder.length; ri += 1) {
    for (let ci = 0; ci < colOrder.length; ci += 1) mergeAccumulator(grandAccumulator, cellAccumulators[ri][ci], config.aggFn);
  }
  const metrics = {
    sourceRows: data.length,
    rowGroups: rowOrder.length,
    columnGroups: colOrder.length,
    cells: rowOrder.length * colOrder.length,
    nonEmptyCells,
    numericValues,
    estimatedMemoryMb: estimatePivotMemoryMb(rowOrder.length, colOrder.length, data.length, config.aggFn, keepDrillDownIndex),
    aggregation: config.aggFn
  };
  return {
    colValues: colOrder.map((key) => colLabels.get(key) || key),
    rawColValues: colOrder,
    rows,
    colTotals,
    grandTotal: showRowTotals || showColTotals ? finalizePivotAccumulator(grandAccumulator, config.aggFn, decimalPlaces) : 0,
    aggFn: config.aggFn,
    cellAccumulators,
    drillDownIndex,
    rowKeyParts,
    colKeyParts,
    metrics
  };
}
function searchMatches(label, terms) {
  const normalized = label.toLowerCase();
  return terms.length === 0 || terms.some((term) => normalized.includes(term));
}
function applyOptimizedPivotSearch(result, rowSearch, colSearch, showRowTotals, showColTotals, decimalPlaces = 2) {
  const rowTerms = rowSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const colTerms = colSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const selectedRowIndices = result.rows.map((row, index) => ({ row, index })).filter(({ row }) => searchMatches(row.row, rowTerms)).map(({ index }) => index);
  const selectedColIndices = result.colValues.map((value, index) => ({ value, index })).filter(({ value }) => searchMatches(value, colTerms)).map(({ index }) => index);
  const colValues = selectedColIndices.map((index) => result.colValues[index]);
  const rawColValues = selectedColIndices.map((index) => result.rawColValues[index]);
  if (!result.cellAccumulators || !result.aggFn) {
    const rows2 = selectedRowIndices.map((rowIndex) => {
      const sourceRow = result.rows[rowIndex];
      const cells = selectedColIndices.map((colIndex) => sourceRow.cells[colIndex]);
      const total = showRowTotals ? cells.reduce((acc, value) => acc + value, 0) : 0;
      return { ...sourceRow, cells, total };
    });
    const colTotals2 = showColTotals ? colValues.map((_, ci) => rows2.reduce((acc, row) => acc + row.cells[ci], 0)) : [];
    const grandTotal = showRowTotals || showColTotals ? colTotals2.reduce((acc, value) => acc + value, 0) : 0;
    return { ...result, colValues, rawColValues, rows: rows2, colTotals: colTotals2, grandTotal };
  }
  const cellAccumulators = selectedRowIndices.map((rowIndex) => selectedColIndices.map((colIndex) => result.cellAccumulators[rowIndex][colIndex]));
  const rows = selectedRowIndices.map((rowIndex, outRowIndex) => {
    const sourceRow = result.rows[rowIndex];
    const totalAccumulator = createAccumulator(result.aggFn);
    for (const cellAcc of cellAccumulators[outRowIndex]) mergeAccumulator(totalAccumulator, cellAcc, result.aggFn);
    return {
      ...sourceRow,
      cells: cellAccumulators[outRowIndex].map((acc) => finalizePivotAccumulator(acc, result.aggFn, decimalPlaces)),
      total: showRowTotals ? finalizePivotAccumulator(totalAccumulator, result.aggFn, decimalPlaces) : 0
    };
  });
  const colTotals = showColTotals ? selectedColIndices.map((_, outColIndex) => {
    const totalAccumulator = createAccumulator(result.aggFn);
    for (const row of cellAccumulators) mergeAccumulator(totalAccumulator, row[outColIndex], result.aggFn);
    return finalizePivotAccumulator(totalAccumulator, result.aggFn, decimalPlaces);
  }) : [];
  const grandAccumulator = createAccumulator(result.aggFn);
  for (const row of cellAccumulators) for (const cellAcc of row) mergeAccumulator(grandAccumulator, cellAcc, result.aggFn);
  const metrics = {
    ...result.metrics ?? {
      sourceRows: 0,
      rowGroups: result.rows.length,
      columnGroups: result.colValues.length,
      cells: result.rows.length * result.colValues.length,
      nonEmptyCells: 0,
      numericValues: 0,
      estimatedMemoryMb: 0,
      aggregation: result.aggFn
    },
    rowGroups: rows.length,
    columnGroups: colValues.length,
    cells: rows.length * colValues.length
  };
  return {
    ...result,
    colValues,
    rawColValues,
    rows,
    colTotals,
    grandTotal: showRowTotals || showColTotals ? finalizePivotAccumulator(grandAccumulator, result.aggFn, decimalPlaces) : 0,
    cellAccumulators,
    metrics
  };
}
function findPivotDrillDownRows(data, result, rowKey, colKey) {
  if (!result) return [];
  const indexedRows = result.drillDownIndex?.[getPivotCellKey(rowKey, colKey)];
  if (indexedRows) return indexedRows.map((index) => data[index]).filter(Boolean);
  const rowParts = rowKey.split(PIVOT_KEY_SEPARATOR);
  const colParts = colKey.split(PIVOT_KEY_SEPARATOR);
  return data.filter((item) => {
    const sourceRowKey = getPivotCompositeKey(item, result.rowFields ?? []);
    const sourceColKey = getPivotCompositeKey(item, result.colFields ?? []);
    return sourceRowKey.split(PIVOT_KEY_SEPARATOR).every((part, index) => part === rowParts[index]) && sourceColKey.split(PIVOT_KEY_SEPARATOR).every((part, index) => part === colParts[index]);
  });
}
function createPivotMatrixRows(result, rowHeader, showRowTotals, showColTotals, rowTotalLabel, colTotalLabel) {
  const headers = [rowHeader, ...result.colValues, ...showRowTotals ? [rowTotalLabel] : []];
  const rows = result.rows.map((row) => [row.row, ...row.cells.map((cell) => cell === 0 ? "" : cell), ...showRowTotals ? [row.total === 0 ? "" : row.total] : []]);
  if (showColTotals && result.colTotals.length) {
    rows.push([colTotalLabel, ...result.colTotals.map((cell) => cell === 0 ? "" : cell), ...showRowTotals ? [result.grandTotal === 0 ? "" : result.grandTotal] : []]);
  }
  return { headers, rows };
}
function formatPivotCellValue(value, isFa) {
  if (!value) return "\u2013";
  const formatted = Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(void 0, { maximumFractionDigits: 2 });
  return isFa ? formatted.replace(/\d/g, (d) => "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"[Number(d)]) : formatted;
}
function downloadTextFile(filename, content, mimeType) {
  if (typeof document === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}
function exportFileBase(title) {
  const safeTitle = String(title || "pivot").replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, "-").replace(/^-+|-+$/g, "") || "pivot";
  return `${safeTitle}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}`;
}
function exportPivotResultAsCsv(result, rowHeader, showRowTotals, showColTotals, isFa, title) {
  const { headers, rows } = createPivotMatrixRows(result, rowHeader, showRowTotals, showColTotals, isFa ? "\u062C\u0645\u0639 \u0631\u062F\u06CC\u0641" : "Row Total", isFa ? "\u062C\u0645\u0639 \u0633\u062A\u0648\u0646" : "Col Total");
  const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
  downloadTextFile(`${exportFileBase(title)}.csv`, "\uFEFF" + csv, "text/csv;charset=utf-8");
}
function exportPivotResultAsJson(result, rowHeader, showRowTotals, showColTotals, isFa, title) {
  const { headers, rows } = createPivotMatrixRows(result, rowHeader, showRowTotals, showColTotals, isFa ? "\u062C\u0645\u0639 \u0631\u062F\u06CC\u0641" : "Row Total", isFa ? "\u062C\u0645\u0639 \u0633\u062A\u0648\u0646" : "Col Total");
  const payload = {
    version: PIVOT_ANALYTICS_VERSION,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    metrics: result.metrics,
    columns: headers,
    rows
  };
  downloadTextFile(`${exportFileBase(title)}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
}
function exportPivotResultAsExcelXml(result, rowHeader, showRowTotals, showColTotals, isFa, title) {
  const { headers, rows } = createPivotMatrixRows(result, rowHeader, showRowTotals, showColTotals, isFa ? "\u062C\u0645\u0639 \u0631\u062F\u06CC\u0641" : "Row Total", isFa ? "\u062C\u0645\u0639 \u0633\u062A\u0648\u0646" : "Col Total");
  const escapeXml = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const xmlRows = [headers, ...rows].map((row) => `<Row>${row.map((cell) => `<Cell><Data ss:Type="${typeof cell === "number" ? "Number" : "String"}">${escapeXml(cell)}</Data></Cell>`).join("")}</Row>`).join("\n");
  const worksheetName = escapeXml(title || "Pivot").slice(0, 31);
  const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${worksheetName}"><Table>${xmlRows}</Table></Worksheet></Workbook>`;
  downloadTextFile(`${exportFileBase(title)}.xls`, xml, "application/vnd.ms-excel;charset=utf-8");
}
function validatePivotAnalyticsReadiness(metrics, aggFn, sourceRowCount) {
  const warnings = [];
  if (!metrics) return warnings;
  if (metrics.cells > 5e4) {
    warnings.push({ code: "pivot-large-cell-matrix", severity: "warning", message: `Pivot matrix contains ${metrics.cells.toLocaleString()} cells. Reduce row/column fields or move pivoting server-side.`, meta: { cells: metrics.cells } });
  }
  if (sourceRowCount > 5e4) {
    warnings.push({ code: "pivot-large-row-count", severity: "warning", message: `Pivot is running on ${sourceRowCount.toLocaleString()} client-side rows. Use server-side pivot for production-scale analytics.`, meta: { sourceRowCount } });
  }
  if (aggFn === "median" && sourceRowCount > 1e4) {
    warnings.push({ code: "pivot-median-memory", severity: "warning", message: "Median requires retaining numeric values per cell; prefer server-side median for large datasets.", meta: { sourceRowCount } });
  }
  if (aggFn === "distinct" && sourceRowCount > 1e4) {
    warnings.push({ code: "pivot-distinct-memory", severity: "info", message: "Distinct count keeps a Set per cell; monitor memory for high-cardinality data.", meta: { sourceRowCount } });
  }
  return warnings;
}

// pivotServerSide.ts
var PIVOT_SERVER_SIDE_VERSION = "24.0.0";
var DEFAULT_SERVER_SIDE_THRESHOLD_ROWS = 1e5;
var DEFAULT_SERVER_SIDE_THRESHOLD_CELLS = 25e4;
var KEY_SEPARATOR = "";
function estimatePivotServerSideCells(data, config, sampleSize = 2500) {
  if (!config.rowFields.length || !config.colFields.length) return 0;
  const rowKeys = /* @__PURE__ */ new Set();
  const colKeys = /* @__PURE__ */ new Set();
  const limit = Math.min(data.length, sampleSize);
  for (let index = 0; index < limit; index += 1) {
    const item = data[index];
    rowKeys.add(config.rowFields.map((field) => String(item?.[field] ?? "")).join(KEY_SEPARATOR));
    colKeys.add(config.colFields.map((field) => String(item?.[field] ?? "")).join(KEY_SEPARATOR));
  }
  if (limit === 0) return 0;
  const scale = data.length / limit;
  const projectedRows = Math.max(rowKeys.size, Math.round(rowKeys.size * Math.min(scale, 4)));
  const projectedCols = Math.max(colKeys.size, Math.round(colKeys.size * Math.min(scale, 4)));
  return projectedRows * projectedCols;
}
function createPivotServerSideQuery(config, options) {
  return {
    config: {
      rowFields: [...config.rowFields],
      colFields: [...config.colFields],
      valueField: config.valueField,
      aggFn: config.aggFn
    },
    showRowTotals: options.showRowTotals,
    showColTotals: options.showColTotals,
    rowSearch: options.rowSearch,
    colSearch: options.colSearch,
    page: options.page,
    pageSize: options.pageSize,
    rowCountHint: options.rowCountHint,
    estimatedCellCount: options.estimatedCellCount,
    dataVersion: options.dataVersion,
    locale: options.locale,
    meta: options.meta
  };
}
function shouldUseServerSidePivot(input) {
  const mode = input.mode ?? "off";
  if (mode === "off") return false;
  if (!input.hasAdapter) return false;
  if (mode === "required" || mode === "prefer") return true;
  const thresholdRows = input.thresholdRows ?? DEFAULT_SERVER_SIDE_THRESHOLD_ROWS;
  const thresholdCells = input.thresholdCells ?? DEFAULT_SERVER_SIDE_THRESHOLD_CELLS;
  return (input.sourceRows ?? 0) >= thresholdRows || (input.estimatedCells ?? 0) >= thresholdCells;
}
function normalizePivotServerSideResponse(response) {
  const maybeResponse = response;
  if (maybeResponse.result) {
    return {
      ...maybeResponse,
      result: normalizePivotResult(maybeResponse.result),
      warnings: maybeResponse.warnings ?? []
    };
  }
  return { result: normalizePivotResult(response), source: "api", warnings: [] };
}
function normalizePivotResult(result) {
  return {
    ...result,
    colValues: result.colValues ?? [],
    rawColValues: result.rawColValues ?? result.colValues ?? [],
    rows: (result.rows ?? []).map((row) => ({
      ...row,
      cells: row.cells ?? [],
      total: row.total ?? 0,
      rawKey: row.rawKey ?? row.row
    })),
    colTotals: result.colTotals ?? [],
    grandTotal: result.grandTotal ?? 0
  };
}
function validatePivotServerSideResult(result) {
  const warnings = [];
  if (!result) {
    warnings.push({ code: "pivot-server-side-result-invalid", severity: "error", message: "Server-side Pivot did not return a result." });
    return warnings;
  }
  if (!Array.isArray(result.rows) || !Array.isArray(result.colValues)) {
    warnings.push({ code: "pivot-server-side-result-invalid", severity: "error", message: "Server-side Pivot response must include rows and colValues arrays." });
  }
  if (Array.isArray(result.rows) && Array.isArray(result.colValues)) {
    const invalidRow = result.rows.find((row) => !Array.isArray(row.cells) || row.cells.length !== result.colValues.length);
    if (invalidRow) {
      warnings.push({ code: "pivot-server-side-result-invalid", severity: "error", message: "At least one server-side Pivot row has a cell count that does not match colValues.", meta: { row: invalidRow.row } });
    }
  }
  return warnings;
}
function validatePivotServerSideReadiness(input) {
  const warnings = [];
  const mode = input.mode ?? "off";
  const estimatedCells = input.estimatedCells ?? 0;
  const sourceRows = input.sourceRows ?? 0;
  const thresholdRows = input.thresholdRows ?? DEFAULT_SERVER_SIDE_THRESHOLD_ROWS;
  const thresholdCells = input.thresholdCells ?? DEFAULT_SERVER_SIDE_THRESHOLD_CELLS;
  if (mode === "off") {
    if (sourceRows >= thresholdRows || estimatedCells >= thresholdCells) {
      warnings.push({ code: "pivot-server-side-recommended", severity: "warning", message: "Server-side Pivot is recommended for this workload to avoid high browser CPU/memory usage.", meta: { sourceRows, estimatedCells } });
    }
    return warnings;
  }
  if (!input.hasAdapter) {
    warnings.push({ code: "pivot-server-side-adapter-missing", severity: mode === "required" ? "error" : "warning", message: "Pivot server-side mode is enabled but no pivotServerSideAdapter was provided." });
  }
  if (mode === "required") {
    warnings.push({ code: "pivot-server-side-required", severity: "info", message: "Pivot will be calculated by the backend only; client fallback is disabled." });
  }
  if (!input.rowFields?.length || !input.colFields?.length || !input.valueField) {
    warnings.push({ code: "pivot-server-side-disabled", severity: "info", message: "Server-side Pivot is waiting for row, column and value fields." });
  }
  return warnings;
}
function createFetchPivotServerSideAdapter(options) {
  return async (query, signal) => {
    const headers = typeof options.headers === "function" ? await options.headers() : options.headers ?? {};
    const response = await fetch(options.endpoint, {
      method: "POST",
      credentials: options.credentials,
      signal,
      headers: {
        "content-type": "application/json",
        ...headers
      },
      body: JSON.stringify(options.mapQuery ? options.mapQuery(query) : query)
    });
    if (!response.ok) {
      throw new Error(`Server-side Pivot request failed with HTTP ${response.status}`);
    }
    const json = await response.json();
    return normalizePivotServerSideResponse(options.mapResponse ? options.mapResponse(json) : json);
  };
}
function formatPivotServerSideWarnings(warnings, isFa = false) {
  return warnings.map((warning) => {
    if (!isFa) return `${warning.severity.toUpperCase()}: ${warning.message}`;
    const severity = warning.severity === "error" ? "\u062E\u0637\u0627" : warning.severity === "warning" ? "\u0647\u0634\u062F\u0627\u0631" : "\u0627\u0637\u0644\u0627\u0639";
    return `${severity}: ${warning.message}`;
  });
}

// pivotAsync.ts
var PIVOT_ASYNC_VERSION = "23.0.0";
var DEFAULT_ASYNC_THRESHOLD_ROWS = 5e3;
var DEFAULT_ASYNC_THRESHOLD_CELLS = 25e3;
var DEFAULT_WORKER_TIMEOUT_MS = 15e3;
function nowMs() {
  return typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
}
function estimatePotentialPivotCells(data, config, sampleSize = 2500) {
  if (!config.rowFields.length || !config.colFields.length) return 0;
  const rowKeys = /* @__PURE__ */ new Set();
  const colKeys = /* @__PURE__ */ new Set();
  const limit = Math.min(data.length, sampleSize);
  for (let index = 0; index < limit; index += 1) {
    const item = data[index];
    rowKeys.add(config.rowFields.map((field) => String(item?.[field] ?? "")).join(""));
    colKeys.add(config.colFields.map((field) => String(item?.[field] ?? "")).join(""));
  }
  if (limit === 0) return 0;
  const scale = data.length / limit;
  const projectedRows = Math.max(rowKeys.size, Math.round(rowKeys.size * Math.min(scale, 4)));
  const projectedCols = Math.max(colKeys.size, Math.round(colKeys.size * Math.min(scale, 4)));
  return projectedRows * projectedCols;
}
function isPivotWorkerSupported() {
  return typeof Worker !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function";
}
function createPivotAbortController() {
  return typeof AbortController !== "undefined" ? new AbortController() : null;
}
function shouldUseAsyncPivot(data, config, options = {}) {
  const thresholdRows = options.asyncThresholdRows ?? DEFAULT_ASYNC_THRESHOLD_ROWS;
  const thresholdCells = options.asyncThresholdCells ?? DEFAULT_ASYNC_THRESHOLD_CELLS;
  return data.length >= thresholdRows || estimatePotentialPivotCells(data, config) >= thresholdCells;
}
function resolvePivotComputeStrategy(data, config, options = {}) {
  const mode = options.mode ?? "auto";
  if (mode === "sync") return "sync";
  if (mode === "cooperative") return "cooperative";
  if (mode === "worker") return isPivotWorkerSupported() || options.workerFactory ? "worker" : "worker-unavailable-fallback";
  if (!shouldUseAsyncPivot(data, config, options)) return "sync";
  if ((options.workerFactory || isPivotWorkerSupported()) && data.length >= (options.asyncThresholdRows ?? DEFAULT_ASYNC_THRESHOLD_ROWS) * 2) return "worker";
  return "cooperative";
}
function waitForBrowserYield(ms, signal) {
  if (signal?.aborted) return Promise.reject(new DOMException("Pivot computation cancelled", "AbortError"));
  return new Promise((resolve, reject) => {
    const timeout = globalThis.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, Math.max(0, ms));
    const onAbort = () => {
      globalThis.clearTimeout(timeout);
      signal?.removeEventListener("abort", onAbort);
      reject(new DOMException("Pivot computation cancelled", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort);
  });
}
function normalizeWorkerResult(result) {
  if (!result?.cellAccumulators) return result;
  const normalized = result.cellAccumulators.map((row) => row.map((acc) => {
    const next = { ...acc };
    if (Array.isArray(acc.distinctValues)) next.distinctValues = new Set(acc.distinctValues);
    return next;
  }));
  return { ...result, cellAccumulators: normalized };
}
function buildInlineWorkerSource() {
  return `
const SEP='\\u001f'; const CELL='\\u001d'; const EMPTY='\u2205';
const tok=(v)=>{const t=String(v??'').trim(); return t.length?t:EMPTY;};
const key=(row,fields)=>fields.map((f)=>tok(row?.[f])).join(SEP);
const cellKey=(r,c)=>r+CELL+c;
const acc=(agg)=>({count:0,numericCount:0,sum:0,min:null,max:null,sumSquares:0,values:agg==='median'?[]:undefined,distinctValues:agg==='distinct'?[]:undefined});
const add=(a,v,agg)=>{a.count+=1;if(agg==='distinct'&&!a.distinctValues.includes(tok(v)))a.distinctValues.push(tok(v));const n=typeof v==='number'?v:Number(v);if(!Number.isFinite(n))return;a.numericCount+=1;a.sum+=n;a.sumSquares+=n*n;a.min=a.min===null?n:Math.min(a.min,n);a.max=a.max===null?n:Math.max(a.max,n);if(agg==='median')a.values.push(n);};
const merge=(t,s,agg)=>{t.count+=s.count;t.numericCount+=s.numericCount;t.sum+=s.sum;t.sumSquares+=s.sumSquares;if(s.min!==null)t.min=t.min===null?s.min:Math.min(t.min,s.min);if(s.max!==null)t.max=t.max===null?s.max:Math.max(t.max,s.max);if(agg==='median'&&s.values?.length)t.values.push(...s.values);if(agg==='distinct'&&s.distinctValues?.length){for(const v of s.distinctValues)if(!t.distinctValues.includes(v))t.distinctValues.push(v);}};
const round=(v,d=2)=>{if(!Number.isFinite(v))return 0;const f=10**d;return Math.round(v*f)/f;};
const fin=(a,agg,d=2)=>{switch(agg){case'count':return a.count;case'avg':return a.numericCount?round(a.sum/a.numericCount,d):0;case'min':return a.min??0;case'max':return a.max??0;case'variance':{if(a.numericCount<2)return 0;const m=a.sum/a.numericCount;return round(a.sumSquares/a.numericCount-m*m,d);}case'stdDev':{if(a.numericCount<2)return 0;const m=a.sum/a.numericCount;return round(Math.sqrt(Math.max(0,a.sumSquares/a.numericCount-m*m)),d);}case'median':{const v=[...(a.values??[])].sort((x,y)=>x-y);if(!v.length)return 0;const m=Math.floor(v.length/2);return v.length%2? v[m] : round((v[m-1]+v[m])/2,d);}case'distinct':return a.distinctValues?.length??0;default:return round(a.sum,d);}};
const mem=(rg,cg,src,agg,drill)=>round((rg*cg*96+(drill?src*8:0)+(agg==='median'?src*8:0)+(agg==='distinct'?src*24:0))/1024/1024,2);
function compute(data,config,rowTotals,colTotals,options){if(!config.rowFields.length||!config.colFields.length||!config.valueField)return null;const drill=options.keepDrillDownIndex!==false;const dp=options.decimalPlaces??2;const rows=[];const cols=[];const rim=new Map();const cim=new Map();const rkp={};const ckp={};const pending=[];for(let i=0;i<data.length;i++){const item=data[i];const rk=key(item,config.rowFields);const ck=key(item,config.colFields);if(!rim.has(rk)){rim.set(rk,rows.length);rows.push(rk);rkp[rk]=rk.split(SEP);}if(!cim.has(ck)){cim.set(ck,cols.length);cols.push(ck);ckp[ck]=ck.split(SEP);}pending.push({rk,ck,v:item?.[config.valueField],i});}const matrix=Array.from({length:rows.length},()=>Array.from({length:cols.length},()=>acc(config.aggFn)));const drillIndex=drill?{}:undefined;for(const p of pending){const ri=rim.get(p.rk);const ci=cim.get(p.ck);add(matrix[ri][ci],p.v,config.aggFn);if(drillIndex){const k=cellKey(p.rk,p.ck);(drillIndex[k]??=[]).push(p.i);}}let non=0,num=0;const outRows=rows.map((rk,ri)=>{const cells=cols.map((_,ci)=>{const a=matrix[ri][ci];if(a.count>0)non++;num+=a.numericCount;return fin(a,config.aggFn,dp);});const total=acc(config.aggFn);for(let ci=0;ci<cols.length;ci++)merge(total,matrix[ri][ci],config.aggFn);return{row:rkp[rk].join(' \u2192 '),cells,total:rowTotals?fin(total,config.aggFn,dp):0,rawKey:rk,rawParts:rkp[rk]};});const colTs=colTotals?cols.map((_,ci)=>{const total=acc(config.aggFn);for(let ri=0;ri<rows.length;ri++)merge(total,matrix[ri][ci],config.aggFn);return fin(total,config.aggFn,dp);}):[];const grand=acc(config.aggFn);for(let ri=0;ri<rows.length;ri++)for(let ci=0;ci<cols.length;ci++)merge(grand,matrix[ri][ci],config.aggFn);return{colValues:cols.map((c)=>ckp[c].join(' \u2192 ')),rawColValues:cols,rows:outRows,colTotals:colTs,grandTotal:(rowTotals||colTotals)?fin(grand,config.aggFn,dp):0,aggFn:config.aggFn,cellAccumulators:matrix,drillDownIndex:drillIndex,rowKeyParts:rkp,colKeyParts:ckp,rowFields:config.rowFields,colFields:config.colFields,metrics:{sourceRows:data.length,rowGroups:rows.length,columnGroups:cols.length,cells:rows.length*cols.length,nonEmptyCells:non,numericValues:num,estimatedMemoryMb:mem(rows.length,cols.length,data.length,config.aggFn,drill),aggregation:config.aggFn}};}
self.onmessage=(event)=>{const {id,data,config,showRowTotals,showColTotals,options}=event.data;try{self.postMessage({id,result:compute(data,config,showRowTotals,showColTotals,options??{})});}catch(error){self.postMessage({id,error:error?.message??String(error)});}};
`;
}
function createInlinePivotWorkerFactory() {
  if (!isPivotWorkerSupported()) return null;
  return () => {
    const blob = new Blob([buildInlineWorkerSource()], { type: "text/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    const terminate = worker.terminate.bind(worker);
    worker.terminate = () => {
      terminate();
      URL.revokeObjectURL(url);
    };
    return worker;
  };
}
function computeWithWorker(data, config, showRowTotals, showColTotals, options) {
  const factory = options.workerFactory ?? createInlinePivotWorkerFactory();
  const worker = factory?.();
  if (!worker) return Promise.reject(new Error("Pivot worker is not available"));
  const id = `pivot-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const timeoutMs = options.workerTimeoutMs ?? DEFAULT_WORKER_TIMEOUT_MS;
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      settled = true;
      globalThis.clearTimeout(timeout);
      options.signal?.removeEventListener("abort", onAbort);
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onError);
      worker.terminate();
    };
    const onAbort = () => {
      if (settled) return;
      cleanup();
      reject(new DOMException("Pivot computation cancelled", "AbortError"));
    };
    const onMessage = (event) => {
      if (event.data?.id !== id || settled) return;
      cleanup();
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(normalizeWorkerResult(event.data.result ?? null));
    };
    const onError = (event) => {
      if (settled) return;
      cleanup();
      reject(new Error(event.message || "Pivot worker failed"));
    };
    const timeout = globalThis.setTimeout(() => {
      if (settled) return;
      cleanup();
      reject(new Error("Pivot worker timed out"));
    }, timeoutMs);
    options.signal?.addEventListener("abort", onAbort);
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
    worker.postMessage({ id, data, config, showRowTotals, showColTotals, options: { keepDrillDownIndex: options.keepDrillDownIndex, decimalPlaces: options.decimalPlaces } });
  });
}
async function computePivotResultAsync(data, config, showRowTotals, showColTotals, options = {}) {
  const startedAt = nowMs();
  const warnings = [];
  const requestedStrategy = resolvePivotComputeStrategy(data, config, options);
  let strategy = requestedStrategy;
  options.onStatusChange?.("queued", { strategy, rows: data.length, estimatedCells: estimatePotentialPivotCells(data, config) });
  if (options.signal?.aborted) {
    warnings.push({ code: "pivot-compute-cancelled", severity: "info", message: "Pivot computation was cancelled before it started." });
    return { result: null, strategy, durationMs: 0, usedWorker: false, cancelled: true, warnings };
  }
  try {
    options.onStatusChange?.("running", { strategy, rows: data.length });
    if (strategy === "worker") {
      try {
        const result2 = await computeWithWorker(data, config, showRowTotals, showColTotals, options);
        const durationMs2 = Math.round(nowMs() - startedAt);
        options.onStatusChange?.("completed", { strategy, rows: data.length, durationMs: durationMs2, usedWorker: true });
        return { result: result2, strategy, durationMs: durationMs2, usedWorker: true, cancelled: false, warnings };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const code = message.toLowerCase().includes("timed out") ? "pivot-worker-timeout" : "pivot-worker-failed";
        warnings.push({ code, severity: "warning", message: `Pivot worker failed; falling back to cooperative compute. ${message}` });
        strategy = requestedStrategy === "worker-unavailable-fallback" ? "worker-unavailable-fallback" : "cooperative";
      }
    }
    if (strategy === "worker-unavailable-fallback") {
      warnings.push({ code: "pivot-worker-unavailable", severity: "warning", message: "Pivot worker is unavailable; cooperative main-thread compute was used." });
    }
    if (strategy !== "sync") {
      await waitForBrowserYield(options.yieldMs ?? 16, options.signal);
    }
    const result = computeOptimizedPivotResult(data, config, showRowTotals, showColTotals, options);
    const durationMs = Math.round(nowMs() - startedAt);
    options.onStatusChange?.("completed", { strategy, rows: data.length, durationMs, usedWorker: false });
    return { result, strategy, durationMs, usedWorker: false, cancelled: false, warnings };
  } catch (error) {
    const cancelled = error instanceof DOMException && error.name === "AbortError";
    const durationMs = Math.round(nowMs() - startedAt);
    options.onStatusChange?.(cancelled ? "cancelled" : "failed", { strategy, rows: data.length, durationMs, cancelled, warning: error instanceof Error ? error.message : String(error) });
    if (cancelled) warnings.push({ code: "pivot-compute-cancelled", severity: "info", message: "Pivot computation was cancelled." });
    else warnings.push({ code: "pivot-worker-failed", severity: "error", message: error instanceof Error ? error.message : String(error) });
    return { result: null, strategy, durationMs, usedWorker: false, cancelled, warnings };
  }
}
function validatePivotAsyncReadiness(input) {
  const warnings = [];
  const cells = input.estimatedCells ?? (input.rowGroups ?? 0) * (input.columnGroups ?? 0);
  if (input.rows > 5e3 || cells > 25e3) {
    warnings.push({ code: "pivot-async-recommended", severity: "info", message: "Async Pivot compute is recommended for this dataset.", meta: { rows: input.rows, cells } });
  }
  if ((input.rows > 15e3 || cells > 75e3) && input.mode !== "worker") {
    warnings.push({ code: "pivot-worker-recommended", severity: "warning", message: "Web Worker Pivot compute is recommended to avoid blocking the UI.", meta: { rows: input.rows, cells } });
  }
  if (input.rows > 1e5 || cells > 25e4) {
    warnings.push({ code: "pivot-server-side-recommended", severity: "warning", message: "Server-side Pivot is recommended for very large analytics workloads.", meta: { rows: input.rows, cells } });
  }
  if (input.mode === "worker" && input.workerSupported === false) {
    warnings.push({ code: "pivot-worker-unavailable", severity: "warning", message: "Worker mode was requested, but this runtime does not support Web Workers." });
  }
  return warnings;
}
function summarizePivotMetrics(metrics) {
  if (!metrics) return "Pivot metrics unavailable";
  return `${metrics.sourceRows.toLocaleString()} source rows \xB7 ${metrics.rowGroups.toLocaleString()} row groups \xB7 ${metrics.columnGroups.toLocaleString()} column groups \xB7 ${metrics.cells.toLocaleString()} cells \xB7 ${metrics.estimatedMemoryMb} MB estimated`;
}

exports.PIVOT_ANALYTICS_VERSION = PIVOT_ANALYTICS_VERSION;
exports.PIVOT_ASYNC_VERSION = PIVOT_ASYNC_VERSION;
exports.PIVOT_SERVER_SIDE_VERSION = PIVOT_SERVER_SIDE_VERSION;
exports.applyOptimizedPivotSearch = applyOptimizedPivotSearch;
exports.avgRoundedAggFunc = avgRoundedAggFunc;
exports.compareDateTimeValues = compareDateTimeValues;
exports.computeOptimizedPivotResult = computeOptimizedPivotResult;
exports.computePivotResultAsync = computePivotResultAsync;
exports.computeSelectionMetrics = computeSelectionMetrics;
exports.createFetchPivotServerSideAdapter = createFetchPivotServerSideAdapter;
exports.createInlinePivotWorkerFactory = createInlinePivotWorkerFactory;
exports.createJalaliDateFilter = createJalaliDateFilter;
exports.createPivotAbortController = createPivotAbortController;
exports.createPivotMatrixRows = createPivotMatrixRows;
exports.createPivotServerSideQuery = createPivotServerSideQuery;
exports.estimatePivotServerSideCells = estimatePivotServerSideCells;
exports.exportPivotResultAsCsv = exportPivotResultAsCsv;
exports.exportPivotResultAsExcelXml = exportPivotResultAsExcelXml;
exports.exportPivotResultAsJson = exportPivotResultAsJson;
exports.finalizePivotAccumulator = finalizePivotAccumulator;
exports.findPivotDrillDownRows = findPivotDrillDownRows;
exports.formatBrowserLocalDateTime = formatBrowserLocalDateTime;
exports.formatJalali = formatJalali;
exports.formatPivotCellValue = formatPivotCellValue;
exports.formatPivotServerSideWarnings = formatPivotServerSideWarnings;
exports.fromJalali = fromJalali;
exports.getHeatmapColor = getHeatmapColor;
exports.getPersianLocaleText = getPersianLocaleText;
exports.getPivotCacheKey = getPivotCacheKey;
exports.getPivotCompositeKey = getPivotCompositeKey;
exports.isPivotWorkerSupported = isPivotWorkerSupported;
exports.normalizePivotServerSideResponse = normalizePivotServerSideResponse;
exports.parseDateTimeValue = parseDateTimeValue;
exports.pivotCache = pivotCache;
exports.resolvePivotComputeStrategy = resolvePivotComputeStrategy;
exports.scheduleAutoFitGridColumns = scheduleAutoFitGridColumns;
exports.shouldUseAsyncPivot = shouldUseAsyncPivot;
exports.shouldUseServerSidePivot = shouldUseServerSidePivot;
exports.summarizePivotMetrics = summarizePivotMetrics;
exports.toJalali = toJalali;
exports.toPersianDigits = toPersianDigits;
exports.validatePivotAnalyticsReadiness = validatePivotAnalyticsReadiness;
exports.validatePivotAsyncReadiness = validatePivotAsyncReadiness;
exports.validatePivotServerSideReadiness = validatePivotServerSideReadiness;
exports.validatePivotServerSideResult = validatePivotServerSideResult;
//# sourceMappingURL=chunk-XQTJHNP5.cjs.map
//# sourceMappingURL=chunk-XQTJHNP5.cjs.map