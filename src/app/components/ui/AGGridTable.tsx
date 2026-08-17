// src/app/components/ui/AGGridTable.tsx
"use client";

import React, { useState, useEffect, useRef } from "react";
import { createGrid } from "ag-grid-community";
import { registerAGGridTableModules } from "./ag-grid-table/agGridRuntime";
import { configureAGGridEnterpriseLicense } from "./ag-grid-table/agGridLicense";
import { useTheme } from "../../providers/ThemeProvider";
import TableSearch from "./TableSearch";
import {
  formatRawNumericGroupKey,
  getPersianLocaleText,
  isNationalCodeColumn,
  isRawNumericGroupColumnDef,
} from "./ag-grid-table/utils";
import {
  getUniqueColumnFilterValues,
  normalizePersianFilterText,
} from "./ag-grid-table/filtering";



const STANDARD_AGG_FUNCS = ["sum", "avg", "min", "max", "count", "first", "last"];
const TEXT_AGG_FUNCS = ["count", "first", "last"];

function getPathValue(row: unknown, path: string): unknown {
  if (!row || typeof row !== "object") return undefined;
  const record = row as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(record, path)) return record[path];
  return path.split(".").reduce<unknown>((current, key) => {
    if (!current || typeof current !== "object") return undefined;
    return (current as Record<string, unknown>)[key];
  }, row);
}

function getColumnSampleValue(column: any, rows: any[]): unknown {
  for (const row of rows) {
    let value: unknown;
    if (typeof column?.valueGetter === "function") {
      try {
        value = column.valueGetter({
          data: row,
          node: { data: row, group: false },
          getValue: (field: string) => getPathValue(row, field),
        });
      } catch {
        value = getPathValue(row, String(column?.field ?? ""));
      }
    } else {
      value = getPathValue(row, String(column?.field ?? ""));
    }
    if (value !== null && value !== undefined && value !== "") return value;
  }
  return undefined;
}

function isActionLikeColumn(column: any): boolean {
  const field = String(column?.field ?? column?.colId ?? "").toLowerCase();
  const header = String(column?.headerName ?? "").replace(/\s+/g, "").toLowerCase();
  return (
    field === "actions" ||
    field === "action" ||
    header.includes("عملیات") ||
    header.includes("جزئیات") ||
    header.includes("action") ||
    header.includes("operation")
  );
}

function isSameGroupColumn(groupColumnDef: any, column: any): boolean {
  const groupKeys = [groupColumnDef?.colId, groupColumnDef?.field]
    .filter(
      (value) =>
        value !== null && value !== undefined && String(value) !== "",
    )
    .map(String);
  const columnKeys = [column?.colId, column?.field]
    .filter(
      (value) =>
        value !== null && value !== undefined && String(value) !== "",
    )
    .map(String);
  return groupKeys.some((key) => columnKeys.includes(key));
}

function getGroupAggregateValue(params: any, column: any): { found: boolean; value?: unknown } {
  if (!params?.node?.group) return { found: false };
  const keys = [column?.colId, column?.field].filter(Boolean).map(String);
  for (const source of [params?.node?.aggData, params?.data]) {
    if (!source || typeof source !== "object") continue;
    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        return { found: true, value: source[key] };
      }
    }
  }
  return { found: false };
}

function prepareAggregationColumn(column: any, rows: any[]): any {
  if (isActionLikeColumn(column)) {
    return {
      ...column,
      enableValue: false,
      enablePivot: false,
      enableRowGroup: false,
      allowedAggFuncs: [],
    };
  }

  const sampleValue = getColumnSampleValue(column, rows);
  const isNationalCode = isNationalCodeColumn(column);
  const isNumeric = column?.fieldType === "number" || typeof sampleValue === "number";
  const allowedAggFuncs = Array.isArray(column?.allowedAggFuncs)
    ? column.allowedAggFuncs
    : isNationalCode || isNumeric
      ? STANDARD_AGG_FUNCS
      : TEXT_AGG_FUNCS;
  const originalValueGetter = typeof column?.valueGetter === "function" ? column.valueGetter : null;
  const originalValueFormatter = typeof column?.valueFormatter === "function" ? column.valueFormatter : null;
  const originalCellRenderer = typeof column?.cellRenderer === "function" ? column.cellRenderer : null;

  return {
    ...column,
    enableValue: column?.enableValue !== false,
    aggFunc: isNationalCode ? "count" : column?.aggFunc,
    defaultAggFunc: isNationalCode
      ? "count"
      : column?.defaultAggFunc ?? (isNumeric ? "sum" : "count"),
    allowedAggFuncs,
    // Runtime-only metadata used to render numeric row-group keys without
    // leaf-cell formatting. It does not alter the stored value.
    __agGridRawNumericGroup: isNumeric || isNationalCode,
    __agGridNationalCode: isNationalCode,
    ...(originalValueGetter
      ? {
          valueGetter: (params: any) => {
            const aggregateValue = getGroupAggregateValue(params, column);
            if (aggregateValue.found) return aggregateValue.value;
            return originalValueGetter(params);
          },
        }
      : {}),
    ...(originalValueFormatter
      ? {
          valueFormatter: (params: any) => {
            const isGroupRow = Boolean(params?.node?.group);
            const groupColumnDef =
              params?.node?.rowGroupColumn?.getColDef?.() ?? {};
            if (
              isGroupRow &&
              isSameGroupColumn(groupColumnDef, column) &&
              isRawNumericGroupColumnDef(groupColumnDef)
            ) {
              const groupIsNationalCode =
                groupColumnDef?.__agGridNationalCode === true ||
                isNationalCodeColumn(groupColumnDef) ||
                isNationalCode;
              return formatRawNumericGroupKey(
                params?.node?.key ?? params.value,
                { nationalCode: groupIsNationalCode },
              );
            }

            const aggFunc = String(params?.column?.getAggFunc?.() ?? "");
            if (isGroupRow && aggFunc === "count") {
              return String(params.value ?? 0);
            }
            try {
              return originalValueFormatter(params);
            } catch {
              return String(params.value ?? "");
            }
          },
        }
      : {}),
    ...(originalCellRenderer
      ? {
          cellRenderer: (params: any) => {
            if (params?.node?.group) {
              if (params.valueFormatted !== undefined && params.valueFormatted !== null) {
                return String(params.valueFormatted);
              }
              return params.value == null ? "" : String(params.value);
            }
            return originalCellRenderer(params);
          },
        }
      : {}),
  };
}

function prepareFilterColumnDefs(
  columnDefs: any[],
  rowDataRef: React.MutableRefObject<any[]>,
  enableFilter: boolean,
): any[] {
  return columnDefs.map((rawColumn) => {
    const column = prepareAggregationColumn(rawColumn, rowDataRef.current);

    if (!enableFilter || column?.filter === false) {
      return column;
    }

    const filterType =
      typeof column?.filter === "string"
        ? column.filter
        : "agSetColumnFilter";
    const useSetFilter = filterType === "agSetColumnFilter";

    return {
      ...column,
      filter: filterType,
      filterParams: {
        buttons: ["clear", "reset", "apply"],
        closeOnApply: true,
        debounceMs: 300,
        ...(useSetFilter
          ? {
              values: (params: { success: (values: unknown[]) => void }) => {
                params.success(
                  getUniqueColumnFilterValues(
                    rowDataRef.current,
                    column,
                    "fa-IR",
                  ),
                );
              },
              refreshValuesOnOpen: true,
              suppressClearModelOnRefreshValues: true,
              suppressMiniFilter: false,
              selectAllOnMiniFilter: true,
              caseSensitive: false,
              textFormatter: normalizePersianFilterText,
              valueFormatter: (params: { value: unknown }) => {
                if (
                  params.value === null ||
                  params.value === undefined ||
                  params.value === ""
                ) {
                  return "(خالی)";
                }
                if (typeof params.value === "boolean") {
                  return params.value ? "بله" : "خیر";
                }
                if (typeof column.valueFormatter === "function") {
                  try {
                    return column.valueFormatter(params);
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
    };
  });
}

configureAGGridEnterpriseLicense();

type AGGridTableProps = {
  rowData: any[];
  columnDefs: any[];
  title?: string;
  height?: string;
  loading?: boolean;
  rowCount?: number;
  enableFilter?: boolean;
  enableSorting?: boolean;
  enablePagination?: boolean;
  enableRowSelection?: boolean;
  enablePivot?: boolean;
  enableRowGroup?: boolean;
  pivotMode?: boolean;
  pivotPanelShow?: "always" | "onlyWhenPivoting" | "never";
  rowGroupPanelShow?: "always" | "onlyWhenGrouping" | "never";
  paginationPageSize?: number;
  onExportExcel?: () => void;
  className?: string;
  context?: any;
  showSearch?: boolean;
  searchPlaceholder?: string;
  error?: string;
  getRowId?: (row: any) => string | number;
};

const AGGridTable: React.FC<AGGridTableProps> = ({
  rowData,
  columnDefs,
  title = "جدول داده",
  height = "500px",
  loading = false,
  rowCount = 0,
  enableFilter = true,
  enableSorting = true,
  enablePagination = false,
  enableRowSelection = false,
  enablePivot = true,
  enableRowGroup = true,
  pivotMode = false,
  pivotPanelShow = "onlyWhenPivoting",
  rowGroupPanelShow = "onlyWhenGrouping",
  paginationPageSize = 10,
  onExportExcel,
  className = "",
  context,
  showSearch = true,
  searchPlaceholder,
  error = "",
  getRowId = undefined as ((row: any) => string | number) | undefined,
}) => {
  const { theme } = useTheme();
  const gridRef = useRef<HTMLDivElement>(null);
  const gridApiRef = useRef<any>(null);
  const gridInitializedRef = useRef(false);
  const rowDataRef = useRef<any[]>(Array.isArray(rowData) ? rowData : []);
  rowDataRef.current = Array.isArray(rowData) ? rowData : [];
  const [currentPivotMode, setCurrentPivotMode] = useState(pivotMode);
  const [showPivotPanel, setShowPivotPanel] = useState(false);

  const isDark = theme === "dark";
  const accent = "#0447feff";
  const accentDim = "rgba(245, 158, 11, 0.12)";
  const borderColor = `rgba(245, 158, 11, 0.15)`;

  // Register the installed AG Grid modules once. The previous implementation
  // polled window.agGrid every 500ms forever when the CDN global was absent.
  useEffect(() => {
    registerAGGridTableModules();
  }, []);

  // Toggle pivot mode
  const togglePivotMode = () => {
    if (gridApiRef.current) {
      const newMode = !currentPivotMode;
      setCurrentPivotMode(newMode);
      gridApiRef.current.setGridOption("pivotMode", newMode);
      setShowPivotPanel(newMode);
    }
  };

  // Initialize grid
  useEffect(() => {
    if (gridRef.current && !gridInitializedRef.current) {
      gridInitializedRef.current = true;
      try {
        console.log("Initializing AG Grid with data:", rowData?.length || 0, "rows");

        const safeColumnDefs = prepareFilterColumnDefs(
          Array.isArray(columnDefs) ? columnDefs : [],
          rowDataRef,
          enableFilter,
        );
        const safeRowData = Array.isArray(rowData) ? rowData : [];

        const defaultColDef = {
          flex: 1,
          minWidth: 100,
          resizable: true,
          filter: enableFilter ? "agSetColumnFilter" : false,
          sortable: enableSorting,
          floatingFilter: false,
          suppressMovable: false,
          suppressMenu: false,
          enableRowGroup: enableRowGroup,
          enablePivot: enablePivot,
          enableValue: true,
          allowedAggFuncs: ["sum", "avg", "min", "max", "count", "first", "last"],
          filterParams: {
            buttons: ["clear", "reset", "apply"],
            closeOnApply: true,
            debounceMs: 300,
          },
        };

        const gridOptions = {
          columnDefs: safeColumnDefs,
          rowData: safeRowData,
          localeText: getPersianLocaleText(),
          defaultColDef: defaultColDef,
          pagination: enablePagination,
          paginationPageSize: paginationPageSize,
          rowSelection: enableRowSelection ? "multiple" : undefined,
          suppressRowClickSelection: !enableRowSelection,
          suppressCellFocus: true,
          suppressMenuHide: false,
          enableCellTextSelection: true,
          ensureDomOrder: true,
          animateRows: true,
          rowGroupPanelShow: enableRowGroup ? (rowGroupPanelShow === "onlyWhenGrouping" ? "onlyWhenGrouping" : "always") : "never",
          pivotPanelShow: enablePivot ? (currentPivotMode ? "always" : pivotPanelShow) : "never",
          pivotMode: currentPivotMode,
          suppressAggFuncInHeader: false,
          context: context,
          getRowId: getRowId
            ? (params: { data: any }) => String(getRowId(params.data))
            : undefined,
          sideBar: {
            toolPanels: [
              {
                id: "columns",
                labelDefault: "ستون‌ها",
                labelKey: "columns",
                iconKey: "columns",
                toolPanel: "agColumnsToolPanel",
                toolPanelParams: {
                  suppressRowGroups: false,
                  suppressValues: false,
                  suppressPivots: false,
                  suppressPivotMode: false,
                  suppressSideButtons: false,
                  suppressColumnFilter: false,
                  suppressColumnSelectAll: false,
                  suppressColumnExpandAll: false,
                },
              },
              {
                id: "filters",
                labelDefault: "فیلترها",
                labelKey: "filters",
                iconKey: "filter",
                toolPanel: "agFiltersToolPanel",
              },
            ],
            defaultToolPanel: showPivotPanel ? "columns" : undefined,
            hiddenByDefault: false,
          },
          overlayLoadingTemplate: '<div class="ag-overlay-loading-center" style="background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.2); border-radius: 8px; padding: 20px;">در حال بارگذاری...</div>',
          onGridReady: (params: any) => {
            gridApiRef.current = params.api;
            gridInitializedRef.current = true;

            if (loading) {
              params.api.showLoadingOverlay();
            }

            setTimeout(() => {
              if (params.api) {
                params.api.sizeColumnsToFit();
              }
            }, 100);
          },
        };

        gridApiRef.current = createGrid(gridRef.current, gridOptions as any);
      } catch (error) {
        gridInitializedRef.current = false;
        console.error("Error initializing AG Grid:", error);
      }
    }
    return () => {
      try {
        gridApiRef.current?.destroy?.();
      } catch {
        // The grid may already be destroyed by its host during route changes.
      }
      gridApiRef.current = null;
      gridInitializedRef.current = false;
    };
  }, []);

  // Update row data
  useEffect(() => {
    if (gridApiRef.current && Array.isArray(rowData)) {
      try {
        gridApiRef.current.setGridOption("rowData", rowData);
      } catch (error) {
        console.error("Error updating rowData:", error);
      }
    }
  }, [rowData]);

  // Handle loading state
  useEffect(() => {
    if (gridApiRef.current) {
      try {
        if (loading) {
          gridApiRef.current.showLoadingOverlay();
        } else {
          gridApiRef.current.hideOverlay();
        }
      } catch (error) {
        console.error("Error updating loading state:", error);
      }
    }
  }, [loading]);

  // Update column definitions
  useEffect(() => {
    if (gridApiRef.current && Array.isArray(columnDefs)) {
      try {
        gridApiRef.current.setGridOption(
          "columnDefs",
          prepareFilterColumnDefs(columnDefs, rowDataRef, enableFilter),
        );
      } catch (error) {
        console.error("Error updating columnDefs:", error);
      }
    }
  }, [columnDefs, enableFilter]);

  // Handle global search
  const handleSearch = (searchValue: string) => {
    if (gridApiRef.current) {
      try {
        gridApiRef.current.setGridOption("quickFilterText", searchValue);
      } catch (error) {
        console.error("Error setting quick filter:", error);
      }
    }
  };

  const handleExport = () => {
    if (onExportExcel) {
      onExportExcel();
    } else if (gridApiRef.current) {
      gridApiRef.current.exportDataAsCsv();
    }
  };

  // Theme-aware grid class
  const gridClass = isDark ? `ag-theme-alpine-dark ${className}` : `ag-theme-alpine ${className}`;

  const gridStyle: React.CSSProperties = {
    width: "100%",
    height: height,
    fontFamily: "'IBM Plex Sans Arabic', 'Vazir', Tahoma, sans-serif",
    direction: "rtl",
  };

  // Fixed CSS for RTL Persian layout with tactical theme
  useEffect(() => {
    let style = document.getElementById("ag-grid-tactical-styles") as HTMLStyleElement | null;
    const isNewStyle = !style;
    if (!style) {
      style = document.createElement("style");
      style.id = "ag-grid-tactical-styles";
    }

    style.textContent = `
      .ag-root-wrapper {
        font-family: 'IBM Plex Sans Arabic', 'Vazir', Tahoma, sans-serif !important;
        background: ${isDark ? "rgba(8, 10, 18, 0.95)" : "rgba(252, 253, 255, 0.95)"} !important;
        border-radius: 8px !important;
        border: 1px solid ${borderColor} !important;
        direction: rtl !important;
        height: 100% !important;
      }
      
      /* Pivot Panel Styles */
      .ag-pivot-panel {
        background: ${isDark ? "rgba(0, 0, 0, 0.3)" : "rgba(0, 0, 0, 0.02)"} !important;
        border-bottom: 1px solid ${borderColor} !important;
      }
      
      .ag-row-group-panel, .ag-pivot-panel {
        background: ${isDark ? "rgba(0, 0, 0, 0.2)" : "rgba(0, 0, 0, 0.03)"} !important;
        border-bottom: 1px solid ${borderColor} !important;
        min-height: 48px !important;
        padding: 8px 12px !important;
        direction: rtl !important;
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 8px !important;
      }
      
      .ag-column-drop {
        background: ${isDark ? "rgba(245, 158, 11, 0.05)" : "rgba(245, 158, 11, 0.03)"} !important;
        border: 1px dashed ${borderColor} !important;
        border-radius: 6px !important;
        min-height: 40px !important;
        padding: 6px 12px !important;
      }
      
      .ag-column-drop-title {
        color: ${accent} !important;
        font-size: var(--app-font-size-xs) !important;
        font-weight: 600 !important;
        letter-spacing: 1px !important;
      }
      
      .ag-column-drop-empty-message {
        color: ${isDark ? "#64748b" : "#94a3b8"} !important;
        font-size: var(--app-font-size-xs) !important;
      }
      
      .ag-column-drop-cell {
        background: ${accentDim} !important;
        border: 1px solid ${borderColor} !important;
        border-radius: 4px !important;
        padding: 4px 10px !important;
        margin: 2px 4px !important;
        direction: rtl !important;
        text-align: right !important;
      }
      
      .ag-column-drop-cell-text {
        color: ${accent} !important;
        font-size: var(--app-font-size-xs) !important;
        font-weight: 500 !important;
      }
      
      .ag-column-drop-cell-button {
        color: ${accent} !important;
        opacity: 0.7 !important;
      }
      
      .ag-header {
        background: ${isDark ? "rgba(12, 15, 25, 0.98)" : "rgba(248, 249, 252, 0.98)"} !important;
        border-bottom: 1px solid ${borderColor} !important;
        min-height: 48px !important;
      }
      
      .ag-header-row {
        min-height: 48px !important;
      }
      
      .ag-header-cell {
        text-align: right !important;
        padding: 0 12px !important;
        border-left: 1px solid ${borderColor} !important;
        border-right: none !important;
        display: flex !important;
        align-items: center !important;
      }
      
      .ag-header-cell-label {
        justify-content: flex-end !important;
        align-items: center !important;
        height: 100% !important;
        padding: 0 !important;
      }
      
      .ag-header-cell-text {
        text-align: right !important;
        font-weight: 600 !important;
        color: ${isDark ? "#f1f5f9" : "#0f172a"} !important;
        line-height: normal !important;
        display: flex !important;
        align-items: center !important;
        white-space: nowrap !important;
      }
      
      .ag-header-group-cell {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      
      .ag-header-group-cell-label {
        align-items: center !important;
        justify-content: center !important;
        height: 100% !important;
      }
      
      .ag-header-group-text {
        font-weight: 700 !important;
        color: ${accent} !important;
        text-align: center !important;
      }
      
      .ag-floating-filter {
        display: none !important;
      }
      
      .ag-header-row.ag-header-row-column-filter {
        display: none !important;
      }
      
      .ag-header-container {
        flex-direction: row-reverse !important;
        justify-content: flex-start !important;
      }
      
      .ag-center-cols-container {
        flex-direction: row-reverse !important;
      }
      
      .ag-row {
        border-bottom: 1px solid ${isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.05)"} !important;
        background: ${isDark ? "rgba(8, 10, 18, 0.8)" : "rgba(255, 255, 255, 0.8)"} !important;
      }
      
      .ag-row:hover {
        background: ${accentDim} !important;
      }
      
      .ag-cell {
        text-align: right !important;
        justify-content: flex-end !important;
        border-left: 1px solid ${isDark ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.03)"} !important;
        border-right: none !important;
        padding: 10px 12px !important;
        display: flex !important;
        align-items: center !important;
        color: ${isDark ? "#e2e8f0" : "#1e293b"} !important;
      }
      
      .ag-cell-focus {
        border: 1px solid ${accent} !important;
        background: ${accentDim} !important;
      }
      
      .ag-tool-panel-wrapper {
        border-left: 1px solid ${borderColor} !important;
        border-right: none !important;
        text-align: right !important;
        background: ${isDark ? "rgba(8, 10, 18, 0.98)" : "rgba(252, 253, 255, 0.98)"} !important;
      }
      
      .ag-paging-panel {
        text-align: right !important;
        justify-content: flex-start !important;
        direction: rtl !important;
        border-top: 1px solid ${borderColor} !important;
        padding: 8px 12px !important;
        background: ${isDark ? "rgba(8, 10, 18, 0.9)" : "rgba(252, 253, 255, 0.9)"} !important;
      }
      
      .ag-paging-button {
        color: ${accent} !important;
      }
      
      .ag-status-bar {
        text-align: right !important;
        direction: rtl !important;
        background: ${isDark ? "rgba(8, 10, 18, 0.9)" : "rgba(252, 253, 255, 0.9)"} !important;
        border-top: 1px solid ${borderColor} !important;
      }
      
      .ag-header-cell-resize::after {
        right: auto !important;
        left: -1px !important;
      }
      
      .ag-header-cell-menu-button {
        margin-left: 4px !important;
        margin-right: 0 !important;
        color: ${accent} !important;
      }
      
      .ag-selection-checkbox {
        margin-left: 8px !important;
        margin-right: 0 !important;
      }
      
      .ag-side-bar {
        border-left: 1px solid ${borderColor} !important;
        border-right: none !important;
      }
      
      .ag-side-bar .ag-tool-panel-wrapper {
        background: ${isDark ? "rgba(8, 10, 18, 0.98)" : "rgba(252, 253, 255, 0.98)"} !important;
      }
      
      .ag-menu {
        background: ${isDark ? "rgba(8, 10, 18, 0.98)" : "rgba(255, 255, 255, 0.98)"} !important;
        border: 1px solid ${borderColor} !important;
        border-radius: 6px !important;
      }
      
      .ag-menu-option-active {
        background: ${accentDim} !important;
      }
      
      /* Highlight matching text */
      .ag-cell .ag-highlight {
        background-color: ${accentDim} !important;
        font-weight: bold;
        border-radius: 2px;
        color: ${accent} !important;
      }
      
      /* Pivot mode specific */
      .ag-cell-value {
        font-family: 'IBM Plex Sans Arabic', 'Vazir', Tahoma, sans-serif !important;
      }
      
      .ag-cell.ag-cell-inline-editing {
        border: 1px solid ${accent} !important;
        background: ${accentDim} !important;
      }
    `;

    if (isNewStyle) document.head.appendChild(style);
    style.dataset.users = String(Number(style.dataset.users || "0") + 1);

    return () => {
      const existingStyle = document.getElementById("ag-grid-tactical-styles") as HTMLStyleElement | null;
      if (!existingStyle) return;
      const remainingUsers = Math.max(0, Number(existingStyle.dataset.users || "1") - 1);
      existingStyle.dataset.users = String(remainingUsers);
      if (remainingUsers === 0) existingStyle.remove();
    };
  }, [isDark, accent, accentDim, borderColor]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: "12px" }}>
      {/* Header Bar with Pivot Toggle */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0 4px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          {/* Title */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: isDark ? "#94a3b8" : "#64748b",
              fontSize: "0.85rem",
            }}
          >
            <span style={{ fontSize: "1.1rem" }}>⬡</span>
            <span>{title}</span>
            {rowCount > 0 && (
              <span
                style={{
                  background: accentDim,
                  padding: "2px 10px",
                  borderRadius: "20px",
                  color: accent,
                  fontSize: "var(--app-font-size-2xs)",
                  fontWeight: "600",
                  fontFamily: "'Space Mono', monospace",
                }}
              >
                {rowCount.toLocaleString()} مورد
              </span>
            )}
          </div>

          {/* Pivot Mode Toggle Button */}
          {enablePivot && (
            <button
              onClick={togglePivotMode}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                background: currentPivotMode ? accentDim : "transparent",
                border: `1px solid ${currentPivotMode ? accent : borderColor}`,
                borderRadius: "4px",
                color: currentPivotMode ? accent : isDark ? "#94a3b8" : "#64748b",
                fontSize: "var(--app-font-size-2xs)",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease",
                fontFamily: "'Space Mono', monospace",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = accentDim;
                e.currentTarget.style.borderColor = accent;
              }}
              onMouseLeave={(e) => {
                if (!currentPivotMode) {
                  e.currentTarget.style.background = "transparent";
                  e.currentTarget.style.borderColor = borderColor;
                }
              }}
            >
              <span>📊</span>
              <span>{currentPivotMode ? "خروج از حالت محوری" : "حالت محوری (Pivot)"}</span>
            </button>
          )}

          {/* Export Button */}
          <button
            onClick={handleExport}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              background: "transparent",
              border: `1px solid ${borderColor}`,
              borderRadius: "4px",
              color: isDark ? "#94a3b8" : "#64748b",
              fontSize: "var(--app-font-size-xs)",
              fontWeight: "600",
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = accentDim;
              e.currentTarget.style.borderColor = accent;
              e.currentTarget.style.color = accent;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.borderColor = borderColor;
              e.currentTarget.style.color = isDark ? "#94a3b8" : "#64748b";
            }}
          >
            <span>⬇</span>
            <span>خروجی CSV</span>
          </button>
        </div>

        {/* Search */}
        {showSearch && <TableSearch onSearch={handleSearch} placeholder={searchPlaceholder || "جستجو در تمام ستون‌ها..."} />}
      </div>

      {/* Error Display */}
      {error && (
        <div
          style={{
            padding: "12px 16px",
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: "8px",
            color: "#ef4444",
            fontSize: "0.8rem",
            textAlign: "center",
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Pivot Info Panel */}
      {currentPivotMode && (
        <div
          style={{
            padding: "10px 16px",
            background: accentDim,
            border: `1px solid ${borderColor}`,
            borderRadius: "6px",
            fontSize: "var(--app-font-size-sm)",
            color: accent,
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <span>📐</span>
          <span>حالت محوری فعال است. ستون‌ها را به بخش "Rows" یا "Values" بکشید تا داده‌ها گروه‌بندی شوند.</span>
          <span style={{ fontSize: "var(--app-font-size-sm)", opacity: 0.7 }}>| دکمه "Columns" در نوار کناری را باز کنید</span>
        </div>
      )}

      {/* Grid */}
      <div ref={gridRef} className={gridClass} style={gridStyle} dir="rtl" />
    </div>
  );
};

export default AGGridTable;
