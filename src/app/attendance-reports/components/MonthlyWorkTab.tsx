"use client";

import { memo, useContext, useMemo, useState } from "react";
import AGGridTable from "../../components/ui/ag-grid-table";
import type { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import ComboBox from "../../components/ui/ComboBox";
import {
  useAbortFetch,
  useCurrentJalali,
  usePersonnel,
  usePersonnelCombo,
  useYearMonthDayOptions,
} from "../hooks";
import { sharedTableProps, ThemeCtx } from "../utils/shared";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { PersonnelCell } from "./UI";

type MonthlyWork = {
  personnel_id: number;
  person: string;
  full_name: string;
  total_detections: number;
  attendance_count: number;
  access_count: number;
  year: number;
  month: number;
  daily?: Record<string, unknown[]>;
};

type MonthlyWorkTabProps = {
  embedded?: boolean;
};

const toFiniteNumber = (value: unknown): number => {
  const parsedValue =
    typeof value === "number" ? value : Number(String(value ?? "").trim());

  return Number.isFinite(parsedValue) ? parsedValue : 0;
};

const normalizeMonthlyWorkRows = (payload: unknown): MonthlyWork[] => {
  if (!Array.isArray(payload)) return [];

  return payload
    .filter(
      (row): row is Record<string, unknown> =>
        typeof row === "object" && row !== null,
    )
    .map((row) => {
      const personnelId = toFiniteNumber(row.personnel_id);
      const rawDaily = row.daily;

      return {
        personnel_id: personnelId,
        person: personnelId > 0 ? String(personnelId) : "",
        full_name: String(row.full_name ?? ""),
        total_detections: toFiniteNumber(row.total_detections),
        attendance_count: toFiniteNumber(row.attendance_count),
        access_count: toFiniteNumber(row.access_count),
        year: toFiniteNumber(row.year),
        month: toFiniteNumber(row.month),
        daily:
          rawDaily && typeof rawDaily === "object" && !Array.isArray(rawDaily)
            ? (rawDaily as Record<string, unknown[]>)
            : undefined,
      };
    });
};

const MonthlyWorkTab = memo(
  ({ embedded = true }: MonthlyWorkTabProps) => {
    const { isDark } = useContext(ThemeCtx);
    const currentJalali = useCurrentJalali();

    const [jalaliYear, setJalaliYear] = useState(currentJalali.year);
    const [jalaliMonth, setJalaliMonth] = useState(currentJalali.month);
    const [selectedPersonnelId, setSelectedPersonnelId] = useState<number>(0);
    const [shift, setShift] = useState<number>(0);

    const personnelOptions = usePersonnel();
    const personnelCombo = usePersonnelCombo(personnelOptions);

    const { yearOptions, monthOptions } = useYearMonthDayOptions(
      currentJalali.year,
    );

    const {
      data: rawData,
      loading,
      refetch,
    } = useAbortFetch<MonthlyWork[]>(
      async (signal) => {
        const params: Record<string, string> = {
          jalali_year: String(jalaliYear),
          jalali_month: String(jalaliMonth),
        };

        if (shift > 0) {
          params.shift_id = String(shift);
        }

        if (selectedPersonnelId > 0) {
          params.personnel_id = String(selectedPersonnelId);
        }

        const response = await authFetch(
          `${URLs.fastapi.logs}/monthly-summary?${new URLSearchParams(
            params,
          ).toString()}`,
          {
            cache: "no-store",
            signal,
          },
        );

        if (!response.ok) {
          const errorPayload = await response.json().catch(() => ({}));

          throw new Error(
            errorPayload.detail || "خطا در دریافت گزارش کارکرد ماهیانه",
          );
        }

        const payload: unknown = await response.json();
        return normalizeMonthlyWorkRows(payload);
      },
      [jalaliMonth, jalaliYear, selectedPersonnelId, shift],
    );

    const data = rawData ?? [];

    const columns = useMemo<AGGridColumn<MonthlyWork>[]>(() => {
      const primaryValueColor = isDark ? "#e2e8f0" : "#334155";

      const renderCount = (params: { value: unknown }) => (
        <span
          style={{
            color: primaryValueColor,
            display: "inline-block",
            width: "100%",
            fontWeight: 700,
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          {toFiniteNumber(params.value).toLocaleString("fa-IR")}
        </span>
      );

      return [
        {
          field: "full_name",
          headerName: "پرسنل",
          width: 220,
          minWidth: 190,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            params.data ? (
              <PersonnelCell row={params.data} isDark={isDark} />
            ) : null,
        },
        {
          field: "personnel_id",
          headerName: "شناسه پرسنل",
          width: 130,
          minWidth: 120,
          filter: "agNumberColumnFilter",
          fieldType: "number",
          sortable: true,
        },
        {
          field: "year",
          headerName: "ماه گزارش",
          width: 125,
          minWidth: 115,
          filter: true,
          sortable: true,
          valueGetter: (params: any) => {
            const year = params.data?.year;
            const month = params.data?.month;

            if (!year || !month) return "—";

            return `${year}/${String(month).padStart(2, "0")}`;
          },
        },
        {
          field: "total_detections",
          headerName: "کل تشخیص‌ها",
          width: 135,
          minWidth: 120,
          filter: "agNumberColumnFilter",
          fieldType: "number",
          sortable: true,
          cellRenderer: renderCount,
        },
        {
          field: "attendance_count",
          headerName: "ترددهای حضور و غیاب",
          width: 180,
          minWidth: 160,
          filter: "agNumberColumnFilter",
          fieldType: "number",
          sortable: true,
          cellRenderer: renderCount,
        },
        {
          field: "access_count",
          headerName: "دسترسی‌های مجاز",
          width: 155,
          minWidth: 140,
          filter: "agNumberColumnFilter",
          fieldType: "number",
          sortable: true,
          cellRenderer: renderCount,
        },
      ];
    }, [isDark]);

    const content = (
      <div className="attendance-timesheet-shell">
        <div
          className="attendance-filters"
          aria-label="فیلترهای کارکرد ماهیانه"
        >
          <div className="attendance-compact-combo attendance-filter-year">
            <ComboBox
              options={yearOptions}
              value={jalaliYear}
              onChange={setJalaliYear}
              placeholder="سال"
              icon="📅"
            />
          </div>

          <div className="attendance-compact-combo attendance-filter-month">
            <ComboBox
              options={monthOptions}
              value={jalaliMonth}
              onChange={setJalaliMonth}
              placeholder="ماه"
              icon="🗓️"
            />
          </div>

          <input
            type="number"
            min="0"
            value={shift}
            onChange={(event) => setShift(Number(event.target.value))}
            placeholder="شناسه شیفت"
            className="attendance-filter-input"
            aria-label="شناسه شیفت"
          />

          <div className="attendance-compact-combo attendance-filter-personnel">
            <ComboBox
              options={personnelCombo}
              value={selectedPersonnelId}
              onChange={setSelectedPersonnelId}
              placeholder="همه پرسنل"
              icon="👤"
            />
          </div>

          <button
            type="button"
            onClick={refetch}
            className="attendance-refresh-button"
            aria-label="بروزرسانی کارکرد ماهیانه"
          >
            <span aria-hidden="true">🔄</span>
            <span>بروزرسانی</span>
          </button>
        </div>

        <div className="attendance-table-container">
          <AGGridTable<MonthlyWork>
            data={data}
            columns={columns}
            getRowId={(row) => `${row.personnel_id}:${row.year}:${row.month}`}
            loading={loading}
            onRefresh={refetch}
            {...sharedTableProps(isDark, "monthly-work-tab")}
            rowHeight={42}
            headerHeight={34}
            visualDensity="compact"
            designVariant="minimal"
            withStats={false}
          />
        </div>
      </div>
    );

    if (!embedded) {
      const Layout = require("../../components/layout/Layout").default;

      return (
        <Layout
          title="📊 کارکرد ماهیانه"
          subtitle="خلاصه تشخیص‌ها، ترددهای حضور و غیاب و دسترسی‌های مجاز"
          showHeader
          showFooter={false}
        >
          {content}
        </Layout>
      );
    }

    return content;
  },
);

MonthlyWorkTab.displayName = "MonthlyWorkTab";

export default MonthlyWorkTab;
