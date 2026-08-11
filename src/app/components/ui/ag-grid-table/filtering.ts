import type { AGGridColumn } from './types';
import type {
  AGGridServerSideFetch,
  AGGridServerSideRequest,
} from './serverSideData';
import { formatJalali, parseJalaliAwareDateValue } from './utils';
import { parseDateTimeValue } from '../../../utils/dateUtils';

export interface AGGridFilterColumnDescriptor<T = unknown> {
  field: string;
  colId: string;
  column: AGGridColumn<T>;
}

export interface FetchAllServerSideRowsOptions {
  pageSize: number;
  quickFilter?: string;
  getExtraRequestContext?: () => Record<string, unknown>;
  maxPages?: number;
  startRow?: number;
  signal?: AbortSignal;
}

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizePersianFilterText(value: unknown): string {
  return String(value ?? '')
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ۀة]/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/إ|أ/g, 'ا')
    .replace(/\u0640/g, '')
    .replace(/[\u200c\u200d]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('fa-IR');
}

function getPathValue(row: unknown, path: string): unknown {
  if (!row || typeof row !== 'object') return undefined;
  if (Object.prototype.hasOwnProperty.call(row, path)) {
    return (row as Record<string, unknown>)[path];
  }

  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, row);
}

export function getColumnFilterValue<T>(
  row: T,
  column: AGGridColumn<T>,
): unknown {
  if (column.valueGetter) {
    try {
      return column.valueGetter({
        data: row,
        node: { data: row },
        getValue: (field: string) => getPathValue(row, field),
      });
    } catch {
      return getPathValue(row, String(column.field));
    }
  }

  return getPathValue(row, String(column.field));
}

function isBlankFilterValue(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

function filterValueKey(value: unknown): string {
  if (isBlankFilterValue(value)) return 'blank:';
  if (value instanceof Date) return `date:${value.getTime()}`;
  if (typeof value === 'number') return `number:${Number.isNaN(value) ? 'nan' : value}`;
  if (typeof value === 'boolean') return `boolean:${value ? '1' : '0'}`;
  if (typeof value === 'string') return `string:${normalizePersianFilterText(value)}`;

  try {
    return `object:${JSON.stringify(value)}`;
  } catch {
    return `object:${String(value)}`;
  }
}

export function getUniqueColumnFilterValues<T>(
  rows: readonly T[],
  column: AGGridColumn<T>,
  locale = 'fa-IR',
): unknown[] {
  const unique = new Map<string, unknown>();

  rows.forEach((row) => {
    const rawValue = getColumnFilterValue(row, column);
    const value = isBlankFilterValue(rawValue) ? null : rawValue;
    const key = filterValueKey(value);
    if (!unique.has(key)) unique.set(key, value);
  });

  const collator = new Intl.Collator(locale, {
    numeric: true,
    sensitivity: 'base',
  });

  return Array.from(unique.values()).sort((left, right) => {
    if (left === null) return 1;
    if (right === null) return -1;
    if (typeof left === 'number' && typeof right === 'number') return left - right;
    if (left instanceof Date && right instanceof Date) return left.getTime() - right.getTime();
    return collator.compare(String(left), String(right));
  });
}

function parseFilterNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const normalized = normalizePersianFilterText(value).replace(/[,٬،]/g, '');
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function compareDates(value: unknown, filterValue: unknown): number | null {
  const left = parseJalaliAwareDateValue(value);
  const right = parseJalaliAwareDateValue(filterValue);
  if (!left || !right) return null;
  const leftTime = left.getTime();
  const rightTime = right.getTime();
  return leftTime === rightTime ? 0 : leftTime < rightTime ? -1 : 1;
}

function matchesTextFilter(value: unknown, model: Record<string, unknown>): boolean {
  const type = String(model.type ?? 'contains');
  const rawFilter = model.filter;
  const blank = isBlankFilterValue(value);
  if (type === 'blank') return blank;
  if (type === 'notBlank') return !blank;

  const cellValue = normalizePersianFilterText(value);
  const filterValue = normalizePersianFilterText(rawFilter);

  switch (type) {
    case 'equals':
      return cellValue === filterValue;
    case 'notEqual':
      return cellValue !== filterValue;
    case 'notContains':
      return !cellValue.includes(filterValue);
    case 'startsWith':
      return cellValue.startsWith(filterValue);
    case 'endsWith':
      return cellValue.endsWith(filterValue);
    case 'contains':
    default:
      return cellValue.includes(filterValue);
  }
}

function matchesNumberFilter(value: unknown, model: Record<string, unknown>): boolean {
  const type = String(model.type ?? 'equals');
  const blank = isBlankFilterValue(value);
  if (type === 'blank') return blank;
  if (type === 'notBlank') return !blank;

  const cellValue = parseFilterNumber(value);
  const filterValue = parseFilterNumber(model.filter);
  const filterTo = parseFilterNumber(model.filterTo);
  if (cellValue === null || filterValue === null) return false;

  switch (type) {
    case 'notEqual':
      return cellValue !== filterValue;
    case 'lessThan':
      return cellValue < filterValue;
    case 'lessThanOrEqual':
      return cellValue <= filterValue;
    case 'greaterThan':
      return cellValue > filterValue;
    case 'greaterThanOrEqual':
      return cellValue >= filterValue;
    case 'inRange':
      return filterTo !== null && cellValue >= filterValue && cellValue <= filterTo;
    case 'equals':
    default:
      return cellValue === filterValue;
  }
}

function normalizeJalaliDate(value: unknown): string | null {
  const parsed = parseJalaliAwareDateValue(value);
  if (!parsed) return null;
  return formatJalali(parsed)
    .replace(/-/g, '/')
    .split('/')
    .map((part) => part.padStart(2, '0'))
    .join('/');
}

function matchesDateFilter(value: unknown, model: Record<string, unknown>): boolean {
  const type = String(model.type ?? 'equals');
  const blank = isBlankFilterValue(value);
  if (type === 'blank') return blank;
  if (type === 'notBlank') return !blank;

  if (typeof model.dateFrom === 'string' && /^\d{4}[/-]\d{1,2}[/-]\d{1,2}$/.test(model.dateFrom)) {
    const cellJalali = normalizeJalaliDate(value);
    const from = model.dateFrom.replace(/-/g, '/');
    const to = typeof model.dateTo === 'string' ? model.dateTo.replace(/-/g, '/') : null;
    if (!cellJalali) return false;

    switch (type) {
      case 'before':
      case 'lessThan':
        return cellJalali < from;
      case 'after':
      case 'greaterThan':
        return cellJalali > from;
      case 'inRange':
        return Boolean(to) && cellJalali >= from && cellJalali <= String(to);
      case 'notEqual':
        return cellJalali !== from;
      case 'equals':
      default:
        return cellJalali === from;
    }
  }

  const comparison = compareDates(value, model.dateFrom ?? model.filter);
  if (comparison === null) return false;
  const comparisonTo = compareDates(value, model.dateTo ?? model.filterTo);

  switch (type) {
    case 'notEqual':
      return comparison !== 0;
    case 'lessThan':
    case 'before':
      return comparison < 0;
    case 'greaterThan':
    case 'after':
      return comparison > 0;
    case 'inRange':
      return comparison >= 0 && comparisonTo !== null && comparisonTo <= 0;
    case 'equals':
    default:
      return comparison === 0;
  }
}

function matchesSetFilter(value: unknown, model: Record<string, unknown>): boolean {
  if (!Array.isArray(model.values)) return true;
  const selectedValues = model.values;
  // An active Set Filter with no selected values must match no rows.
  // Returning true here made the grid look as if Apply / deselect-all did nothing.
  if (selectedValues.length === 0) return false;
  const valueKey = filterValueKey(value);
  const normalizedValue = normalizePersianFilterText(value);

  return selectedValues.some((selectedValue) => {
    if (filterValueKey(selectedValue) === valueKey) return true;
    return normalizePersianFilterText(selectedValue) === normalizedValue;
  });
}

function matchesSingleFilter(value: unknown, model: Record<string, unknown>): boolean {
  const filterType = String(model.filterType ?? '');
  if (filterType === 'set' || Array.isArray(model.values)) return matchesSetFilter(value, model);
  if (filterType === 'number') return matchesNumberFilter(value, model);
  if (filterType === 'date' || 'dateFrom' in model || 'dateTo' in model) {
    return matchesDateFilter(value, model);
  }
  return matchesTextFilter(value, model);
}

function matchesFilter(
  value: unknown,
  rawModel: unknown,
  inheritedFilterType?: string,
): boolean {
  if (!rawModel || typeof rawModel !== 'object' || Array.isArray(rawModel)) return true;
  const model = rawModel as Record<string, unknown>;
  const filterType = String(model.filterType ?? inheritedFilterType ?? '');

  if (Array.isArray(model.filterModels)) {
    return model.filterModels
      .filter(Boolean)
      .every((nestedModel) => matchesFilter(value, nestedModel, filterType));
  }

  const conditions = Array.isArray(model.conditions)
    ? model.conditions
    : [model.condition1, model.condition2].filter(Boolean);

  if (conditions.length > 0) {
    const results = conditions.map((condition) =>
      matchesFilter(value, condition, filterType),
    );
    return String(model.operator ?? 'AND').toUpperCase() === 'OR'
      ? results.some(Boolean)
      : results.every(Boolean);
  }

  return matchesSingleFilter(
    value,
    filterType && !model.filterType ? { ...model, filterType } : model,
  );
}

function appendQuickFilterValues(
  value: unknown,
  parts: string[],
  seen: WeakSet<object>,
  depth = 0,
): void {
  if (value === null || value === undefined || depth > 5) return;
  if (value instanceof Date) {
    parts.push(value.toISOString());
    return;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    parts.push(String(value));
    return;
  }
  if (typeof value !== 'object') return;
  if (seen.has(value)) return;
  seen.add(value);

  if (Array.isArray(value)) {
    value.forEach((item) => appendQuickFilterValues(item, parts, seen, depth + 1));
    return;
  }

  Object.values(value as Record<string, unknown>).forEach((item) =>
    appendQuickFilterValues(item, parts, seen, depth + 1),
  );
}

function buildRowQuickFilterText<T>(
  row: T,
  columns: readonly AGGridFilterColumnDescriptor<T>[],
): string {
  const parts: string[] = [];
  appendQuickFilterValues(row, parts, new WeakSet<object>());

  columns.forEach(({ column }) => {
    const rawValue = getColumnFilterValue(row, column);
    appendQuickFilterValues(rawValue, parts, new WeakSet<object>());

    // Reuse a column's text normalizer for quick search too. This is important
    // for values such as Iranian plates where the displayed form can contain
    // Persian digits, spaces and separators while the canonical value does not.
    const textFormatter = column.filterParams?.textFormatter;
    if (typeof textFormatter === 'function') {
      try {
        appendQuickFilterValues(
          textFormatter(String(rawValue ?? '')),
          parts,
          new WeakSet<object>(),
        );
      } catch {
        // Keep the raw value searchable when a custom formatter rejects it.
      }
    }

    if (!column.valueFormatter) return;
    try {
      const formattedValue = column.valueFormatter({
        value: rawValue,
        data: row,
        node: { data: row },
      } as any);
      appendQuickFilterValues(formattedValue, parts, new WeakSet<object>());
    } catch {
      // A formatter may depend on a live AG Grid node/API. Raw values still remain searchable.
    }
  });

  return normalizePersianFilterText(parts.join(' '));
}

/**
 * AG Grid-style quick search across the complete row payload and every table
 * column (including valueGetter/valueFormatter output). Every query token must
 * be present somewhere in the row, matching AG Grid quick-filter semantics.
 */
export function applyAGGridQuickFilter<T>(
  rows: readonly T[],
  quickFilter: string | null | undefined,
  columns: readonly AGGridFilterColumnDescriptor<T>[],
): T[] {
  const normalizedQuery = normalizePersianFilterText(quickFilter);
  if (!normalizedQuery) return Array.from(rows);
  const terms = normalizedQuery.split(' ').filter(Boolean);

  return rows.filter((row) => {
    const rowText = buildRowQuickFilterText(row, columns);
    return terms.every((term) => rowText.includes(term));
  });
}

export function applyAGGridFilterModel<T>(
  rows: readonly T[],
  filterModel: Record<string, unknown> | null | undefined,
  columns: readonly AGGridFilterColumnDescriptor<T>[],
): T[] {
  if (!filterModel || Object.keys(filterModel).length === 0) return Array.from(rows);

  const byId = new Map<string, AGGridColumn<T>>();
  columns.forEach(({ field, colId, column }) => {
    byId.set(colId, column);
    byId.set(field, column);
  });

  return rows.filter((row) =>
    Object.entries(filterModel).every(([columnId, model]) => {
      const column = byId.get(columnId);
      const value = column
        ? getColumnFilterValue(row, column)
        : getPathValue(row, columnId);
      return matchesFilter(value, model);
    }),
  );
}

export async function fetchAllServerSideRows<T>(
  fetchRows: AGGridServerSideFetch<T>,
  options: FetchAllServerSideRowsOptions,
): Promise<T[]> {
  const pageSize = Math.max(1, Math.floor(options.pageSize));
  const maxPages = Math.max(1, options.maxPages ?? 10_000);
  const allRows: T[] = [];
  let skip = Math.max(0, Math.floor(options.startRow ?? 0));
  let previousSignature = '';

  for (let pageIndex = 0; pageIndex < maxPages; pageIndex += 1) {
    if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const request: AGGridServerSideRequest = {
      startRow: skip,
      endRow: skip + pageSize,
      page: Math.floor(skip / pageSize) + 1,
      pageSize,
      skip,
      limit: pageSize,
      offset: skip,
      sortModel: [],
      filterModel: {},
      quickFilter: options.quickFilter,
      groupKeys: [],
      rowGroupCols: [],
      valueCols: [],
      pivotCols: [],
      pivotMode: false,
      ...options.getExtraRequestContext?.(),
      purpose: 'derived-cache',
      signal: options.signal,
    };

    const response = await fetchRows(request);
    const rows = Array.isArray(response.rows) ? response.rows : [];
    if (rows.length === 0) break;

    const signature = rows
      .slice(0, 3)
      .map((row) => {
        try {
          return JSON.stringify(row);
        } catch {
          return String(row);
        }
      })
      .join('|');

    if (pageIndex > 0 && signature && signature === previousSignature) break;
    previousSignature = signature;
    allRows.push(...rows);

    const totalRows = Number(response.totalRows);
    const hasReportedTotal = Number.isFinite(totalRows) && totalRows >= 0;
    const hasExactTotal =
      hasReportedTotal && response.meta?.totalRowsExact === true;

    const loadedEnd = skip + rows.length;
    if (hasExactTotal && loadedEnd >= totalRows) break;

    skip = loadedEnd;
    if (hasReportedTotal && totalRows > loadedEnd) continue;
    if (rows.length < pageSize) break;
  }

  return allRows;
}

export interface AGGridLocalServerSideResult<T> {
  rows: Array<T | Record<string, unknown>>;
  totalRows: number;
}

function resolveDescriptor<T>(
  columnId: string,
  columns: readonly AGGridFilterColumnDescriptor<T>[],
): AGGridFilterColumnDescriptor<T> | undefined {
  return columns.find(
    (descriptor) => descriptor.colId === columnId || descriptor.field === columnId,
  );
}

function compareLocalValues(left: unknown, right: unknown): number {
  if (left === right) return 0;
  if (isBlankFilterValue(left)) return 1;
  if (isBlankFilterValue(right)) return -1;

  const leftNumber = parseFilterNumber(left);
  const rightNumber = parseFilterNumber(right);
  if (leftNumber !== null && rightNumber !== null) return leftNumber - rightNumber;

  const leftDate = parseDateTimeValue(left);
  const rightDate = parseDateTimeValue(right);
  if (leftDate && rightDate) return leftDate.getTime() - rightDate.getTime();

  return normalizePersianFilterText(left).localeCompare(
    normalizePersianFilterText(right),
    'fa-IR',
    { numeric: true, sensitivity: 'base' },
  );
}

export function applyAGGridSortModel<T>(
  rows: readonly T[],
  sortModel: readonly { colId: string; sort: 'asc' | 'desc' }[] | null | undefined,
  columns: readonly AGGridFilterColumnDescriptor<T>[],
): T[] {
  if (!sortModel || sortModel.length === 0) return Array.from(rows);

  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      for (const sort of sortModel) {
        const descriptor = resolveDescriptor(sort.colId, columns);
        const leftValue = descriptor
          ? getColumnFilterValue(left.row, descriptor.column)
          : getPathValue(left.row, sort.colId);
        const rightValue = descriptor
          ? getColumnFilterValue(right.row, descriptor.column)
          : getPathValue(right.row, sort.colId);
        const comparison = compareLocalValues(leftValue, rightValue);
        if (comparison !== 0) return sort.sort === 'desc' ? -comparison : comparison;
      }
      return left.index - right.index;
    })
    .map(({ row }) => row);
}

function resolveRowGroupColumnId(rawColumn: unknown): string {
  if (!rawColumn || typeof rawColumn !== 'object') return '';
  const column = rawColumn as Record<string, unknown>;
  return String(column.field ?? column.id ?? column.colId ?? '');
}

function groupKey(value: unknown): string {
  return isBlankFilterValue(value) ? '' : String(value);
}

function readGroupingValue<T>(
  row: T,
  columnId: string,
  columns: readonly AGGridFilterColumnDescriptor<T>[],
): unknown {
  const descriptor = resolveDescriptor(columnId, columns);
  return descriptor
    ? getColumnFilterValue(row, descriptor.column)
    : getPathValue(row, columnId);
}

interface AGGridLocalValueColumn {
  sourceId: string;
  resultKeys: string[];
  aggFunc: string;
}

function resolveLocalValueColumn(rawColumn: unknown): AGGridLocalValueColumn | null {
  if (!rawColumn || typeof rawColumn !== 'object') return null;
  const column = rawColumn as Record<string, unknown>;
  const field = String(column.field ?? '').trim();
  const colId = String(column.id ?? column.colId ?? '').trim();
  const sourceId = field || colId;
  const aggFunc = String(column.aggFunc ?? '').trim();
  if (!sourceId || !aggFunc) return null;

  return {
    sourceId,
    resultKeys: Array.from(new Set([field, colId].filter(Boolean))),
    aggFunc,
  };
}

function aggregateLocalValues(values: readonly unknown[], aggFunc: string): unknown {
  const normalizedAggFunc = aggFunc.trim();
  const presentValues = values.filter((value) => !isBlankFilterValue(value));

  if (normalizedAggFunc === 'count') return presentValues.length;
  if (normalizedAggFunc === 'first') return presentValues.length > 0 ? presentValues[0] : null;
  if (normalizedAggFunc === 'last') return presentValues.length > 0 ? presentValues[presentValues.length - 1] : null;

  const numericValues = presentValues
    .map((value) => parseFilterNumber(value))
    .filter((value): value is number => value !== null && Number.isFinite(value));

  if (normalizedAggFunc === 'sum') {
    return numericValues.reduce((total, value) => total + value, 0);
  }
  if (normalizedAggFunc === 'avg' || normalizedAggFunc === 'avgRounded') {
    if (numericValues.length === 0) return null;
    const average = numericValues.reduce((total, value) => total + value, 0) / numericValues.length;
    return normalizedAggFunc === 'avgRounded' ? Math.round(average) : average;
  }
  if (normalizedAggFunc === 'min') {
    if (numericValues.length > 0) return Math.min(...numericValues);
    if (presentValues.length === 0) return null;
    return presentValues.reduce((minimum, value) =>
      compareLocalValues(value, minimum) < 0 ? value : minimum,
    );
  }
  if (normalizedAggFunc === 'max') {
    if (numericValues.length > 0) return Math.max(...numericValues);
    if (presentValues.length === 0) return null;
    return presentValues.reduce((maximum, value) =>
      compareLocalValues(value, maximum) > 0 ? value : maximum,
    );
  }

  return null;
}

function applyLocalGroupAggregations<T>(
  target: Record<string, unknown>,
  rows: readonly T[],
  rawValueCols: readonly unknown[],
  columns: readonly AGGridFilterColumnDescriptor<T>[],
  protectedKeys: ReadonlySet<string>,
): void {
  rawValueCols
    .map(resolveLocalValueColumn)
    .filter((column): column is AGGridLocalValueColumn => Boolean(column))
    .forEach((valueColumn) => {
      const values = rows.map((row) =>
        readGroupingValue(row, valueColumn.sourceId, columns),
      );
      const aggregatedValue = aggregateLocalValues(values, valueColumn.aggFunc);
      valueColumn.resultKeys.forEach((key) => {
        if (!protectedKeys.has(key)) target[key] = aggregatedValue;
      });
    });
}

/**
 * Applies AG Grid's SSRM request contract in memory. This compatibility layer is
 * used when the existing backend only supports offset pagination and does not
 * implement AG Grid filter/sort/group DTOs. Pagination is applied last, after
 * filtering and grouping, so one logical group is never duplicated per page.
 */
export function applyAGGridServerSideRequestLocally<T>(
  rows: readonly T[],
  request: {
    skip: number;
    limit: number;
    filterModel?: Record<string, unknown>;
    quickFilter?: string;
    sortModel?: readonly { colId: string; sort: 'asc' | 'desc' }[];
    rowGroupCols?: readonly unknown[];
    groupKeys?: readonly string[];
    valueCols?: readonly unknown[];
  },
  columns: readonly AGGridFilterColumnDescriptor<T>[],
): AGGridLocalServerSideResult<T> {
  const quickFilteredRows = applyAGGridQuickFilter(rows, request.quickFilter, columns);
  const filteredRows = applyAGGridFilterModel(quickFilteredRows, request.filterModel, columns);
  const rowGroupCols = Array.isArray(request.rowGroupCols) ? request.rowGroupCols : [];
  const valueCols = Array.isArray(request.valueCols) ? request.valueCols : [];
  const route = Array.isArray(request.groupKeys) ? request.groupKeys : [];

  let scopedRows = filteredRows;
  for (let level = 0; level < route.length && level < rowGroupCols.length; level += 1) {
    const columnId = resolveRowGroupColumnId(rowGroupCols[level]);
    const expectedKey = String(route[level] ?? '');
    scopedRows = scopedRows.filter(
      (row) => groupKey(readGroupingValue(row, columnId, columns)) === expectedKey,
    );
  }

  const currentLevel = route.length;
  if (currentLevel < rowGroupCols.length) {
    const columnId = resolveRowGroupColumnId(rowGroupCols[currentLevel]);
    const groups = new Map<string, { value: unknown; childCount: number; rows: T[] }>();

    scopedRows.forEach((row) => {
      const value = readGroupingValue(row, columnId, columns);
      const key = groupKey(value);
      const existing = groups.get(key);
      if (existing) {
        existing.childCount += 1;
        existing.rows.push(row);
      } else {
        groups.set(key, {
          value: isBlankFilterValue(value) ? null : value,
          childCount: 1,
          rows: [row],
        });
      }
    });

    let groupRows: Array<Record<string, unknown>> = Array.from(groups.entries()).map(([key, group]) => {
      const groupRow: Record<string, unknown> = {
        [columnId]: group.value,
        __agGridGroupKey: key,
        __agGridGroupId: `group:${[...route, key].map(encodeURIComponent).join('/')}`,
        __agGridChildCount: group.childCount,
      };
      applyLocalGroupAggregations(
        groupRow,
        group.rows,
        valueCols,
        columns,
        new Set([columnId]),
      );
      return groupRow;
    });

    const groupSort = request.sortModel?.find(
      (sort) => sort.colId === columnId || resolveDescriptor(sort.colId, columns)?.field === columnId,
    );
    groupRows = groupRows.sort((left, right) => {
      const comparison = compareLocalValues(left[columnId], right[columnId]);
      return groupSort?.sort === 'desc' ? -comparison : comparison;
    });

    const start = Math.max(0, request.skip);
    const end = start + Math.max(1, request.limit);
    return { rows: groupRows.slice(start, end), totalRows: groupRows.length };
  }

  const sortedRows = applyAGGridSortModel(scopedRows, request.sortModel, columns);
  const start = Math.max(0, request.skip);
  const end = start + Math.max(1, request.limit);
  return { rows: sortedRows.slice(start, end), totalRows: sortedRows.length };
}

