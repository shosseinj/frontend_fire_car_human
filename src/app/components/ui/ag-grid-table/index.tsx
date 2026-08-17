"use client";

import "./agGridTable.css";
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { AgGridReact } from "ag-grid-react";
import type {
  GridReadyEvent,
  GridApi,
  SideBarDef,
  ValueFormatterParams,
  GetContextMenuItemsParams,
  ColDef,
  ICellRendererParams,
  GridOptions,
} from "ag-grid-community";
import {
  Search,
  Sigma,
  Download,
  Upload,
  RefreshCw,
  BarChart3,
  TrendingUp,
  Zap,
  Table2,
  X,
  AlertTriangle,
  Columns3,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";


import type {
  AGGridColumn,
  AGGridTableProps,
  SelectionAggregationMetrics,
  UseAGGridDataOptions,
  AGGridTableFontFamily,
  AGGridTableFontSizePreset,
  AGGridTableFontSettings,
} from "./types";
import {
  createActionResult,
  type AGGridTableAction,
  type AGGridTableController,
} from "./gridActions";
import {
  toPersianDigits,
  getPersianLocaleText,
  avgRoundedAggFunc,
  formatRawNumericGroupKey,
  isIdentifierColumn,
  compareIdentifierValues,
  isNationalCodeColumn,
  isRawNumericGroupColumnDef,
  createJalaliDateFilter,
  computeSelectionMetrics,
  computeFormulaOnRange,
  formatJalali,
  scheduleAutoFitGridColumns,
} from "./utils";
import { getBrowserStorage, useDebouncedValue } from "./hooks";
import {
  applyAGGridFilterModel,
  applyAGGridServerSideRequestLocally,
  AG_GRID_SERVER_SIDE_PIVOT_FIELD_SEPARATOR,
  fetchAllServerSideRows,
  getUniqueColumnFilterValues,
  normalizePersianFilterText,
  type AGGridFilterColumnDescriptor,
} from "./filtering";
import { AGGridErrorBoundary } from "./ErrorBoundary";
import {
  compareDateTimeValues,
  formatBrowserLocalDateTime,
  parseDateTimeValue,
} from "../../../utils/dateUtils";
import { UI_SCALE_EVENT } from "../../../utils/uiScale";

const AG_GRID_TABLE_FONT_FAMILIES: Array<{
  value: AGGridTableFontFamily;
  labelFa: string;
  labelEn: string;
  stack: string;
}> = [
  {
    value: "vazirLightUi",
    labelFa: "Vazir Light UI",
    labelEn: "Vazir Light UI",
    stack:
      '"Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif',
  },
  {
    value: "vazir",
    labelFa: "Vazir",
    labelEn: "Vazir",
    stack: '"Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif',
  },
  {
    value: "vazirmatn",
    labelFa: "Vazirmatn",
    labelEn: "Vazirmatn",
    stack: '"Vazirmatn", "Vazir", Tahoma, Arial, system-ui, sans-serif',
  },
  {
    value: "tahoma",
    labelFa: "Tahoma",
    labelEn: "Tahoma",
    stack: "Tahoma, Arial, system-ui, sans-serif",
  },
  {
    value: "system",
    labelFa: "System UI",
    labelEn: "System UI",
    stack:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
  },
  {
    value: "iransans",
    labelFa: "IRANSans",
    labelEn: "IRANSans",
    stack: 'IRANSans, "Vazir Light UI", "Vazir", Tahoma, Arial, sans-serif',
  },
  {
    value: "estedad",
    labelFa: "Estedad",
    labelEn: "Estedad",
    stack: 'Estedad, "Vazir Light UI", "Vazir", Tahoma, Arial, sans-serif',
  },
  {
    value: "shabnam",
    labelFa: "Shabnam",
    labelEn: "Shabnam",
    stack: 'Shabnam, "Vazir Light UI", "Vazir", Tahoma, Arial, sans-serif',
  },
  {
    value: "samim",
    labelFa: "Samim",
    labelEn: "Samim",
    stack: 'Samim, "Vazir Light UI", "Vazir", Tahoma, Arial, sans-serif',
  },
];

const AG_GRID_TABLE_FONT_SIZE_PRESETS: Array<{
  value: AGGridTableFontSizePreset;
  labelFa: string;
  labelEn: string;
  px: number;
}> = [
  { value: "small", labelFa: "کوچک", labelEn: "Small", px: 14 },
  { value: "standard", labelFa: "استاندارد", labelEn: "Standard", px: 16 },
  { value: "large", labelFa: "بزرگ", labelEn: "Large", px: 17 },
  { value: "extraLarge", labelFa: "خیلی بزرگ", labelEn: "Extra large", px: 18 },
];

const normalizeFontFamily = (
  value: AGGridTableFontFamily | string | undefined | null,
): AGGridTableFontFamily | string => {
  if (!value) return "vazirLightUi";
  const match = AG_GRID_TABLE_FONT_FAMILIES.find(
    (font) => font.value === value,
  );
  return match?.value ?? value;
};

const resolveFontStack = (
  value: AGGridTableFontFamily | string | undefined | null,
): string => {
  const normalized = normalizeFontFamily(value);
  const match = AG_GRID_TABLE_FONT_FAMILIES.find(
    (font) => font.value === normalized,
  );
  if (match) return match.stack;
  const raw = String(normalized).trim();
  return raw.includes(",")
    ? raw
    : `${raw}, "Vazir Light UI", "Vazir", Tahoma, Arial, system-ui, sans-serif`;
};

const normalizeFontSize = (
  value: AGGridTableFontSizePreset | number | string | undefined | null,
): AGGridTableFontSizePreset | number | string => {
  if (value === null || value === undefined || value === "") return "standard";
  if (typeof value === "number") return Math.min(22, Math.max(12, value));
  const preset = AG_GRID_TABLE_FONT_SIZE_PRESETS.find(
    (item) => item.value === value,
  );
  if (preset) return preset.value;
  const numeric = Number.parseFloat(String(value).replace("px", "").trim());
  if (Number.isFinite(numeric)) return Math.min(22, Math.max(12, numeric));
  return "standard";
};

const resolveFontSizePx = (
  value: AGGridTableFontSizePreset | number | string | undefined | null,
): number => {
  const normalized = normalizeFontSize(value);
  if (typeof normalized === "number") return normalized;
  const preset = AG_GRID_TABLE_FONT_SIZE_PRESETS.find(
    (item) => item.value === normalized,
  );
  return preset?.px ?? 16;
};

const mapGridErrorMessage = (
  message: string | undefined,
  isFa: boolean,
): string => {
  if (!isFa) return message || "Unable to render table";
  const raw = message || "";
  const normalized = raw.toLowerCase();
  if (
    normalized.includes("failed to fetch") ||
    normalized.includes("network") ||
    normalized.includes("fetch")
  ) {
    return "خطا در دریافت اطلاعات. لطفاً اتصال اینترنت یا وضعیت سرور را بررسی کنید و دوباره تلاش کنید.";
  }
  if (normalized.includes("timeout") || normalized.includes("aborted")) {
    return "زمان دریافت اطلاعات به پایان رسید. لطفاً دوباره تلاش کنید.";
  }
  if (normalized.includes("401"))
    return "برای مشاهده این اطلاعات باید وارد حساب کاربری شوید.";
  if (normalized.includes("403"))
    return "شما دسترسی کافی برای مشاهده این اطلاعات ندارید.";
  if (normalized.includes("404")) return "اطلاعات درخواستی پیدا نشد.";
  if (/\b5\d\d\b/.test(normalized))
    return "خطای داخلی سرور رخ داده است. لطفاً کمی بعد دوباره تلاش کنید.";
  if (!raw || /[A-Za-z]{3,}/.test(raw))
    return "در نمایش اطلاعات خطایی رخ داد. لطفاً دوباره تلاش کنید.";
  return raw;
};
import {
  createDatedExportFileName,
  sanitizeExportFileName,
} from "./exportUtils";
import {
  applyGridStateSnapshot,
  clearGridState,
  createGridStateSnapshot,
  createGridStateStorageKey,
  resetGridRuntimeState,
  restoreGridState,
  saveGridState,
} from "./gridPersistence";
import {
  createGridViewsStorageKey,
  deleteGridView,
  exportGridViews,
  importGridViews,
  listGridViews,
  mergeGridViews,
  upsertGridView,
  type StoredGridView,
} from "./gridViews";
import {
  validateAGGridConfig,
  formatValidationWarnings,
} from "./gridValidation";
import {
  createAGGridTelemetryEmitter,
  createTelemetryTableId,
  evaluateAGGridPerformanceBudget,
  type AGGridPerformanceWarning,
} from "./gridTelemetry";
import {
  getRuntimeNow,
  isBrowserRuntime,
  hasResizeObserverSupport,
  registerAGGridTableModules,
  ensureAGGridChartsModule,
  scheduleAGGridAnimationFrame,
  validateAGGridRuntimeIntegration,
  formatRuntimeIntegrationIssues,
  type AGGridRuntimeIntegrationIssue,
} from "./agGridRuntime";
import {
  createAGGridServerSideDatasource,
  evaluateAGGridLargeDataReadiness,
  formatLargeDataReadinessIssues,
  type AGGridLargeDataReadinessIssue,
  type AGGridServerSideRequest,
} from "./serverSideData";

import {
  configureAGGridEnterpriseLicense,
  isAGGridEnterpriseLicenseConfigured,
} from "./agGridLicense";
import {
  createAGGridTableCSSVariables,
  evaluateAGGridTableDesignReadiness,
  formatDesignReadinessIssues,
  getAGGridTableThemeClassName,
  resolveAGGridTableDesignOptions,
  type AGGridTableDesignIssue,
  type AGGridTableVisualDensity,
} from "./designSystem";

const LazyPivotView = React.lazy(async () => {
  const module = await import("./components");
  return {
    default: module.PivotView as React.ComponentType<any>,
  };
});

// ============================================================
// IMPORT از backendIntegration
// ============================================================
import {
  createBackendIntegrationContext,
  evaluateAGGridBackendIntegrationReadiness,
  formatBackendIntegrationIssues,
  createBackendPreferencesAdapter,
  type AGGridBackendIntegrationIssue,
} from "./backendIntegration";

// ============================================================
// ✅ تنظیم لایسنس و ثبت ماژول‌ها - اصلاح‌شده
// ============================================================

configureAGGridEnterpriseLicense();

// ✅ ثبت ماژول‌ها با استفاده از تابع اصلاح‌شده
// این تابع در agGridRuntime.ts اصلاح شده و PivotModule را به‌درستی ثبت می‌کند
registerAGGridTableModules();

// تابع کمکی برای دریافت مقدار نمونه

function normalizeColumnSearchText(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[ي]/g, "ی")
    .replace(/[ك]/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/[ًٌٍَُِّْ]/g, "")
    .trim();
}

function getColumnSearchTokens(query: string): string[] {
  return Array.from(
    new Set(
      normalizeColumnSearchText(query)
        .split(/[\s،,;؛|/\\]+/g)
        .map((term) => term.trim())
        .filter(Boolean),
    ),
  );
}

function sameStringArray(left: string[], right: string[]): boolean {
  if (left === right) return true;
  if (left.length !== right.length) return false;
  return left.every((value, index) => value === right[index]);
}

function resolveAGColumn(api: any, candidate: unknown): any | null {
  const key = String(candidate ?? "");
  if (!api || !key) return null;

  const direct = api.getColumn?.(key);
  if (direct) return direct;

  const normalizedKey = normalizeColumnSearchText(key);
  const columns = api.getColumns?.() ?? [];
  return (
    columns.find((column: any) => {
      const colDef = column?.getColDef?.() ?? {};
      const colId = String(column?.getColId?.() ?? colDef.colId ?? "");
      const field = String(colDef.field ?? "");
      const headerName = String(colDef.headerName ?? "");
      return (
        colId === key ||
        field === key ||
        String(colDef.colId ?? "") === key ||
        normalizeColumnSearchText(colId) === normalizedKey ||
        normalizeColumnSearchText(field) === normalizedKey ||
        normalizeColumnSearchText(headerName) === normalizedKey
      );
    }) ?? null
  );
}

function getAGColumnId(column: any): string | null {
  if (!column) return null;
  return (
    String(
      column.getColId?.() ??
        column.getColDef?.()?.colId ??
        column.getColDef?.()?.field ??
        "",
    ) || null
  );
}

function resolveStableColumnId<T>(
  columns: AGGridColumn<T>[],
  column: AGGridColumn<T>,
  index: number,
): string {
  const raw = column as AGGridColumn<T> & Record<string, any>;
  const explicitColId = raw.colId;
  if (
    explicitColId !== undefined &&
    explicitColId !== null &&
    String(explicitColId).trim()
  ) {
    return String(explicitColId);
  }

  const field = String(column.field ?? `column_${index}`);
  const duplicateCount = columns.filter(
    (candidate) => String(candidate.field ?? "") === field,
  ).length;
  if (duplicateCount <= 1) return field;

  const occurrenceIndex =
    columns
      .slice(0, index + 1)
      .filter((candidate) => String(candidate.field ?? "") === field).length -
    1;
  return occurrenceIndex === 0 ? field : `${field}__${occurrenceIndex + 1}`;
}

function findColumnSearchColumn(
  api: any,
  option: { field: string; colId?: string; label?: string } | undefined,
): any | null {
  if (!api || !option) return null;
  return (
    resolveAGColumn(api, option.colId) ??
    resolveAGColumn(api, option.field) ??
    resolveAGColumn(api, option.label)
  );
}

function isActionColumnDefinition<T>(column: AGGridColumn<T>): boolean {
  const raw = column as AGGridColumn<T> & Record<string, any>;
  const header = normalizeColumnSearchText(raw.headerName);
  const field = normalizeColumnSearchText(raw.field);
  const colId = normalizeColumnSearchText(raw.colId);
  const type = Array.isArray(raw.type)
    ? raw.type.map(normalizeColumnSearchText).join(" ")
    : normalizeColumnSearchText(raw.type);
  const hasRenderer = Boolean(raw.cellRenderer);
  const valueSignals = [field, colId, header, type].join(" ");
  const actionTerms = [
    "action",
    "actions",
    "operation",
    "operations",
    "button",
    "buttons",
    "عملیات",
    "اکشن",
    "دکمه",
    "جزئیات",
    "detail",
    "details",
    "tools",
    "tool",
  ];

  if (
    raw.isActionColumn === true ||
    raw.actionColumn === true ||
    raw.excludeFromPivot === true
  )
    return true;
  if (
    type
      .split(/\s+/)
      .some((part) =>
        [
          "action",
          "actions",
          "operation",
          "operations",
          "button",
          "buttons",
        ].includes(part),
      )
  )
    return true;
  if (
    actionTerms.some((term) =>
      valueSignals.includes(normalizeColumnSearchText(term)),
    )
  )
    return true;
  if (
    hasRenderer &&
    !raw.valueGetter &&
    !raw.aggFunc &&
    (field === "" ||
      actionTerms.some((term) =>
        header.includes(normalizeColumnSearchText(term)),
      ))
  )
    return true;
  return false;
}

function getPathValue(row: unknown, path: string): unknown {
  if (!row || typeof row !== "object") return undefined;
  const record = row as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(record, path)) return record[path];
  return path.split(".").reduce<unknown>((current, key) => {
    if (!current || typeof current !== "object") return undefined;
    return (current as Record<string, unknown>)[key];
  }, row);
}

function getSampleValue<T>(rows: T[], column: AGGridColumn<T>): unknown {
  for (const row of rows) {
    let value: unknown;
    if (column.valueGetter) {
      try {
        value = column.valueGetter({
          data: row,
          node: { data: row, group: false },
          getValue: (field: string) => getPathValue(row, field),
        });
      } catch {
        value = getPathValue(row, String(column.field));
      }
    } else {
      value = getPathValue(row, String(column.field));
    }
    if (value !== null && value !== undefined && value !== "") return value;
  }
  return undefined;
}

function getColumnFieldType<T>(column: AGGridColumn<T>, rows: T[]) {
  // Strong identifier semantics override numeric-looking samples (and even a
  // stale explicit numeric type) so meaningful leading zeroes are never lost.
  if (isIdentifierColumn(column)) return "identifier";
  if (column.fieldType) return column.fieldType;
  if (column.isDateField || column.filter === "jalaliDate") return "jalaliDate";

  const sample = getSampleValue(rows, column);
  if (sample instanceof Date) return "date";
  if (typeof sample === "number") return "number";
  if (typeof sample === "boolean") return "boolean";
  return "text";
}

function readGroupAggregateValue(
  params: any,
  stableColId: string,
  field: string,
): { found: boolean; value?: unknown } {
  const rowData = params?.data as Record<string, unknown> | undefined;
  const aggData = params?.node?.aggData as Record<string, unknown> | undefined;
  const isGroupRow = Boolean(
    params?.node?.group ||
      rowData?.__agGridGroupId ||
      Object.prototype.hasOwnProperty.call(rowData ?? {}, "__agGridGroupKey"),
  );
  if (!isGroupRow) return { found: false };

  for (const source of [aggData, rowData]) {
    if (!source) continue;
    for (const key of [stableColId, field]) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        return { found: true, value: source[key] };
      }
    }
  }
  return { found: false };
}

interface RowGroupCellRendererProps<T extends Record<string, unknown>>
  extends ICellRendererParams<T> {
  isFa?: boolean;
}

function RowGroupCellRenderer<T extends Record<string, unknown>>({
  node,
  value,
  valueFormatted,
  isFa = true,
}: RowGroupCellRendererProps<T>) {
  const [expanded, setExpanded] = useState(Boolean(node.expanded));

  useEffect(() => {
    const syncExpandedState = () => setExpanded(Boolean(node.expanded));
    node.addEventListener("expandedChanged", syncExpandedState);
    syncExpandedState();

    return () => {
      node.removeEventListener("expandedChanged", syncExpandedState);
    };
  }, [node]);

  if (!node.group) return null;

  const level = Math.max(0, node.level ?? 0);
  const groupColumnDef = (
    node.rowGroupColumn?.getColDef?.() ?? {}
  ) as Record<string, unknown>;
  const isNationalCodeGroup =
    groupColumnDef.__agGridNationalCode === true ||
    isNationalCodeColumn(groupColumnDef);
  const useRawNumericGroupKey = isRawNumericGroupColumnDef(groupColumnDef);
  const rawLabel = useRawNumericGroupKey
    ? formatRawNumericGroupKey(node.key ?? value, {
        nationalCode: isNationalCodeGroup,
      })
    : valueFormatted ?? value ?? node.key ?? "";
  const label =
    rawLabel === null || rawLabel === undefined || rawLabel === ""
      ? isFa
        ? "بدون عنوان"
        : "Untitled"
      : String(rawLabel);
  const childCount =
    typeof node.allChildrenCount === "number"
      ? node.allChildrenCount
      : (node.childrenAfterFilter?.length ?? 0);
  const actionLabel = expanded
    ? isFa
      ? `بستن گروه ${label}`
      : `Collapse group ${label}`
    : isFa
      ? `باز کردن گروه ${label}`
      : `Expand group ${label}`;

  const groupStyle = {
    "--ag-grid-table-group-level": String(level),
  } as React.CSSProperties;

  return (
    <div
      className="ag-grid-table-group-row-content"
      data-group-level={level}
      style={groupStyle}
    >
      <button
        type="button"
        className={`ag-grid-table-group-toggle${expanded ? " is-expanded" : ""}`}
        aria-label={actionLabel}
        aria-expanded={expanded}
        title={actionLabel}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          const nextExpanded = !node.expanded;
          setExpanded(nextExpanded);
          node.setExpanded(nextExpanded);
        }}
        onDoubleClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.stopPropagation();
          }
        }}
      >
        {expanded ? (
          <ChevronDown aria-hidden="true" />
        ) : isFa ? (
          <ChevronLeft aria-hidden="true" />
        ) : (
          <ChevronRight aria-hidden="true" />
        )}
      </button>
      <span className="ag-grid-table-group-label" title={label}>
        {label}
      </span>
      <span
        className="ag-grid-table-group-count"
        aria-label={isFa ? `${childCount} رکورد` : `${childCount} records`}
      >
        {isFa ? toPersianDigits(childCount) : childCount}
      </span>
    </div>
  );
}

interface MasterDetailExpandCellRendererProps<T extends Record<string, unknown>>
  extends ICellRendererParams<T> {
  isFa?: boolean;
}

function MasterDetailExpandCellRenderer<T extends Record<string, unknown>>({
  node,
  isFa = true,
}: MasterDetailExpandCellRendererProps<T>) {
  const [expanded, setExpanded] = useState(Boolean(node.expanded));

  useEffect(() => {
    const syncExpandedState = () => setExpanded(Boolean(node.expanded));
    node.addEventListener("expandedChanged", syncExpandedState);
    syncExpandedState();

    return () => {
      node.removeEventListener("expandedChanged", syncExpandedState);
    };
  }, [node]);

  const isMasterRow = Boolean((node as typeof node & { master?: boolean }).master);
  if (!isMasterRow) return null;

  const label = expanded
    ? isFa
      ? "بستن جزئیات"
      : "Collapse details"
    : isFa
      ? "نمایش جزئیات"
      : "Expand details";

  return (
    <button
      type="button"
      className={`ag-grid-table-detail-expander-button${expanded ? " is-expanded" : ""}`}
      aria-label={label}
      aria-expanded={expanded}
      title={label}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const nextExpanded = !node.expanded;
        setExpanded(nextExpanded);
        node.setExpanded(nextExpanded);
      }}
      onDoubleClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {expanded ? (
        <ChevronDown aria-hidden="true" />
      ) : isFa ? (
        <ChevronLeft aria-hidden="true" />
      ) : (
        <ChevronRight aria-hidden="true" />
      )}
    </button>
  );
}

function getSetFilterSelectedValues(model: unknown): unknown[] {
  if (!model || typeof model !== "object" || Array.isArray(model)) return [];
  const record = model as Record<string, unknown>;
  return Array.isArray(record.values) ? record.values : [];
}

function areEquivalentSetFilterValues(left: unknown, right: unknown): boolean {
  const leftBlank = left === null || left === undefined || left === "";
  const rightBlank = right === null || right === undefined || right === "";
  if (leftBlank || rightBlank) return leftBlank && rightBlank;
  if (Object.is(left, right)) return true;
  return normalizePersianFilterText(left) === normalizePersianFilterText(right);
}

function preserveSelectedSetFilterValues(
  availableValues: readonly unknown[],
  selectedValues: readonly unknown[],
): unknown[] {
  const merged = Array.from(availableValues);
  selectedValues.forEach((selectedValue) => {
    if (
      !merged.some((availableValue) =>
        areEquivalentSetFilterValues(availableValue, selectedValue),
      )
    ) {
      merged.push(selectedValue);
    }
  });
  return merged;
}

function createDetailColumnDefs<TDetail extends Record<string, any>>(
  columns: AGGridColumn<TDetail>[],
  isFa: boolean,
): ColDef<TDetail>[] {
  return columns.map((column, index) => {
    const field = String(column.field);
    const isDate =
      column.fieldType === "date" ||
      column.fieldType === "jalaliDate" ||
      column.isDateField;
    const isIdentifier = isIdentifierColumn(column);
    const isNumber = column.fieldType === "number" && !isIdentifier;
    const rawExplicitFilterType =
      typeof column.filter === "string" && column.filter !== "jalaliDate"
        ? column.filter
        : undefined;
    const explicitFilterType =
      isIdentifier && rawExplicitFilterType === "agNumberColumnFilter"
        ? "agTextColumnFilter"
        : rawExplicitFilterType;
    const useSetFilter =
      column.filter !== false &&
      !isDate &&
      !isNumber &&
      !isIdentifier &&
      (!explicitFilterType || explicitFilterType === "agSetColumnFilter");

    const valueFormatter = column.cellRenderer
      ? undefined
      : (params: ValueFormatterParams<TDetail>) => {
          const value = params.value;
          if (value === null || value === undefined || value === "") return "—";
          if (column.valueFormatter) return column.valueFormatter(params);
          if (typeof value === "boolean") {
            return isFa ? (value ? "فعال" : "غیرفعال") : value ? "Active" : "Inactive";
          }
          if (isDate) {
            return formatBrowserLocalDateTime(value, {
              locale: isFa ? "fa-IR" : "en-US",
              placeholder: "—",
            });
          }
          if (typeof value === "object") return "—";
          return String(value);
        };

    const safeValueGetter = column.valueGetter
      ? (params: any) => {
          try {
            return column.valueGetter?.(params);
          } catch {
            return "—";
          }
        }
      : undefined;

    return {
      field: field as ColDef<TDetail>["field"],
      colId: `${field}-${index}`,
      headerName: column.headerName,
      headerTooltip: column.headerName,
      width: column.width,
      minWidth: column.minWidth ?? 90,
      maxWidth: column.maxWidth,
      flex: column.flex ?? (column.width ? undefined : 1),
      sortable: column.sortable !== false,
      comparator: isDate
        ? compareDateTimeValues
        : isIdentifier
          ? compareIdentifierValues
          : undefined,
      resizable: column.resizable !== false,
      filter:
        column.filter === false
          ? false
          : explicitFilterType
            ? explicitFilterType
            : isIdentifier
              ? "agTextColumnFilter"
              : isNumber
                ? "agNumberColumnFilter"
                : useSetFilter
                  ? "agSetColumnFilter"
                  : true,
      editable: column.editable ?? false,
      pinned: column.pinned,
      hide: column.hide,
      cellRenderer: column.cellRenderer,
      cellRendererParams: column.cellRendererParams,
      cellStyle: column.cellStyle as ColDef<TDetail>["cellStyle"],
      cellClass: column.cellClass,
      valueFormatter,
      valueGetter: safeValueGetter,
      getQuickFilterText: isIdentifier
        ? (params: any) => String(params.value ?? "")
        : undefined,
      cellDataType: isIdentifier ? "text" : undefined,
      useValueFormatterForExport: !isIdentifier,
      tooltipField: (column.tooltipField
        ? String(column.tooltipField)
        : field) as ColDef<TDetail>["tooltipField"],
      tooltipValueGetter: column.tooltipValueGetter,
      wrapText: column.wrapText,
      autoHeight: column.autoHeight,
      filterParams: {
        buttons: ["clear", "reset", "apply"],
        closeOnApply: true,
        debounceMs: 300,
        ...(isIdentifier ? { textFormatter: normalizePersianFilterText } : {}),
        ...(useSetFilter
          ? {
              values: (params: any) => {
                const rows: TDetail[] = [];
                const collectRow = (node: { data?: TDetail }) => {
                  if (node?.data) rows.push(node.data);
                };
                if (typeof params.api?.forEachLeafNode === "function") {
                  params.api.forEachLeafNode(collectRow);
                } else {
                  params.api?.forEachNode?.(collectRow);
                }
                params.success(
                  getUniqueColumnFilterValues(
                    rows,
                    column,
                    isFa ? "fa-IR" : "en-US",
                  ),
                );
              },
              refreshValuesOnOpen: true,
              suppressClearModelOnRefreshValues: true,
              suppressMiniFilter: false,
              selectAllOnMiniFilter: true,
              caseSensitive: false,
              textFormatter: normalizePersianFilterText,
              valueFormatter: (params: any) => {
                if (
                  params.value === null ||
                  params.value === undefined ||
                  params.value === ""
                ) {
                  return isFa ? "(خالی)" : "(Blanks)";
                }
                if (typeof params.value === "boolean") {
                  return isFa
                    ? params.value
                      ? "بله"
                      : "خیر"
                    : params.value
                      ? "Yes"
                      : "No";
                }
                if (valueFormatter) {
                  try {
                    return valueFormatter(params as ValueFormatterParams<TDetail>);
                  } catch {
                    return String(params.value);
                  }
                }
                return String(params.value);
              },
            }
          : {}),
        ...column.filterParams,
      },
      suppressHeaderMenuButton: false,
    } satisfies ColDef<TDetail>;
  });
}

// ============================================================
// Main Component
// ============================================================
export default function AGGridTable<
  T extends Record<string, any> = Record<string, any>,
  TDetail extends Record<string, any> = any,
>({
  data,
  columns,
  title,
  description,
  withStats = true,
  withSearch = true,
  withPivot = true,
  withExcelExport = true,
  withCsvExport = true,
  withRefresh = true,
  withColumnFit = true,
  withSidebar = true,
  withSelection = true,
  enableRowSelection,
  rowSelectionMode,
  withGrouping = true,
  withPagination = true,
  pageSize = 20,
  pageSizeOptions = [10, 20, 50, 100],
  rowHeight,
  headerHeight,
  className = "",
  lang = "fa",
  onSelectionChange,
  onSelectionChanged: onSelectionChangedProp,
  onRowClick,
  onRefresh,
  customActions,
  customStats,
  loading = false,
  dynamicFilterColumn,
  showFilterCounts = true,
  error = null,
  emptyState,
  showGridWhenEmpty = false,
  loadingState,
  quickFilterDebounceMs = 250,
  maxDynamicFilterOptions = 12,
  dataVersion,
  storageKey,
  autoPersistColumnState = false,
  autoRestoreColumnState = false,
  onGridReady: onExternalGridReady,
  exportFileName,
  getRowId: getRowIdProp,
  minGridHeight = 400,
  persistQuickFilter = false,
  showLayoutControls = true,
  masterDetail,
  withSavedViews = true,
  maxSavedViews = 20,
  savedViewsStorageKey,
  onSavedViewsChange,
  onSavedViewApplied,
  allowSavedViewsImportExport = true,
  savedViewsImportMode = "merge",
  savedViewsSyncAdapter,
  syncSavedViewsOnMount = false,
  onSavedViewsSyncError,
  showDiagnostics = false,
  strictValidation = false,
  onValidationWarnings,
  maxRenderedRowsWarningThreshold = 5000,
  telemetryEnabled,
  telemetryAdapter,
  onTelemetryEvent,
  telemetryContext,
  telemetrySampleRate = 1,
  tableId,
  performanceBudget,
  onPerformanceWarnings,
  showPerformanceWarnings = false,
  controllerRef,
  onControllerReady,
  actionBus,
  onActionResult,
  runtimeCompatibilityMode = "warn",
  onRuntimeWarnings,
  showRuntimeWarnings = false,
  autoResizeOnContainer = true,
  preventFilterOpenScrollJump = false,
  popupParent,
  popupClassName,
  resizeDebounceMs = 120,
  rowModelType = "clientSide",
  serverSideDatasource,
  serverSideFetch,
  serverSideOptions,
  serverSideRefreshKey,
  estimatedRowCount,
  cacheBlockSize,
  maxBlocksInCache,
  blockLoadDebounceMs = 80,
  showLargeDataWarnings = false,
  onLargeDataWarnings,
  fontFamily = "vazirLightUi",
  fontSize = "standard",
  showFontControls = true,
  onFontSettingsChange,
  themeMode = "system",
  visualDensity = "spacious",
  designVariant = "elevated",
  designTokens,
  highContrast = false,
  showDesignWarnings = false,
  onDesignWarnings,
  backendIntegration,
  preferencesAdapter,
  syncPreferencesOnMount = false,
  autoSavePreferences = false,
  showBackendIntegrationWarnings = false,
  onBackendIntegrationWarnings,
  onPreferencesSyncError,
  pivotComputeMode = "auto",
  pivotAsyncThresholdRows = 5000,
  pivotAsyncThresholdCells = 25000,
  pivotWorkerFactory,
  showPivotAsyncWarnings = true,
  onPivotAsyncWarnings,
  onPivotComputeStatusChange,
  pivotServerSideMode = "off",
  pivotServerSideAdapter,
  pivotServerSideThresholdRows = 100000,
  pivotServerSideThresholdCells = 250000,
  showPivotServerSideWarnings = true,
  onPivotServerSideWarnings,
}: AGGridTableProps<T, TDetail>) {
  const gridRef = useRef<AgGridReact<T>>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const lastObservedContainerWidthRef = useRef(0);
  const filterOpenScrollSnapshotRef = useRef<{
    windowX: number;
    windowY: number;
  } | null>(null);
  const savedViewsImportInputRef = useRef<HTMLInputElement>(null);
  const columnSearchInputRef = useRef<HTMLInputElement>(null);
  const fallbackRowIdMapRef = useRef<WeakMap<object, string>>(new WeakMap());
  const fallbackRowIdCounterRef = useRef(0);
  const mountedAtRef = useRef<number>(getRuntimeNow());
  const initialReadyReportedRef = useRef(false);
  const [gridApi, setGridApi] = useState<GridApi | null>(null);
  const [selectedRows, setSelectedRows] = useState<T[]>([]);
  const [quickFilter, setQuickFilter] = useState("");
  const debouncedQuickFilter = useDebouncedValue(
    quickFilter,
    quickFilterDebounceMs,
  );
  const [columnSearch, setColumnSearch] = useState("");
  const debouncedColumnSearch = useDebouncedValue(columnSearch, 180);
  const [, setColumnSearchMatchFields] = useState<string[]>([]);
  const [columnSearchActiveField, setColumnSearchActiveField] = useState<
    string | null
  >(null);
  const columnSearchMatchFieldsRef = useRef<Set<string>>(new Set());
  const columnSearchActiveFieldRef = useRef<string | null>(null);
  const columnSearchTemporarilyVisibleRef = useRef<Map<string, boolean>>(
    new Map(),
  );
  const columnSearchLastJumpedFieldRef = useRef<string | null>(null);
  const hasAutoSizedInitialColumnsRef = useRef(false);
  const initialAutoSizeScheduledRef = useRef(false);
  const isInitialAutoSizingRef = useRef(false);
  const initialAutoSizeGenerationRef = useRef(0);
  const initialColumnSignatureRef = useRef("");
  const manuallyResizedColumnIdsRef = useRef<Set<string>>(new Set());
  const savedLayoutAppliedRef = useRef(false);
  const isRestoringGridStateRef = useRef(false);
  const [localDensity, setLocalDensity] =
    useState<AGGridTableVisualDensity | null>(null);
  const [localFontFamily, setLocalFontFamily] = useState<
    AGGridTableFontFamily | string | null
  >(null);
  const [localFontSize, setLocalFontSize] = useState<
    AGGridTableFontSizePreset | number | string | null
  >(null);
  const [showPivot, setShowPivot] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [groupColumns, setGroupColumns] = useState<string[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  // ===== Pivot Mode state (default off) =====
  const [isPivotMode, setIsPivotMode] = useState(false);
  const [selectionMetrics, setSelectionMetrics] =
    useState<SelectionAggregationMetrics>({
      totalCells: 0,
      numericCount: 0,
      sum: null,
      avg: null,
      min: null,
      max: null,
    });
  const [formulaModal, setFormulaModal] = useState<null | {
    formula: "sum" | "avg" | "count" | "min" | "max";
    columns: string[];
    values: number[];
    ignoredCount: number;
    totalCells: number;
  }>(null);
  const [activeDynamicFilter, setActiveDynamicFilter] = useState<string>("all");
  const [filterOptions, setFilterOptions] = useState<
    { label: string; value: string; count: number }[]
  >([]);
  const [hiddenFilterOptionsCount, setHiddenFilterOptionsCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [savedViews, setSavedViews] = useState<StoredGridView[]>([]);
  const [performanceWarnings, setPerformanceWarnings] = useState<
    AGGridPerformanceWarning[]
  >([]);
  const [runtimeWarnings, setRuntimeWarnings] = useState<
    AGGridRuntimeIntegrationIssue[]
  >([]);
  const [largeDataWarnings, setLargeDataWarnings] = useState<
    AGGridLargeDataReadinessIssue[]
  >([]);
  const [designWarnings, setDesignWarnings] = useState<
    AGGridTableDesignIssue[]
  >([]);
  const [backendWarnings, setBackendWarnings] = useState<
    AGGridBackendIntegrationIssue[]
  >([]);
  const [selectedSavedViewId, setSelectedSavedViewId] = useState("");
  const [newSavedViewName, setNewSavedViewName] = useState("");
  const [viewportWidth, setViewportWidth] = useState(1440);
  const [appearanceScaleFactor, setAppearanceScaleFactor] = useState(1);
  const [tableViewport, setTableViewport] = useState({
    width: 1440,
    height: 760,
  });
  const isFa = lang === "fa";
  // Row selection is enabled by default for all tables. Existing consumers can still disable it
  // explicitly with enableRowSelection={false}, withSelection={false}, or rowSelectionMode="none".
  const selectionEnabled =
    enableRowSelection !== false &&
    withSelection !== false &&
    rowSelectionMode !== "none";
  const resolvedRowSelectionMode: "single" | "multiple" | "none" =
    !selectionEnabled
      ? "none"
      : rowSelectionMode === "single"
        ? "single"
        : "multiple";
  const isServerSideMode = rowModelType === "serverSide";
  const effectiveRowCountForDiagnostics = estimatedRowCount ?? data.length;
  const configuredServerSidePageSize = Math.max(
    1,
    Math.floor(cacheBlockSize ?? serverSideOptions?.pageSize ?? pageSize),
  );
  const [serverSidePageSize, setServerSidePageSize] = useState(
    configuredServerSidePageSize,
  );
  useEffect(() => {
    if (!isServerSideMode) return;
    setServerSidePageSize(configuredServerSidePageSize);
  }, [configuredServerSidePageSize, isServerSideMode]);
  const effectivePaginationPageSize = isServerSideMode
    ? serverSidePageSize
    : pageSize;
  const effectiveCacheBlockSize = isServerSideMode
    ? serverSidePageSize
    : configuredServerSidePageSize;
  const serverSideLoadedRowsRef = useRef<Map<number, T>>(new Map());
  const serverSideTotalRowsRef = useRef<number | undefined>(undefined);
  const serverSideCompleteRowsRef = useRef<T[] | null>(null);
  const serverSideCompleteRowsPromiseRef = useRef<Promise<T[]> | null>(null);
  const serverSideDerivedAbortControllerRef = useRef<AbortController | null>(null);
  const dataRef = useRef<T[]>(data);
  dataRef.current = data;
  const serverSideOptionsRef = useRef(serverSideOptions);
  useEffect(() => {
    serverSideOptionsRef.current = serverSideOptions;
  }, [serverSideOptions]);
  const serverSideMinPageSize = serverSideOptions?.minPageSize;
  const serverSideMaxPageSize = serverSideOptions?.maxPageSize;
  const serverSideAbortPreviousRequests =
    serverSideOptions?.abortPreviousRequests;

  useEffect(() => {
    if (typeof window === "undefined") return;
    let frame: number | undefined;
    const updateViewportWidth = () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setViewportWidth(window.innerWidth || 1440),
      );
    };
    updateViewportWidth();
    window.addEventListener("resize", updateViewportWidth, { passive: true });
    return () => {
      window.removeEventListener("resize", updateViewportWidth);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const readAppearanceScale = () => {
      const raw = Number(document.documentElement.dataset.userTextScale || "1");
      setAppearanceScaleFactor(
        Number.isFinite(raw) ? Math.min(1.1, Math.max(0.9, raw)) : 1,
      );
    };

    readAppearanceScale();
    window.addEventListener(UI_SCALE_EVENT, readAppearanceScale);

    const observer = new MutationObserver(readAppearanceScale);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-font-scale", "data-user-text-scale"],
    });

    return () => {
      window.removeEventListener(UI_SCALE_EVENT, readAppearanceScale);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (typeof ResizeObserver === "undefined" || !rootRef.current) return;
    let frame: number | undefined;
    const update = (width: number, height: number) => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setTableViewport((prev) => {
          const nextWidth = Math.max(320, Math.round(width));
          const nextHeight = Math.max(360, Math.round(height));
          if (
            Math.abs(prev.width - nextWidth) < 24 &&
            Math.abs(prev.height - nextHeight) < 24
          )
            return prev;
          return { width: nextWidth, height: nextHeight };
        });
      });
    };
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      update(rect.width, rect.height);
    });
    observer.observe(rootRef.current);
    update(
      rootRef.current.clientWidth || viewportWidth,
      rootRef.current.clientHeight || 760,
    );
    return () => {
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [viewportWidth]);

  const responsiveScale = useMemo(() => {
    const effectiveWidth = Math.min(
      viewportWidth || 1440,
      tableViewport.width || viewportWidth || 1440,
    );
    const effectiveHeight =
      tableViewport.height ||
      (typeof window !== "undefined" ? window.innerHeight : 760);
    const widthScale =
      effectiveWidth < 820
        ? 0.76
        : effectiveWidth < 980
          ? 0.8
          : effectiveWidth < 1180
            ? 0.86
            : effectiveWidth < 1360
              ? 0.9
              : effectiveWidth < 1540
                ? 0.94
                : effectiveWidth < 1760
                  ? 0.97
                  : effectiveWidth < 2100
                    ? 1.04
                    : effectiveWidth < 2600
                      ? 1.1
                      : 1.14;
    const heightScale =
      effectiveHeight < 560
        ? 0.78
        : effectiveHeight < 660
          ? 0.84
          : effectiveHeight < 760
            ? 0.9
            : effectiveHeight < 860
              ? 0.95
              : effectiveHeight < 1050
                ? 1
                : effectiveHeight < 1300
                  ? 1.06
                  : 1.1;
    return Math.max(0.74, Math.min(1.14, widthScale, heightScale));
  }, [tableViewport.height, tableViewport.width, viewportWidth]);

  const combinedGridScale = useMemo(
    () => Math.max(0.72, Math.min(1.24, responsiveScale * appearanceScaleFactor)),
    [appearanceScaleFactor, responsiveScale],
  );

  const effectiveVisualDensity = useMemo(() => {
    const selectedDensity = localDensity ?? visualDensity;
    if (selectedDensity === "compact") return "compact";
    if (combinedGridScale < 0.86) return "compact";
    if (combinedGridScale < 0.96 && selectedDensity === "spacious")
      return "comfortable";
    return selectedDensity;
  }, [combinedGridScale, visualDensity, localDensity]);

  const effectiveFontFamily = useMemo(
    () => normalizeFontFamily(localFontFamily ?? fontFamily),
    [fontFamily, localFontFamily],
  );

  const effectiveFontSizePreference = useMemo(
    () => normalizeFontSize(localFontSize ?? fontSize),
    [fontSize, localFontSize],
  );

  const effectiveFontStack = useMemo(
    () => resolveFontStack(effectiveFontFamily),
    [effectiveFontFamily],
  );

  const effectiveFontSizePx = useMemo(
    () => resolveFontSizePx(effectiveFontSizePreference),
    [effectiveFontSizePreference],
  );

  const responsiveDesignOptions = useMemo(
    () =>
      resolveAGGridTableDesignOptions({
        themeMode,
        visualDensity: effectiveVisualDensity,
        designVariant,
        designTokens,
        highContrast,
      }),
    [
      designTokens,
      designVariant,
      effectiveVisualDensity,
      highContrast,
      themeMode,
    ],
  );

  const fontHeightBoost = Math.max(0, effectiveFontSizePx - 16) * 2;
  const resolvedRowHeight = Math.max(
    34,
    Math.round(
      (rowHeight ??
        responsiveDesignOptions.density.rowHeight + fontHeightBoost) *
        combinedGridScale,
    ),
  );
  const resolvedHeaderHeight = Math.max(
    36,
    Math.round(
      (headerHeight ??
        responsiveDesignOptions.density.headerHeight + fontHeightBoost) *
        Math.max(0.86, combinedGridScale),
    ),
  );
  const designStyleVariables = useMemo(
    () =>
      ({
        ...createAGGridTableCSSVariables(responsiveDesignOptions),
        "--ag-grid-table-responsive-scale": String(combinedGridScale),
        "--ag-grid-table-font-family": effectiveFontStack,
        "--ag-grid-table-base-font-size": `${effectiveFontSizePx}px`,
        "--ag-grid-table-font-size": `clamp(13px, ${Math.max(13, Number((effectiveFontSizePx * combinedGridScale).toFixed(2)))}px, ${Math.min(22, effectiveFontSizePx + 0.5)}px)`,
        "--ag-grid-table-header-font-size": `clamp(14px, ${Math.max(14, Number(((effectiveFontSizePx + 1) * Math.max(0.86, combinedGridScale)).toFixed(2)))}px, ${Math.min(23, effectiveFontSizePx + 1.5)}px)`,
        "--ag-grid-table-runtime-row-height": `${resolvedRowHeight}px`,
        "--ag-grid-table-runtime-header-height": `${resolvedHeaderHeight}px`,
        "--ag-grid-table-cell-horizontal-padding": `clamp(10px, ${Math.max(10, 15 * combinedGridScale)}px, 16px)`,
        "--ag-grid-table-header-horizontal-padding": `clamp(10px, ${Math.max(10, 14 * combinedGridScale)}px, 16px)`,
        "--ag-grid-table-grid-size": `clamp(3px, ${Math.max(3, 5 * combinedGridScale)}px, 5px)`,
      }) as React.CSSProperties,
    [
      effectiveFontSizePx,
      effectiveFontStack,
      combinedGridScale,
      resolvedHeaderHeight,
      resolvedRowHeight,
      responsiveDesignOptions,
    ],
  );

  const validationWarnings = useMemo(
    () =>
      validateAGGridConfig({
        columns,
        data,
        dynamicFilterColumn,
        getRowIdProvided: Boolean(getRowIdProp),
        maxDynamicFilterOptions,
        maxRenderedRowsWarningThreshold,
        pageSize,
        pageSizeOptions,
        storageKey,
        title,
        withExcelExport,
        withGrouping,
        withPivot,
        withSavedViews,
        withSelection,
      }),
    [
      columns,
      data,
      dynamicFilterColumn,
      getRowIdProp,
      maxDynamicFilterOptions,
      maxRenderedRowsWarningThreshold,
      pageSize,
      pageSizeOptions,
      storageKey,
      title,
      withExcelExport,
      withGrouping,
      withPivot,
      withSavedViews,
      withSelection,
    ],
  );

  const validationErrors = useMemo(
    () => validationWarnings.filter((warning) => warning.severity === "error"),
    [validationWarnings],
  );

  const runtimeIntegrationResult = useMemo(
    () =>
      validateAGGridRuntimeIntegration({
        isBrowser: isBrowserRuntime(),
        hasWindow: typeof window !== "undefined",
        hasDocument: typeof document !== "undefined",
        hasResizeObserver: hasResizeObserverSupport(),
        enterpriseLicenseConfigured: isAGGridEnterpriseLicenseConfigured(),
        withExcelExport,
        withPivot,
        withGrouping,
        withSidebar,
        withSavedViews,
        withSelection,
        autoResizeOnContainer,
        dataLength: effectiveRowCountForDiagnostics,
        columnCount: columns.length,
        hasStableRowId: Boolean(
          getRowIdProp ||
          data.some(
            (row) => (row as Record<string, unknown>)?.id !== undefined,
          ),
        ),
      }),
    [
      autoResizeOnContainer,
      columns.length,
      data,
      effectiveRowCountForDiagnostics,
      getRowIdProp,
      withExcelExport,
      withGrouping,
      withPivot,
      withSavedViews,
      withSelection,
      withSidebar,
    ],
  );

  const runtimeErrors = useMemo(
    () =>
      runtimeIntegrationResult.issues.filter(
        (issue) => issue.severity === "error",
      ),
    [runtimeIntegrationResult.issues],
  );

  const resolvedTableId = useMemo(
    () => tableId || createTelemetryTableId(storageKey, title),
    [storageKey, tableId, title],
  );

  const backendContext = useMemo(
    () =>
      createBackendIntegrationContext(
        resolvedTableId,
        backendIntegration?.context,
      ),
    [backendIntegration?.context, resolvedTableId],
  );

  const resolvedPreferencesAdapter = useMemo(() => {
    if (preferencesAdapter) return preferencesAdapter;
    if (
      !backendIntegration?.httpClient ||
      !backendIntegration.endpoints?.preferences
    )
      return undefined;
    return createBackendPreferencesAdapter({
      httpClient: backendIntegration.httpClient,
      endpoint: backendIntegration.endpoints.preferences,
    });
  }, [backendIntegration, preferencesAdapter]);

  const telemetryIsEnabled =
    telemetryEnabled ??
    Boolean(
      telemetryAdapter ||
      onTelemetryEvent ||
      backendIntegration?.endpoints?.telemetry,
    );

  const emitTelemetry = useMemo(
    () =>
      createAGGridTelemetryEmitter({
        enabled: telemetryIsEnabled,
        adapter: telemetryAdapter,
        onEvent: onTelemetryEvent,
        tableId: resolvedTableId,
        rowCount: effectiveRowCountForDiagnostics,
        columnCount: columns.length,
        dataVersion,
        context: telemetryContext,
        sampleRate: telemetrySampleRate,
      }),
    [
      columns.length,
      dataVersion,
      effectiveRowCountForDiagnostics,
      onTelemetryEvent,
      resolvedTableId,
      telemetryAdapter,
      telemetryContext,
      telemetryIsEnabled,
      telemetrySampleRate,
    ],
  );

  const emitTelemetryRef = useRef(emitTelemetry);
  useEffect(() => {
    emitTelemetryRef.current = emitTelemetry;
  }, [emitTelemetry]);

  const backendIntegrationReadinessResult = useMemo(
    () =>
      evaluateAGGridBackendIntegrationReadiness({
        enabled:
          backendIntegration?.enabled ??
          Boolean(backendIntegration?.httpClient || resolvedPreferencesAdapter),
        hasHttpClient: Boolean(backendIntegration?.httpClient),
        tableId: resolvedTableId,
        withSavedViews,
        syncSavedViewsOnMount:
          backendIntegration?.syncSavedViewsOnMount ?? syncSavedViewsOnMount,
        syncPreferencesOnMount:
          backendIntegration?.syncPreferencesOnMount ?? syncPreferencesOnMount,
        autoSavePreferences:
          backendIntegration?.autoSavePreferences ?? autoSavePreferences,
        telemetryEnabled: telemetryIsEnabled,
        endpoints: backendIntegration?.endpoints,
        telemetryBatchSize: backendIntegration?.telemetryBatchSize,
        telemetryFlushIntervalMs: backendIntegration?.telemetryFlushIntervalMs,
      }),
    [
      autoSavePreferences,
      backendIntegration,
      resolvedPreferencesAdapter,
      resolvedTableId,
      syncPreferencesOnMount,
      syncSavedViewsOnMount,
      telemetryIsEnabled,
      withSavedViews,
    ],
  );

  // ============================================================
  // useEffect ها
  // ============================================================
  useEffect(() => {
    setBackendWarnings(backendIntegrationReadinessResult.issues);
    onBackendIntegrationWarnings?.(backendIntegrationReadinessResult.issues);
    if (backendIntegrationReadinessResult.issues.length > 0) {
      emitTelemetry(
        "grid.backend.warning" as any,
        {
          count: backendIntegrationReadinessResult.issues.length,
          highestSeverity: backendIntegrationReadinessResult.highestSeverity,
          warnings: backendIntegrationReadinessResult.issues.slice(0, 10),
        },
        {
          severity:
            backendIntegrationReadinessResult.highestSeverity === "error"
              ? "error"
              : "warning",
        },
      );
    }
    if (
      showBackendIntegrationWarnings &&
      backendIntegrationReadinessResult.issues.length > 0 &&
      process.env.NODE_ENV !== "production"
    ) {
      console.warn(
        "[AGGridTable backend]\n" +
          formatBackendIntegrationIssues(
            backendIntegrationReadinessResult.issues,
          ).join("\n"),
      );
    }
  }, [
    backendIntegrationReadinessResult,
    emitTelemetry,
    onBackendIntegrationWarnings,
    showBackendIntegrationWarnings,
  ]);

  useEffect(() => {
    onValidationWarnings?.(validationWarnings);
    if (validationWarnings.length > 0) {
      emitTelemetry(
        "grid.validation.warning" as any,
        {
          count: validationWarnings.length,
          highestSeverity: validationErrors.length > 0 ? "error" : "warning",
          warnings: validationWarnings.slice(0, 10),
        },
        { severity: validationErrors.length > 0 ? "error" : "warning" },
      );
    }
  }, [
    emitTelemetry,
    onValidationWarnings,
    validationErrors.length,
    validationWarnings,
  ]);

  useEffect(() => {
    if (
      !showDiagnostics &&
      process.env.NODE_ENV !== "production" &&
      validationWarnings.length > 0
    ) {
      console.warn(
        "[AGGridTable diagnostics]\n" +
          formatValidationWarnings(validationWarnings).join("\n"),
      );
    }
  }, [showDiagnostics, validationWarnings]);

  useEffect(() => {
    setRuntimeWarnings(runtimeIntegrationResult.issues);
    onRuntimeWarnings?.(runtimeIntegrationResult.issues);
    if (
      runtimeCompatibilityMode !== "off" &&
      runtimeIntegrationResult.issues.length > 0
    ) {
      emitTelemetry(
        "grid.runtime.warning" as any,
        {
          count: runtimeIntegrationResult.issues.length,
          highestSeverity: runtimeIntegrationResult.highestSeverity,
          warnings: runtimeIntegrationResult.issues.slice(0, 10),
        },
        {
          severity:
            runtimeIntegrationResult.highestSeverity === "error"
              ? "error"
              : "warning",
        },
      );
    }

    if (
      runtimeCompatibilityMode !== "off" &&
      runtimeIntegrationResult.issues.length > 0 &&
      process.env.NODE_ENV !== "production"
    ) {
      console.warn(
        "[AGGridTable runtime]\n" +
          formatRuntimeIntegrationIssues(runtimeIntegrationResult.issues).join(
            "\n",
          ),
      );
    }
  }, [
    emitTelemetry,
    onRuntimeWarnings,
    runtimeCompatibilityMode,
    runtimeIntegrationResult,
  ]);

  useEffect(() => {
    const result = evaluateAGGridTableDesignReadiness({
      themeMode,
      visualDensity: effectiveVisualDensity,
      designVariant,
      designTokens,
      highContrast,
      rowHeight: resolvedRowHeight,
      headerHeight: resolvedHeaderHeight,
      isRtl: isFa,
      customThemeClassName: className,
    });
    setDesignWarnings(result.issues);
    onDesignWarnings?.(result.issues);
    if (result.issues.length > 0) {
      emitTelemetry(
        "grid.design.warning" as any,
        {
          count: result.issues.length,
          highestSeverity: result.highestSeverity,
          warnings: result.issues.slice(0, 10),
        },
        { severity: result.highestSeverity === "error" ? "error" : "warning" },
      );
    }

    if (
      showDesignWarnings &&
      result.issues.length > 0 &&
      process.env.NODE_ENV !== "production"
    ) {
      console.warn(
        "[AGGridTable design]\n" +
          formatDesignReadinessIssues(result.issues).join("\n"),
      );
    }
  }, [
    className,
    designTokens,
    designVariant,
    emitTelemetry,
    highContrast,
    isFa,
    onDesignWarnings,
    resolvedHeaderHeight,
    resolvedRowHeight,
    showDesignWarnings,
    themeMode,
    visualDensity,
  ]);

  useEffect(() => {
    const warnings = evaluateAGGridPerformanceBudget(
      {
        rowCount: effectiveRowCountForDiagnostics,
        columnCount: columns.length,
        cellCount: effectiveRowCountForDiagnostics * columns.length,
      },
      performanceBudget,
    );
    setPerformanceWarnings(warnings);
    onPerformanceWarnings?.(warnings);
    if (warnings.length > 0) {
      emitTelemetry(
        "grid.render.performance_warning" as any,
        {
          phase: "data_change",
          warnings,
        },
        { severity: "warning" },
      );
    }
  }, [
    columns.length,
    effectiveRowCountForDiagnostics,
    emitTelemetry,
    onPerformanceWarnings,
    performanceBudget,
  ]);

  // ============================================================
  // useMemo ها
  // ============================================================
  const columnStateStorageKey = useMemo(
    () => createGridStateStorageKey(storageKey, title),
    [storageKey, title],
  );

  const exportBaseName = useMemo(
    () => sanitizeExportFileName(exportFileName || title || "export"),
    [exportFileName, title],
  );

  const namedViewsStorageKey = useMemo(
    () =>
      createGridViewsStorageKey(savedViewsStorageKey || columnStateStorageKey),
    [savedViewsStorageKey, columnStateStorageKey],
  );

  const densityStorageKey = useMemo(
    () => `${columnStateStorageKey}:density`,
    [columnStateStorageKey],
  );
  const fontFamilyStorageKey = useMemo(
    () => `${columnStateStorageKey}:font-family`,
    [columnStateStorageKey],
  );
  const fontSizeStorageKey = useMemo(
    () => `${columnStateStorageKey}:font-size`,
    [columnStateStorageKey],
  );
  const columnVisibilityStorageKey = useMemo(
    () => `${columnStateStorageKey}:column-search-visibility`,
    [columnStateStorageKey],
  );

  const allColumnSearchOptions = useMemo(
    () =>
      columns.map((col, columnIndex) => {
        const raw = col as AGGridColumn<T> & Record<string, any>;
        const actualField = String(col.field);
        const colId = resolveStableColumnId(columns, col, columnIndex);
        const label = col.headerName || actualField;
        const aliases = [
          label,
          actualField,
          colId,
          raw.tooltipField,
          raw.headerTooltip,
          ...(Array.isArray(raw.searchAliases) ? raw.searchAliases : []),
        ];
        return {
          field: colId,
          actualField,
          colId,
          label,
          searchText: normalizeColumnSearchText(
            aliases.filter(Boolean).join(" "),
          ),
        };
      }),
    [columns],
  );

  const filteredColumnSearchOptions = useMemo(() => {
    const tokens = getColumnSearchTokens(debouncedColumnSearch);
    if (tokens.length === 0) return allColumnSearchOptions;
    return allColumnSearchOptions.filter((item) =>
      tokens.some((term) => item.searchText.includes(term)),
    );
  }, [allColumnSearchOptions, debouncedColumnSearch]);

  useEffect(() => {
    const storage = getBrowserStorage();
    const savedDensity = storage?.getItem(densityStorageKey) as
      AGGridTableVisualDensity | null | undefined;
    if (
      savedDensity === "compact" ||
      savedDensity === "comfortable" ||
      savedDensity === "spacious"
    ) {
      setLocalDensity(savedDensity);
    }
  }, [densityStorageKey]);

  useEffect(() => {
    const storage = getBrowserStorage();
    const savedFontFamily = storage?.getItem(fontFamilyStorageKey);
    const savedFontSize = storage?.getItem(fontSizeStorageKey);
    if (savedFontFamily)
      setLocalFontFamily(normalizeFontFamily(savedFontFamily));
    if (savedFontSize) setLocalFontSize(normalizeFontSize(savedFontSize));
  }, [fontFamilyStorageKey, fontSizeStorageKey]);

  const applyColumnSearchHeaderDomClasses = useCallback(
    (matches: Set<string>, activeField: string | null) => {
      const root = rootRef.current;
      if (!root) return;
      const headerCells = root.querySelectorAll<HTMLElement>(
        ".ag-header-cell, .ag-header-group-cell",
      );
      headerCells.forEach((cell) => {
        const colId =
          cell.getAttribute("col-id") ?? cell.getAttribute("colid") ?? "";
        cell.classList.remove(
          "ag-column-search-match-header",
          "ag-column-search-active-header",
        );
        if (!colId) return;
        if (matches.has(colId))
          cell.classList.add("ag-column-search-match-header");
        if (activeField && colId === activeField)
          cell.classList.add("ag-column-search-active-header");
      });
    },
    [],
  );

  const clearColumnSearchHeaderDomClasses = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    root
      .querySelectorAll<HTMLElement>(
        ".ag-column-search-match-header, .ag-column-search-active-header",
      )
      .forEach((cell) => {
        cell.classList.remove(
          "ag-column-search-match-header",
          "ag-column-search-active-header",
        );
      });
  }, []);

  useEffect(() => {
    const api: any = gridApi ?? gridRef.current?.api;
    if (!api) return;

    const restoreTemporarilyShownColumns = () => {
      const entries = Array.from(
        columnSearchTemporarilyVisibleRef.current.entries(),
      );
      if (entries.length === 0) return;
      const columnsToHideAgain = entries
        .filter(([, wasVisible]) => wasVisible === false)
        .map(([colKey]) => colKey);
      try {
        if (columnsToHideAgain.length > 0) {
          api.setColumnsVisible?.(columnsToHideAgain, false);
          if (!api.setColumnsVisible) {
            columnsToHideAgain.forEach((colKey) =>
              api.setColumnVisible?.(colKey, false),
            );
          }
        }
      } catch {}
      columnSearchTemporarilyVisibleRef.current.clear();
    };

    const clearColumnSearchState = () => {
      restoreTemporarilyShownColumns();
      columnSearchMatchFieldsRef.current = new Set();
      columnSearchActiveFieldRef.current = null;
      columnSearchLastJumpedFieldRef.current = null;
      setColumnSearchMatchFields((prev) => (prev.length === 0 ? prev : []));
      setColumnSearchActiveField((prev) => (prev === null ? prev : null));
      clearColumnSearchHeaderDomClasses();
      try {
        api.refreshCells?.({ force: false });
      } catch {}
    };

    const query = debouncedColumnSearch.trim();
    if (!query) {
      clearColumnSearchState();
      return;
    }

    const terms = getColumnSearchTokens(query);
    if (terms.length === 0) {
      clearColumnSearchState();
      return;
    }

    const matchedOptions = allColumnSearchOptions.filter((item) =>
      terms.some((term) => item.searchText.includes(term)),
    );
    const matches = matchedOptions.map((item) => item.field);
    const activeOption = matchedOptions[0];
    const activeField = activeOption?.field ?? null;

    columnSearchMatchFieldsRef.current = new Set(matches);
    columnSearchActiveFieldRef.current = activeField;
    setColumnSearchMatchFields((prev) =>
      sameStringArray(prev, matches) ? prev : matches,
    );
    setColumnSearchActiveField((prev) =>
      prev === activeField ? prev : activeField,
    );

    try {
      const matchedColumns = matchedOptions
        .map((option) => ({
          option,
          column: findColumnSearchColumn(api, option),
        }))
        .filter((entry) => Boolean(entry.column));
      const matchedColumnKeys = matchedColumns
        .map((entry) => getAGColumnId(entry.column))
        .filter(Boolean) as string[];

      const hiddenColumnKeys = matchedColumns
        .filter(
          (entry) =>
            typeof entry.column?.isVisible === "function" &&
            !entry.column.isVisible(),
        )
        .map((entry) => getAGColumnId(entry.column))
        .filter(Boolean) as string[];

      hiddenColumnKeys.forEach((colKey) => {
        if (!columnSearchTemporarilyVisibleRef.current.has(colKey)) {
          columnSearchTemporarilyVisibleRef.current.set(colKey, false);
        }
      });

      if (hiddenColumnKeys.length > 0) {
        api.setColumnsVisible?.(hiddenColumnKeys, true);
        if (!api.setColumnsVisible) {
          hiddenColumnKeys.forEach((colKey) =>
            api.setColumnVisible?.(colKey, true),
          );
        }
      }

      const restoreColumnSearchFocus = () => {
        const input = columnSearchInputRef.current;
        if (!input) return;
        try {
          input.focus({ preventScroll: true });
        } catch {
          input.focus();
        }
      };

      const jumpToActiveColumn = (force = false) => {
        if (!activeOption) return;
        const activeColumn = findColumnSearchColumn(api, activeOption);
        const activeColKey =
          getAGColumnId(activeColumn) ??
          activeOption.colId ??
          activeOption.field;
        if (!activeColKey) return;
        if (!force && columnSearchLastJumpedFieldRef.current === activeColKey) {
          restoreColumnSearchFocus();
          return;
        }
        columnSearchLastJumpedFieldRef.current = activeColKey;
        try {
          // Scroll-only column search. Do not move/pin/reorder columns and do not focus grid cells.
          api.ensureColumnVisible?.(activeColKey, "middle");
          api.flashCells?.({
            columns: [activeColKey],
            flashDuration: 500,
            fadeDuration: 300,
          });
        } catch {}
        restoreColumnSearchFocus();
      };

      applyColumnSearchHeaderDomClasses(new Set(matches), activeField);
      api.refreshCells?.({
        force: false,
        columns: matchedColumnKeys.length > 0 ? matchedColumnKeys : undefined,
      });
      jumpToActiveColumn();
      if (typeof requestAnimationFrame !== "undefined") {
        requestAnimationFrame(() => {
          applyColumnSearchHeaderDomClasses(new Set(matches), activeField);
          jumpToActiveColumn(true);
        });
      } else {
        setTimeout(() => {
          applyColumnSearchHeaderDomClasses(new Set(matches), activeField);
          jumpToActiveColumn(true);
        }, 0);
      }
    } catch {}
  }, [
    allColumnSearchOptions,
    applyColumnSearchHeaderDomClasses,
    clearColumnSearchHeaderDomClasses,
    debouncedColumnSearch,
    gridApi,
  ]);

  const filterColumnDescriptors = useMemo<
    AGGridFilterColumnDescriptor<T>[]
  >(
    () =>
      columns.map((column, index) => ({
        field: String(column.field),
        colId: resolveStableColumnId(columns, column, index),
        column,
      })),
    [columns],
  );
  const filterColumnDescriptorsRef = useRef(filterColumnDescriptors);
  filterColumnDescriptorsRef.current = filterColumnDescriptors;

  const clearServerSideDerivedCache = useCallback(() => {
    serverSideDerivedAbortControllerRef.current?.abort();
    serverSideDerivedAbortControllerRef.current = null;
    serverSideCompleteRowsPromiseRef.current = null;
    serverSideCompleteRowsRef.current = null;
    serverSideLoadedRowsRef.current.clear();
    serverSideTotalRowsRef.current = undefined;
  }, []);

  useEffect(() => {
    clearServerSideDerivedCache();
    return () => {
      serverSideDerivedAbortControllerRef.current?.abort();
    };
  }, [
    clearServerSideDerivedCache,
    serverSideFetch,
    serverSideRefreshKey,
  ]);

  const cacheServerSideRows = useCallback(
    (
      request: AGGridServerSideRequest,
      rows: readonly T[],
      totalRows?: number,
      totalRowsExact = false,
    ) => {
      const isPlainRootRequest =
        request.purpose !== "derived-cache" &&
        !request.quickFilter?.trim() &&
        Object.keys(request.filterModel ?? {}).length === 0 &&
        (request.sortModel?.length ?? 0) === 0 &&
        (request.rowGroupCols?.length ?? 0) === 0 &&
        (request.groupKeys?.length ?? 0) === 0 &&
        !request.pivotMode &&
        (request.pivotCols?.length ?? 0) === 0;
      if (!isPlainRootRequest) return;

      const cache = serverSideLoadedRowsRef.current;
      rows.forEach((row, index) => {
        cache.set(request.skip + index, row);
      });

      if (totalRowsExact && Number.isFinite(totalRows) && Number(totalRows) >= 0) {
        serverSideTotalRowsRef.current = Math.trunc(Number(totalRows));
        const expectedCount = serverSideTotalRowsRef.current;
        if (cache.size >= expectedCount) {
          const completeRows: T[] = [];
          for (let index = 0; index < expectedCount; index += 1) {
            const row = cache.get(index);
            if (!row) return;
            completeRows.push(row);
          }
          serverSideCompleteRowsRef.current = completeRows;
        }
      }
    },
    [],
  );

  const getCachedServerSideRows = useCallback((): T[] => {
    return Array.from(serverSideLoadedRowsRef.current.entries())
      .sort(([leftIndex], [rightIndex]) => leftIndex - rightIndex)
      .map(([, row]) => row);
  }, []);

  const ensureCompleteServerSideRows = useCallback(async (): Promise<T[]> => {
    if (!isServerSideMode || !serverSideFetch) {
      return Array.from(dataRef.current);
    }
    if (serverSideCompleteRowsRef.current) {
      return serverSideCompleteRowsRef.current;
    }
    if (serverSideCompleteRowsPromiseRef.current) {
      return serverSideCompleteRowsPromiseRef.current;
    }

    const controller = new AbortController();
    serverSideDerivedAbortControllerRef.current?.abort();
    serverSideDerivedAbortControllerRef.current = controller;

    const currentServerSideOptions = serverSideOptionsRef.current;
    const derivedPageSize = Math.min(
      currentServerSideOptions?.maxPageSize ?? serverSideMaxPageSize ?? 1000,
      Math.max(
        currentServerSideOptions?.minPageSize ?? 1,
        currentServerSideOptions?.derivedPageSize ??
          currentServerSideOptions?.maxPageSize ??
          serverSideMaxPageSize ??
          1000,
      ),
    );

    const cache = serverSideLoadedRowsRef.current;
    const knownTotal = serverSideTotalRowsRef.current;
    let firstMissingIndex = 0;
    if (currentServerSideOptions?.derivedStartFromZero !== true) {
      while (cache.has(firstMissingIndex)) firstMissingIndex += 1;
    }

    const promise = fetchAllServerSideRows(serverSideFetch, {
      pageSize: derivedPageSize,
      startRow: firstMissingIndex,
      getExtraRequestContext: () =>
        serverSideOptionsRef.current?.getExtraRequestContext?.() ?? {},
      signal: controller.signal,
    })
      .then((fetchedRows) => {
        if (controller.signal.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }

        fetchedRows.forEach((row, index) => {
          const cacheIndex = firstMissingIndex + index;
          // Keep the already rendered page when it contains richer payloads
          // (for example thumbnails). Derived-cache rows can intentionally be
          // lightweight and should only fill gaps in the SSRM cache.
          if (!cache.has(cacheIndex)) cache.set(cacheIndex, row);
        });
        const resolvedTotal = knownTotal ?? firstMissingIndex + fetchedRows.length;
        const completeRows: T[] = [];
        for (let index = 0; index < resolvedTotal; index += 1) {
          const row = cache.get(index);
          if (!row) {
            // The normal SSRM cache can contain non-contiguous pages. Fall back
            // to a complete read from zero only when a real gap remains.
            return fetchAllServerSideRows(serverSideFetch, {
              pageSize: derivedPageSize,
              startRow: 0,
              getExtraRequestContext: () =>
                serverSideOptionsRef.current?.getExtraRequestContext?.() ?? {},
              signal: controller.signal,
            }).then((rows) => {
              const previouslyLoadedRows = new Map(
                serverSideLoadedRowsRef.current,
              );
              serverSideLoadedRowsRef.current.clear();
              const mergedRows = rows.map((item, rowIndex) => {
                const loadedRow = previouslyLoadedRows.get(rowIndex);
                const resolvedRow = loadedRow ?? item;
                serverSideLoadedRowsRef.current.set(rowIndex, resolvedRow);
                return resolvedRow;
              });
              serverSideCompleteRowsRef.current = mergedRows;
              serverSideTotalRowsRef.current = mergedRows.length;
              return mergedRows;
            });
          }
          completeRows.push(row);
        }

        serverSideCompleteRowsRef.current = completeRows;
        serverSideTotalRowsRef.current = completeRows.length;
        return completeRows;
      })
      .finally(() => {
        if (serverSideCompleteRowsPromiseRef.current === promise) {
          serverSideCompleteRowsPromiseRef.current = null;
        }
        if (serverSideDerivedAbortControllerRef.current === controller) {
          serverSideDerivedAbortControllerRef.current = null;
        }
      });

    serverSideCompleteRowsPromiseRef.current = promise;
    return promise;
  }, [
    isServerSideMode,
    serverSideFetch,
    serverSideMaxPageSize,
  ]);

  const serverSideFetchWithGridOperations = useCallback(
    async (request: AGGridServerSideRequest) => {
      if (!serverSideFetch) return { rows: [], totalRows: 0 };

      const hasQuickFilter = Boolean(request.quickFilter?.trim());
      const hasFilter = Object.keys(request.filterModel ?? {}).length > 0;
      const hasSort = (request.sortModel?.length ?? 0) > 0;
      const hasGrouping =
        (request.rowGroupCols?.length ?? 0) > 0 ||
        (request.groupKeys?.length ?? 0) > 0;
      const hasPivot = Boolean(
        request.pivotMode &&
          (request.pivotCols?.length ?? 0) > 0 &&
          (request.valueCols?.length ?? 0) > 0,
      );
      const requiresGridOperations =
        hasQuickFilter || hasFilter || hasSort || hasGrouping || hasPivot;

      if (!requiresGridOperations) {
        return serverSideFetch(request);
      }

      const operationsMode =
        serverSideOptionsRef.current?.gridOperationsMode ?? "complete";
      const quickFilterMode =
        serverSideOptionsRef.current?.quickFilterMode ?? "loaded";

      if (hasQuickFilter && quickFilterMode === "backend") {
        return serverSideFetch(request);
      }
      if (operationsMode === "backend" && !hasQuickFilter) {
        return serverSideFetch(request);
      }

      const loadedRows = () => {
        const cachedRows = getCachedServerSideRows();
        return cachedRows.length > 0
          ? cachedRows
          : Array.from(dataRef.current);
      };

      // Quick search is intentionally local by default. Typing must never turn
      // into offset/limit/search traffic to the backend. Consumers that truly
      // need a complete preloaded cache can opt into quickFilterMode="complete".
      const sourceRows = hasQuickFilter
        ? quickFilterMode === "complete"
          ? await ensureCompleteServerSideRows()
          : loadedRows()
        : operationsMode === "loaded"
          ? loadedRows()
          : await ensureCompleteServerSideRows();

      const result = applyAGGridServerSideRequestLocally(
        sourceRows,
        request,
        filterColumnDescriptorsRef.current,
      );

      return {
        rows: result.rows as T[],
        totalRows: result.totalRows,
        pivotResultFields: result.pivotResultFields,
        meta: {
          totalRowsExact: true,
          gridOperationsAppliedLocally: true,
          gridOperationsMode: operationsMode,
          quickFilterAppliedLocally: hasQuickFilter,
          filterAppliedLocally: hasFilter,
          groupingAppliedLocally: hasGrouping,
          pivotAppliedLocally: hasPivot,
          sortingAppliedLocally: hasSort,
        },
      };
    },
    [
      ensureCompleteServerSideRows,
      getCachedServerSideRows,
      serverSideFetch,
    ],
  );

  const resolveSetFilterValues = useCallback(
    async (
      column: AGGridColumn<T>,
      colId: string,
      params: {
        api?: {
          getFilterModel?: () => Record<string, unknown>;
          forEachLeafNode?: (callback: (node: { data?: T }) => void) => void;
          forEachNode?: (callback: (node: { data?: T }) => void) => void;
        };
        success: (values: unknown[]) => void;
      },
    ) => {
      try {
        let sourceRows: T[];
        if (isServerSideMode) {
          sourceRows =
            serverSideOptionsRef.current?.setFilterValuesMode === "loaded"
              ? getCachedServerSideRows()
              : await ensureCompleteServerSideRows();
          if (sourceRows.length === 0) {
            sourceRows = Array.from(dataRef.current);
          }
        } else {
          sourceRows = Array.from(dataRef.current);
        }

        if (sourceRows.length === 0) {
          const loadedRows: T[] = [];
          const collectLoadedRow = (node: { data?: T }) => {
            if (node?.data) loadedRows.push(node.data);
          };
          if (typeof params.api?.forEachLeafNode === "function") {
            params.api.forEachLeafNode(collectLoadedRow);
          } else if (typeof params.api?.forEachNode === "function") {
            params.api.forEachNode(collectLoadedRow);
          }
          sourceRows = loadedRows;
        }

        const currentFilterModel = {
          ...(params.api?.getFilterModel?.() ?? {}),
        };
        const field = String(column.field);
        const currentColumnModel =
          currentFilterModel[colId] ?? currentFilterModel[field];
        delete currentFilterModel[colId];
        delete currentFilterModel[field];

        const rowsMatchingOtherFilters = applyAGGridFilterModel(
          sourceRows,
          currentFilterModel,
          filterColumnDescriptorsRef.current,
        );

        // Faceted filtering: every column lists values allowed by the other
        // active column filters. When those filters currently yield zero rows,
        // retain the source values so the remaining filter menus do not become
        // empty/reset and the user can recover without clearing every filter.
        const rowsForAvailableValues =
          rowsMatchingOtherFilters.length > 0 ||
          Object.keys(currentFilterModel).length === 0
            ? rowsMatchingOtherFilters
            : sourceRows;
        const availableValues = getUniqueColumnFilterValues(
          rowsForAvailableValues,
          column,
          isFa ? "fa-IR" : "en-US",
        );
        const selectedValues = getSetFilterSelectedValues(currentColumnModel);

        params.success(
          preserveSelectedSetFilterValues(availableValues, selectedValues),
        );
      } catch (error) {
        const fallbackRows = getCachedServerSideRows();
        const loadedRows: T[] = [];
        const collectLoadedRow = (node: { data?: T }) => {
          if (node?.data) loadedRows.push(node.data);
        };
        if (fallbackRows.length === 0) {
          if (typeof params.api?.forEachLeafNode === "function") {
            params.api.forEachLeafNode(collectLoadedRow);
          } else if (typeof params.api?.forEachNode === "function") {
            params.api.forEachNode(collectLoadedRow);
          }
        }
        const availableRows = fallbackRows.length > 0 ? fallbackRows : loadedRows;
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.error(
            "[AGGridTable] Failed to resolve complete filter values; using loaded rows:",
            error,
          );
        }
        params.success(
          getUniqueColumnFilterValues(
            availableRows,
            column,
            isFa ? "fa-IR" : "en-US",
          ),
        );
      }
    },
    [
      ensureCompleteServerSideRows,
      getCachedServerSideRows,
      isFa,
      isServerSideMode,
    ],
  );

  const resolvedServerSideDatasource = useMemo(() => {
    if (!isServerSideMode) return undefined;
    if (serverSideDatasource) return serverSideDatasource;
    if (!serverSideFetch) return undefined;
    return createAGGridServerSideDatasource<T>(serverSideFetchWithGridOperations, {
      pageSize: effectiveCacheBlockSize,
      minPageSize: serverSideMinPageSize,
      maxPageSize: serverSideMaxPageSize,
      abortPreviousRequests: serverSideAbortPreviousRequests,
      quickFilter: debouncedQuickFilter,
      getExtraRequestContext: () =>
        serverSideOptionsRef.current?.getExtraRequestContext?.() ?? {},
      onRequest: (request) => {
        serverSideOptionsRef.current?.onRequest?.(request);
        emitTelemetryRef.current(
          "grid.server_side.requested" as any,
          {
            startRow: request.startRow,
            endRow: request.endRow,
            page: request.page,
            pageSize: request.pageSize,
            sortCount: request.sortModel.length,
            filterCount: Object.keys(request.filterModel).length,
            groupLevel: request.groupKeys?.length ?? 0,
          },
          { severity: "debug" },
        );
      },
      onResponse: (request, response) => {
        cacheServerSideRows(
          request,
          response.rows,
          response.totalRows,
          response.meta?.totalRowsExact === true,
        );
        serverSideOptionsRef.current?.onResponse?.(request, response);
        emitTelemetryRef.current(
          "grid.server_side.responded" as any,
          {
            page: request.page,
            rows: response.rows.length,
            totalRows: response.totalRows,
          },
          { severity: "debug" },
        );
      },
      onError: (error, request) => {
        serverSideOptionsRef.current?.onError?.(error, request);
        emitTelemetryRef.current(
          "grid.server_side.failed" as any,
          {
            page: request.page,
            message: error.message,
          },
          { severity: "error" },
        );
      },
    });
  }, [
    cacheServerSideRows,
    debouncedQuickFilter,
    effectiveCacheBlockSize,
    isServerSideMode,
    serverSideAbortPreviousRequests,
    serverSideDatasource,
    serverSideFetch,
    serverSideFetchWithGridOperations,
    serverSideMaxPageSize,
    serverSideMinPageSize,
    // A CRUD refresh must produce a brand-new SSRM datasource/store.
    // Purging the existing store alone can leave AG Grid attached to stale
    // datasource state, which is why mutations were not visible until a full
    // browser refresh on multiple pages.
    serverSideRefreshKey,
  ]);

  useEffect(() => {
    if (!gridApi || !isServerSideMode || !resolvedServerSideDatasource) return;
    gridApi.setGridOption("serverSideDatasource", resolvedServerSideDatasource);
    // A quick-search result set can be much shorter than the current server
    // page. Always show its first page instead of leaving the user on an empty
    // page index after filtering. This does not perform a backend fetch because
    // non-empty quick search is served from the loaded local cache above.
    if (debouncedQuickFilter.trim()) {
      gridApi.paginationGoToFirstPage?.();
    }
  }, [
    debouncedQuickFilter,
    gridApi,
    isServerSideMode,
    resolvedServerSideDatasource,
  ]);

  const largeDataReadinessResult = useMemo(
    () =>
      evaluateAGGridLargeDataReadiness({
        rowModelType,
        dataLength: data.length,
        estimatedRowCount,
        columnCount: columns.length,
        hasServerSideDatasource: Boolean(
          serverSideDatasource || resolvedServerSideDatasource,
        ),
        hasServerSideFetch: Boolean(serverSideFetch),
        hasStableRowId: Boolean(
          getRowIdProp ||
          data.some(
            (row) => (row as Record<string, unknown>)?.id !== undefined,
          ),
        ),
        withPagination,
        pageSize,
        cacheBlockSize: effectiveCacheBlockSize,
        maxBlocksInCache,
      }),
    [
      columns.length,
      data,
      effectiveCacheBlockSize,
      estimatedRowCount,
      getRowIdProp,
      maxBlocksInCache,
      pageSize,
      resolvedServerSideDatasource,
      rowModelType,
      serverSideDatasource,
      serverSideFetch,
      withPagination,
    ],
  );

  useEffect(() => {
    setLargeDataWarnings(largeDataReadinessResult.issues);
    onLargeDataWarnings?.(largeDataReadinessResult.issues);

    if (largeDataReadinessResult.issues.length > 0) {
      emitTelemetry(
        "grid.large_data.warning" as any,
        {
          count: largeDataReadinessResult.issues.length,
          highestSeverity: largeDataReadinessResult.highestSeverity,
          warnings: largeDataReadinessResult.issues.slice(0, 10),
        },
        {
          severity:
            largeDataReadinessResult.highestSeverity === "error"
              ? "error"
              : "warning",
        },
      );
    }

    if (
      showLargeDataWarnings &&
      largeDataReadinessResult.issues.length > 0 &&
      process.env.NODE_ENV !== "production"
    ) {
      console.warn(
        "[AGGridTable large-data]\n" +
          formatLargeDataReadinessIssues(largeDataReadinessResult.issues).join(
            "\n",
          ),
      );
    }
  }, [
    emitTelemetry,
    largeDataReadinessResult,
    onLargeDataWarnings,
    showLargeDataWarnings,
  ]);

  const showStatus = useCallback((message: string) => {
    setStatusMessage(message);
    if (typeof window !== "undefined") {
      window.setTimeout(() => setStatusMessage(null), 2600);
    }
  }, []);

  // ============================================================
  // Saved Views
  // ============================================================
  const refreshSavedViews = useCallback(() => {
    if (!withSavedViews) {
      setSavedViews([]);
      onSavedViewsChange?.([]);
      return;
    }
    const views = listGridViews(getBrowserStorage(), namedViewsStorageKey);
    setSavedViews(views);
    onSavedViewsChange?.(views);
  }, [namedViewsStorageKey, onSavedViewsChange, withSavedViews]);

  const syncSavedViewsFromRemote = useCallback(
    async (showSuccessMessage = false) => {
      if (!withSavedViews || !savedViewsSyncAdapter?.list) return;

      try {
        const remoteViews = await savedViewsSyncAdapter.list();
        const mergedViews = mergeGridViews(
          getBrowserStorage(),
          namedViewsStorageKey,
          remoteViews,
          maxSavedViews,
        );
        setSavedViews(mergedViews);
        onSavedViewsChange?.(mergedViews);
        emitTelemetry("grid.saved_view.sync_succeeded" as any, {
          count: mergedViews.length,
        });
        if (showSuccessMessage) {
          showStatus(
            isFa
              ? "گزارش‌ها با سرور همگام شد"
              : "Saved views synced with server",
          );
        }
      } catch (error) {
        const normalizedError =
          error instanceof Error
            ? error
            : new Error("Failed to sync saved views");
        emitTelemetry(
          "grid.saved_view.sync_failed" as any,
          { message: normalizedError.message },
          { severity: "error" },
        );
        onSavedViewsSyncError?.(normalizedError);
        if (showSuccessMessage) {
          showStatus(
            isFa
              ? "همگام‌سازی گزارش‌ها ناموفق بود"
              : "Failed to sync saved views",
          );
        }
      }
    },
    [
      emitTelemetry,
      isFa,
      maxSavedViews,
      namedViewsStorageKey,
      onSavedViewsChange,
      onSavedViewsSyncError,
      savedViewsSyncAdapter,
      showStatus,
      withSavedViews,
    ],
  );

  useEffect(() => {
    refreshSavedViews();
  }, [refreshSavedViews]);

  useEffect(() => {
    if (!(syncSavedViewsOnMount || backendIntegration?.syncSavedViewsOnMount))
      return;
    void syncSavedViewsFromRemote(false);
  }, [
    backendIntegration?.syncSavedViewsOnMount,
    syncSavedViewsOnMount,
    syncSavedViewsFromRemote,
  ]);

  // AG Grid theme CSS is imported statically. Row/header sizes are supplied
  // through CSS variables, avoiding regeneration of a 300KB style string.


  // ============================================================
  // Event Handlers
  // ============================================================
  const onRangeSelectionChanged = useCallback(() => {
    const api = gridRef.current?.api;
    if (!api) return;
    setSelectionMetrics(computeSelectionMetrics(api));
  }, []);

  useEffect(() => {
    if (!dynamicFilterColumn || !data.length) {
      setFilterOptions([]);
      setHiddenFilterOptionsCount(0);
      return;
    }
    const counts = new Map<string, number>();
    data.forEach((row) => {
      const value = (row as any)[dynamicFilterColumn];
      if (value != null && value !== "") {
        const strValue = String(value);
        counts.set(strValue, (counts.get(strValue) || 0) + 1);
      }
    });
    const options = Array.from(counts.entries())
      .map(([value, count]) => ({ label: value, value, count }))
      .sort(
        (a, b) =>
          b.count - a.count ||
          a.label.localeCompare(b.label, isFa ? "fa" : "en"),
      );
    const limit = Math.max(0, maxDynamicFilterOptions);
    setFilterOptions(limit > 0 ? options.slice(0, limit) : options);
    setHiddenFilterOptionsCount(
      limit > 0 ? Math.max(0, options.length - limit) : 0,
    );
    setActiveDynamicFilter("all");
  }, [data, dynamicFilterColumn, isFa, maxDynamicFilterOptions]);

  useEffect(() => {
    if (!gridApi || !dynamicFilterColumn) return;

    const currentFilterModel = { ...(gridApi.getFilterModel() ?? {}) };
    if (activeDynamicFilter === "all") {
      delete currentFilterModel[dynamicFilterColumn];
    } else {
      currentFilterModel[dynamicFilterColumn] = {
        type: "equals",
        filter: activeDynamicFilter,
      };
    }
    gridApi.setFilterModel(currentFilterModel);
    emitTelemetry("grid.dynamic_filter.changed" as any, {
      column: dynamicFilterColumn,
      value: activeDynamicFilter,
    });
  }, [activeDynamicFilter, emitTelemetry, gridApi, dynamicFilterColumn]);

  useEffect(() => {
    if (gridApi) {
      gridApi.setGridOption("quickFilterText", isServerSideMode ? "" : debouncedQuickFilter);
      if (
        autoPersistColumnState &&
        persistQuickFilter &&
        !isRestoringGridStateRef.current
      ) {
        try {
          saveGridState(
            gridApi,
            getBrowserStorage(),
            columnStateStorageKey,
            debouncedQuickFilter || undefined,
          );
        } catch {}
      }
    }
    if (debouncedQuickFilter) {
      emitTelemetry("grid.quick_filter.changed" as any, {
        length: debouncedQuickFilter.length,
      });
    }
  }, [
    autoPersistColumnState,
    columnStateStorageKey,
    debouncedQuickFilter,
    emitTelemetry,
    gridApi,
    isServerSideMode,
    persistQuickFilter,
  ]);

  useEffect(() => {
    // Automatic column visibility restore is intentionally disabled.
    // Use saved reports to persist and re-apply explicit table layouts.
  }, [columnVisibilityStorageKey, gridApi]);

  useEffect(() => {
    if (themeMode === "light") {
      setIsDarkMode(false);
      return;
    }
    if (themeMode === "dark") {
      setIsDarkMode(true);
      return;
    }
    if (
      typeof document === "undefined" ||
      typeof MutationObserver === "undefined"
    )
      return;
    const check = () =>
      setIsDarkMode(document.documentElement.classList.contains("dark"));
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, [themeMode]);

  const localeText = useMemo(
    () => (isFa ? getPersianLocaleText() : undefined),
    [isFa],
  );
  const JalaliFilter = useMemo(() => createJalaliDateFilter(), []);

  const stats = useMemo(() => {
    if (!withStats || data.length === 0) return null;
    const numericField = columns.find(
      (col) => getColumnFieldType(col, data) === "number",
    )?.field as keyof T | undefined;
    const total = data.length;
    const sum = numericField
      ? data.reduce((acc, row) => acc + (Number(row[numericField]) || 0), 0)
      : 0;
    const avg = numericField && total > 0 ? Math.round(sum / total) : 0;
    return { total, sum, avg };
  }, [data, columns, withStats]);

  const masterDetailEnabled = Boolean(masterDetail?.enabled ?? masterDetail);

  // Keep column definitions stable while server-side pages replace `data`.
  // A later empty/null page must not downgrade an already discovered number,
  // boolean or date column back to a text filter.
  const inferredColumnFieldTypeCacheRef = useRef<Map<string, string>>(new Map());
  const inferredColumnFieldTypes = columns.map((column, index) => {
    const columnId = resolveStableColumnId(columns, column, index);
    const nextType = getColumnFieldType(column, data);
    const cachedType = inferredColumnFieldTypeCacheRef.current.get(columnId);
    const shouldReplaceCachedType =
      !cachedType ||
      Boolean(column.fieldType) ||
      (cachedType === "text" && nextType !== "text");

    if (shouldReplaceCachedType) {
      inferredColumnFieldTypeCacheRef.current.set(columnId, nextType);
      return nextType;
    }

    return cachedType;
  });
  const inferredColumnFieldTypesRef = useRef(inferredColumnFieldTypes);
  inferredColumnFieldTypesRef.current = inferredColumnFieldTypes;
  const inferredColumnFieldTypeSignature = inferredColumnFieldTypes.join("|");

  // ============================================================
  // columnDefs
  // ============================================================
  const columnDefs = useMemo<ColDef[]>(() => {
    const detailExpandColumn: ColDef | null = masterDetailEnabled
      ? {
          colId: "__ag_master_detail_expander__",
          headerName: "",
          width: 52,
          minWidth: 52,
          maxWidth: 52,
          pinned: isFa ? "right" : "left",
          lockPinned: true,
          lockPosition: true,
          suppressMovable: true,
          suppressHeaderMenuButton: true,
          sortable: false,
          resizable: false,
          suppressSizeToFit: true,
          filter: false,
          floatingFilter: false,
          valueGetter: () => "",
          cellRenderer: MasterDetailExpandCellRenderer,
          cellRendererParams: { isFa },
          enablePivot: false,
          enableRowGroup: false,
          enableValue: false,
          allowedAggFuncs: [],
          suppressColumnsToolPanel: true,
          suppressFiltersToolPanel: true,
          headerClass: "ag-grid-table-detail-expander-header",
          cellClass: "ag-grid-table-detail-expander-cell",
        }
      : null;
    const useDedicatedSelectionColumn =
      selectionEnabled && resolvedRowSelectionMode === "multiple";
    const selectionColumn: ColDef | null = useDedicatedSelectionColumn
      ? {
          colId: "__ag_row_selection__",
          headerName: "",
          width: 48,
          minWidth: 48,
          maxWidth: 52,
          pinned: isFa ? "right" : "left",
          lockPinned: true,
          suppressMovable: true,
          suppressHeaderMenuButton: true,
          sortable: false,
          resizable: false,
          suppressSizeToFit: true,
          filter: false,
          floatingFilter: false,
          valueGetter: () => "",
          cellRenderer: undefined,
          checkboxSelection: true,
          headerCheckboxSelection: true,
          headerCheckboxSelectionFilteredOnly: false,
          enablePivot: false,
          enableRowGroup: false,
          enableValue: false,
          allowedAggFuncs: [],
          suppressColumnsToolPanel: true,
          suppressFiltersToolPanel: true,
          headerClass: "ag-grid-table-selection-column-header",
          cellClass: "ag-grid-table-selection-column-cell",
        }
      : null;

    const dataColumnDefs = columns.map((col, columnIndex) => {
      const field = String(col.field);
      const stableColId = resolveStableColumnId(columns, col, columnIndex);
      const isActionColumn = isActionColumnDefinition(col);
      const isNationalCode = !isActionColumn && isNationalCodeColumn({
        field: col.field,
        colId: stableColId,
        headerName: col.headerName,
      });
      const getColumnSearchHeaderClass = () => {
        const classes = ["ag-center-header"];
        const isMatch = columnSearchMatchFieldsRef.current.has(stableColId);
        const isActive = columnSearchActiveFieldRef.current === stableColId;
        if (isMatch) classes.push("ag-column-search-match-header");
        if (isActive) classes.push("ag-column-search-active-header");
        return classes.join(" ");
      };
      const fieldType =
        inferredColumnFieldTypesRef.current[columnIndex] ??
        getColumnFieldType(col, []);
      const isIdentifier = !isActionColumn && fieldType === "identifier";
      const isDate = fieldType === "date" || fieldType === "jalaliDate";
      const isString = fieldType === "text" || fieldType === "enum" || isIdentifier;
      const isBoolean = fieldType === "boolean";
      const rawExplicitFilterType =
        typeof col.filter === "string" && col.filter !== "jalaliDate"
          ? col.filter
          : undefined;
      const explicitFilterType =
        isIdentifier && rawExplicitFilterType === "agNumberColumnFilter"
          ? "agTextColumnFilter"
          : rawExplicitFilterType;
      const useSetFilter =
        !isActionColumn &&
        (explicitFilterType === "agSetColumnFilter" ||
          (!isIdentifier &&
            !explicitFilterType &&
            (isString || isBoolean) &&
            col.filter !== false));
      const isNumeric = fieldType === "number" && !isIdentifier;
      const standardAggFuncs = [
        "sum",
        "avg",
        "min",
        "max",
        "count",
        "first",
        "last",
      ];
      const textAggFuncs = ["count", "first", "last"];
      const dateAggFuncs = ["count", "first", "last", "min", "max"];
      const nonNumericAggFuncs = isDate ? dateAggFuncs : textAggFuncs;
      const identifierAggFuncs = isNationalCode
        ? standardAggFuncs
        : ["count", "first", "last", "min", "max"];
      const resolvedAllowedAggFuncs = isActionColumn
        ? []
        : Array.isArray(col.allowedAggFuncs)
          ? col.allowedAggFuncs
          : isIdentifier
            ? identifierAggFuncs
            : isNumeric
              ? standardAggFuncs
              : nonNumericAggFuncs;
      const headerLength = String(col.headerName ?? col.field ?? "").length;
      const effectiveGridWidth = Math.min(
        viewportWidth || 1440,
        tableViewport.width || viewportWidth || 1440,
      );
      const columnWidthScale =
        effectiveGridWidth < 900
          ? 0.76
          : effectiveGridWidth < 1100
            ? 0.82
            : effectiveGridWidth < 1320
              ? 0.88
              : effectiveGridWidth < 1540
                ? 0.94
                : 1;
      const headerBaseWidth = headerLength * (isFa ? 7.2 : 6.6) + 38;
      const responsiveHeaderMinWidth = Math.max(
        72,
        Math.min(
          effectiveGridWidth < 1180 ? 128 : 188,
          Math.round(headerBaseWidth * Math.max(0.86, columnWidthScale)),
        ),
      );
      const responsiveWidth =
        typeof col.width === "number"
          ? Math.max(
              responsiveHeaderMinWidth,
              Math.round(col.width * columnWidthScale),
            )
          : undefined;
      const responsiveMaxWidth =
        typeof col.maxWidth === "number"
          ? Math.max(
              responsiveHeaderMinWidth,
              Math.round(col.maxWidth * Math.max(0.9, columnWidthScale)),
            )
          : col.maxWidth;
      const firstSelectionIndex =
        resolvedRowSelectionMode === "multiple"
          ? Math.max(
              0,
              columns.findIndex(
                (candidate) => !isActionColumnDefinition(candidate),
              ),
            )
          : -1;
      const shouldRenderSelectionCheckbox =
        !useDedicatedSelectionColumn &&
        selectionEnabled &&
        resolvedRowSelectionMode === "multiple" &&
        columnIndex === firstSelectionIndex &&
        !isActionColumn;
      const explicitColumnCheckbox =
        col.checkboxSelection === true &&
        !isActionColumn &&
        !useDedicatedSelectionColumn;
      const explicitHeaderCheckbox =
        col.headerCheckboxSelection === true &&
        !isActionColumn &&
        !useDedicatedSelectionColumn;

      const valueFormatter = col.cellRenderer
        ? undefined
        : (params: ValueFormatterParams) => {
            const value = params.value;
            if (value === null || value === undefined) return "-";

            const isGroupRow = Boolean((params as any).node?.group);
            const activeAggFunc = String(
              (params as any).column?.getAggFunc?.() ?? "",
            );
            const rowGroupColumnDef = (
              (params as any).node?.rowGroupColumn?.getColDef?.() ?? {}
            ) as Record<string, unknown>;
            const rowGroupColumnId = String(
              (params as any).node?.rowGroupColumn?.getColId?.() ??
                rowGroupColumnDef.colId ??
                rowGroupColumnDef.field ??
                "",
            );
            const isThisGroupKey =
              isGroupRow &&
              (rowGroupColumnId === stableColId ||
                rowGroupColumnId === field ||
                String(rowGroupColumnDef.field ?? "") === field);

            if (isThisGroupKey && (isNumeric || isIdentifier)) {
              return formatRawNumericGroupKey(
                (params as any).node?.key ?? value,
                { nationalCode: isNationalCode },
              );
            }

            // A count aggregate is a new numeric value, not the original cell
            // value. Page-specific formatters (date/percent/text substring, ...)
            // must not reinterpret it as a leaf value.
            if (isGroupRow && activeAggFunc === "count") {
              const count = Number(value);
              if (Number.isFinite(count)) {
                return isFa
                  ? toPersianDigits(Math.trunc(count).toLocaleString("en-US"))
                  : Math.trunc(count).toLocaleString("en-US");
              }
              return String(value);
            }

            if (typeof value === "boolean") {
              if (isFa) return value ? "فعال" : "غیرفعال";
              return value ? "Active" : "Inactive";
            }

            if (col.valueFormatter) {
              try {
                return col.valueFormatter(params);
              } catch {
                return String(value);
              }
            }

            if (isDate) {
              const date = parseDateTimeValue(value);
              return date ? formatJalali(date) : String(value);
            }

            if (typeof value === "number") {
              const rounded = Math.round(value);
              return isFa
                ? toPersianDigits(rounded.toLocaleString("en-US"))
                : rounded.toLocaleString("en-US");
            }

            return String(value);
          };

      const safeValueGetter = col.valueGetter
        ? (params: any) => {
            const aggregateValue = readGroupAggregateValue(
              params,
              stableColId,
              field,
            );
            if (aggregateValue.found) return aggregateValue.value;
            try {
              return col.valueGetter!(params);
            } catch {
              return "-";
            }
          }
        : undefined;

      const resolvedMinWidth = Math.max(
        64,
        Math.min(
          col.minWidth ?? responsiveHeaderMinWidth,
          responsiveWidth ?? Number.POSITIVE_INFINITY,
        ),
      );
      const def: ColDef = {
        field,
        colId: stableColId,
        headerName: col.headerName,
        headerTooltip: String(col.headerName ?? field),
        width: responsiveWidth,
        minWidth: resolvedMinWidth,
        maxWidth: responsiveMaxWidth,
        flex: col.flex ?? (responsiveWidth ? undefined : 1),
        sortable: col.sortable !== false,
        comparator: isDate
          ? compareDateTimeValues
          : isIdentifier
            ? compareIdentifierValues
            : undefined,
        resizable: col.resizable !== false,
        suppressSizeToFit: Boolean(
          isActionColumn || (col as any).suppressSizeToFit,
        ),
        filter:
          isActionColumn || col.filter === false
            ? false
            : isDate
              ? JalaliFilter
              : explicitFilterType
                ? explicitFilterType
                : isIdentifier
                  ? "agTextColumnFilter"
                  : useSetFilter
                    ? "agSetColumnFilter"
                    : isNumeric
                      ? "agNumberColumnFilter"
                      : true,
        floatingFilter: false,
        enableRowGroup:
          !isActionColumn && col.enableRowGroup !== false && withGrouping,
        enablePivot: withPivot && !isActionColumn && col.enablePivot !== false,
        enableValue: !isActionColumn && col.enableValue !== false,
        editable: col.editable || false,
        pinned: col.pinned,
        hide: Boolean((col as any).hide),
        cellStyle: col.cellStyle as any,
        cellClass: col.cellClass,
        cellRendererParams: col.cellRendererParams,
        tooltipField: col.tooltipField ? String(col.tooltipField) : field,
        tooltipValueGetter: col.tooltipValueGetter,
        wrapText: col.wrapText,
        autoHeight: col.autoHeight,
        valueFormatter,
        valueGetter: safeValueGetter,
        getQuickFilterText: isIdentifier
          ? (params: any) => String(params.value ?? "")
          : undefined,
        cellDataType: isIdentifier ? "text" : undefined,
        useValueFormatterForExport: !isIdentifier,
        aggFunc: isActionColumn
          ? undefined
          : isNationalCode
            ? "count"
            : col.aggFunc || (isNumeric ? "sum" : undefined),
        defaultAggFunc: isActionColumn
          ? undefined
          : isIdentifier
            ? "count"
            : col.defaultAggFunc ?? (isNumeric ? "sum" : "count"),
        allowedAggFuncs: resolvedAllowedAggFuncs,
        // Action/button columns stay visible and manageable in the main Columns panel,
        // but are excluded from pivot, row-group and aggregation targets above.
        suppressColumnsToolPanel: (col as any).suppressColumnsToolPanel,
        suppressFiltersToolPanel: (col as any).suppressFiltersToolPanel,
        lockVisible: (col as any).lockVisible,
        // Selection is rendered in one place only: the dedicated selection column when enabled.
        // Action/button columns never receive row-selection checkboxes.
        checkboxSelection:
          explicitColumnCheckbox || shouldRenderSelectionCheckbox,
        headerCheckboxSelection:
          explicitHeaderCheckbox || shouldRenderSelectionCheckbox,
        headerCheckboxSelectionFilteredOnly:
          (col as any).headerCheckboxSelectionFilteredOnly ?? false,
        headerClass: getColumnSearchHeaderClass as any,
        cellClassRules: {
          "ag-column-search-match": () =>
            columnSearchMatchFieldsRef.current.has(stableColId),
          "ag-column-search-active": () =>
            columnSearchActiveFieldRef.current === stableColId,
        },
        filterParams: {
          buttons: ["clear", "reset", "apply"],
          closeOnApply: true,
          debounceMs: 300,
          ...(isIdentifier ? { textFormatter: normalizePersianFilterText } : {}),
          ...(useSetFilter
            ? {
                ...(isServerSideMode
                  ? {
                      values: (params: any) => {
                        void resolveSetFilterValues(col, stableColId, params);
                      },
                      refreshValuesOnOpen: true,
                      suppressClearModelOnRefreshValues: true,
                    }
                  : {}),
                suppressMiniFilter: false,
                selectAllOnMiniFilter: true,
                caseSensitive: false,
                textFormatter: normalizePersianFilterText,
                valueFormatter: (params: any) => {
                  if (
                    params.value === null ||
                    params.value === undefined ||
                    params.value === ""
                  ) {
                    return isFa ? "(خالی)" : "(Blanks)";
                  }
                  if (typeof params.value === "boolean") {
                    return isFa
                      ? params.value
                        ? "بله"
                        : "خیر"
                      : params.value
                        ? "Yes"
                        : "No";
                  }
                  if (isIdentifier) return String(params.value);
                  if (valueFormatter) {
                    try {
                      return valueFormatter(params as ValueFormatterParams);
                    } catch {
                      return String(params.value);
                    }
                  }
                  return String(params.value);
                },
              }
            : {}),
          ...col.filterParams,
        },
      };

      // Runtime-only metadata used by the auto group renderer. This does not
      // change filtering, sorting, aggregation or leaf-cell formatting.
      (def as any).__agGridRawNumericGroup = isNumeric || isIdentifier;
      (def as any).__agGridNationalCode = isNationalCode;
      (def as any).__agGridIdentifier = isIdentifier;

      const isLegacyMasterDetailRenderer =
        masterDetailEnabled && col.cellRenderer === "agGroupCellRenderer";

      if (col.cellRenderer && !isLegacyMasterDetailRenderer) {
        if (typeof col.cellRenderer === "string") {
          def.cellRenderer = col.cellRenderer;
        } else {
          const originalRenderer = col.cellRenderer;
          def.cellRenderer = (params: ICellRendererParams<T>) => {
            const isGroupRow = (params as any).node?.group === true;
            if (isGroupRow) {
              const value = params.value;
              if (value === undefined || value === null) return "";
              if (params.valueFormatted !== undefined && params.valueFormatted !== null) {
                return String(params.valueFormatted);
              }
              if (value instanceof Date) return formatJalali(value);
              return String(value);
            }

            try {
              const result = originalRenderer(params);
              if (result === null || result === undefined) return null;
              if (React.isValidElement(result)) return result;
              if (Array.isArray(result)) return <>{result}</>;

              return (
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    height: "100%",
                  }}
                >
                  {String(result)}
                </span>
              );
            } catch (error) {
              console.error("Error in cellRenderer:", error);
              return <span style={{ color: "var(--danger)" }}>❌</span>;
            }
          };
        }
      }

      return def;
    });

    return [detailExpandColumn, selectionColumn, ...dataColumnDefs].filter(
      (column): column is ColDef => Boolean(column),
    );
  }, [
    columns,
    masterDetailEnabled,
    resolvedRowSelectionMode,
    selectionEnabled,
    withGrouping,
    withPivot,
    JalaliFilter,
    inferredColumnFieldTypeSignature,
    isFa,
    isServerSideMode,
    tableViewport.width,
    viewportWidth,
    resolveSetFilterValues,
  ]);

  const initialColumnSignature = useMemo(
    () =>
      JSON.stringify({
        masterDetail: masterDetailEnabled,
        selectionMode: resolvedRowSelectionMode,
        columns: columns.map((column, index) => ({
          id: resolveStableColumnId(columns, column, index),
          field: String(column.field ?? ""),
          headerName: String(column.headerName ?? ""),
          width: column.width ?? null,
          minWidth: column.minWidth ?? null,
          maxWidth: column.maxWidth ?? null,
          flex: column.flex ?? null,
          pinned: column.pinned ?? null,
          hidden: Boolean((column as any).hide),
          resizable: column.resizable !== false,
          suppressSizeToFit: Boolean((column as any).suppressSizeToFit),
        })),
      }),
    [columns, masterDetailEnabled, resolvedRowSelectionMode],
  );

  const detailColumnDefs = useMemo<ColDef<TDetail>[]>(
    () =>
      masterDetail
        ? createDetailColumnDefs(masterDetail.detailColumns, isFa)
        : [],
    [masterDetail, isFa],
  );

  const resolvedDetailCellRendererParams = useMemo(() => {
    if (!masterDetailEnabled || !masterDetail) return undefined;

    const sharedDetailOptions: GridOptions<TDetail> = {
      theme: "legacy",
      columnDefs: detailColumnDefs,
      defaultColDef: {
        sortable: true,
        resizable: true,
        filter: true,
        minWidth: 110,
        flex: 1,
      },
      enableRtl: isFa,
      localeText: isFa ? getPersianLocaleText() : undefined,
      rowHeight: 40,
      headerHeight: 40,
      tooltipShowDelay: 250,
      animateRows: false,
      suppressCellFocus: false,
      overlayNoRowsTemplate: isFa
        ? '<span class="ag-grid-table-detail-empty-message">اطلاعات مرتبطی ثبت نشده است</span>'
        : '<span class="ag-grid-table-detail-empty-message">No related records</span>',
      getRowId: masterDetail.getDetailRowId
        ? (params) => String(masterDetail.getDetailRowId?.(params.data))
        : undefined,
      ...masterDetail.detailGridOptions,
    };

    return {
      detailGridOptions: sharedDetailOptions,
      refreshStrategy: "rows" as const,
      getDetailRowData: (params: {
        data: T;
        successCallback: (rows: TDetail[]) => void;
      }) => {
        let result: TDetail[] | Promise<TDetail[]>;
        try {
          result = masterDetail.getDetailRows(params.data);
        } catch (error) {
          masterDetail.onDetailError?.(error, params.data);
          params.successCallback([]);
          return;
        }

        Promise.resolve(result)
          .then((rows) => {
            params.successCallback(Array.isArray(rows) ? rows : []);
          })
          .catch((error: unknown) => {
            masterDetail.onDetailError?.(error, params.data);
            params.successCallback([]);
          });
      },
    };
  }, [
    detailColumnDefs,
    isFa,
    masterDetail,
    masterDetailEnabled,
  ]);

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
      floatingFilter: false,
      suppressHeaderFilterButton: false,
      enableRowGroup: true,
      enableValue: true,
      enablePivot: withPivot,
      minWidth: 96,
      flex: 1,
      wrapHeaderText: false,
      autoHeaderHeight: false,
      suppressSizeToFit: false,
      headerClass: "ag-center-header",
      cellStyle: {
        fontSize: "var(--ag-grid-table-font-size, 16px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
      },
      filterParams: {
        buttons: ["clear", "reset", "apply"],
        closeOnApply: true,
        debounceMs: 300,
      },
    }),
    [withGrouping, withPivot],
  );

  const autoGroupColumnDef = useMemo<any>(
    () => ({
      headerName: isFa ? "گروه" : "Group",
      minWidth: 220,
      width: 260,
      maxWidth: 420,
      resizable: true,
      sortable: true,
      suppressSizeToFit: true,
      headerClass: "ag-center-header ag-grid-table-auto-group-header",
      cellClass: "ag-grid-table-auto-group-cell",
      cellRenderer: RowGroupCellRenderer,
      cellRendererParams: {
        isFa,
        suppressCount: true,
      },
    }),
    [isFa],
  );

  // ============================================================
  // Side bar: AG Grid-native Columns panel owns Row Labels / Values / Column Labels.
  // ============================================================
  const sideBar = useMemo<SideBarDef | undefined>(() => {
    if (!withSidebar) return undefined;

    return {
      toolPanels: [
        {
          id: "columns",
          labelDefault: isFa ? "انتخاب ستون‌ها" : "Columns",
          labelKey: "columns",
          iconKey: "columns",
          toolPanel: "agColumnsToolPanel",
          toolPanelParams: {
            suppressRowGroups: false,
            suppressValues: false,
            suppressPivots: !withPivot,
            suppressPivotMode: !withPivot,
            suppressColumnFilter: false,
            suppressColumnSelectAll: false,
            suppressColumnExpandAll: false,
          },
        },
        {
          id: "filters",
          labelDefault: isFa ? "فیلترها" : "Filters",
          labelKey: "filters",
          iconKey: "filter",
          toolPanel: "agFiltersToolPanel",
        },
      ],
      position: isFa ? "left" : "right",
    };
  }, [withSidebar, withPivot, isFa]);

  // ============================================================
  // ✅ Status Bar - اصلاح‌شده
  // ============================================================
  const statusBarDef: any = useMemo(
    () => ({
      statusPanels: [
        {
          statusPanel: "agTotalAndFilteredRowCountComponent",
          align: isFa ? "right" : "left",
        },
        {
          statusPanel: "agTotalRowCountComponent",
          align: isFa ? "right" : "left",
        },
        {
          statusPanel: "agFilteredRowCountComponent",
          align: isFa ? "right" : "left",
        },
        {
          statusPanel: "agSelectedRowCountComponent",
          align: isFa ? "left" : "right",
        },
        {
          statusPanel: "agAggregationComponent",
          align: isFa ? "left" : "right",
        },
      ],
    }),
    [isFa],
  );

  const rowSelectionConfig = useMemo<any>(() => {
    if (resolvedRowSelectionMode === "none") return undefined;
    // Use the legacy string mode used by hr_react as the primary config because it
    // keeps checkboxSelection/headerCheckboxSelection column props active across AG Grid 32+.
    return resolvedRowSelectionMode === "single" ? "single" : "multiple";
  }, [resolvedRowSelectionMode]);

  const selectionColumnDef = useMemo(() => undefined, []);

  const processCellForClipboard = useCallback(
    (params: any): string => {
      const { value } = params;
      if (value == null) return "";
      if (value instanceof Date)
        return isFa ? formatJalali(value) : value.toLocaleDateString();
      return String(value);
    },
    [isFa],
  );

  const captureFilterOpenScrollPosition = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!preventFilterOpenScrollJump || typeof window === "undefined") return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        !target.closest(
          ".ag-header-cell-menu-button, .ag-header-cell-filter-button, .ag-icon-filter, .ag-filter-icon",
        )
      )
        return;

      filterOpenScrollSnapshotRef.current = {
        windowX: window.scrollX,
        windowY: window.scrollY,
      };
    },
    [preventFilterOpenScrollJump],
  );

  const restoreFilterOpenScrollPosition = useCallback(() => {
    if (!preventFilterOpenScrollJump || typeof window === "undefined") return;
    const snapshot = filterOpenScrollSnapshotRef.current;
    if (!snapshot) return;
    filterOpenScrollSnapshotRef.current = null;

    const restore = () => {
      window.scrollTo({
        left: snapshot.windowX,
        top: snapshot.windowY,
        behavior: "instant",
      });
    };

    // AG Grid focuses the mini-filter after attaching the popup. Restore once
    // immediately after attachment and once after the browser focus/paint pass.
    scheduleAGGridAnimationFrame(() => {
      restore();
      window.setTimeout(restore, 0);
    });
  }, [preventFilterOpenScrollJump]);

  const postProcessGridPopup = useCallback(
    (params: { ePopup?: HTMLElement; type?: string }) => {
      const popup = params?.ePopup;
      if (!popup || !popupClassName) return;
      const popupType = String(params.type ?? "").toLowerCase();
      const isFilterPopup =
        popupType.includes("filter") || Boolean(popup.querySelector(".ag-filter"));
      if (!isFilterPopup) return;
      popupClassName
        .split(/\s+/)
        .filter(Boolean)
        .forEach((className) => popup.classList.add(className));
    },
    [popupClassName],
  );

  const fitVisibleColumns = useCallback(
    (
      delayMs = 160,
      reason:
        | "initial"
        | "data"
        | "resize"
        | "layout"
        | "visibility"
        | "pivot"
        | "manual" = "layout",
      force = false,
    ) => {
      const api = gridApi ?? gridRef.current?.api;
      return scheduleAutoFitGridColumns(api, {
        container: gridContainerRef.current,
        delayMs,
        minColumnWidth: 96,
        reason,
        force,
        measureContent:
          (force && reason === "manual") || reason === "initial",
        stretchToFill: true,
        protectedColumnIds: manuallyResizedColumnIdsRef.current,
      });
    },
    [gridApi],
  );

  const resetTransientGridStateForFreshMount = useCallback(
    (api: GridApi | null | undefined, updateReactState = true) => {
      if (!api) return;
      const agApi = api as any;

      resetGridRuntimeState(agApi);
      manuallyResizedColumnIdsRef.current.clear();
      savedLayoutAppliedRef.current = false;
      hasAutoSizedInitialColumnsRef.current = false;
      initialAutoSizeScheduledRef.current = false;
      initialAutoSizeGenerationRef.current += 1;
      isInitialAutoSizingRef.current = false;
      if (updateReactState) {
        setQuickFilter((prev) => (prev === "" ? prev : ""));
        setSelectedRows((prev) => (prev.length === 0 ? prev : []));
        setActiveDynamicFilter((prev) => (prev === "all" ? prev : "all"));
        setGroupColumns((prev) => (prev.length === 0 ? prev : []));
        setIsPivotMode((prev) => (prev === false ? prev : false));
      }
    },
    [],
  );

  const autoSizeInitialColumnsOnce = useCallback(
    (api: GridApi | null | undefined) => {
      if (
        !api ||
        hasAutoSizedInitialColumnsRef.current ||
        initialAutoSizeScheduledRef.current ||
        savedLayoutAppliedRef.current
      )
        return;

      initialAutoSizeScheduledRef.current = true;
      isInitialAutoSizingRef.current = true;

      const generation = initialAutoSizeGenerationRef.current;
      const runInitialAutoSize = () => {
        if (
          generation !== initialAutoSizeGenerationRef.current ||
          savedLayoutAppliedRef.current ||
          hasAutoSizedInitialColumnsRef.current
        ) {
          if (generation === initialAutoSizeGenerationRef.current) {
            initialAutoSizeScheduledRef.current = false;
            isInitialAutoSizingRef.current = false;
          }
          return;
        }

        scheduleAutoFitGridColumns(api, {
          container: gridContainerRef.current,
          minColumnWidth: 96,
          reason: "initial",
          force: true,
          measureContent: true,
          stretchToFill: true,
          protectedColumnIds: manuallyResizedColumnIdsRef.current,
          onComplete: (completed) => {
            if (generation !== initialAutoSizeGenerationRef.current) return;
            hasAutoSizedInitialColumnsRef.current = completed;
            initialAutoSizeScheduledRef.current = false;
            isInitialAutoSizingRef.current = false;
          },
        });
      };

      const scheduleAfterFonts = () => {
        if (generation !== initialAutoSizeGenerationRef.current) return;
        scheduleAGGridAnimationFrame(runInitialAutoSize);
      };

      const fontSet =
        typeof document !== "undefined" ? document.fonts : undefined;
      if (fontSet && fontSet.status !== "loaded") {
        fontSet.ready.then(scheduleAfterFonts, scheduleAfterFonts);
      } else {
        scheduleAfterFonts();
      }
    },
    [],
  );

  useEffect(() => {
    if (!gridApi) return;
    if (initialColumnSignatureRef.current !== initialColumnSignature) {
      initialColumnSignatureRef.current = initialColumnSignature;
      initialAutoSizeGenerationRef.current += 1;
      hasAutoSizedInitialColumnsRef.current = false;
      initialAutoSizeScheduledRef.current = false;
      isInitialAutoSizingRef.current = false;
    }
    autoSizeInitialColumnsOnce(gridApi);
  }, [
    autoSizeInitialColumnsOnce,
    data.length,
    gridApi,
    initialColumnSignature,
  ]);

  useEffect(() => {
    if (!gridApi || withPivot) return;
    try { gridApi.setPivotColumns([]); } catch {}
    try { gridApi.setGridOption("pivotMode", false); } catch {}
    setIsPivotMode(false);
  }, [gridApi, withPivot]);

  useEffect(() => {
    if (!gridApi || !withPivot || typeof document === "undefined") return;
    const root = rootRef.current;
    if (!root) return;

    const cleanups: Array<() => void> = [];
    const clamp = (value: number, min: number, max: number) =>
      Math.min(max, Math.max(min, value));

    const installSplitters = () => {
      const wrapper = root.querySelector<HTMLElement>(
        ".ag-theme-alpine-custom .ag-tool-panel-wrapper",
      );
      if (!wrapper) return;
      const dropSections = Array.from(
        wrapper.querySelectorAll<HTMLElement>(".ag-column-drop"),
      ).filter(
        (section) =>
          section.closest(".ag-tool-panel-wrapper") === wrapper ||
          Boolean(section.closest(".ag-column-panel")),
      );

      dropSections.forEach((section, index) => {
        section.classList.add("ag-grid-table-pivot-section-resizable");
        if (index >= dropSections.length - 1) return;
        if (
          section.nextElementSibling?.classList.contains(
            "ag-grid-table-pivot-section-splitter",
          )
        )
          return;

        const splitter = document.createElement("div");
        splitter.className = "ag-grid-table-pivot-section-splitter";
        splitter.setAttribute("role", "separator");
        splitter.setAttribute("aria-orientation", "horizontal");
        splitter.setAttribute(
          "title",
          isFa ? "برای تغییر ارتفاع بکشید" : "Drag to resize this section",
        );
        section.insertAdjacentElement("afterend", splitter);

        let frame = 0;
        let lastClientY = 0;
        const onPointerDown = (event: PointerEvent) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();

          const startY = event.clientY;
          const startHeight = section.getBoundingClientRect().height || 96;
          const panelHeight = wrapper.getBoundingClientRect().height || 520;
          const maxHeight = clamp(panelHeight - 112, 150, 360);
          lastClientY = startY;
          root.classList.add("ag-grid-table-pivot-section-resizing");
          splitter.classList.add("is-dragging");

          const applyHeight = () => {
            frame = 0;
            const delta = lastClientY - startY;
            const nextHeight = clamp(
              Math.round(startHeight + delta),
              72,
              maxHeight,
            );
            section.style.setProperty("height", `${nextHeight}px`, "important");
            section.style.setProperty(
              "max-height",
              `${Math.max(nextHeight, 72)}px`,
              "important",
            );
            section.style.setProperty("overflow-y", "auto", "important");
            section.classList.add("ag-grid-table-pivot-section-user-sized");
          };

          const onPointerMove = (moveEvent: PointerEvent) => {
            moveEvent.preventDefault();
            lastClientY = moveEvent.clientY;
            if (!frame) frame = window.requestAnimationFrame(applyHeight);
          };

          const onPointerUp = () => {
            if (frame) {
              window.cancelAnimationFrame(frame);
              frame = 0;
              applyHeight();
            }
            root.classList.remove("ag-grid-table-pivot-section-resizing");
            splitter.classList.remove("is-dragging");
            document.removeEventListener("pointermove", onPointerMove);
            document.removeEventListener("pointerup", onPointerUp);
            document.removeEventListener("pointercancel", onPointerUp);
          };

          document.addEventListener("pointermove", onPointerMove, {
            passive: false,
          });
          document.addEventListener("pointerup", onPointerUp);
          document.addEventListener("pointercancel", onPointerUp);
        };

        splitter.addEventListener("pointerdown", onPointerDown);
        cleanups.push(() => {
          splitter.removeEventListener("pointerdown", onPointerDown);
          splitter.remove();
        });
      });
    };

    const observer = new MutationObserver(() => installSplitters());
    observer.observe(root, { childList: true, subtree: true });
    installSplitters();

    return () => {
      observer.disconnect();
      cleanups.splice(0).forEach((cleanup) => cleanup());
      root.classList.remove("ag-grid-table-pivot-section-resizing");
    };
  }, [gridApi, isFa, withPivot]);

  const onPaginationChanged = useCallback(
    (event: { api: GridApi<T> }) => {
      if (!isServerSideMode) return;
      const nextPageSize = Number(event.api.paginationGetPageSize?.());
      if (!Number.isFinite(nextPageSize) || nextPageSize < 1) return;
      const normalizedPageSize = Math.floor(nextPageSize);
      if (normalizedPageSize === serverSidePageSize) return;
      event.api.paginationGoToFirstPage?.();
      setServerSidePageSize(normalizedPageSize);
    },
    [isServerSideMode, serverSidePageSize],
  );

  // ============================================================
  // ✅ OnGridReady - اصلاح‌شده
  // ============================================================
  const onGridReady = useCallback(
    (params: GridReadyEvent) => {
      setGridApi(params.api);

      // Grid reset emits column/filter events. Guard the whole initialization
      // sequence so those transient default events can never overwrite a saved
      // layout before Auto Restore has a chance to apply it.
      isRestoringGridStateRef.current = true;
      resetTransientGridStateForFreshMount(params.api);

      let restoredPivotMode: boolean | null = null;
      if (autoRestoreColumnState) {
        const restoreResult = restoreGridState(
          params.api,
          getBrowserStorage(),
          columnStateStorageKey,
          {
            restoreQuickFilter: persistQuickFilter ? setQuickFilter : undefined,
            restorePivotMode: (value) => {
              restoredPivotMode = value;
              setIsPivotMode(value);
            },
            allowPivotMode: withPivot,
          },
        );
        if (restoreResult.restored) {
          savedLayoutAppliedRef.current = true;
          hasAutoSizedInitialColumnsRef.current = true;
        }
      }
      isRestoringGridStateRef.current = false;
      const readyAt = getRuntimeNow();
      const initialRenderMs = Math.max(0, readyAt - mountedAtRef.current);

      if (!initialReadyReportedRef.current) {
        initialReadyReportedRef.current = true;
        const initialWarnings = evaluateAGGridPerformanceBudget(
          {
            rowCount: effectiveRowCountForDiagnostics,
            columnCount: columns.length,
            cellCount: effectiveRowCountForDiagnostics * columns.length,
            initialRenderMs,
          },
          performanceBudget,
        );
        setPerformanceWarnings(initialWarnings);
        onPerformanceWarnings?.(initialWarnings);
        emitTelemetry(
          "grid.ready" as any,
          {
            initialRenderMs: Math.round(initialRenderMs),
            warningCount: initialWarnings.length,
          },
          {
            durationMs: Math.round(initialRenderMs),
            severity: initialWarnings.length > 0 ? "warning" : "info",
          },
        );
        if (initialWarnings.length > 0) {
          emitTelemetry(
            "grid.render.performance_warning" as any,
            {
              phase: "initial_ready",
              warnings: initialWarnings,
            },
            { severity: "warning", durationMs: Math.round(initialRenderMs) },
          );
        }
      }

      // ===== Set pivot mode based on restored state (when available) =====
      const effectivePivotMode = withPivot && (restoredPivotMode ?? isPivotMode);
      if (!withPivot) {
        try { params.api.setPivotColumns([]); } catch {}
      }
      params.api.setGridOption("pivotMode", effectivePivotMode);

      // Pivot controls live inside AG Grid's standard Columns Tool Panel.
      if (effectivePivotMode && withSidebar) {
        params.api.openToolPanel("columns");
      } else {
        params.api.closeToolPanel();
      }

      // ===== Only close sidebar if pivot is NOT active =====
      // This prevents the sidebar from being closed when pivot is enabled
      if (!effectivePivotMode) {
        params.api.closeToolPanel();
      }

      onExternalGridReady?.(params);
    },
    [
      columns.length,
      effectiveRowCountForDiagnostics,
      emitTelemetry,
      isServerSideMode,
      onExternalGridReady,
      onPerformanceWarnings,
      performanceBudget,
      resetTransientGridStateForFreshMount,
      resolvedServerSideDatasource,
      autoRestoreColumnState,
      columnStateStorageKey,
      persistQuickFilter,
      isPivotMode,
      withSidebar,
      withPivot,
    ],
  );

  const previousServerSideRefreshKeyRef = useRef(serverSideRefreshKey);
  useEffect(() => {
    if (previousServerSideRefreshKeyRef.current === serverSideRefreshKey) return;
    previousServerSideRefreshKeyRef.current = serverSideRefreshKey;
    if (!gridApi || !isServerSideMode) return;

    // `resolvedServerSideDatasource` is recreated from `serverSideRefreshKey`
    // above and the datasource effect installs it on the grid. Reset the
    // visible page as well so a create/delete cannot leave the user on a stale
    // page index after the row count changes. Do not call refreshServerSide()
    // here: doing both would issue a duplicate request for the same mutation.
    gridApi.paginationGoToFirstPage?.();
  }, [gridApi, isServerSideMode, serverSideRefreshKey]);

  const syncGroupColumns = useCallback(() => {
    try {
      setGroupColumns(
        gridApi?.getRowGroupColumns().map((c) => c.getColId()) || [],
      );
    } catch {}
  }, [gridApi]);

  const onSelectionChanged = useCallback(() => {
    const selected = gridRef.current?.api.getSelectedRows() || [];
    setSelectedRows(selected);
    onSelectionChange?.(selected);
    onSelectionChangedProp?.(selected);
    emitTelemetry(
      "grid.selection.changed" as any,
      { selectedCount: selected.length },
      { severity: "debug" },
    );
  }, [emitTelemetry, onSelectionChange, onSelectionChangedProp]);

  const onRowClicked = useCallback(
    (event: any) => {
      const target = event?.event?.target;
      if (
        target instanceof Element &&
        target.closest(
          '[data-grid-action], button, a, input, select, textarea, [role="button"], [role="menuitem"]',
        )
      ) {
        return;
      }

      if (event.data) {
        emitTelemetry(
          "grid.row.clicked" as any,
          { rowId: event.node?.id ?? event.data?.id },
          { severity: "debug" },
        );
        if (onRowClick) onRowClick(event.data);
      }
    },
    [emitTelemetry, onRowClick],
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const startedAt = getRuntimeNow();
    emitTelemetry("grid.refresh.started" as any);
    try {
      if (onRefresh) await onRefresh();
      setTimeout(() => {
        if (isServerSideMode) gridApi?.refreshServerSide({ purge: true });
        else gridApi?.refreshCells({ force: false });
      }, 100);
      const durationMs = Math.round(getRuntimeNow() - startedAt);
      emitTelemetry("grid.refresh.succeeded" as any, {}, { durationMs });
    } catch (error) {
      const normalizedError =
        error instanceof Error ? error : new Error("Refresh failed");
      emitTelemetry(
        "grid.refresh.failed" as any,
        { message: normalizedError.message },
        { severity: "error" },
      );
      throw error;
    } finally {
      setIsRefreshing(false);
    }
  }, [emitTelemetry, onRefresh, gridApi, fitVisibleColumns, isServerSideMode]);

  const exportToCsv = useCallback(() => {
    const fileName = createDatedExportFileName(exportBaseName, "csv");
    gridRef.current?.api.exportDataAsCsv({
      fileName,
      allColumns: true,
      processCellCallback: processCellForClipboard,
    });
    emitTelemetry("grid.export.csv" as any, { fileName });
  }, [emitTelemetry, exportBaseName, processCellForClipboard]);

  const exportToExcel = useCallback(() => {
    const fileName = createDatedExportFileName(exportBaseName, "xlsx");
    try {
      gridRef.current?.api.exportDataAsExcel({
        fileName,
        sheetName: exportBaseName.slice(0, 31) || "Sheet1",
      });
      emitTelemetry("grid.export.excel" as any, { fileName });
    } catch (error) {
      const normalizedError =
        error instanceof Error
          ? error
          : new Error("Excel export is not available");
      emitTelemetry(
        "grid.error" as any,
        { area: "excel_export", message: normalizedError.message },
        { severity: "error" },
      );
      showStatus(
        isFa
          ? "خروجی Excel در این نسخه AG Grid فعال نیست"
          : "Excel export is not available in this AG Grid build",
      );
    }
  }, [emitTelemetry, exportBaseName, isFa, showStatus]);

  const clearGrouping = useCallback(() => {
    gridApi?.setRowGroupColumns([]);
    setGroupColumns([]);
    fitVisibleColumns(180, "visibility");
  }, [gridApi, fitVisibleColumns]);

  useEffect(() => {
    if (
      !autoResizeOnContainer ||
      !gridApi ||
      !gridContainerRef.current ||
      typeof ResizeObserver === "undefined"
    )
      return;

    let timeout: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver((entries) => {
      const nextWidth = Math.round(
        entries[0]?.contentRect?.width ??
          gridContainerRef.current?.clientWidth ??
          0,
      );
      if (
        nextWidth > 0 &&
        Math.abs(nextWidth - lastObservedContainerWidthRef.current) < 64
      )
        return;
      lastObservedContainerWidthRef.current = nextWidth;

      if (
        nextWidth > 0 &&
        !hasAutoSizedInitialColumnsRef.current &&
        !initialAutoSizeScheduledRef.current &&
        !savedLayoutAppliedRef.current
      ) {
        autoSizeInitialColumnsOnce(gridApi);
        return;
      }

      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(
        () => {
          try {
            fitVisibleColumns(220, "resize");
            emitTelemetry(
              "grid.runtime.container_resized" as any,
              {},
              { severity: "debug" },
            );
          } catch (error) {
            const normalizedError =
              error instanceof Error
                ? error
                : new Error("Container resize handling failed");
            emitTelemetry(
              "grid.runtime.resize_failed" as any,
              { message: normalizedError.message },
              { severity: "warning" },
            );
          }
        },
        Math.max(220, resizeDebounceMs),
      );
    });

    observer.observe(gridContainerRef.current);
    return () => {
      if (timeout) clearTimeout(timeout);
      observer.disconnect();
    };
  }, [
    autoResizeOnContainer,
    emitTelemetry,
    gridApi,
    resizeDebounceMs,
    fitVisibleColumns,
    autoSizeInitialColumnsOnce,
  ]);

  const getRowId = useCallback(
    (params: any) => {
      const compatibilityGroupId = params.data?.__agGridGroupId;
      if (compatibilityGroupId) return String(compatibilityGroupId);
      if (getRowIdProp && params.data)
        return String(getRowIdProp(params.data, params.node?.rowIndex));
      const id = params.data?.id;
      if (id !== undefined && id !== null) return String(id);

      if (params.data && typeof params.data === "object") {
        const rowObject = params.data as object;
        const existingId = fallbackRowIdMapRef.current.get(rowObject);
        if (existingId) return existingId;

        const generatedId = `row-${fallbackRowIdCounterRef.current++}`;
        fallbackRowIdMapRef.current.set(rowObject, generatedId);
        return generatedId;
      }

      return String(params.node?.id ?? params.node?.rowIndex ?? "row");
    },
    [getRowIdProp],
  );

  const getServerSideChildCount = useCallback((row: any) => {
    const count = Number(row?.__agGridChildCount);
    return Number.isFinite(count) && count >= 0 ? Math.trunc(count) : undefined;
  }, []);

  const saveColumnState = useCallback(
    (silent = false) => {
      try {
        const ok = saveGridState(
          gridApi,
          getBrowserStorage(),
          columnStateStorageKey,
          persistQuickFilter ? quickFilter : undefined,
        );
        emitTelemetry("grid.layout.saved" as any, { ok, silent });
        const shouldSaveBackendPreference = Boolean(
          resolvedPreferencesAdapter &&
          (autoSavePreferences || backendIntegration?.autoSavePreferences),
        );
        if (shouldSaveBackendPreference) {
          const snapshot = createGridStateSnapshot(
            gridApi,
            persistQuickFilter ? quickFilter : undefined,
          );
          if (snapshot) {
            void resolvedPreferencesAdapter!
              .save(snapshot, backendContext)
              .then(() =>
                emitTelemetry("grid.backend.preferences_saved" as any, {
                  silent,
                }),
              )
              .catch((error) => {
                const normalizedError =
                  error instanceof Error
                    ? error
                    : new Error("Failed to save grid preferences to backend");
                emitTelemetry(
                  "grid.backend.preferences_failed" as any,
                  { area: "save", message: normalizedError.message },
                  { severity: "error" },
                );
                onPreferencesSyncError?.(normalizedError);
              });
          }
        }
        if (!silent)
          showStatus(
            ok
              ? isFa
                ? "چیدمان جدول ذخیره شد"
                : "Grid layout saved"
              : isFa
                ? "ذخیره‌سازی در مرورگر در دسترس نیست"
                : "Browser storage is unavailable",
          );
      } catch (error) {
        const normalizedError =
          error instanceof Error
            ? error
            : new Error("Failed to save grid layout");
        emitTelemetry(
          "grid.error" as any,
          { area: "layout_save", message: normalizedError.message },
          { severity: "error" },
        );
        if (!silent)
          showStatus(
            isFa
              ? "ذخیره چیدمان جدول ناموفق بود"
              : "Failed to save grid layout",
          );
      }
    },
    [
      autoSavePreferences,
      backendContext,
      backendIntegration?.autoSavePreferences,
      emitTelemetry,
      gridApi,
      columnStateStorageKey,
      onPreferencesSyncError,
      persistQuickFilter,
      quickFilter,
      resolvedPreferencesAdapter,
      showStatus,
      isFa,
    ],
  );

  const restoreColumnState = useCallback(() => {
    isRestoringGridStateRef.current = true;
    const result = restoreGridState(
      gridApi,
      getBrowserStorage(),
      columnStateStorageKey,
      {
        restoreQuickFilter: persistQuickFilter ? setQuickFilter : undefined,
        restorePivotMode: setIsPivotMode,
        allowPivotMode: withPivot,
      },
    );
    isRestoringGridStateRef.current = false;
    emitTelemetry(
      "grid.layout.restored" as any,
      result as unknown as Record<string, unknown>,
    );
    if (result.restored) {
      savedLayoutAppliedRef.current = true;
      hasAutoSizedInitialColumnsRef.current = true;
      showStatus(isFa ? "چیدمان جدول بازیابی شد" : "Grid layout restored");
    } else if (result.clearedCorruptState)
      showStatus(
        isFa
          ? "چیدمان ذخیره‌شده نامعتبر بود و پاک شد"
          : "Invalid saved layout was cleared",
      );
    else
      showStatus(
        isFa ? "چیدمان ذخیره‌شده‌ای یافت نشد" : "No saved layout found",
      );
  }, [
    emitTelemetry,
    gridApi,
    columnStateStorageKey,
    persistQuickFilter,
    withPivot,
    showStatus,
    isFa,
  ]);

  const resetColumnState = useCallback(() => {
    clearGridState(getBrowserStorage(), columnStateStorageKey);
    manuallyResizedColumnIdsRef.current.clear();
    gridApi?.resetColumnState();
    gridApi?.setFilterModel(null);
    setQuickFilter("");
    fitVisibleColumns(0, "layout");
    emitTelemetry("grid.layout.reset" as any);
    showStatus(isFa ? "چیدمان جدول بازنشانی شد" : "Grid layout reset");
  }, [
    emitTelemetry,
    fitVisibleColumns,
    gridApi,
    columnStateStorageKey,
    showStatus,
    isFa,
  ]);

  const getMainMenuItems = useCallback(
    (params: any): any[] => {
      const defaultItems = params.defaultItems || [];
      if (!isFa) return defaultItems;

      return defaultItems.map((item: any) => {
        if (item === "columnChooser" || item === "chooseColumns") {
          return {
            name: "انتخاب ستون‌ها",
            action: () => {
              try {
                if (typeof params.api?.showColumnChooser === "function") {
                  params.api.showColumnChooser({ column: params.column });
                } else {
                  params.api?.openToolPanel?.("columns");
                }
              } catch {
                try {
                  params.api?.openToolPanel?.("columns");
                } catch {}
              }
            },
          };
        }
        if (
          item === "autoSizeThis" ||
          item === "autosizeThis" ||
          item === "autosizeThisColumn"
        )
          return "autoSizeThis";
        if (
          item === "autoSizeAll" ||
          item === "autosizeAll" ||
          item === "autosizeAllColumns"
        )
          return "autoSizeAll";
        return item;
      });
    },
    [isFa],
  );

  const parseFormulaNumber = useCallback((value: unknown): number | null => {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (value == null) return null;
    const normalized = String(value)
      .trim()
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[٬,\s]/g, "")
      .replace(/٫/g, ".")
      .replace(/[^0-9.+-]/g, "");
    if (
      !normalized ||
      normalized === "-" ||
      normalized === "+" ||
      normalized === "."
    )
      return null;
    const numeric = Number(normalized);
    return Number.isFinite(numeric) ? numeric : null;
  }, []);

  const calculateFormulaResult = useCallback(
    (values: number[], formula: "sum" | "avg" | "count" | "min" | "max") => {
      const numericValues = values.filter(Number.isFinite);
      if (formula === "count") return numericValues.length;
      if (numericValues.length === 0) return null;
      if (formula === "sum")
        return numericValues.reduce((acc, value) => acc + value, 0);
      if (formula === "avg")
        return (
          numericValues.reduce((acc, value) => acc + value, 0) /
          numericValues.length
        );
      if (formula === "min") return Math.min(...numericValues);
      if (formula === "max") return Math.max(...numericValues);
      return null;
    },
    [],
  );

  const openFormulaModal = useCallback(
    (formula: "sum" | "avg" | "count" | "min" | "max") => {
      const api = gridRef.current?.api ?? gridApi;
      if (!api) return;
      const ranges = api.getCellRanges?.() ?? [];
      const values: number[] = [];
      const columnsInRange = new Set<string>();
      let ignoredCount = 0;
      let totalCells = 0;

      for (const range of ranges) {
        const startIndex = Math.min(
          range.startRow?.rowIndex ?? 0,
          range.endRow?.rowIndex ?? range.startRow?.rowIndex ?? 0,
        );
        const endIndex = Math.max(
          range.startRow?.rowIndex ?? 0,
          range.endRow?.rowIndex ?? range.startRow?.rowIndex ?? 0,
        );
        const rangeColumns = range.columns ?? [];
        for (const column of rangeColumns) {
          const colDef = column.getColDef?.() ?? {};
          columnsInRange.add(String(colDef.headerName ?? column.getColId()));
        }
        for (let rowIndex = startIndex; rowIndex <= endIndex; rowIndex += 1) {
          const rowNode = api.getDisplayedRowAtIndex(rowIndex);
          if (!rowNode) continue;
          for (const column of rangeColumns) {
            totalCells += 1;
            let rawValue: unknown = undefined;
            try {
              rawValue = (api as any).getValue?.(column, rowNode as any);
            } catch {}
            if (rawValue == null) {
              const colDef = column.getColDef?.() ?? {};
              const field =
                typeof colDef.field === "string"
                  ? colDef.field
                  : column.getColId?.();
              rawValue =
                field && rowNode.data
                  ? (rowNode.data as any)[field]
                  : undefined;
            }
            const numeric = parseFormulaNumber(rawValue);
            if (numeric != null) values.push(numeric);
            else ignoredCount += 1;
          }
        }
      }

      if (totalCells === 0) {
        const focusedCell = api.getFocusedCell?.();
        if (focusedCell) {
          const rowNode = api.getDisplayedRowAtIndex(focusedCell.rowIndex);
          const column = focusedCell.column as any;
          let rawValue: unknown = undefined;
          try {
            rawValue = (api as any).getValue?.(column, rowNode as any);
          } catch {}
          if (rawValue == null) {
            const colDef = column?.getColDef?.() ?? {};
            const field =
              typeof colDef.field === "string"
                ? colDef.field
                : column?.getColId?.();
            rawValue =
              field && rowNode?.data ? (rowNode.data as any)[field] : undefined;
            columnsInRange.add(String(colDef.headerName ?? field ?? ""));
          }
          totalCells = 1;
          const numeric = parseFormulaNumber(rawValue);
          if (numeric != null) values.push(numeric);
          else ignoredCount = 1;
        }
      }

      if (totalCells === 0) {
        showStatus(
          isFa ? "ابتدا چند سلول را انتخاب کنید" : "Select cells first",
        );
        return;
      }
      setFormulaModal({
        formula,
        columns: Array.from(columnsInRange),
        values,
        ignoredCount,
        totalCells,
      });
    },
    [gridApi, isFa, parseFormulaNumber, showStatus],
  );

  // ============================================================
  // Context Menu
  // ============================================================
  const getContextMenuItems = useCallback(
    (params: GetContextMenuItemsParams): any[] => {
      const api = params.api || gridRef.current?.api;
      if (!api) return params.defaultItems || [];
      const hasRange = () => {
        const r = api.getCellRanges();
        return r && r.length > 0;
      };

      const items: any[] = [];

      // Copy submenu
      items.push({
        name: isFa ? "📋 کپی" : "📋 Copy",
        subMenu: [
          {
            name: isFa ? "کپی معمول" : "Default Copy",
            action: () => {
              try {
                api.copySelectedRangeToClipboard({ includeHeaders: false });
              } catch {}
            },
          },
          {
            name: isFa ? "کپی با هدر" : "Copy with Headers",
            action: () => {
              try {
                api.copySelectedRangeToClipboard({ includeHeaders: true });
              } catch {}
            },
          },
          {
            name: isFa ? "کپی با گروه‌بندی" : "Copy with Grouping",
            action: () => {
              try {
                const rows: string[][] = [];
                const cols = api.getAllDisplayedColumns();
                const headers = cols.map(
                  (c: any) => c.getColDef().headerName ?? c.getColId(),
                );
                rows.push(headers);
                api.forEachNodeAfterFilterAndSort((node: any) => {
                  if (!node) return;
                  const row = cols.map((column: any) => {
                    const colDef = column.getColDef?.() ?? {};
                    const isIdentifier = Boolean(
                      (colDef as any).__agGridIdentifier,
                    );
                    let value: unknown;

                    try {
                      const getCellValue = (api as any).getCellValue;
                      if (typeof getCellValue === "function") {
                        value = getCellValue.call(api, {
                          rowNode: node,
                          colKey: column,
                          useFormatter: !isIdentifier,
                        });
                      }
                    } catch {}

                    if (value === undefined) {
                      try {
                        const colId = column.getColId?.();
                        if (colId && typeof node.getDataValue === "function") {
                          value = node.getDataValue(colId);
                        }
                      } catch {}
                    }

                    if (value === undefined && node.data && colDef.field) {
                      value = node.data[colDef.field];
                    }
                    return value == null ? "" : String(value);
                  });

                  if (node.group && row.every((value: string) => value === "")) {
                    row[0] = String(node.key ?? "");
                  }
                  rows.push(row);
                });
                const tsv = rows.map((r: string[]) => r.join("\t")).join("\n");
                navigator.clipboard.writeText(tsv).catch(() => {});
              } catch {}
            },
          },
        ],
      });

      // Preserve native AG Grid actions that are not replaced by our custom
      // Copy / Export / Chart entries. This keeps features such as Paste and
      // future native menu items available without creating duplicates.
      const customHandledDefaultItems = new Set([
        "copy",
        "copyWithHeaders",
        "export",
        "csvExport",
        "excelExport",
        "chartRange",
        "pivotChart",
        "separator",
      ]);
      const preservedNativeItems = (params.defaultItems ?? []).filter(
        (item: any) =>
          typeof item !== "string" || !customHandledDefaultItems.has(item),
      );
      if (preservedNativeItems.length > 0) {
        items.push(...preservedNativeItems);
      }
      items.push("separator");

      // Export submenu
      const exportSubMenu: any[] = [];
      if (withExcelExport) {
        exportSubMenu.push({
          name: isFa ? "📗 خروجی Excel" : "📗 Export to Excel",
          action: () => {
            try {
              api.exportDataAsExcel({
                fileName: createDatedExportFileName(exportBaseName, "xlsx"),
                sheetName: exportBaseName.slice(0, 31) || "Sheet1",
              });
            } catch {
              showStatus(
                isFa
                  ? "خروجی Excel در این نسخه AG Grid فعال نیست"
                  : "Excel export is not available in this AG Grid build",
              );
            }
          },
        });
      }
      if (withCsvExport) {
        exportSubMenu.push({
          name: isFa ? "📄 خروجی CSV" : "📄 Export to CSV",
          action: () => {
            try {
              exportToCsv();
            } catch {}
          },
        });
      }
      if (exportSubMenu.length > 0) {
        items.push({
          name: isFa ? "💾 خروجی" : "💾 Export",
          subMenu: exportSubMenu,
        });
        items.push("separator");
      }

      // Toolbar actions
      if (withRefresh) {
        items.push({
          name: isFa ? "🔄 بروزرسانی" : "🔄 Refresh",
          action: () => {
            void handleRefresh();
          },
        });
      }
      if (withColumnFit) {
        items.push({
          name: isFa ? "↔ تنظیم عرض ستون‌ها" : "↔ Fit Columns",
          action: () => {
            try {
              scheduleAutoFitGridColumns(api, {
                container: gridContainerRef.current,
                delayMs: 0,
                reason: "manual",
                force: true,
                measureContent: true,
                stretchToFill: true,
              });
            } catch {}
          },
        });
      }
      if (showLayoutControls) {
        items.push({
          name: isFa ? "↺ بازنشانی چیدمان" : "↺ Reset Layout",
          action: () => {
            resetColumnState();
          },
        });
      }
      items.push("separator");

      items.push({
        name: isFa ? "🧹 پاک کردن فیلترها" : "🧹 Clear filters",
        action: () => {
          try {
            api.setFilterModel(null);
            setQuickFilter("");
            api.setGridOption("quickFilterText", "");
          } catch {}
        },
      });
      if (withGrouping && params.column) {
        items.push("separator");
        items.push({
          name: isFa
            ? `📊 گروه‌بندی بر اساس "${params.column.getColDef().headerName}"`
            : `📊 Group by "${params.column.getColDef().headerName}"`,
          action: () => {
            try {
              api.addRowGroupColumns([params.column!]);
            } catch {}
          },
        });
      }
      const nativePivotChartItem = (params.defaultItems ?? []).find(
        (item: any) => item === "pivotChart",
      );
      if (nativePivotChartItem) {
        items.push("separator");
        items.push(nativePivotChartItem as any);
      }

      if (hasRange()) {
        items.push("separator");
        items.push({
          name: isFa ? "📈 ساخت نمودار از محدوده" : "📈 Chart Range",
          subMenu: [
            {
              name: isFa ? "ستونی" : "Column",
              action: async () => {
                try {
                  await ensureAGGridChartsModule();
                  const r = api.getCellRanges()![0];
                  api.createRangeChart({
                    chartType: "groupedColumn" as any,
                    cellRange: {
                      rowStartIndex: Math.min(
                        r.startRow!.rowIndex,
                        r.endRow!.rowIndex,
                      ),
                      rowEndIndex: Math.max(
                        r.startRow!.rowIndex,
                        r.endRow!.rowIndex,
                      ),
                      columns: r.columns.map((c) => c.getColId()),
                    } as any,
                  });
                } catch (error) {
                  console.error("[AGGridTable] Failed to create column chart:", error);
                }
              },
            },
            {
              name: isFa ? "خطی" : "Line",
              action: async () => {
                try {
                  await ensureAGGridChartsModule();
                  const r = api.getCellRanges()![0];
                  api.createRangeChart({
                    chartType: "line" as any,
                    cellRange: {
                      rowStartIndex: Math.min(
                        r.startRow!.rowIndex,
                        r.endRow!.rowIndex,
                      ),
                      rowEndIndex: Math.max(
                        r.startRow!.rowIndex,
                        r.endRow!.rowIndex,
                      ),
                      columns: r.columns.map((c) => c.getColId()),
                    } as any,
                  });
                } catch (error) {
                  console.error("[AGGridTable] Failed to create line chart:", error);
                }
              },
            },
            {
              name: isFa ? "دایره‌ای" : "Pie",
              action: async () => {
                try {
                  await ensureAGGridChartsModule();
                  const r = api.getCellRanges()![0];
                  api.createRangeChart({
                    chartType: "pie" as any,
                    cellRange: {
                      rowStartIndex: Math.min(
                        r.startRow!.rowIndex,
                        r.endRow!.rowIndex,
                      ),
                      rowEndIndex: Math.max(
                        r.startRow!.rowIndex,
                        r.endRow!.rowIndex,
                      ),
                      columns: r.columns.map((c) => c.getColId()),
                    } as any,
                  });
                } catch (error) {
                  console.error("[AGGridTable] Failed to create pie chart:", error);
                }
              },
            },
          ],
        });
        const fLabels: Record<string, [string, string]> = {
          sum: ["جمع", "Sum"],
          avg: ["میانگین", "Average"],
          min: ["کمینه", "Min"],
          max: ["بیشینه", "Max"],
          count: ["تعداد", "Count"],
        };
        items.push({
          name: isFa ? "📐 فرمول‌ها" : "📐 Formulas",
          subMenu: Object.keys(fLabels).map((f) => ({
            name: isFa ? fLabels[f][0] : fLabels[f][1],
            action: () => {
              openFormulaModal(
                (f === "avg"
                  ? "avg"
                  : f === "min"
                    ? "min"
                    : f === "max"
                      ? "max"
                      : f === "count"
                        ? "count"
                        : "sum") as any,
              );
            },
          })),
        });
      }
      return items;
    },
    [
      isFa,
      withGrouping,
      withExcelExport,
      withCsvExport,
      withRefresh,
      withColumnFit,
      showLayoutControls,
      exportBaseName,
      showStatus,
      handleRefresh,
      exportToCsv,
      resetColumnState,
      openFormulaModal,
    ],
  );

  // ============================================================
  // Saved Views renamed to "Report" with auto-apply on select
  // ============================================================
  const saveNamedView = useCallback(
    async (explicitName?: string): Promise<void> => {
      const fallbackName = isFa
        ? `گزارش ${savedViews.length + 1}`
        : `Report ${savedViews.length + 1}`;
      const requestedName =
        typeof explicitName === "string" ? explicitName : newSavedViewName;
      const name = requestedName.trim() || fallbackName;
      const snapshot = createGridStateSnapshot(gridApi, quickFilter);

      if (!snapshot) {
        showStatus(
          isFa
            ? "جدول هنوز آماده ذخیره گزارش نیست"
            : "Grid is not ready to save a report",
        );
        return;
      }

      const savedView = upsertGridView(
        getBrowserStorage(),
        namedViewsStorageKey,
        name,
        snapshot,
        maxSavedViews,
      );
      if (!savedView) {
        showStatus(isFa ? "ذخیره گزارش ناموفق بود" : "Failed to save report");
        return;
      }

      setNewSavedViewName("");
      setSelectedSavedViewId(savedView.id);
      refreshSavedViews();
      emitTelemetry("grid.saved_view.saved" as any, {
        id: savedView.id,
        name: savedView.name,
      });
      showStatus(
        isFa
          ? `گزارش «${savedView.name}» ذخیره شد`
          : `Report “${savedView.name}” saved`,
      );

      if (savedViewsSyncAdapter?.upsert) {
        try {
          const remoteView = await savedViewsSyncAdapter.upsert(savedView);
          if (remoteView) {
            const mergedViews = mergeGridViews(
              getBrowserStorage(),
              namedViewsStorageKey,
              [remoteView],
              maxSavedViews,
            );
            setSavedViews(mergedViews);
            onSavedViewsChange?.(mergedViews);
          }
        } catch (error) {
          const normalizedError =
            error instanceof Error
              ? error
              : new Error("Failed to persist saved view remotely");
          emitTelemetry(
            "grid.saved_view.sync_failed" as any,
            { area: "upsert", message: normalizedError.message },
            { severity: "error" },
          );
          onSavedViewsSyncError?.(normalizedError);
          showStatus(
            isFa
              ? "گزارش محلی ذخیره شد، اما همگام‌سازی سرور ناموفق بود"
              : "Report saved locally, but server sync failed",
          );
        }
      }
    },
    [
      emitTelemetry,
      gridApi,
      isFa,
      maxSavedViews,
      namedViewsStorageKey,
      newSavedViewName,
      onSavedViewsChange,
      onSavedViewsSyncError,
      quickFilter,
      refreshSavedViews,
      savedViews.length,
      savedViewsSyncAdapter,
      showStatus,
    ],
  );

  const applyNamedView = useCallback(
    (viewId = selectedSavedViewId) => {
      const view = savedViews.find((item) => item.id === viewId);
      if (!view) {
        showStatus(
          isFa
            ? "ابتدا یک گزارش را انتخاب کنید"
            : "Select a saved report first",
        );
        return false;
      }

      isRestoringGridStateRef.current = true;
      const result = applyGridStateSnapshot(gridApi, view.state, {
        restoreQuickFilter: setQuickFilter,
        restorePivotMode: setIsPivotMode,
        allowPivotMode: withPivot,
      });
      isRestoringGridStateRef.current = false;
      if (result.restored) {
        savedLayoutAppliedRef.current = true;
        hasAutoSizedInitialColumnsRef.current = true;
        // A named view is an explicit user choice. When Auto Persist is enabled,
        // make that view the new current layout so a refresh cannot resurrect an
        // older auto-saved state over the report the user just selected.
        if (autoPersistColumnState) {
          try {
            saveGridState(
              gridApi,
              getBrowserStorage(),
              columnStateStorageKey,
              persistQuickFilter ? view.state.quickFilter : undefined,
            );
          } catch {}
        }
        setSelectedSavedViewId(view.id);
        emitTelemetry("grid.saved_view.applied" as any, {
          id: view.id,
          name: view.name,
        });
        onSavedViewApplied?.(view);
        showStatus(
          isFa
            ? `گزارش «${view.name}» اعمال شد`
            : `Report “${view.name}” applied`,
        );
        return true;
      }

      showStatus(isFa ? "اعمال گزارش ناموفق بود" : "Failed to apply report");
      return false;
    },
    [
      autoPersistColumnState,
      columnStateStorageKey,
      emitTelemetry,
      gridApi,
      isFa,
      onSavedViewApplied,
      persistQuickFilter,
      savedViews,
      selectedSavedViewId,
      showStatus,
      withPivot,
    ],
  );

  const deleteNamedView = useCallback(
    async (viewId = selectedSavedViewId) => {
      if (!viewId) {
        showStatus(
          isFa
            ? "ابتدا یک گزارش را انتخاب کنید"
            : "Select a saved report first",
        );
        return false;
      }

      const view = savedViews.find((item) => item.id === viewId);
      const deleted = deleteGridView(
        getBrowserStorage(),
        namedViewsStorageKey,
        viewId,
      );
      if (!deleted) {
        showStatus(isFa ? "حذف گزارش ناموفق بود" : "Failed to delete report");
        return false;
      }

      setSelectedSavedViewId("");
      refreshSavedViews();
      emitTelemetry("grid.saved_view.deleted" as any, {
        id: viewId,
        name: view?.name,
      });
      showStatus(
        isFa
          ? `گزارش «${view?.name ?? ""}» حذف شد`
          : `Report “${view?.name ?? ""}” deleted`,
      );

      if (savedViewsSyncAdapter?.delete && view) {
        try {
          await savedViewsSyncAdapter.delete(view.id, view);
        } catch (error) {
          const normalizedError =
            error instanceof Error
              ? error
              : new Error("Failed to delete saved view remotely");
          emitTelemetry(
            "grid.saved_view.sync_failed" as any,
            { area: "delete", message: normalizedError.message },
            { severity: "error" },
          );
          onSavedViewsSyncError?.(normalizedError);
          showStatus(
            isFa
              ? "گزارش محلی حذف شد، اما حذف از سرور ناموفق بود"
              : "Report deleted locally, but server delete failed",
          );
        }
      }

      return true;
    },
    [
      emitTelemetry,
      isFa,
      namedViewsStorageKey,
      onSavedViewsSyncError,
      refreshSavedViews,
      savedViews,
      savedViewsSyncAdapter,
      selectedSavedViewId,
      showStatus,
    ],
  );

  const exportNamedViews = useCallback(() => {
    const json = exportGridViews(getBrowserStorage(), namedViewsStorageKey);
    if (!json) {
      showStatus(
        isFa
          ? "گزارشی برای خروجی گرفتن وجود ندارد"
          : "There are no saved reports to export",
      );
      return;
    }

    try {
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = createDatedExportFileName(
        `${exportBaseName}-reports`,
        "json",
      );
      anchor.click();
      URL.revokeObjectURL(url);
      emitTelemetry("grid.saved_view.exported" as any, {
        count: savedViews.length,
      });
      showStatus(isFa ? "گزارش‌ها خروجی گرفته شد" : "Saved reports exported");
    } catch (error) {
      const normalizedError =
        error instanceof Error
          ? error
          : new Error("Failed to export saved reports");
      emitTelemetry(
        "grid.error" as any,
        { area: "saved_views_export", message: normalizedError.message },
        { severity: "error" },
      );
      onSavedViewsSyncError?.(normalizedError);
      showStatus(
        isFa
          ? "خروجی گرفتن گزارش‌ها ناموفق بود"
          : "Failed to export saved reports",
      );
    }
  }, [
    emitTelemetry,
    exportBaseName,
    isFa,
    namedViewsStorageKey,
    onSavedViewsSyncError,
    savedViews.length,
    showStatus,
  ]);

  const importNamedViewsFromFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;

      try {
        const json = await file.text();
        const importedViews = importGridViews(
          getBrowserStorage(),
          namedViewsStorageKey,
          json,
          savedViewsImportMode,
          maxSavedViews,
        );
        setSavedViews(importedViews);
        emitTelemetry("grid.saved_view.imported" as any, {
          count: importedViews.length,
          mode: savedViewsImportMode,
        });
        onSavedViewsChange?.(importedViews);
        showStatus(
          isFa ? "گزارش‌ها با موفقیت وارد شد" : "Saved reports imported",
        );
      } catch (error) {
        const normalizedError =
          error instanceof Error
            ? error
            : new Error("Failed to import saved reports");
        emitTelemetry(
          "grid.error" as any,
          { area: "saved_views_import", message: normalizedError.message },
          { severity: "error" },
        );
        onSavedViewsSyncError?.(normalizedError);
        showStatus(
          isFa
            ? "ورود فایل گزارش‌ها ناموفق بود"
            : "Failed to import saved reports",
        );
      }
    },
    [
      emitTelemetry,
      isFa,
      maxSavedViews,
      namedViewsStorageKey,
      onSavedViewsChange,
      onSavedViewsSyncError,
      savedViewsImportMode,
      showStatus,
    ],
  );

  const persistColumnStateIfNeeded = useCallback(
    (event?: any) => {
      if (!autoPersistColumnState || isRestoringGridStateRef.current) return;
      if (event && typeof event.finished === "boolean" && !event.finished) return;
      const api = event?.api ?? gridRef.current?.api ?? gridApi;
      if (!api) return;
      try {
        saveGridState(
          api,
          getBrowserStorage(),
          columnStateStorageKey,
          persistQuickFilter ? quickFilter : undefined,
        );
      } catch {
        // Persistence is a convenience feature and must never break grid interaction.
      }
    },
    [
      autoPersistColumnState,
      columnStateStorageKey,
      gridApi,
      persistQuickFilter,
      quickFilter,
    ],
  );

  const updateDensity = useCallback(
    (density: AGGridTableVisualDensity) => {
      setLocalDensity(density);
      getBrowserStorage()?.setItem(densityStorageKey, density);
      showStatus(isFa ? "تراکم جدول تغییر کرد" : "Table density updated");
      fitVisibleColumns(220, "layout");
    },
    [densityStorageKey, fitVisibleColumns, isFa, showStatus],
  );

  const updateFontFamily = useCallback(
    (nextFontFamily: AGGridTableFontFamily | string) => {
      const normalizedFontFamily = normalizeFontFamily(nextFontFamily);
      setLocalFontFamily(normalizedFontFamily);
      getBrowserStorage()?.setItem(
        fontFamilyStorageKey,
        String(normalizedFontFamily),
      );
      const settings: AGGridTableFontSettings = {
        fontFamily: normalizedFontFamily,
        fontSize: effectiveFontSizePreference,
      };
      onFontSettingsChange?.(settings);
      showStatus(isFa ? "فونت جدول تغییر کرد" : "Table font updated");
      fitVisibleColumns(220, "layout");
    },
    [
      effectiveFontSizePreference,
      fitVisibleColumns,
      fontFamilyStorageKey,
      isFa,
      onFontSettingsChange,
      showStatus,
    ],
  );

  const updateFontSize = useCallback(
    (nextFontSize: AGGridTableFontSizePreset | string | number) => {
      const normalizedFontSize = normalizeFontSize(nextFontSize);
      setLocalFontSize(normalizedFontSize);
      getBrowserStorage()?.setItem(
        fontSizeStorageKey,
        String(normalizedFontSize),
      );
      const settings: AGGridTableFontSettings = {
        fontFamily: effectiveFontFamily,
        fontSize: normalizedFontSize,
      };
      onFontSettingsChange?.(settings);
      showStatus(
        isFa ? "اندازه فونت جدول تغییر کرد" : "Table font size updated",
      );
      fitVisibleColumns(220, "layout");
    },
    [
      effectiveFontFamily,
      fitVisibleColumns,
      fontSizeStorageKey,
      isFa,
      onFontSettingsChange,
      showStatus,
    ],
  );

  const openCustomPivot = useCallback(() => {
    setShowPivot(true);
    if (
      typeof window !== "undefined" &&
      window.location.hash !== "#custom-pivot"
    ) {
      window.history.pushState(null, "", "#custom-pivot");
    }
  }, []);

  const closeCustomPivot = useCallback(() => {
    setShowPivot(false);
    if (
      typeof window !== "undefined" &&
      window.location.hash === "#custom-pivot"
    ) {
      window.history.pushState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncPivotRoute = () =>
      setShowPivot(window.location.hash === "#custom-pivot");
    syncPivotRoute();
    window.addEventListener("hashchange", syncPivotRoute);
    window.addEventListener("popstate", syncPivotRoute);
    return () => {
      window.removeEventListener("hashchange", syncPivotRoute);
      window.removeEventListener("popstate", syncPivotRoute);
    };
  }, []);

  const toggleColumnVisibilityFromSearch = useCallback(
    (field: string) => {
      const api = gridApi ?? gridRef.current?.api;
      if (!api) return;
      const column = api.getColumn(field);
      if (!column) return;
      const isVisible = column.isVisible();
      api.setColumnsVisible([field], !isVisible);
      // Do not auto-persist column visibility; saved reports own layout persistence.
      fitVisibleColumns(220, "visibility");
    },
    [fitVisibleColumns, gridApi],
  );

  const resetColumnSearchVisibility = useCallback(() => {
    const api = gridApi ?? gridRef.current?.api;
    if (!api) return;
    api.setColumnsVisible(
      allColumnSearchOptions.map((item) => item.colId),
      true,
    );
    fitVisibleColumns(220, "visibility");
    showStatus(isFa ? "نمایش ستون‌ها بازنشانی شد" : "Column visibility reset");
  }, [allColumnSearchOptions, fitVisibleColumns, gridApi, isFa, showStatus]);

  const syncPivotModeState = useCallback(
    (event?: any) => {
      const api = event?.api ?? gridRef.current?.api;
      if (!api) return;
      let nextPivotMode =
        typeof api.isPivotMode === "function"
          ? Boolean(api.isPivotMode())
          : Boolean(api.getGridOption?.("pivotMode"));
      if (!withPivot && nextPivotMode) {
        try { api.setPivotColumns?.([]); } catch {}
        try { api.setGridOption?.("pivotMode", false); } catch {}
        nextPivotMode = false;
      }
      setIsPivotMode(nextPivotMode);
      persistColumnStateIfNeeded(event);
      emitTelemetry("grid.pivot.mode_changed" as any, {
        enabled: nextPivotMode,
      });
    },
    [emitTelemetry, persistColumnStateIfNeeded, withPivot],
  );

  const dispatchTableAction = useCallback(
    async (action: AGGridTableAction) => {
      emitTelemetry(
        "grid.action.dispatched" as any,
        { actionType: action.type },
        { severity: "debug" },
      );

      try {
        let ok = true;
        let message: string | undefined;
        const gridRequiredActions = new Set<AGGridTableAction["type"]>([
          "fitColumns",
          "refreshCells",
          "deselectAll",
          "exportCsv",
          "exportExcel",
          "saveLayout",
          "restoreLayout",
          "resetLayout",
          "setFilterModel",
          "clearFilters",
          "saveView",
          "applyView",
          "applySnapshot",
        ]);

        if (gridRequiredActions.has(action.type) && !gridApi) {
          const result = createActionResult(
            action,
            false,
            "Grid API is not ready yet.",
          );
          onActionResult?.(result);
          emitTelemetry(
            "grid.action.failed" as any,
            { actionType: action.type, message: result.message },
            { severity: "warning" },
          );
          return result;
        }

        switch (action.type) {
          case "refresh":
            await handleRefresh();
            break;
          case "fitColumns":
            fitVisibleColumns(0, "manual", true);
            break;
          case "refreshCells":
            gridApi?.refreshCells({ force: action.force ?? true });
            break;
          case "deselectAll":
            gridApi?.deselectAll();
            break;
          case "exportCsv":
            exportToCsv();
            break;
          case "exportExcel":
            exportToExcel();
            break;
          case "saveLayout":
            saveColumnState(action.silent ?? false);
            break;
          case "restoreLayout":
            restoreColumnState();
            break;
          case "resetLayout":
            resetColumnState();
            break;
          case "setQuickFilter":
            setQuickFilter(action.value);
            break;
          case "clearQuickFilter":
            setQuickFilter("");
            break;
          case "setFilterModel":
            gridApi?.setFilterModel(action.model ?? {});
            break;
          case "clearFilters":
            gridApi?.setFilterModel(null);
            setActiveDynamicFilter("all");
            break;
          case "saveView":
            await saveNamedView(action.name);
            ok = true;
            break;
          case "applyView":
            ok = applyNamedView(action.viewId);
            break;
          case "deleteView":
            ok = await deleteNamedView(action.viewId);
            break;
          case "syncSavedViews":
            await syncSavedViewsFromRemote(true);
            break;
          case "applySnapshot":
            isRestoringGridStateRef.current = true;
            ok = applyGridStateSnapshot(gridApi, action.state, {
              restoreQuickFilter: setQuickFilter,
              restorePivotMode: setIsPivotMode,
              allowPivotMode: withPivot,
            }).restored;
            isRestoringGridStateRef.current = false;
            break;
          default:
            ok = false;
            message = "Unsupported AGGridTable action.";
        }

        if (
          ok &&
          gridApi &&
          [
            "restoreLayout",
            "resetLayout",
            "applyView",
            "applySnapshot",
          ].includes(action.type)
        ) {
          fitVisibleColumns(320, "layout");
        }

        const result = createActionResult(action, ok, message);
        onActionResult?.(result);
        emitTelemetry(
          ok ? ("grid.action.succeeded" as any) : ("grid.action.failed" as any),
          { actionType: action.type, message },
          { severity: ok ? "debug" : "warning" },
        );
        return result;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Action failed.";
        const result = createActionResult(action, false, message);
        onActionResult?.(result);
        emitTelemetry(
          "grid.action.failed" as any,
          { actionType: action.type, message },
          { severity: "error" },
        );
        return result;
      }
    },
    [
      applyNamedView,
      deleteNamedView,
      emitTelemetry,
      exportToCsv,
      exportToExcel,
      fitVisibleColumns,
      gridApi,
      handleRefresh,
      onActionResult,
      resetColumnState,
      restoreColumnState,
      saveColumnState,
      saveNamedView,
      syncSavedViewsFromRemote,
      withPivot,
    ],
  );

  const controller = useMemo<AGGridTableController<T>>(
    () => ({
      tableId: resolvedTableId,
      isReady: () => Boolean(gridApi),
      getGridApi: () => gridApi,
      getSelectedRows: () =>
        gridRef.current?.api.getSelectedRows() ?? selectedRows,
      getSnapshot: () => createGridStateSnapshot(gridApi, quickFilter),
      applySnapshot: (state) => {
        isRestoringGridStateRef.current = true;
        const result = applyGridStateSnapshot(gridApi, state, {
          restoreQuickFilter: setQuickFilter,
          restorePivotMode: setIsPivotMode,
          allowPivotMode: withPivot,
        });
        isRestoringGridStateRef.current = false;
        return result.restored;
      },
      setQuickFilter,
      clearQuickFilter: () => setQuickFilter(""),
      setFilterModel: (model) => gridApi?.setFilterModel(model ?? {}),
      clearFilters: () => {
        gridApi?.setFilterModel(null);
        setActiveDynamicFilter("all");
      },
      fitColumns: () => fitVisibleColumns(0, "manual", true),
      refreshCells: (force = true) => gridApi?.refreshCells({ force }),
      deselectAll: () => gridApi?.deselectAll(),
      refresh: handleRefresh,
      exportCsv: exportToCsv,
      exportExcel: exportToExcel,
      saveLayout: saveColumnState,
      restoreLayout: restoreColumnState,
      resetLayout: resetColumnState,
      saveView: saveNamedView,
      applyView: applyNamedView,
      deleteView: deleteNamedView,
      syncSavedViews: () => syncSavedViewsFromRemote(true),
      dispatch: dispatchTableAction,
    }),
    [
      applyNamedView,
      deleteNamedView,
      dispatchTableAction,
      exportToCsv,
      exportToExcel,
      gridApi,
      handleRefresh,
      quickFilter,
      resetColumnState,
      resolvedTableId,
      restoreColumnState,
      saveColumnState,
      saveNamedView,
      selectedRows,
      syncSavedViewsFromRemote,
      withPivot,
    ],
  );

  useEffect(() => {
    if (controllerRef) controllerRef.current = controller;
    onControllerReady?.(controller);
    return () => {
      if (controllerRef?.current === controller) controllerRef.current = null;
    };
  }, [controller, controllerRef, onControllerReady]);

  useEffect(() => {
    if (!actionBus) return;
    return actionBus.subscribe((action) => dispatchTableAction(action));
  }, [actionBus, dispatchTableAction]);

  // ============================================================
  // Render - Error States
  // ============================================================
  if (runtimeCompatibilityMode === "strict" && runtimeErrors.length > 0) {
    return (
      <div
        className={`ag-grid-table-error-overlay flex h-64 items-center justify-center rounded-xl border p-6 text-center ${className}`}
        style={{
          borderColor: "var(--danger)",
          backgroundColor: "rgba(239, 68, 68, 0.08)",
        }}
      >
        <div>
          <AlertTriangle
            className="mx-auto mb-3 h-9 w-9"
            style={{ color: "var(--danger)" }}
          />
          <h3 className="mb-1 font-bold" style={{ color: "var(--danger)" }}>
            {isFa ? "محیط اجرای جدول آماده نیست" : "Grid runtime is not ready"}
          </h3>
          <p className="mb-3 text-sm" style={{ color: "var(--danger)" }}>
            {isFa
              ? "برای جلوگیری از خطای runtime، جدول در حالت strict نمایش داده نشد."
              : "The grid was not rendered because runtimeCompatibilityMode is strict."}
          </p>
          <ul
            className="mx-auto max-w-xl list-disc text-start text-xs"
            style={{ color: "var(--danger)" }}
          >
            {runtimeErrors.map((issue) => (
              <li key={`${issue.code}-${issue.message}`}>
                <strong>{issue.code}</strong>: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (strictValidation && validationErrors.length > 0) {
    return (
      <div
        className={`ag-grid-table-error-overlay flex h-64 items-center justify-center rounded-xl border p-6 text-center ${className}`}
        style={{
          borderColor: "var(--danger)",
          backgroundColor: "rgba(239, 68, 68, 0.08)",
        }}
      >
        <div>
          <AlertTriangle
            className="mx-auto mb-3 h-9 w-9"
            style={{ color: "var(--danger)" }}
          />
          <h3 className="mb-1 font-bold" style={{ color: "var(--danger)" }}>
            {isFa ? "تنظیمات جدول معتبر نیست" : "Invalid grid configuration"}
          </h3>
          <p className="mb-3 text-sm" style={{ color: "var(--danger)" }}>
            {isFa
              ? "برای جلوگیری از رفتار ناپایدار، جدول در حالت strictValidation نمایش داده نشد."
              : "The grid was not rendered because strictValidation is enabled."}
          </p>
          <ul
            className="mx-auto max-w-xl list-disc text-start text-xs"
            style={{ color: "var(--danger)" }}
          >
            {validationErrors.map((warning) => (
              <li key={`${warning.code}-${warning.field ?? warning.message}`}>
                <strong>{warning.code}</strong>
                {warning.field ? ` / ${warning.field}` : ""}: {warning.message}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (loading && !isServerSideMode) {
    if (loadingState) return <>{loadingState}</>;
    return (
      <div
        className="flex items-center justify-center h-64 rounded-xl border"
        style={{
          borderColor: "var(--card-border)",
          backgroundColor: "var(--card-bg)",
        }}
      >
        <div
          className="flex flex-col items-center gap-3"
          style={{ color: "var(--text-secondary)" }}
        >
          <div
            className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin"
            style={{
              borderColor: "var(--accent)",
              borderTopColor: "transparent",
            }}
          />
          <span className="text-sm">
            {isFa ? "در حال بارگذاری داده‌ها..." : "Loading data..."}
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    const rawMessage = typeof error === "string" ? error : error.message;
    const message = mapGridErrorMessage(rawMessage, isFa);
    return (
      <div
        className={`ag-grid-table-error-overlay flex h-64 items-center justify-center rounded-xl border p-6 text-center ${className}`}
        style={{
          borderColor: "var(--danger)",
          backgroundColor: "rgba(239, 68, 68, 0.08)",
        }}
      >
        <div>
          <X
            className="mx-auto mb-3 h-9 w-9"
            style={{ color: "var(--danger)" }}
          />
          <h3 className="mb-1 font-bold" style={{ color: "var(--danger)" }}>
            {isFa ? "خطا در نمایش جدول" : "Unable to render table"}
          </h3>
          <p className="text-sm" style={{ color: "var(--danger)" }}>
            {message}
          </p>
        </div>
      </div>
    );
  }

  if (!isServerSideMode && !data.length && !showGridWhenEmpty) {
    if (emptyState) return <>{emptyState}</>;
    return (
      <div
        className={`ag-grid-table-empty-state flex h-64 items-center justify-center rounded-xl border border-dashed p-6 text-center ${className}`}
        style={{
          borderColor: "var(--card-border)",
          backgroundColor: "var(--card-bg)",
          color: "var(--foreground)",
        }}
      >
        <div className="flex flex-col items-center gap-2">
          <span className="ag-grid-table-empty-state-icon" aria-hidden="true">
            📭
          </span>
          <h3 className="mb-1 font-bold" style={{ color: "var(--foreground)" }}>
            {isFa ? "هیچ داده‌ای برای نمایش وجود ندارد" : "No data to display"}
          </h3>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {isFa
              ? "پس از دریافت داده، جدول به‌صورت خودکار نمایش داده می‌شود."
              : "The table will appear when data is available."}
          </p>
        </div>
      </div>
    );
  }

  const themeClass = `ag-theme-alpine ag-theme-alpine-custom ${getAGGridTableThemeClassName(responsiveDesignOptions, isDarkMode, isFa)}`;

  // ============================================================
  // Render - Main Component
  // ============================================================
  return (
    <div
      ref={rootRef}
      onPointerDownCapture={captureFilterOpenScrollPosition}
      dir={isFa ? "rtl" : "ltr"}
      className={`ag-grid-table-root ${isFa ? "ag-grid-table-root-fa" : "ag-grid-table-root-en"} flex flex-col h-full ${className}`}
      style={designStyleVariables}
    >
      {/* Pivot Modal */}
      {showPivot && (
        <React.Suspense fallback={null}>
          <LazyPivotView
            data={data}
            columns={columns}
            isFa={isFa}
            title={title}
            dataVersion={dataVersion}
            pivotComputeMode={pivotComputeMode}
            pivotAsyncThresholdRows={pivotAsyncThresholdRows}
            pivotAsyncThresholdCells={pivotAsyncThresholdCells}
            pivotWorkerFactory={pivotWorkerFactory}
            showPivotAsyncWarnings={showPivotAsyncWarnings}
            onPivotAsyncWarnings={onPivotAsyncWarnings}
            onPivotComputeStatusChange={onPivotComputeStatusChange}
            pivotServerSideMode={pivotServerSideMode}
            pivotServerSideAdapter={pivotServerSideAdapter}
            pivotServerSideThresholdRows={pivotServerSideThresholdRows}
            pivotServerSideThresholdCells={pivotServerSideThresholdCells}
            showPivotServerSideWarnings={showPivotServerSideWarnings}
            onPivotServerSideWarnings={onPivotServerSideWarnings}
            onClose={closeCustomPivot}
          />
        </React.Suspense>
      )}

      {/* Stats Cards */}
      {withStats && stats && !customStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
          <div
            className="rounded-xl p-4 text-white shadow-md"
            style={{ background: "var(--accent-gradient, var(--accent))" }}
          >
            <div className="flex items-center justify-between mb-2">
              <BarChart3 className="w-5 h-5 opacity-80" />
              <span className="text-[10px] opacity-80 font-medium">
                {isFa ? "کل رکوردها" : "Total Records"}
              </span>
            </div>
            <p className="text-2xl font-bold">
              {isFa
                ? toPersianDigits(stats.total.toLocaleString())
                : stats.total.toLocaleString()}
            </p>
          </div>
          {stats.sum > 0 && (
            <div
              className="rounded-xl p-4 text-white shadow-md"
              style={{
                background:
                  "linear-gradient(135deg, var(--success), color-mix(in srgb, var(--success) 78%, #000 22%))",
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="w-5 h-5 opacity-80" />
                <span className="text-[10px] opacity-80 font-medium">
                  {isFa ? "مجموع" : "Sum"}
                </span>
              </div>
              <p className="text-2xl font-bold">
                {isFa
                  ? toPersianDigits(stats.sum.toLocaleString())
                  : stats.sum.toLocaleString()}
              </p>
            </div>
          )}
          {stats.avg > 0 && (
            <div
              className="rounded-xl p-4 text-white shadow-md"
              style={{
                background:
                  "linear-gradient(135deg, var(--warning), color-mix(in srgb, var(--warning) 78%, #000 22%))",
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <Zap className="w-5 h-5 opacity-80" />
                <span className="text-[10px] opacity-80 font-medium">
                  {isFa ? "میانگین" : "Average"}
                </span>
              </div>
              <p className="text-2xl font-bold">
                {isFa
                  ? toPersianDigits(stats.avg.toString())
                  : stats.avg.toString()}
              </p>
            </div>
          )}
          <div
            className="rounded-xl p-4 text-white shadow-md"
            style={{
              background:
                "linear-gradient(135deg, var(--accent-2, var(--accent)), var(--accent))",
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <RefreshCw className="w-5 h-5 opacity-80" />
              <span className="text-[10px] opacity-80 font-medium">
                {isFa ? "آخرین بروزرسانی" : "Last Update"}
              </span>
            </div>
            <p className="text-sm font-medium">
              {new Date().toLocaleTimeString(isFa ? "fa-IR" : "en-US")}
            </p>
          </div>
        </div>
      )}
      {customStats}

      {formulaModal && (
        <div
          className="fixed inset-0 z-[9999999] flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.58)" }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg rounded-[2rem] border p-7 shadow-2xl"
            dir={isFa ? "rtl" : "ltr"}
            style={{
              borderColor: "var(--card-border)",
              backgroundColor: "var(--card-bg)",
              color: "var(--foreground)",
              fontFamily: "var(--ag-font-family, 'Vazir', Tahoma, sans-serif)",
            }}
          >
            <div className="mb-5 text-center">
              <div
                className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent)",
                }}
              >
                <Sigma className="h-6 w-6" />
              </div>
              <h3
                className="text-lg font-black"
                style={{ color: "var(--foreground)" }}
              >
                {isFa ? "نتیجه محاسبه" : "Calculation result"}
              </h3>
            </div>
            <div
              className="rounded-3xl border p-5 text-center"
              style={{
                borderColor: "var(--card-border)",
                backgroundColor: "var(--hover-bg)",
              }}
            >
              <div
                className="mb-2 text-sm font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                {(() => {
                  const labels = isFa
                    ? {
                        sum: "جمع",
                        avg: "میانگین",
                        count: "تعداد",
                        min: "حداقل",
                        max: "حداکثر",
                      }
                    : {
                        sum: "Sum",
                        avg: "Average",
                        count: "Count",
                        min: "Minimum",
                        max: "Maximum",
                      };
                  return labels[formulaModal.formula];
                })()}
              </div>
              <div
                className="mb-3 text-xs font-bold"
                style={{ color: "var(--text-tertiary)" }}
              >
                {isFa
                  ? `${toPersianDigits(formulaModal.values.length)} سلول عددی`
                  : `${formulaModal.values.length} numeric cells`}
              </div>
              <div
                className="text-4xl font-black tabular-nums"
                style={{ color: "var(--accent)" }}
              >
                {(() => {
                  const result = calculateFormulaResult(
                    formulaModal.values,
                    formulaModal.formula,
                  );
                  if (result == null)
                    return isFa ? "داده عددی معتبر نیست" : "No numeric data";
                  const rounded = Math.round(result * 100) / 100;
                  return isFa
                    ? toPersianDigits(rounded.toLocaleString("en-US"))
                    : rounded.toLocaleString("en-US");
                })()}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  const result = calculateFormulaResult(
                    formulaModal.values,
                    formulaModal.formula,
                  );
                  if (result != null)
                    void navigator.clipboard?.writeText(String(result));
                  showStatus(isFa ? "نتیجه کپی شد" : "Result copied");
                }}
                className="h-11 rounded-xl px-3 text-sm font-bold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                style={{ backgroundColor: "var(--accent)" }}
              >
                {isFa ? "کپی نتیجه" : "Copy result"}
              </button>
              <button
                type="button"
                onClick={() => setFormulaModal(null)}
                className="h-11 rounded-xl border px-3 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                style={{
                  borderColor: "var(--card-border)",
                  backgroundColor: "var(--card-bg)",
                  color: "var(--foreground)",
                }}
              >
                {isFa ? "بستن" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status Message Toast */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="ag-grid-table-toast fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2 text-xs shadow-lg"
          style={{
            backgroundColor: "var(--card-bg)",
            color: "var(--foreground)",
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* Diagnostic Warnings */}
      {showDiagnostics && validationWarnings.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border p-3 text-xs"
          style={{
            borderColor:
              validationErrors.length > 0 ? "var(--danger)" : "var(--warning)",
            backgroundColor:
              validationErrors.length > 0
                ? "rgba(239, 68, 68, 0.08)"
                : "rgba(245, 158, 11, 0.08)",
            color:
              validationErrors.length > 0 ? "var(--danger)" : "var(--warning)",
          }}
        >
          <div className="mb-2 flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4" />
            <span>{isFa ? "Diagnostics جدول" : "Grid diagnostics"}</span>
            <span
              className="rounded-full px-2 py-0.5 font-mono text-[10px]"
              style={{
                backgroundColor: "var(--card-bg)",
                color: "var(--text-secondary)",
              }}
            >
              {validationWarnings.length}
            </span>
          </div>
          <ul className="space-y-1">
            {validationWarnings.slice(0, 5).map((warning) => (
              <li key={`${warning.code}-${warning.field ?? warning.message}`}>
                <strong>
                  {warning.severity.toUpperCase()} / {warning.code}
                </strong>
                {warning.field ? ` / ${warning.field}` : ""}: {warning.message}
                {warning.suggestion ? (
                  <span className="opacity-80"> — {warning.suggestion}</span>
                ) : null}
              </li>
            ))}
            {validationWarnings.length > 5 && (
              <li className="opacity-80">
                +{validationWarnings.length - 5}{" "}
                {isFa ? "هشدار دیگر" : "more diagnostics"}
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Runtime Warnings */}
      {showRuntimeWarnings &&
        runtimeCompatibilityMode !== "off" &&
        runtimeWarnings.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border p-3 text-xs"
            style={{
              borderColor: "var(--info)",
              backgroundColor: "rgba(14, 165, 233, 0.08)",
              color: "var(--info)",
            }}
          >
            <div className="mb-2 flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4" />
              <span>
                {isFa ? "Runtime Integration" : "Runtime integration"}
              </span>
              <span
                className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                style={{
                  backgroundColor: "var(--card-bg)",
                  color: "var(--text-secondary)",
                }}
              >
                {runtimeWarnings.length}
              </span>
            </div>
            <ul className="space-y-1">
              {runtimeWarnings.slice(0, 4).map((issue) => (
                <li key={`${issue.code}-${issue.message}`}>
                  <strong>{issue.code}</strong>: {issue.message}
                  {issue.suggestion ? (
                    <span className="opacity-80"> — {issue.suggestion}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        )}

      {/* Large Data Warnings */}
      {showLargeDataWarnings && largeDataWarnings.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border p-3 text-xs"
          style={{
            borderColor: "var(--accent)",
            backgroundColor: "var(--accent-soft)",
            color: "var(--accent)",
          }}
        >
          <div className="mb-2 flex items-center gap-2 font-bold">
            <Table2 className="h-4 w-4" />
            <span>
              {isFa ? "Large Data Readiness" : "Large data readiness"}
            </span>
            <span
              className="rounded-full px-2 py-0.5 font-mono text-[10px]"
              style={{
                backgroundColor: "var(--card-bg)",
                color: "var(--text-secondary)",
              }}
            >
              {largeDataWarnings.length}
            </span>
          </div>
          <ul className="space-y-1">
            {largeDataWarnings.slice(0, 4).map((warning) => (
              <li key={`${warning.code}-${warning.message}`}>
                <strong>{warning.code}</strong>: {warning.message}
                {warning.suggestion ? (
                  <span className="opacity-80"> — {warning.suggestion}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Design Warnings */}
      {showDesignWarnings && designWarnings.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border p-3 text-xs"
          style={{
            borderColor: "var(--accent-2, var(--accent))",
            backgroundColor: "rgba(var(--accent-rgb, 99, 102, 241), 0.08)",
            color: "var(--accent-2, var(--accent))",
          }}
        >
          <div className="mb-2 flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4" />
            <span>{isFa ? "Design System" : "Design system"}</span>
            <span
              className="rounded-full px-2 py-0.5 font-mono text-[10px]"
              style={{
                backgroundColor: "var(--card-bg)",
                color: "var(--text-secondary)",
              }}
            >
              {designWarnings.length}
            </span>
          </div>
          <ul className="space-y-1">
            {designWarnings.slice(0, 4).map((warning) => (
              <li key={`${warning.code}-${warning.message}`}>
                <strong>{warning.code}</strong>: {warning.message}
                {warning.suggestion ? (
                  <span className="opacity-80"> — {warning.suggestion}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Backend Integration Warnings */}
      {showBackendIntegrationWarnings && backendWarnings.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border p-3 text-xs"
          style={{
            borderColor: "var(--success)",
            backgroundColor: "rgba(16, 185, 129, 0.08)",
            color: "var(--success)",
          }}
        >
          <div className="mb-2 flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4" />
            <span>{isFa ? "Backend Integration" : "Backend integration"}</span>
            <span
              className="rounded-full px-2 py-0.5 font-mono text-[10px]"
              style={{
                backgroundColor: "var(--card-bg)",
                color: "var(--text-secondary)",
              }}
            >
              {backendWarnings.length}
            </span>
          </div>
          <ul className="space-y-1">
            {backendWarnings.slice(0, 4).map((warning) => (
              <li key={`${warning.code}-${warning.message}`}>
                <strong>{warning.code}</strong>: {warning.message}
                {warning.suggestion ? (
                  <span className="opacity-80"> — {warning.suggestion}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Performance Warnings */}
      {showPerformanceWarnings && performanceWarnings.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border p-3 text-xs"
          style={{
            borderColor: "var(--info)",
            backgroundColor: "rgba(14, 165, 233, 0.08)",
            color: "var(--info)",
          }}
        >
          <div className="mb-2 flex items-center gap-2 font-bold">
            <Zap className="h-4 w-4" />
            <span>{isFa ? "Performance Budget" : "Performance budget"}</span>
            <span
              className="rounded-full px-2 py-0.5 font-mono text-[10px]"
              style={{
                backgroundColor: "var(--card-bg)",
                color: "var(--text-secondary)",
              }}
            >
              {performanceWarnings.length}
            </span>
          </div>
          <ul className="space-y-1">
            {performanceWarnings.slice(0, 4).map((warning) => (
              <li key={warning.code}>
                <strong>{warning.code}</strong>: {warning.message}
                <span className="opacity-80"> — {warning.suggestion}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ===== TOOLBAR ===== */}
      <div className="ag-grid-table-toolbar flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          {title && (
            <h1
              className="text-xl font-bold"
              style={{ color: "var(--foreground)" }}
            >
              {title}
            </h1>
          )}
          {description && (
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {description}
              {selectedRows.length > 0 && (
                <span
                  className="font-semibold mr-2"
                  style={{ color: "var(--accent)" }}
                >
                  •{" "}
                  {isFa
                    ? toPersianDigits(selectedRows.length)
                    : selectedRows.length}{" "}
                  {isFa ? "انتخاب شده" : "selected"}
                </span>
              )}
              {groupColumns.length > 0 && (
                <span
                  className="font-semibold mr-2"
                  style={{ color: "var(--warning)" }}
                >
                  • {isFa ? "گروه‌بندی:" : "Grouped by:"}{" "}
                  {groupColumns
                    .map(
                      (f) =>
                        columns.find((c) => c.field === f)?.headerName || f,
                    )
                    .join(", ")}
                  <button
                    onClick={clearGrouping}
                    className="ml-1"
                    style={{ color: "var(--danger)" }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.color = "var(--danger)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.color = "var(--danger)")
                    }
                  >
                    ✕
                  </button>
                </span>
              )}
            </p>
          )}
        </div>

        {withPivot && (
          <button
            type="button"
            onClick={openCustomPivot}
            className="ag-grid-table-custom-pivot-button h-10 rounded-xl px-3 text-xs font-semibold transition-all hover:-translate-y-0.5 focus:outline-none focus:ring-2 inline-flex items-center gap-2"
            style={{
              marginInlineStart: "auto",
              border: "1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.45)",
              background:
                "linear-gradient(135deg, rgba(var(--accent-rgb, 99, 102, 241), 0.20), rgba(var(--accent-rgb, 99, 102, 241), 0.09))",
              color: "var(--foreground)",
              boxShadow: "0 10px 28px -18px var(--accent-glow)",
            }}
            title={
              isFa
                ? "باز کردن Pivot سفارشی تمام‌صفحه"
                : "Open fullscreen custom pivot"
            }
          >
            <BarChart3 className="h-4 w-4" />
            <span>{isFa ? "Pivot سفارشی" : "Custom Pivot"}</span>
          </button>
        )}

        <div className="flex gap-3 flex-wrap items-center">
          {customActions}



          {/* Saved Views / Reports section */}
          {withSavedViews && (
            <div
              className="ag-grid-table-saved-views flex flex-1 min-w-[280px] h-auto min-h-12 flex-wrap items-center gap-2 rounded-2xl border px-3 py-2 shadow-sm hover:shadow-md transition-all duration-200"
              style={{
                borderColor: "var(--card-border)",
                backgroundColor: "var(--card-bg)",
              }}
            >
              <span
                className="text-sm font-semibold hidden md:inline-flex items-center gap-1.5"
                style={{ color: "var(--text-secondary)" }}
              >
                <span className="text-base">📑</span>
                {isFa ? "گزارش‌ها:" : "Reports:"}
              </span>

              <input
                ref={savedViewsImportInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={importNamedViewsFromFile}
              />

              <input
                aria-label={isFa ? "نام گزارش جدید" : "New report name"}
                type="text"
                value={newSavedViewName}
                onChange={(event) => setNewSavedViewName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void saveNamedView();
                }}
                placeholder={isFa ? "نام گزارش جدید..." : "New report name..."}
                className="h-10 flex-1 min-w-[120px] rounded-xl border-2 px-3.5 text-sm outline-none focus:ring-2 focus:ring-offset-1 transition-all"
                style={{
                  borderColor: "var(--card-border)",
                  backgroundColor: "var(--card-bg)",
                  color: "var(--foreground)",
                }}
              />

              <button
                aria-label={isFa ? "ذخیره گزارش" : "Save report"}
                onClick={() => void saveNamedView()}
                className="h-10 rounded-xl px-5 text-sm font-semibold text-white transition-all hover:scale-105 hover:shadow-md whitespace-nowrap flex items-center gap-2"
                style={{ backgroundColor: "var(--accent)" }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.opacity = "0.85";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = "1";
                }}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                  />
                </svg>
                {isFa ? "ذخیره" : "Save"}
              </button>

              <div
                className="w-px h-8"
                style={{ backgroundColor: "var(--card-border)" }}
              />

              <select
                aria-label={isFa ? "گزارش‌های ذخیره‌شده" : "Saved reports"}
                value={selectedSavedViewId}
                onChange={(event) => {
                  const viewId = event.target.value;
                  setSelectedSavedViewId(viewId);
                  if (viewId) applyNamedView(viewId);
                }}
                className="h-10 flex-1 min-w-[150px] rounded-xl border-2 px-3.5 text-sm outline-none focus:ring-2 focus:ring-offset-1 transition-all cursor-pointer"
                style={{
                  borderColor: "var(--card-border)",
                  backgroundColor: "var(--card-bg)",
                  color: "var(--foreground)",
                }}
              >
                <option value="">
                  {isFa ? "— انتخاب گزارش —" : "— Select report —"}
                </option>
                {savedViews.map((view) => (
                  <option key={view.id} value={view.id}>
                    {view.name}
                  </option>
                ))}
              </select>

              <button
                aria-label={
                  isFa ? "حذف گزارش انتخاب‌شده" : "Delete selected report"
                }
                onClick={() => void deleteNamedView()}
                disabled={!selectedSavedViewId}
                className="h-10 rounded-xl border-2 px-4 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 hover:scale-105 whitespace-nowrap flex items-center gap-2"
                style={{
                  borderColor: "var(--danger)",
                  color: "var(--danger)",
                  backgroundColor: "transparent",
                }}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.backgroundColor = "var(--danger)";
                    e.currentTarget.style.color = "#ffffff";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                  e.currentTarget.style.color = "var(--danger)";
                }}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                {isFa ? "حذف" : "Delete"}
              </button>

              {allowSavedViewsImportExport && (
                <>
                  <div
                    className="w-px h-8"
                    style={{ backgroundColor: "var(--card-border)" }}
                  />
                  <button
                    aria-label={
                      isFa ? "خروجی JSON گزارش‌ها" : "Export saved reports JSON"
                    }
                    onClick={exportNamedViews}
                    disabled={savedViews.length === 0}
                    className="h-10 rounded-xl border-2 px-4 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 flex items-center gap-2 hover:scale-105 whitespace-nowrap"
                    style={{
                      borderColor: "var(--card-border)",
                      color: "var(--text-secondary)",
                      backgroundColor: "transparent",
                    }}
                    onMouseEnter={(e) => {
                      if (!e.currentTarget.disabled)
                        e.currentTarget.style.backgroundColor =
                          "var(--hover-bg)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }}
                  >
                    <Download className="h-4 w-4" /> {isFa ? "خروجی" : "Export"}
                  </button>
                  <button
                    aria-label={
                      isFa ? "ورود JSON گزارش‌ها" : "Import saved reports JSON"
                    }
                    onClick={() => savedViewsImportInputRef.current?.click()}
                    className="h-10 rounded-xl border-2 px-4 text-sm font-medium transition-all flex items-center gap-2 hover:scale-105 whitespace-nowrap"
                    style={{
                      borderColor: "var(--card-border)",
                      color: "var(--text-secondary)",
                      backgroundColor: "transparent",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "var(--hover-bg)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }}
                  >
                    <Upload className="h-4 w-4" /> {isFa ? "ورود" : "Import"}
                  </button>
                </>
              )}

              {savedViewsSyncAdapter?.list && (
                <>
                  {allowSavedViewsImportExport && (
                    <div
                      className="w-px h-8"
                      style={{ backgroundColor: "var(--card-border)" }}
                    />
                  )}
                  <button
                    aria-label={
                      isFa
                        ? "همگام‌سازی گزارش‌ها با سرور"
                        : "Sync saved reports with server"
                    }
                    onClick={() => void syncSavedViewsFromRemote(true)}
                    className="h-10 rounded-xl border-2 px-4 text-sm font-semibold transition-all hover:scale-105 whitespace-nowrap flex items-center gap-2"
                    style={{
                      borderColor: "var(--accent)",
                      color: "var(--accent)",
                      backgroundColor: "transparent",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "var(--accent)";
                      e.currentTarget.style.color = "#ffffff";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent";
                      e.currentTarget.style.color = "var(--accent)";
                    }}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    {isFa ? "Sync" : "Sync"}
                  </button>
                </>
              )}
            </div>
          )}
          {/* Search controls - integrated into toolbar */}
          <div className="ag-grid-table-search-controls ag-grid-table-toolbar-search-controls flex min-w-0 flex-wrap items-center gap-2 shrink-0">
            {withSearch && (
              <div className="ag-grid-table-quick-search relative min-w-[220px] flex-1">
                <Search
                  className={`pointer-events-none absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${isFa ? "right-2.5" : "left-2.5"}`}
                  style={{ color: "var(--text-tertiary)" }}
                />
                <input
                  type="text"
                  placeholder={isFa ? "جستجوی سریع..." : "Quick search..."}
                  value={quickFilter}
                  onChange={(e) => setQuickFilter(e.target.value)}
                  className="ag-grid-table-search-ring w-full rounded-lg border text-xs focus:outline-none"
                  style={{
                    borderColor: "var(--card-border)",
                    backgroundColor: "var(--card-bg)",
                    color: "var(--foreground)",
                    paddingLeft: isFa ? "0.75rem" : "2.15rem",
                    paddingRight: isFa ? "2.15rem" : "0.75rem",
                  }}
                  aria-label={
                    isFa
                      ? "جستجوی سریع در همه ستون‌ها"
                      : "Quick search in all columns"
                  }
                />
              </div>
            )}

            <div className="ag-grid-table-column-search-appearance-group flex min-w-0 flex-wrap items-center gap-1">
            <div className="ag-grid-table-column-search-inline flex min-w-[220px] flex-1 items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <Columns3
                  className={`pointer-events-none absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${isFa ? "right-2.5" : "left-2.5"}`}
                  style={{ color: "var(--text-tertiary)" }}
                />
                <input
                  ref={columnSearchInputRef}
                  value={columnSearch}
                  onChange={(event) => setColumnSearch(event.target.value)}
                  placeholder={isFa ? "جستجوی ستون‌ها..." : "Search columns..."}
                  className={`ag-grid-table-search-ring w-full rounded-lg border text-xs font-medium outline-none ${isFa ? "pr-8 pl-2.5" : "pl-8 pr-2.5"}`}
                  style={{
                    borderColor: "var(--card-border)",
                    backgroundColor: "var(--card-bg)",
                    color: "var(--foreground)",
                  }}
                  aria-label={
                    isFa
                      ? "جستجوی ستون‌های جدول اصلی"
                      : "Search main grid columns"
                  }
                />
              </div>
              {columnSearch.trim() && (
                <button
                  type="button"
                  onClick={() => setColumnSearch("")}
                  className="ag-grid-table-search-clear rounded-lg border px-2.5 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: "var(--card-border)",
                    color: "var(--accent)",
                    backgroundColor: "var(--card-bg)",
                  }}
                >
                  {isFa ? "پاک" : "Clear"}
                </button>
              )}
            </div>
            {showFontControls && (
              <div
                className="ag-grid-table-font-controls flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-2 shadow-sm"
                style={{
                  borderColor: "var(--card-border)",
                  backgroundColor: "var(--card-bg)",
                }}
              >
                <span
                  className="text-sm font-semibold hidden md:inline-flex items-center gap-1.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {isFa ? "ظاهر:" : "Appearance:"}
                </span>
                <select
                  aria-label={isFa ? "انتخاب فونت جدول" : "Select table font"}
                  value={String(effectiveFontFamily)}
                  onChange={(event) => updateFontFamily(event.target.value)}
                  className="h-10 min-w-[150px] rounded-xl border-2 px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all cursor-pointer"
                  style={{
                    borderColor: "var(--card-border)",
                    backgroundColor: "var(--card-bg)",
                    color: "var(--foreground)",
                  }}
                >
                  {AG_GRID_TABLE_FONT_FAMILIES.map((font) => (
                    <option key={font.value} value={font.value}>
                      {isFa ? font.labelFa : font.labelEn}
                    </option>
                  ))}
                  {!AG_GRID_TABLE_FONT_FAMILIES.some(
                    (font) => font.value === effectiveFontFamily,
                  ) && (
                    <option value={String(effectiveFontFamily)}>
                      {String(effectiveFontFamily)}
                    </option>
                  )}
                </select>
                <select
                  aria-label={
                    isFa ? "انتخاب اندازه فونت جدول" : "Select table font size"
                  }
                  value={String(effectiveFontSizePreference)}
                  onChange={(event) => updateFontSize(event.target.value)}
                  className="h-10 min-w-[120px] rounded-xl border-2 px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all cursor-pointer"
                  style={{
                    borderColor: "var(--card-border)",
                    backgroundColor: "var(--card-bg)",
                    color: "var(--foreground)",
                  }}
                >
                  {AG_GRID_TABLE_FONT_SIZE_PRESETS.map((size) => (
                    <option key={size.value} value={size.value}>
                      {isFa ? size.labelFa : size.labelEn} ·{" "}
                      {isFa ? toPersianDigits(size.px) : size.px}px
                    </option>
                  ))}
                  {!AG_GRID_TABLE_FONT_SIZE_PRESETS.some(
                    (size) => size.value === effectiveFontSizePreference,
                  ) && (
                    <option value={String(effectiveFontSizePreference)}>
                      {String(effectiveFontSizePx)}px
                    </option>
                  )}
                </select>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Filter Buttons */}
      {dynamicFilterColumn && filterOptions.length > 0 && (
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => setActiveDynamicFilter("all")}
            className="px-4 py-1.5 rounded-full text-sm font-medium transition-all"
            style={{
              backgroundColor:
                activeDynamicFilter === "all" ? "var(--accent)" : "transparent",
              color:
                activeDynamicFilter === "all"
                  ? "#ffffff"
                  : "var(--text-secondary)",
              boxShadow:
                activeDynamicFilter === "all" ? "var(--shadow-md)" : "none",
              border:
                activeDynamicFilter === "all"
                  ? "none"
                  : "1px solid var(--card-border)",
            }}
            onMouseEnter={(e) => {
              if (activeDynamicFilter !== "all")
                e.currentTarget.style.backgroundColor = "var(--hover-bg)";
            }}
            onMouseLeave={(e) => {
              if (activeDynamicFilter !== "all")
                e.currentTarget.style.backgroundColor = "transparent";
            }}
          >
            {isFa ? "همه" : "All"}
            {showFilterCounts && (
              <span className="ml-1.5 text-xs opacity-80">({data.length})</span>
            )}
          </button>
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setActiveDynamicFilter(option.value)}
              className="px-4 py-1.5 rounded-full text-sm font-medium transition-all"
              style={{
                backgroundColor:
                  activeDynamicFilter === option.value
                    ? "var(--accent)"
                    : "transparent",
                color:
                  activeDynamicFilter === option.value
                    ? "#ffffff"
                    : "var(--text-secondary)",
                boxShadow:
                  activeDynamicFilter === option.value
                    ? "var(--shadow-md)"
                    : "none",
                border:
                  activeDynamicFilter === option.value
                    ? "none"
                    : "1px solid var(--card-border)",
              }}
              onMouseEnter={(e) => {
                if (activeDynamicFilter !== option.value)
                  e.currentTarget.style.backgroundColor = "var(--hover-bg)";
              }}
              onMouseLeave={(e) => {
                if (activeDynamicFilter !== option.value)
                  e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              {option.label}
              {showFilterCounts && (
                <span className="ml-1.5 text-xs opacity-80">
                  ({option.count})
                </span>
              )}
            </button>
          ))}
          {hiddenFilterOptionsCount > 0 && (
            <span
              className="px-3 py-1.5 rounded-full text-xs"
              style={{
                color: "var(--text-tertiary)",
                backgroundColor: "var(--hover-bg)",
              }}
            >
              +
              {isFa
                ? toPersianDigits(hiddenFilterOptionsCount)
                : hiddenFilterOptionsCount}{" "}
              {isFa ? "مورد دیگر" : "more"}
            </span>
          )}
        </div>
      )}

      {/* Grid */}
      <div
        ref={gridContainerRef}
        className="ag-grid-table-shell rounded-xl overflow-hidden border shadow-xl"
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          borderColor: "var(--card-border)",
          backgroundColor: "var(--card-bg)",
        }}
      >
        <div
          className={themeClass}
          style={{
            flex: 1,
            width: "100%",
            minHeight: minGridHeight,
            minWidth: 0,
          }}
        >
          <AGGridErrorBoundary
            resetKey={dataVersion ?? data.length}
            fallbackTitle={isFa ? "خطا در رندر جدول" : "Grid render error"}
            fallbackDescription={
              isFa
                ? "یکی از rendererها یا تنظیمات ستون باعث خطا شد."
                : "A column renderer or grid option caused a render error."
            }
            onError={(error) =>
              emitTelemetry(
                "grid.error" as any,
                { area: "render", message: error.message },
                { severity: "error" },
              )
            }
          >
            <AgGridReact<T>
              theme="legacy"
              ref={gridRef}
              masterDetail={masterDetailEnabled}
              isRowMaster={
                masterDetailEnabled
                  ? (row) => masterDetail?.isRowMaster?.(row) ?? true
                  : undefined
              }
              detailCellRendererParams={resolvedDetailCellRendererParams}
              detailRowAutoHeight={
                masterDetailEnabled
                  ? (masterDetail?.detailRowAutoHeight ?? true)
                  : undefined
              }
              detailRowHeight={
                masterDetailEnabled && masterDetail?.detailRowAutoHeight === false
                  ? (masterDetail.detailRowHeight ?? 220)
                  : undefined
              }
              keepDetailRows={
                masterDetailEnabled
                  ? (masterDetail?.keepDetailRows ?? false)
                  : undefined
              }
              keepDetailRowsCount={
                masterDetailEnabled
                  ? (masterDetail?.keepDetailRowsCount ?? 10)
                  : undefined
              }
              rowData={isServerSideMode ? undefined : data}
              rowModelType={rowModelType}
              overlayNoRowsTemplate={
                isFa
                  ? '<span class="ag-grid-table-detail-empty-message">هیچ داده‌ای برای نمایش وجود ندارد</span>'
                  : '<span class="ag-grid-table-detail-empty-message">No data to display</span>'
              }
              serverSideDatasource={
                isServerSideMode ? resolvedServerSideDatasource : undefined
              }
              cacheBlockSize={
                isServerSideMode ? effectiveCacheBlockSize : undefined
              }
              maxBlocksInCache={isServerSideMode ? maxBlocksInCache : undefined}
              blockLoadDebounceMillis={
                isServerSideMode ? blockLoadDebounceMs : undefined
              }
              serverSideInitialRowCount={undefined}
              serverSidePivotResultFieldSeparator={
                AG_GRID_SERVER_SIDE_PIVOT_FIELD_SEPARATOR
              }
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              autoGroupColumnDef={autoGroupColumnDef}
              onGridReady={onGridReady}
              onFirstDataRendered={(params) =>
                autoSizeInitialColumnsOnce(params.api)
              }
              rowSelection={rowSelectionConfig}
              selectionColumnDef={selectionColumnDef}
              isRowSelectable={selectionEnabled ? () => true : undefined}
              onSelectionChanged={onSelectionChanged}
              onRowClicked={onRowClicked}
              pagination={withPagination}
              paginationPageSize={effectivePaginationPageSize}
              paginationPageSizeSelector={pageSizeOptions}
              onPaginationChanged={onPaginationChanged}
              sortingOrder={["asc", "desc", null]}
              multiSortKey="ctrl"
              rowGroupPanelShow={withGrouping ? "always" : "never"}
              // ===== pivot panel is now controlled by isPivotMode =====
              pivotPanelShow={withPivot && isPivotMode ? "always" : "never"}
              pivotMode={withPivot && isPivotMode}
              enableCharts={true}
              groupDefaultExpanded={0}
              groupDisplayType="singleColumn"
              paginateChildRows={false}
              onColumnMoved={(event: any) => {
                if (event && event.finished === false) return;
                syncGroupColumns();
                persistColumnStateIfNeeded();
                fitVisibleColumns(0, "layout");
              }}
              onColumnPivotModeChanged={(event) => {
                syncPivotModeState(event as any);
                fitVisibleColumns(260, "pivot");
              }}
              onColumnPivotChanged={() => {
                persistColumnStateIfNeeded();
                fitVisibleColumns(260, "pivot");
              }}
              onColumnValueChanged={() => {
                persistColumnStateIfNeeded();
                fitVisibleColumns(260, "pivot");
              }}
              onColumnRowGroupChanged={() => {
                syncGroupColumns();
                persistColumnStateIfNeeded();
                fitVisibleColumns(260, "pivot");
              }}
              onColumnResized={(event: any) => {
                if (!event?.finished) return;
                if (isInitialAutoSizingRef.current) return;
                const source = String(event.source ?? "").toLowerCase();
                if (source.includes("ui")) {
                  const resizedColumns = [
                    ...(Array.isArray(event.columns) ? event.columns : []),
                    event.column,
                  ].filter(Boolean);
                  resizedColumns.forEach((column: any) => {
                    const colId = column?.getColId?.();
                    if (colId) manuallyResizedColumnIdsRef.current.add(colId);
                  });
                }
                persistColumnStateIfNeeded(event);
                try {
                  event.api?.refreshHeader?.();
                } catch {}
              }}
              onColumnVisible={() => {
                persistColumnStateIfNeeded();
                fitVisibleColumns(280, "visibility");
              }}
              onColumnPinned={() => {
                persistColumnStateIfNeeded();
                fitVisibleColumns(0, "layout");
              }}
              onSortChanged={() => {
                persistColumnStateIfNeeded();
              }}
              popupParent={popupParent ?? undefined}
              postProcessPopup={popupClassName ? postProcessGridPopup : undefined}
              onFilterOpened={
                preventFilterOpenScrollJump
                  ? restoreFilterOpenScrollPosition
                  : undefined
              }
              onFilterChanged={() => {
                persistColumnStateIfNeeded();
              }}
              onRowGroupOpened={() => {
                syncGroupColumns();
              }}
              sideBar={withSidebar ? sideBar : undefined}
              suppressMenuHide={true}
              suppressMovableColumns={false}
              suppressDragLeaveHidesColumns={false}
              suppressMoveWhenColumnDragging={false}
              maintainColumnOrder={false}
              statusBar={statusBarDef}
              localeText={localeText}
              enableRtl={isFa}
              animateRows={false}
              stopEditingWhenCellsLoseFocus
              enableRangeSelection={true}
              enableFillHandle
              enableRangeHandle
              enableCellTextSelection={false}
              ensureDomOrder
              processCellForClipboard={processCellForClipboard}
              onRangeSelectionChanged={onRangeSelectionChanged}
              getContextMenuItems={getContextMenuItems}
              getMainMenuItems={getMainMenuItems}
              copyHeadersToClipboard
              suppressClipboardApi={false}
              getRowId={getRowId}
              getChildCount={isServerSideMode ? getServerSideChildCount : undefined}
              aggFuncs={{ avgRounded: avgRoundedAggFunc }}
            />
          </AGGridErrorBoundary>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Hooks and Exports
// ============================================================
export function useAGGridData<T>(
  fetchFn: () => Promise<T[]>,
  options: UseAGGridDataOptions<T> = {},
) {
  const {
    enabled = true,
    initialData = [],
    keepPreviousData = true,
    onError,
  } = options;
  const [data, setData] = useState<T[]>(initialData);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<Error | null>(null);
  const requestIdRef = useRef(0);

  const fetchData = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);
    if (!keepPreviousData) setData([]);

    try {
      const nextData = await fetchFn();
      if (requestIdRef.current === requestId) setData(nextData);
      return nextData;
    } catch (err) {
      const normalizedError =
        err instanceof Error ? err : new Error("Unknown error");
      if (requestIdRef.current === requestId) {
        setError(normalizedError);
        onError?.(normalizedError);
      }
      throw normalizedError;
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  }, [fetchFn, keepPreviousData, onError]);

  useEffect(() => {
    if (!enabled) return;
    void fetchData();
  }, [enabled, fetchData]);

  return { data, loading, error, refetch: fetchData, setData };
}
