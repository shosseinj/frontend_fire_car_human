// src/components/ui/ag-grid-table/utils.ts
import { IAggFunc, IAggFuncParams, GridApi } from 'ag-grid-community';
import { JalaliFilterState, SelectionAggregationMetrics, PivotConfig, PivotResult } from './types';
import { gregorianToJalali, parseDateTimeValue } from '../../../utils/dateUtils';

// ------------------------------------------------------------
// Jalali Date Helpers
// ------------------------------------------------------------
export function toJalali(gy: number, gm: number, gd: number) {
  const [jy, jm, jd] = gregorianToJalali(gy, gm, gd);
  return { jy, jm, jd };
}

export function fromJalali(jy: number, jm: number, jd: number): Date {
  const jy2 = jy - 979;
  const jm2 = jm - 1;
  let j_day_no =
    365 * jy2 + Math.floor(jy2 / 33) * 8 + Math.floor(((jy2 % 33) + 3) / 4);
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

export function formatJalali(date: Date): string {
  const j = toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`;
}

const normalizeDateDigits = (value: string): string =>
  value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

/**
 * Parses both backend Gregorian values and already-formatted Jalali values.
 * Some AG Grid columns expose ISO/Gregorian timestamps while others expose
 * display-ready Jalali strings (for example the holidays table). The date
 * filter must compare both representations against the same calendar day.
 */
export function parseJalaliAwareDateValue(value: unknown): Date | null {
  const gregorianDate = parseDateTimeValue(value);
  if (gregorianDate) return gregorianDate;
  if (typeof value !== 'string') return null;

  const normalized = normalizeDateDigits(value.trim());
  const match = normalized.match(
    /^(1[2-5]\d{2})[\/-](\d{1,2})[\/-](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2})(?:\.(\d{1,3}))?)?)?$/,
  );
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  const second = Number(match[6] ?? 0);
  const millisecond = Number(String(match[7] ?? '0').padEnd(3, '0'));

  if (
    month < 1 || month > 12 || day < 1 || day > 31 ||
    hour < 0 || hour > 23 || minute < 0 || minute > 59 ||
    second < 0 || second > 59
  ) return null;

  const date = fromJalali(year, month, day);
  const convertedBack = toJalali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  );
  if (
    convertedBack.jy !== year ||
    convertedBack.jm !== month ||
    convertedBack.jd !== day
  ) return null;

  date.setHours(hour, minute, second, millisecond);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const toPersianDigits = (num: number | string): string => {
  const persian: Record<string, string> = {
    '0': '۰', '1': '۱', '2': '۲', '3': '۳', '4': '۴',
    '5': '۵', '6': '۶', '7': '۷', '8': '۸', '9': '۹',
  };
  return num.toString().replace(/\d/g, (d) => persian[d]);
};

export const getPersianLocaleText = () => ({
  page: 'صفحه', more: 'بیشتر', to: 'تا', of: 'از', next: 'بعدی', last: 'آخرین', first: 'اولین', previous: 'قبلی',
  applyFilter: 'اعمال', clearFilter: 'پاک کردن', resetFilter: 'بازنشانی', cancelFilter: 'لغو',
  filterOoo: 'مقدار فیلتر...', empty: 'خالی', blank: 'خالی', notBlank: 'غیرخالی',
  equals: 'برابر است', notEqual: 'برابر نیست', lessThan: 'کوچک‌تر از', lessThanOrEqual: 'کوچک‌تر یا برابر',
  greaterThan: 'بزرگ‌تر از', greaterThanOrEqual: 'بزرگ‌تر یا برابر', inRange: 'بین', inRangeStart: 'از', inRangeEnd: 'تا',
  contains: 'شامل', notContains: 'شامل نمی‌شود', startsWith: 'شروع می‌شود با', endsWith: 'پایان می‌یابد با',
  andCondition: 'و', orCondition: 'یا', condition1: 'شرط ۱', condition2: 'شرط ۲', numberFilter: 'فیلتر عددی',
  textFilter: 'فیلتر متنی', dateFilter: 'فیلتر تاریخ شمسی', setFilter: 'فیلتر مقادیر', searchOoo: 'جست‌وجو...',
  selectAllSearchResults: 'انتخاب همه نتایج جست‌وجو', blanks: '(خالی)', noMatches: 'بدون نتیجه',
  filterSummaryList: 'مقادیر انتخاب‌شده', filterSummaryNoValues: 'هیچ مقداری انتخاب نشده', filterSummaryAllValues: 'همه مقادیر انتخاب شده',
  rowGroupColumns: 'گروه‌های ردیف', rowGroupColumnsEmptyMessage: 'ستون را اینجا بکشید برای ساخت گروه‌های ردیف',
  valueColumns: 'مقادیر', valueColumnsEmptyMessage: 'ستون را اینجا بکشید برای تجمیع',
  pivotMode: 'حالت Pivot', pivotColumns: 'برچسب‌های ستون', pivotColumnsEmptyMessage: 'ستون را اینجا بکشید برای ساخت برچسب‌های ستون',
  values: 'مقادیر', valuesEmptyMessage: 'ستون را اینجا بکشید برای تجمیع', valueAggregation: 'تجمیع مقدار',
  group: 'گروه', groups: 'گروه‌ها', rowGroups: 'گروه‌های ردیف', rows: 'ردیف‌ها', rowLabels: 'برچسب ردیف‌ها', columns: 'ستون‌ها', columnLabels: 'برچسب ستون‌ها', columnsLabel: 'برچسب ستون‌ها',
  filters: 'فیلترها', pivots: 'برچسب‌های ستون', pivot: 'برچسب‌های ستون', agSideColumnsTab: 'ستون‌ها', agSideFiltersTab: 'فیلترها', agSidePivotTab: 'برچسب‌های ستون',
  sortAscending: 'مرتب‌سازی صعودی', sortDescending: 'مرتب‌سازی نزولی', sortUnSort: 'حذف مرتب‌سازی',
  noRowsToShow: 'رکوردی برای نمایش وجود ندارد', loadingError: 'خطا در بارگذاری',
  chartRange: 'ساخت نمودار از محدوده', chartSettingsToolbarTooltip: 'تنظیمات نمودار', noDataToChart: 'داده‌ای برای رسم نمودار وجود ندارد', noDataAvailableToBeCharted: 'داده‌ای برای رسم نمودار وجود ندارد', copy: 'کپی', copyWithHeaders: 'کپی با هدر', copyWithGroupHeaders: 'کپی با گروه هدر', cut: 'برش', paste: 'چسباندن',
  export: 'خروجی', csvExport: 'خروجی CSV', excelExport: 'خروجی Excel', selectAll: 'انتخاب همه',
  pinColumn: 'پین ستون', pinLeft: 'پین به چپ', pinRight: 'پین به راست',
  autosizeThiscolumn: 'تنظیم خودکار عرض این ستون', autosizeThisColumn: 'تنظیم خودکار عرض این ستون', autoSizeThisColumn: 'تنظیم خودکار عرض این ستون',
  autosizeAllColumns: 'تنظیم خودکار عرض همه ستون‌ها', autoSizeAllColumns: 'تنظیم خودکار عرض همه ستون‌ها',
  groupBy: 'گروه‌بندی بر اساس', ungroupBy: 'لغو گروه‌بندی', resetColumns: 'بازنشانی ستون‌ها', chooseColumns: 'انتخاب ستون‌ها', columnChooser: 'انتخاب ستون‌ها', columnsMenuTab: 'ستون‌ها',
  expandAll: 'باز کردن همه', collapseAll: 'بستن همه', copyValue: 'کپی مقدار', copyRow: 'کپی ردیف',
  pivotColumnGroupTotals: 'جمع کل ستون', pivotRowTotals: 'جمع کل ردیف', loadingOoo: 'در حال بارگذاری...',
  dragToGroup: 'برای گروه‌بندی بکشید', dragToPivot: 'برای ساخت برچسب‌های ستون بکشید', dragToValue: 'برای جمع‌آوری بکشید',
  sum: 'جمع', min: 'کمینه', max: 'بیشینه', avg: 'میانگین', count: 'تعداد',
  chart: 'نمودار', chartType: 'نوع نمودار', chartTypes: 'نوع نمودارها', chartSettings: 'تنظیمات نمودار',
  chartData: 'داده‌های نمودار', chartFormat: 'قالب‌بندی نمودار', chartToolbar: 'نوار ابزار نمودار',
  columnChart: 'نمودار ستونی', barChart: 'نمودار میله‌ای', pieChart: 'نمودار دایره‌ای', lineChart: 'نمودار خطی',
  areaChart: 'نمودار ناحیه‌ای', scatterChart: 'نمودار پراکندگی', histogramChart: 'هیستوگرام', comboChart: 'نمودار ترکیبی',
  categories: 'دسته‌ها', category: 'دسته', series: 'سری‌ها', axes: 'محورها', axis: 'محور', legend: 'راهنما',
  title: 'عنوان', subtitle: 'زیرعنوان', labels: 'برچسب‌ها', label: 'برچسب', tooltip: 'راهنما',
  background: 'پس‌زمینه', padding: 'فاصله داخلی', font: 'فونت', size: 'اندازه', color: 'رنگ', thickness: 'ضخامت',
  enabled: 'فعال', disabled: 'غیرفعال', data: 'داده‌ها', format: 'قالب‌بندی', settings: 'تنظیمات',
  pageSize: 'اندازه صفحه', rowsPerPage: 'ردیف در هر صفحه', firstPage: 'صفحه اول', lastPage: 'صفحه آخر',
  nextPage: 'صفحه بعدی', previousPage: 'صفحه قبلی',
});

// ------------------------------------------------------------
// Shared semantic column helpers
// ------------------------------------------------------------
export function isNationalCodeColumn(column: {
  field?: unknown;
  colId?: unknown;
  headerName?: unknown;
}): boolean {
  const normalizeLatin = (value: unknown) =>
    String(value ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '');
  const normalizeFa = (value: unknown) =>
    String(value ?? '')
      .replace(/[ي]/g, 'ی')
      .replace(/[ك]/g, 'ک')
      .replace(/[\s_–—:؛،,.(){}-]+/g, '');

  const fieldSignals = [column.field, column.colId].map(normalizeLatin);
  if (fieldSignals.some((value) => value === 'nationalcode')) return true;

  const header = normalizeFa(column.headerName);
  return header.includes('کدملی');
}

/**
 * Numeric-looking identifiers must stay strings. Converting these values to
 * Number would permanently remove meaningful leading zeroes (for example a
 * national code such as 0012345678). Explicit `fieldType: "identifier"`
 * always wins; the field/header heuristics below intentionally cover only
 * strong identifier signals and avoid generic database ids.
 */
export function isIdentifierColumn(column: {
  field?: unknown;
  colId?: unknown;
  headerName?: unknown;
  fieldType?: unknown;
}): boolean {
  if (column.fieldType === 'identifier') return true;
  if (isNationalCodeColumn(column)) return true;

  const normalizeLatin = (value: unknown) =>
    String(value ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '');
  const normalizeFa = (value: unknown) =>
    String(value ?? '')
      .replace(/[ي]/g, 'ی')
      .replace(/[ك]/g, 'ک')
      .replace(/[\s_–—:؛،,.(){}-]+/g, '');

  const strongFieldSignals = new Set([
    'personnelcode',
    'personnelnumber',
    'employeecode',
    'employeenumber',
    'cardnumber',
    'cardno',
    'cardcode',
    'accesscardnumber',
    'phonenumber',
    'phone',
    'mobile',
    'mobilenumber',
    'telephone',
    'platenumber',
    'platefullnumber',
    'rawplatetext',
    'licenseplate',
    'organizationcode',
    'organisationcode',
  ]);
  const fieldSignals = [column.field, column.colId].map(normalizeLatin);
  if (
    fieldSignals.some(
      (value) =>
        strongFieldSignals.has(value) ||
        value.endsWith('phone') ||
        value.endsWith('phonenumber') ||
        value.endsWith('mobile') ||
        value.endsWith('mobilenumber'),
    )
  ) return true;

  const header = normalizeFa(column.headerName);
  return [
    'کدپرسنلی',
    'شمارهپرسنلی',
    'شمارهکارت',
    'شمارهتلفن',
    'شمارهتماس',
    'تلفنهمراه',
    'موبایل',
    'شمارهپلاک',
    'پلاکخودرو',
    'کدسازمانی',
  ].some((signal) => header.includes(signal));
}

export function compareIdentifierValues(left: unknown, right: unknown): number {
  const normalizeDigits = (value: unknown) =>
    String(value ?? '')
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
      .trim();
  return normalizeDigits(left).localeCompare(normalizeDigits(right), 'fa-IR', {
    numeric: false,
    sensitivity: 'base',
  });
}

/**
 * Group labels must use the raw grouping key for numeric columns instead of
 * the leaf-cell formatter (thousands separators, currency/percent formatting,
 * etc.). National-code grouping is the one intentional normalization: leading
 * zero digits are removed from the group label only.
 */
export function formatRawNumericGroupKey(
  value: unknown,
  options?: { nationalCode?: boolean },
): string {
  const raw = value === null || value === undefined ? '' : String(value);
  if (!options?.nationalCode || raw === '') return raw;

  // Preserve the original digit script; only remove leading zero digits.
  // Keep one zero when the key is composed entirely of zeroes.
  return raw.replace(/^[0۰٠]+(?=[0-9۰-۹٠-٩])/, '');
}

export function isRawNumericGroupColumnDef(column: {
  field?: unknown;
  colId?: unknown;
  headerName?: unknown;
  fieldType?: unknown;
  filter?: unknown;
  cellDataType?: unknown;
  __agGridRawNumericGroup?: unknown;
  __agGridNationalCode?: unknown;
} | null | undefined): boolean {
  if (!column) return false;
  if (column.__agGridRawNumericGroup === true) return true;
  if (column.__agGridNationalCode === true) return true;
  if (isNationalCodeColumn(column)) return true;
  return (
    column.fieldType === 'number' ||
    column.cellDataType === 'number' ||
    column.filter === 'agNumberColumnFilter'
  );
}

// ------------------------------------------------------------
// Custom avgRounded Aggregation
// ------------------------------------------------------------
export const avgRoundedAggFunc: IAggFunc = (params: IAggFuncParams) => {
  const values = params.values.filter((v: any) => typeof v === 'number' && !isNaN(v));
  if (values.length === 0) return null;
  const sum = values.reduce((acc: number, val: number) => acc + val, 0);
  return Math.round(sum / values.length);
};

// ------------------------------------------------------------
// Jalali Date Filter Class
// ------------------------------------------------------------
export function createJalaliDateFilter() {
  return class JalaliDateFilter {
    params: any;
    gui!: HTMLDivElement;
    state: JalaliFilterState = { type: 'equals', dateFrom: '', dateTo: '' };

    init(params: any) {
      this.params = params;
      this.gui = document.createElement('div');
      this.gui.style.cssText = 'padding:12px;min-width:320px;direction:rtl';
      this.renderUI();
    }

    formatFilterDate(year: number, month: number, day: number): string {
      return `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
    }

    parseFilterDate(value: string): Date | null {
      const [year, month, day] = value.split('/').map(Number);
      if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
      if (year < 1300 || year > 1499 || month < 1 || month > 12 || day < 1 || day > 31) return null;

      const date = fromJalali(year, month, day);
      const convertedBack = toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
      if (convertedBack.jy !== year || convertedBack.jm !== month || convertedBack.jd !== day) return null;
      date.setHours(0, 0, 0, 0);
      return date;
    }

    readDateFromInputs(suffix = ''): string | null {
      const year = Number((this.gui.querySelector(`#jf-year${suffix}`) as HTMLInputElement | null)?.value);
      const month = Number((this.gui.querySelector(`#jf-month${suffix}`) as HTMLSelectElement | null)?.value);
      const day = Number((this.gui.querySelector(`#jf-day${suffix}`) as HTMLInputElement | null)?.value);
      const value = this.formatFilterDate(year, month, day);
      return this.parseFilterDate(value) ? value : null;
    }

    setInputDate(value: string, suffix = '') {
      const parsed = value ? value.split('/').map(Number) : [];
      const fallback = toJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
      const [year, month, day] = parsed.length === 3 && parsed.every(Number.isFinite)
        ? parsed
        : [fallback.jy, fallback.jm, fallback.jd];

      const yearEl = this.gui.querySelector(`#jf-year${suffix}`) as HTMLInputElement | null;
      const monthEl = this.gui.querySelector(`#jf-month${suffix}`) as HTMLSelectElement | null;
      const dayEl = this.gui.querySelector(`#jf-day${suffix}`) as HTMLInputElement | null;
      if (yearEl) yearEl.value = String(year);
      if (monthEl) monthEl.value = String(month);
      if (dayEl) dayEl.value = String(day);
    }

    syncUiFromState() {
      if (!this.gui) return;
      const typeEl = this.gui.querySelector('#jf-type') as HTMLSelectElement | null;
      const singleLabel = this.gui.querySelector('#jf-single-label') as HTMLLabelElement | null;
      const rangeRow = this.gui.querySelector('#jf-range-row') as HTMLDivElement | null;
      const type = this.state.type || 'equals';
      const isRange = type === 'inRange';

      if (typeEl) typeEl.value = type;
      if (singleLabel) singleLabel.textContent = isRange ? 'تاریخ شروع (شمسی)' : 'تاریخ (شمسی)';
      if (rangeRow) rangeRow.style.display = isRange ? 'block' : 'none';
      this.setInputDate(this.state.dateFrom, '');
      this.setInputDate(this.state.dateTo || this.state.dateFrom, '2');
    }

    renderUI() {
      const now = new Date();
      const j = toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
      const months = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
      this.gui.innerHTML = `
<style>
.jf-label{font-size: var(--app-font-size-2xs);color:#64748b;margin-bottom:4px;display:block}
.jf-select,.jf-input{width:100%;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.8125rem;outline:none;background:#fff;color:#1e293b}
.jf-select:focus,.jf-input:focus{border-color:#6366f1}
.jf-row{margin-bottom:12px}
.jf-mini{display:flex;align-items:center;gap:6px}
.jf-mini input{width:58px;min-width:58px;text-align:center;padding:4px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.8125rem;box-sizing:border-box}
.jf-mini #jf-year,.jf-mini #jf-year2{width:92px;min-width:92px;flex:0 0 92px}
.jf-mini select{min-width:112px}
.jf-btn{padding:6px 12px;border-radius:6px;font-size: var(--app-font-size-xs);cursor:pointer;border:none}
.jf-apply{background:#6366f1;color:#fff}
.jf-reset{background:#f1f5f9;color:#475569}
.jf-btns{display:flex;gap:8px;margin-top:16px}
</style>
<div class="jf-row">
  <label class="jf-label">نوع فیلتر</label>
  <select class="jf-select" id="jf-type">
    <option value="equals">برابر با</option>
    <option value="before">قبل از</option>
    <option value="after">بعد از</option>
    <option value="inRange">بین دو تاریخ</option>
  </select>
</div>
<div class="jf-row" id="jf-single-row">
  <label class="jf-label" id="jf-single-label">تاریخ (شمسی)</label>
  <div class="jf-mini">
    <input id="jf-year" type="number" inputmode="numeric" placeholder="سال" value="${j.jy}" min="1300" max="1499"/>
    <select id="jf-month" style="flex:1;padding:4px;border:1px solid #e2e8f0;border-radius:6px;font-size: var(--app-font-size-2xs)">
      ${months.map((m, i) => `<option value="${i + 1}"${i + 1 === j.jm ? ' selected' : ''}>${m}</option>`).join('')}
    </select>
    <input id="jf-day" type="number" inputmode="numeric" placeholder="روز" value="${j.jd}" min="1" max="31"/>
  </div>
</div>
<div class="jf-row" id="jf-range-row" style="display:none">
  <label class="jf-label">تاریخ پایان (شمسی)</label>
  <div class="jf-mini">
    <input id="jf-year2" type="number" inputmode="numeric" placeholder="سال" value="${j.jy}" min="1300" max="1499"/>
    <select id="jf-month2" style="flex:1;padding:4px;border:1px solid #e2e8f0;border-radius:6px;font-size: var(--app-font-size-2xs)">
      ${months.map((m, i) => `<option value="${i + 1}"${i + 1 === j.jm ? ' selected' : ''}>${m}</option>`).join('')}
    </select>
    <input id="jf-day2" type="number" inputmode="numeric" placeholder="روز" value="${j.jd}" min="1" max="31"/>
  </div>
</div>
<div class="jf-btns">
  <button class="jf-btn jf-apply" id="jf-apply">اعمال</button>
  <button class="jf-btn jf-reset" id="jf-reset">پاک کردن</button>
</div>`;
      const typeEl = this.gui.querySelector('#jf-type') as HTMLSelectElement;
      const singleLabel = this.gui.querySelector('#jf-single-label') as HTMLLabelElement;
      const rangeRow = this.gui.querySelector('#jf-range-row') as HTMLDivElement;

      typeEl.addEventListener('change', () => {
        const isRange = typeEl.value === 'inRange';
        singleLabel.textContent = isRange ? 'تاریخ شروع (شمسی)' : 'تاریخ (شمسی)';
        rangeRow.style.display = isRange ? 'block' : 'none';
      });

      this.gui.querySelector('#jf-apply')?.addEventListener('click', () => {
        const dateFrom = this.readDateFromInputs();
        if (!dateFrom) return;

        const type = typeEl.value as JalaliFilterState['type'];
        let normalizedDateFrom = dateFrom;
        let dateTo = '';
        if (type === 'inRange') {
          const rangeEnd = this.readDateFromInputs('2');
          if (!rangeEnd) return;
          const startDate = this.parseFilterDate(dateFrom);
          const endDate = this.parseFilterDate(rangeEnd);
          if (!startDate || !endDate) return;
          if (startDate.getTime() <= endDate.getTime()) {
            dateTo = rangeEnd;
          } else {
            // کاربر اگر بازه را برعکس وارد کند، تاریخ‌ها را خودکار مرتب می‌کنیم.
            normalizedDateFrom = rangeEnd;
            dateTo = dateFrom;
          }
        }

        this.state = {
          type,
          dateFrom: normalizedDateFrom,
          dateTo: type === 'inRange' ? dateTo : '',
        };
        this.syncUiFromState();
        this.params.filterChangedCallback();
      });

      this.gui.querySelector('#jf-reset')?.addEventListener('click', () => {
        this.state = { type: 'equals', dateFrom: '', dateTo: '' };
        this.syncUiFromState();
        this.params.filterChangedCallback();
      });

      this.syncUiFromState();
    }

    getGui() { return this.gui; }
    isFilterActive() { return !!this.state.dateFrom; }
    doesFilterPass(params: any) {
      if (!this.state.dateFrom) return true;

      const rawValue = this.params.getValue(params.node);
      if (rawValue === null || rawValue === undefined || rawValue === '') return false;
      const parsedCellDate = parseJalaliAwareDateValue(rawValue);
      if (!parsedCellDate) return false;

      const cellDate = new Date(parsedCellDate.getFullYear(), parsedCellDate.getMonth(), parsedCellDate.getDate());
      const filterFrom = this.parseFilterDate(this.state.dateFrom);
      if (!filterFrom) return true;

      const cellTime = cellDate.getTime();
      const fromTime = filterFrom.getTime();
      if (this.state.type === 'equals') return cellTime === fromTime;
      if (this.state.type === 'before') return cellTime < fromTime;
      if (this.state.type === 'after') return cellTime > fromTime;
      if (this.state.type === 'inRange' && this.state.dateTo) {
        const filterTo = this.parseFilterDate(this.state.dateTo);
        return !!filterTo && cellTime >= fromTime && cellTime <= filterTo.getTime();
      }
      return false;
    }
    getModel() { return this.state.dateFrom ? { ...this.state } : null; }
    setModel(model: JalaliFilterState | null) {
      this.state = model ? { ...model } : { type: 'equals', dateFrom: '', dateTo: '' };
      this.syncUiFromState();
    }
  };
}

// ------------------------------------------------------------
// Aggregation Functions for Pivot
// ------------------------------------------------------------
export const aggFunctions = {
  sum: (arr: number[]) => arr.reduce((a, b) => a + b, 0),
  count: (arr: number[]) => arr.length,
  avg: (arr: number[]) => (arr.length === 0 ? 0 : +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)),
  min: (arr: number[]) => (arr.length === 0 ? 0 : Math.min(...arr)),
  max: (arr: number[]) => (arr.length === 0 ? 0 : Math.max(...arr)),
  variance: (arr: number[]) => {
    if (arr.length < 2) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return +(arr.map((x) => (x - mean) ** 2).reduce((a, b) => a + b, 0) / arr.length).toFixed(2);
  },
  stdDev: (arr: number[]) => +Math.sqrt(aggFunctions.variance(arr)).toFixed(2),
  median: (arr: number[]) => {
    if (arr.length === 0) return 0;
    const values = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(values.length / 2);
    return values.length % 2 === 0 ? +((values[mid - 1] + values[mid]) / 2).toFixed(2) : values[mid];
  },
  distinct: (arr: number[]) => new Set(arr.map((value) => String(value))).size,
};

// ------------------------------------------------------------
// Pivot Helpers & Cache
// ------------------------------------------------------------
export const pivotCache = new Map<string, PivotResult>();
const PIVOT_CACHE_LIMIT = 15;

function getCompositeKey(obj: any, fields: string[]): string {
  return fields.map((f) => String(obj[f] ?? '')).join('|');
}

function hashString(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function aggregateValues(values: number[], aggFn: PivotConfig['aggFn']): number {
  const agg = aggFunctions[aggFn] ?? aggFunctions.sum;
  return agg(values);
}

function flattenBuckets(buckets: number[][]): number[] {
  return buckets.flatMap((values) => values);
}

export function getPivotCacheKey<T>(data: T[], config: PivotConfig, showRowTotals: boolean, showColTotals: boolean, dataVersion?: string | number): string {
  const fields = [...config.rowFields, ...config.colFields, config.valueField];
  const fingerprint = dataVersion !== undefined
    ? String(dataVersion)
    : data
      .map((item) => fields.map((field) => String((item as any)[field] ?? '')).join('\u001e'))
      .join('\u001f');

  return JSON.stringify({
    dataLength: data.length,
    dataHash: hashString(fingerprint),
    config,
    showRowTotals,
    showColTotals,
  });
}

export function computePivotResult<T>(data: T[], config: PivotConfig, showRowTotals: boolean, showColTotals: boolean): PivotResult | null {
  if (!config.rowFields.length || !config.colFields.length || !config.valueField) return null;
  const rowKeysMap = new Map<string, string>();
  const colKeysMap = new Map<string, string>();
  const rowOrder: string[] = [];
  const colOrder: string[] = [];
  const rowSeen = new Set<string>();
  const colSeen = new Set<string>();

  for (const item of data) {
    const rowKey = getCompositeKey(item, config.rowFields);
    const colKey = getCompositeKey(item, config.colFields);
    if (!rowSeen.has(rowKey)) {
      rowSeen.add(rowKey);
      rowOrder.push(rowKey);
      rowKeysMap.set(rowKey, config.rowFields.map((f) => String((item as any)[f] ?? '')).join(' → '));
    }
    if (!colSeen.has(colKey)) {
      colSeen.add(colKey);
      colOrder.push(colKey);
      colKeysMap.set(colKey, config.colFields.map((f) => String((item as any)[f] ?? '')).join(' → '));
    }
  }

  const colCount = colOrder.length;
  const valueBuckets = Array.from({ length: rowOrder.length }, () => Array.from({ length: colCount }, () => [] as number[]));
  const rowIndexMap = new Map<string, number>(rowOrder.map((k, i) => [k, i]));
  const colIndexMap = new Map<string, number>(colOrder.map((k, i) => [k, i]));

  for (const item of data) {
    const rk = getCompositeKey(item, config.rowFields);
    const ck = getCompositeKey(item, config.colFields);
    const val = Number((item as any)[config.valueField]);
    if (!Number.isNaN(val)) {
      const ri = rowIndexMap.get(rk);
      const ci = colIndexMap.get(ck);
      if (ri !== undefined && ci !== undefined) valueBuckets[ri][ci].push(val);
    }
  }

  const rows = rowOrder.map((rk, ri) => {
    const cells = colOrder.map((_, ci) => aggregateValues(valueBuckets[ri][ci], config.aggFn));
    const total = showRowTotals ? aggregateValues(flattenBuckets(valueBuckets[ri]), config.aggFn) : 0;
    return { row: rowKeysMap.get(rk) || rk, cells, total, rawKey: rk };
  });

  const colTotals = showColTotals
    ? colOrder.map((_, ci) => aggregateValues(valueBuckets.flatMap((row) => row[ci]), config.aggFn))
    : [];
  const grandTotal = showRowTotals || showColTotals
    ? aggregateValues(valueBuckets.flatMap((row) => flattenBuckets(row)), config.aggFn)
    : 0;

  return {
    colValues: colOrder.map((ck) => colKeysMap.get(ck) || ck),
    rawColValues: colOrder,
    rows,
    colTotals,
    grandTotal,
    valueBuckets,
    aggFn: config.aggFn,
  };
}

export function applyPivotSearch(result: PivotResult, rowSearch: string, colSearch: string, showRowTotals: boolean, showColTotals: boolean): PivotResult {
  const rowTerms = rowSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const colTerms = colSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const selectedRowIndices = result.rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => rowTerms.length === 0 || rowTerms.some((term) => row.row.toLowerCase().includes(term)))
    .map(({ index }) => index);

  const selectedColIndices = result.colValues
    .map((value, index) => ({ value, index }))
    .filter(({ value }) => colTerms.length === 0 || colTerms.some((term) => value.toLowerCase().includes(term)))
    .map(({ index }) => index);

  const colValues = selectedColIndices.map((index) => result.colValues[index]);
  const rawColValues = selectedColIndices.map((index) => result.rawColValues[index]);

  if (result.valueBuckets && result.aggFn) {
    const valueBuckets = selectedRowIndices.map((rowIndex) => selectedColIndices.map((colIndex) => result.valueBuckets![rowIndex][colIndex]));
    const rows = selectedRowIndices.map((rowIndex, outRowIndex) => {
      const sourceRow = result.rows[rowIndex];
      const cells = selectedColIndices.map((_, outColIndex) => aggregateValues(valueBuckets[outRowIndex][outColIndex], result.aggFn!));
      const total = showRowTotals ? aggregateValues(flattenBuckets(valueBuckets[outRowIndex]), result.aggFn!) : 0;
      return { ...sourceRow, cells, total };
    });
    const colTotals = showColTotals
      ? selectedColIndices.map((_, outColIndex) => aggregateValues(valueBuckets.flatMap((row) => row[outColIndex]), result.aggFn!))
      : [];
    const grandTotal = showRowTotals || showColTotals
      ? aggregateValues(valueBuckets.flatMap((row) => flattenBuckets(row)), result.aggFn!)
      : 0;

    return { colValues, rawColValues, rows, colTotals, grandTotal, valueBuckets, aggFn: result.aggFn };
  }

  const rows = selectedRowIndices.map((rowIndex) => {
    const sourceRow = result.rows[rowIndex];
    const cells = selectedColIndices.map((colIndex) => sourceRow.cells[colIndex]);
    const total = showRowTotals ? cells.reduce((acc, value) => acc + value, 0) : 0;
    return { ...sourceRow, cells, total };
  });
  const colTotals = showColTotals ? colValues.map((_, ci) => rows.reduce((acc, row) => acc + row.cells[ci], 0)) : [];
  const grandTotal = showRowTotals && showColTotals ? colTotals.reduce((a, b) => a + b, 0) : showRowTotals ? rows.reduce((a, row) => a + row.total, 0) : 0;
  return { colValues, rawColValues, rows, colTotals, grandTotal };
}

export const getHeatmapColor = (value: number, minVal: number, maxVal: number): string => {
  if (minVal === maxVal || value === 0) return 'rgba(99, 102, 241, 0.08)';
  const ratio = (value - minVal) / (maxVal - minVal);
  const r = Math.min(255, Math.floor(255 * ratio));
  const g = Math.min(255, Math.floor(255 * (1 - ratio)));
  return `rgba(${r}, ${g}, 100, 0.28)`;
};

// ------------------------------------------------------------
// Export helpers (Excel / CSV)
// ------------------------------------------------------------
export function exportPivotToExcel(filteredResult: PivotResult, rowFields: string[], showRowTotals: boolean, showColTotals: boolean, isFa: boolean, fLabel: (f: string) => string, title: string) {
  const headers = [rowFields.map(fLabel).join(' / '), ...filteredResult.colValues, ...(showRowTotals ? [isFa ? 'جمع ردیف' : 'Row Total'] : [])];
  const bodyRows = filteredResult.rows.map((r) => [r.row, ...r.cells.map((c) => (c === 0 ? '' : c)), ...(showRowTotals ? [r.total === 0 ? '' : r.total] : [])]);
  if (showColTotals && filteredResult.colTotals.length) {
    bodyRows.push([isFa ? 'جمع ستون' : 'Col Total', ...filteredResult.colTotals.map((c) => (c === 0 ? '' : c)), ...(showRowTotals ? [filteredResult.grandTotal === 0 ? '' : filteredResult.grandTotal] : [])]);
  }
  const escape = (v: any) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const xmlRows = [headers, ...bodyRows].map((row) => `<Row>${row.map((cell) => `<Cell><Data ss:Type="${typeof cell === 'number' ? 'Number' : 'String'}">${escape(cell)}</Data></Cell>`).join('')}</Row>`).join('\n');
  const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${escape(title || 'Pivot')}"><Table>${xmlRows}</Table></Worksheet></Workbook>`;
  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `pivot-${new Date().toISOString().split('T')[0]}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

export function exportPivotToCSV(filteredResult: PivotResult, rowFields: string[], showRowTotals: boolean, showColTotals: boolean, isFa: boolean, fLabel: (f: string) => string) {
  const headers = [rowFields.map(fLabel).join(' / '), ...filteredResult.colValues, ...(showRowTotals ? [isFa ? 'جمع ردیف' : 'Row Total'] : [])];
  const bodyRows = filteredResult.rows.map((r) => [r.row, ...r.cells.map((c) => (c === 0 ? '' : c)), ...(showRowTotals ? [r.total === 0 ? '' : r.total] : [])]);
  if (showColTotals && filteredResult.colTotals.length) {
    bodyRows.push([isFa ? 'جمع ستون' : 'Col Total', ...filteredResult.colTotals.map((c) => (c === 0 ? '' : c)), ...(showRowTotals ? [filteredResult.grandTotal === 0 ? '' : filteredResult.grandTotal] : [])]);
  }
  const escapeCsv = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [headers, ...bodyRows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `pivot-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

// ------------------------------------------------------------
// Selection & Range Helpers
// ------------------------------------------------------------
function getSelectedCellValues(api: GridApi): unknown[] {
  const ranges = api.getCellRanges();
  if (!ranges || ranges.length === 0) return [];
  const allValues: unknown[] = [];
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
        // اصلاح: استفاده از امضای جدید getCellValue (آبجکت تک پارامتر)
        const value = api.getCellValue({ rowNode: node, colKey: colId });
        allValues.push(value);
      }
    }
  }
  return allValues;
}

function getNumericValuesFromSelectedRanges(api: GridApi): number[] {
  const allValues = getSelectedCellValues(api);
  const numericValues: number[] = [];
  for (const value of allValues) {
    if (typeof value === 'number' && !isNaN(value)) {
      numericValues.push(value);
    } else if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed !== '') {
        const parsed = Number(trimmed);
        if (!isNaN(parsed)) numericValues.push(parsed);
      }
    }
  }
  return numericValues;
}

export function computeSelectionMetrics(api: GridApi): SelectionAggregationMetrics {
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
    max,
  };
}

export function computeFormulaOnRange(api: GridApi, formula: 'sum' | 'avg' | 'min' | 'max' | 'count'): number | null {
  const numericValues = getNumericValuesFromSelectedRanges(api);
  if (numericValues.length === 0) return null;

  switch (formula) {
    case 'sum': return numericValues.reduce((a, b) => a + b, 0);
    case 'avg': return Math.round(numericValues.reduce((a, b) => a + b, 0) / numericValues.length);
    case 'min': return Math.min(...numericValues);
    case 'max': return Math.max(...numericValues);
    case 'count': return numericValues.length;
    default: return null;
  }
}

// ------------------------------------------------------------
// AG Grid smart column fitting
// ------------------------------------------------------------
export type AutoFitGridColumnsReason =
  | 'initial'
  | 'data'
  | 'resize'
  | 'layout'
  | 'visibility'
  | 'pivot'
  | 'detail'
  | 'manual';

export interface AutoFitGridColumnsOptions {
  container?: HTMLElement | null;
  delayMs?: number;
  minColumnWidth?: number;
  /**
   * Content measurement is now reserved for explicit/manual commands only.
   * Automatic measurement can create AG Grid column events and visible jumps.
   */
  measureContent?: boolean;
  /** Stretch columns only when the rendered grid has empty horizontal space. */
  stretchToFill?: boolean;
  /** Run even if another auto-fit happened very recently. */
  force?: boolean;
  /** Coarse reason used for debounce/re-entry protection and diagnostics. */
  reason?: AutoFitGridColumnsReason;
  /** Minimum time between two real fit executions for the same grid API. */
  minIntervalMs?: number;
  /** Column ids whose current widths must not be changed by automatic layout reconciliation. */
  protectedColumnIds?: Iterable<string>;
  /** Called after the scheduled reconciliation finishes or is superseded. */
  onComplete?: (completed: boolean) => void;
}

type AutoFitRuntimeState = {
  frame?: number;
  running: boolean;
  lastRunAt: number;
  lastSignature: string;
  lastViewportWidth: number;
  pendingMeasureContent: boolean;
  pendingComplete?: (completed: boolean) => void;
};

const autoFitRuntime = new WeakMap<object, AutoFitRuntimeState>();

function getAutoFitRuntimeState(api: object): AutoFitRuntimeState {
  let state = autoFitRuntime.get(api);
  if (!state) {
    state = {
      running: false,
      lastRunAt: 0,
      lastSignature: '',
      lastViewportWidth: 0,
      pendingMeasureContent: false,
    };
    autoFitRuntime.set(api, state);
  }
  return state;
}

function getGridViewportWidth(api: any, container?: HTMLElement | null): number {
  const centerViewport = container?.querySelector?.('.ag-center-cols-viewport') as HTMLElement | null | undefined;
  if (centerViewport?.clientWidth) return centerViewport.clientWidth;
  const rootWrapper = container?.querySelector?.('.ag-root-wrapper') as HTMLElement | null | undefined;
  if (rootWrapper?.clientWidth) return rootWrapper.clientWidth;
  if (container?.clientWidth) return container.clientWidth;
  const gui = api?.getGui?.() as HTMLElement | undefined;
  const guiViewport = gui?.querySelector?.('.ag-center-cols-viewport') as HTMLElement | null | undefined;
  if (guiViewport?.clientWidth) return guiViewport.clientWidth;
  return gui?.clientWidth ?? 0;
}

function getDisplayedColumns(api: any): any[] {
  return api?.getAllDisplayedColumns?.() ?? [];
}

function getDisplayedCenterColumns(api: any): any[] {
  const centerColumns = api?.getDisplayedCenterColumns?.();
  if (Array.isArray(centerColumns)) return centerColumns;
  return getDisplayedColumns(api).filter((column: any) => !column?.getPinned?.());
}

function getDisplayedColumnIds(api: any): string[] {
  return getDisplayedColumns(api)
    .map((column: any) => column?.getColId?.())
    .filter(Boolean);
}

function getColumnsWidth(columns: any[], fallback = 110): number {
  return columns
    .reduce((total: number, column: any) => total + (column?.getActualWidth?.() ?? fallback), 0);
}

function getColumnId(column: any): string {
  return String(column?.getColId?.() ?? column?.getColDef?.()?.colId ?? column?.getColDef?.()?.field ?? '');
}

function isUtilityColumn(column: any): boolean {
  const colDef = column?.getColDef?.() ?? {};
  const colId = getColumnId(column).toLowerCase();
  const field = String(colDef.field ?? '').toLowerCase();
  const header = String(colDef.headerName ?? '').trim().toLowerCase();
  const cellClass = String(colDef.cellClass ?? '').toLowerCase();
  const headerClass = String(colDef.headerClass ?? '').toLowerCase();
  return Boolean(
    colDef.checkboxSelection ||
      colDef.headerCheckboxSelection ||
      colId.includes('selection') ||
      colId.includes('action') ||
      field.includes('action') ||
      header === 'actions' ||
      header === 'عملیات' ||
      cellClass.includes('selection-column') ||
      headerClass.includes('selection-column') ||
      cellClass.includes('action') ||
      headerClass.includes('action')
  );
}

function hasExplicitFixedWidth(column: any): boolean {
  const colDef = column?.getColDef?.() ?? {};
  const minWidth = Number(colDef.minWidth);
  const maxWidth = Number(colDef.maxWidth);
  return Boolean(
    colDef.suppressSizeToFit === true ||
      colDef.resizable === false ||
      (Number.isFinite(minWidth) && minWidth > 0 && Number.isFinite(maxWidth) && maxWidth === minWidth)
  );
}

function getColumnHeaderText(api: any, column: any): string {
  try {
    const displayName = api?.getDisplayNameForColumn?.(column, 'header');
    if (displayName != null && String(displayName).trim()) return String(displayName).trim();
  } catch {
    // Fall back to the column definition below.
  }

  const colDef = column?.getColDef?.() ?? {};
  return String(colDef.headerName ?? colDef.field ?? getColumnId(column)).trim();
}

function getHeaderFont(container?: HTMLElement | null): string {
  if (typeof getComputedStyle !== 'function') return '600 14px sans-serif';
  const sample = container?.querySelector?.('.ag-header-cell-text') as HTMLElement | null | undefined;
  if (!sample) return '600 14px sans-serif';
  const style = getComputedStyle(sample);
  if (style.font) return style.font;
  return [style.fontStyle, style.fontVariant, style.fontWeight, style.fontSize, style.fontFamily]
    .filter(Boolean)
    .join(' ');
}

function getHeaderChromeWidth(container?: HTMLElement | null): number {
  if (typeof getComputedStyle !== 'function') return 56;
  const cell = container?.querySelector?.('.ag-header-cell') as HTMLElement | null | undefined;
  const label = container?.querySelector?.('.ag-header-cell-label') as HTMLElement | null | undefined;
  if (!cell && !label) return 56;

  const numeric = (value: string | undefined) => {
    const parsed = Number.parseFloat(value ?? '0');
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const cellStyle = cell ? getComputedStyle(cell) : undefined;
  const labelStyle = label ? getComputedStyle(label) : undefined;
  const measuredPadding =
    numeric(cellStyle?.paddingInlineStart) +
    numeric(cellStyle?.paddingInlineEnd) +
    numeric(labelStyle?.paddingInlineStart) +
    numeric(labelStyle?.paddingInlineEnd) +
    numeric(labelStyle?.columnGap || labelStyle?.gap);

  // Reserve room for sort, filter and menu affordances even when they are not
  // currently rendered for an off-screen virtualised header.
  return Math.max(48, Math.ceil(measuredPadding + 42));
}

function measureHeaderText(text: string, font: string): number {
  if (!text) return 0;
  if (
    typeof document !== 'undefined' &&
    typeof CanvasRenderingContext2D !== 'undefined'
  ) {
    try {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (context) {
        context.font = font;
        return context.measureText(text).width;
      }
    } catch {
      // Use the deterministic fallback below in non-canvas environments.
    }
  }

  return Array.from(text).reduce((total, character) => {
    const code = character.codePointAt(0) ?? 0;
    return total + (code > 255 ? 8.8 : 7.2);
  }, 0);
}

function enforceReadableHeaderWidths(
  api: any,
  columns: any[],
  protectedIds: Set<string>,
  container?: HTMLElement | null,
): boolean {
  const font = getHeaderFont(container);
  const chromeWidth = getHeaderChromeWidth(container);
  const updates: Array<{ key: string; newWidth: number }> = [];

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
    if (typeof api?.setColumnWidths === 'function') {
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

function isNarrowIdentifierColumn(column: any): boolean {
  const colDef = column?.getColDef?.() ?? {};
  const colId = getColumnId(column).toLowerCase();
  const field = String(colDef.field ?? '').toLowerCase();
  const maxWidth = Number(colDef.maxWidth);
  return Boolean(
    colId === 'id' ||
      colId.endsWith('_id') ||
      colId.endsWith('.id') ||
      field === 'id' ||
      field.endsWith('_id') ||
      (Number.isFinite(maxWidth) && maxWidth > 0 && maxWidth <= 180)
  );
}

function canMeasureContent(column: any, protectedIds: Set<string>): boolean {
  const colId = getColumnId(column);
  if (!colId || protectedIds.has(colId)) return false;
  return !isUtilityColumn(column) && !hasExplicitFixedWidth(column);
}

function canReceiveFillWidth(column: any, protectedIds: Set<string>): boolean {
  const colId = getColumnId(column);
  if (!colId || protectedIds.has(colId)) return false;
  if (column?.getPinned?.()) return false;
  return !isUtilityColumn(column) && !hasExplicitFixedWidth(column) && !isNarrowIdentifierColumn(column);
}

function fillRemainingCenterWidth(
  api: any,
  centerColumns: any[],
  viewportWidth: number,
  protectedIds: Set<string>,
  fallbackWidth: number,
): boolean {
  const currentTotal = getColumnsWidth(centerColumns, fallbackWidth);
  let remaining = Math.floor(viewportWidth - currentTotal);
  if (remaining <= 8) return false;

  const widths = new Map<string, number>();
  let candidates = centerColumns
    .filter((column) => canReceiveFillWidth(column, protectedIds))
    .map((column) => {
      const colId = getColumnId(column);
      const colDef = column?.getColDef?.() ?? {};
      const currentWidth = Number(column?.getActualWidth?.() ?? fallbackWidth);
      const maxWidth = Number(colDef.maxWidth);
      widths.set(colId, currentWidth);
      return {
        column,
        colId,
        maxWidth: Number.isFinite(maxWidth) && maxWidth > 0 ? maxWidth : Number.POSITIVE_INFINITY,
      };
    });

  while (remaining > 1 && candidates.length > 0) {
    const share = Math.max(1, Math.floor(remaining / candidates.length));
    let distributed = 0;
    const nextCandidates: typeof candidates = [];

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

  const updates = Array.from(widths.entries())
    .map(([key, newWidth]) => ({ key, newWidth: Math.round(newWidth) }))
    .filter(({ key, newWidth }) => {
      const column = centerColumns.find((item) => getColumnId(item) === key);
      return newWidth > Number(column?.getActualWidth?.() ?? fallbackWidth);
    });

  if (updates.length === 0) return false;

  try {
    if (typeof api?.setColumnWidths === 'function') {
      api.setColumnWidths(updates, true);
    } else {
      updates.forEach((update, index) => api?.setColumnWidth?.(update.key, update.newWidth, index === updates.length - 1));
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Stable, non-jumpy column layout.
 *
 * This intentionally avoids automatic content auto-sizing during normal grid
 * activity. The previous aggressive auto-fit ran on too many AG Grid events,
 * which made the grid look like it was constantly refreshing. Automatic runs now
 * only fill empty horizontal space. Full content/header auto-size is kept for
 * explicit user actions such as the toolbar/context-menu fit command.
 */
export function scheduleAutoFitGridColumns(
  api: GridApi | null | undefined,
  options: AutoFitGridColumnsOptions = {},
): () => void {
  if (!api) return () => undefined;

  const gridApi = api as any;
  const runtimeKey = api as unknown as object;
  const state = getAutoFitRuntimeState(runtimeKey);
  const now = Date.now();
  const {
    container,
    minColumnWidth = 110,
    reason = 'layout',
    force = false,
    stretchToFill = true,
    minIntervalMs = 0,
    onComplete,
  } = options;

  const measureContent = options.measureContent === true;
  const protectedColumnIds = new Set(Array.from(options.protectedColumnIds ?? [], String));

  if (!force) {
    if (state.running) return () => undefined;
    if (now - state.lastRunAt < minIntervalMs) return () => undefined;
  }

  if (state.frame !== undefined) {
    if (state.pendingMeasureContent && !measureContent && !force) {
      return () => undefined;
    }
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(state.frame);
    state.pendingComplete?.(false);
    state.pendingComplete = undefined;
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

      const columnKey = displayedColumnIds.join(',');
      const protectedKey = Array.from(protectedColumnIds).sort().join(',');
      const signature = `${reason}|${Math.round(viewportWidth)}|${columnKey}|${protectedKey}|${measureContent ? 'measure' : 'fill'}`;

      // ResizeObserver and AG Grid can emit a lot of resize/layout events while a
      // page settles. Ignore tiny width changes so we don't create a render loop.
      if (!force && reason === 'resize' && Math.abs(viewportWidth - state.lastViewportWidth) < 48) {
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
        const contentColumnIds = displayedColumns
          .filter((column) => canMeasureContent(column, protectedColumnIds))
          .map(getColumnId)
          .filter(Boolean);
        if (contentColumnIds.length > 0) {
          try { gridApi.autoSizeColumns?.(contentColumnIds, false); } catch {}
        }
        enforceReadableHeaderWidths(
          gridApi,
          displayedColumns,
          protectedColumnIds,
          container,
        );
      }

      if (stretchToFill) {
        const centerColumns = getDisplayedCenterColumns(gridApi);
        fillRemainingCenterWidth(
          gridApi,
          centerColumns,
          viewportWidth,
          protectedColumnIds,
          minColumnWidth,
        );
      }
    } catch {
      // Column fitting should never break table rendering.
    } finally {
      state.running = false;
      state.frame = undefined;
      state.pendingMeasureContent = false;
      if (state.pendingComplete === onComplete) state.pendingComplete = undefined;
      onComplete?.(completed);
    }
  };

  if (typeof requestAnimationFrame === 'function') {
    state.frame = requestAnimationFrame(run);
  } else {
    run();
  }

  return () => {
    cancelled = true;
    if (state.frame !== undefined && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(state.frame);
    state.frame = undefined;
    state.pendingMeasureContent = false;
    if (state.pendingComplete === onComplete) state.pendingComplete = undefined;
  };
}

// ------------------------------------------------------------