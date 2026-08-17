// src/app/attendance-reports/components/ReportsTab.tsx
"use client";

import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  memo,
  useContext,
} from "react";
import dynamic from "next/dynamic";
import AGGridTable from "../../components/ui/ag-grid-table";
import { TableActionButton } from "../../components/ui/TableActionButton";
import { type AGGridColumn } from "../../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../../components/ui/ag-grid-table/serverSideData";
import { type AGGridTableController } from "../../components/ui/ag-grid-table/gridActions";
import { formatBrowserLocalDateTime } from "../../utils/dateUtils";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch, useAuth } from "../../providers/AuthProvider";
import { canManageApplication, canSystemApplication, permissionDeniedMessage } from "../../utils/permissions";
import { alertSuccess, confirmApp, toastError } from "../../utils/alerts";
import { ThemeCtx } from "../utils/shared";
import { Card } from "./UI";
import Layout from "../../components/layout/Layout";
import { logFaceUrl } from "../../utils/logMedia";
import { buildDetectionLogCreatePayload } from "../utils/logPayload";
import CheckInFilterToolbar from "./CheckInFilterToolbar";
import { formatMinuteDuration } from "../utils/durationMinutes";
import {
  DEFAULT_CHECK_IN_FILTERS,
  type CheckInFilters,
} from "../utils/checkInFilters";
import {
  loadCheckInReportsPage,
  type ReportData,
} from "../services/checkInReports";

const LogModal = dynamic(() => import("../../components/modals/LogModal"), { ssr: false });
const LogDetailModal = dynamic(() => import("../../components/modals/LogDetailModal"), { ssr: false });
const LogImportModal = dynamic(() => import("../../components/modals/LogImportModal"), { ssr: false });

// ============================================================
// Main Component
// ============================================================
type ReportsTabProps = {
  embedded?: boolean;
};

const ReportsTab = memo(({ embedded = true }: ReportsTabProps) => {
  const { isDark } = useContext(ThemeCtx);
  const { user } = useAuth();
  const canEditLogs = canManageApplication(user);
  const canDeleteLogs = canSystemApplication(user);

  const [reportsData, setReportsData] = useState<ReportData[]>([]);
  const [totalReports, setTotalReports] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<CheckInFilters>(
    () => ({ ...DEFAULT_CHECK_IN_FILTERS }),
  );
  const [selectedLogForDetails, setSelectedLogForDetails] =
    useState<ReportData | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLogForEdit, setSelectedLogForEdit] =
    useState<ReportData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const reportsById = useMemo(
    () => new Map(reportsData.map((report: ReportData) => [report.id, report] as const)),
    [reportsData],
  );

  const gridControllerRef = useRef<AGGridTableController<ReportData> | null>(null);

  const handleApplyFilters = useCallback((filters: CheckInFilters) => {
    gridControllerRef.current?.getGridApi()?.paginationGoToFirstPage();
    setAppliedFilters({ ...filters });
  }, []);

  const handleResetFilters = useCallback(() => {
    gridControllerRef.current?.getGridApi()?.paginationGoToFirstPage();
    setAppliedFilters({ ...DEFAULT_CHECK_IN_FILTERS });
  }, []);

  const fetchRows = useCallback<AGGridServerSideFetch<ReportData>>(
    async (request) => {
      const isDerivedRequest = request.purpose === "derived-cache";
      if (!isDerivedRequest) {
        setIsLoading(true);
        setError("");
      }
      try {
        const page = await loadCheckInReportsPage(appliedFilters, {
          skip: request.skip,
          limit: request.limit,
          signal: request.signal,
          search: request.quickFilter,
          // Derived-cache reads are used only for AG Grid filtering/grouping.
          // Omitting thumbnails keeps those background requests small and
          // prevents the filter popup from waiting on large image payloads.
          includeThumbnails: !isDerivedRequest,
        });
        if (!isDerivedRequest) {
          setReportsData(page.rows);
          setTotalReports(page.total);
        }
        return { rows: page.rows, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") throw err;
        console.error("Fetch error:", err);
        const message = err instanceof Error ? err.message : "خطا در دریافت اطلاعات";
        if (!isDerivedRequest) {
          toastError(message, "خطا");
          setError(message);
        }
        throw err;
      } finally {
        if (!isDerivedRequest && !request.signal?.aborted) setIsLoading(false);
      }
    },
    [appliedFilters],
  );

  const fetchData = useCallback(async (_force = false) => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  const handleDeleteLog = useCallback(async (logId: number) => {
    if (!canDeleteLogs) {
      toastError(permissionDeniedMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(
      "آیا از حذف این لاگ اطمینان دارید؟ این عملیات غیرقابل بازگشت است.",
    );
    if (!confirmed) {
      return;
    }

    setIsDeleting(true);
    try {
      const url = buildUrl(`${URLs.fastapi.api}/logs/${logId}`);
      const response = await authFetch(url, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        let errorDetail = "خطا در حذف لاگ";
        try {
          const errorData = await response.json();
          errorDetail = errorData.detail || errorDetail;
        } catch {
          if (response.status === 403) {
            errorDetail =
              "شما مجوز حذف این لاگ را ندارید. فقط مدیران سیستم می‌توانند لاگ‌ها را حذف کنند.";
          } else if (response.status === 404) {
            errorDetail = "لاگ مورد نظر یافت نشد.";
          }
        }
        throw new Error(errorDetail);
      }

      await fetchData(true); // Refresh the table
      await alertSuccess("لاگ با موفقیت حذف شد!", "حذف موفق");
    } catch (err) {
      console.error("Delete error:", err);
      toastError(err instanceof Error ? err.message : "خطا در حذف لاگ", "خطا");
      setError(err instanceof Error ? err.message : "خطا در حذف لاگ");
    } finally {
      setIsDeleting(false);
    }
  }, [canDeleteLogs, fetchData]);

  // ============================================================
  // Handle Create Log
  // ============================================================
  const handleCreateLog = async (formData: FormData) => {
    try {
      const logData = buildDetectionLogCreatePayload(formData);

      const url = buildUrl(`${URLs.fastapi.api}/logs/log`);
      const response = await authFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(logData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail?.[0]?.msg || "خطا در ایجاد لاگ");
      }

      void fetchData(true); // Refresh the table
      await alertSuccess("لاگ با موفقیت ایجاد شد!", "ثبت موفق");
      return true;
    } catch (err) {
      throw err;
    }
  };

  // ============================================================
  // Handle Edit Log
  // ============================================================
  const handleEditLog = (log: ReportData) => {
    if (!canEditLogs) return;
    setSelectedLogForEdit(log);
    setIsEditModalOpen(true);
  };

  const handleEditSuccess = async () => {
    await fetchData(true);
    setIsEditModalOpen(false);
    setSelectedLogForEdit(null);
    await alertSuccess("لاگ با موفقیت ویرایش شد!", "ویرایش موفق");
  };

  // ============================================================
  // Columns
  // ============================================================
  const columns = useMemo<AGGridColumn<ReportData>[]>(
    () => [
      {
        field: "person",
        headerName: "کد ملی",
        width: 140,
        filter: true,
        sortable: true,
        valueFormatter: (params) => {
          if (!params.value) return "---";
          return params.value === "Unknown" ||
            params.value?.startsWith("Unknown")
            ? "مهمان/ناشناس"
            : params.value;
        },
      },
      {
        field: "full_name",
        headerName: "نام و نام خانوادگی",
        width: 180,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "---",
      },
      {
        field: "building_name",
        headerName: "ساختمان",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "---",
      },
      {
        field: "section_name",
        headerName: "بخش",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "---",
      },
      {
        field: "camera_name",
        headerName: "دوربین",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "---",
      },
      {
        field: "confidence",
        headerName: "سطح اعتماد",
        width: 130,
        filter: true,
        sortable: true,
        valueFormatter: (params) => {
          if (params.value == null) return "نامشخص";
          return `${(Number(params.value) * 100).toFixed(1)}%`;
        },
        cellStyle: (params) => {
          const confidence = params.value;
          if (confidence === null)
            return { color: "#94a3b8", fontWeight: "500" };
          let color = "#ef4444";
          if (confidence > 0.7) color = "#22c55e";
          else if (confidence > 0.4) color = "#eab308";
          return { color, fontWeight: "700" };
        },
      },
      {
        field: "detection_time",
        headerName: "تاریخ و زمان تشخیص",
        width: 200,
        filter: true,
        sortable: true,
        fieldType: "date",
        valueFormatter: (params) =>
          formatBrowserLocalDateTime(params.value, {
            placeholder: "---",
            options: {
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            },
          }),
      },
      {
        field: "illegal_presence_minutes",
        headerName: "حضور غیرمجاز",
        width: 145,
        minWidth: 132,
        fieldType: "number",
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatMinuteDuration(params.value),
      },
      {
        field: "access_granted",
        headerName: "دسترسی",
        width: 120,
        filter: true,
        sortable: true,
        cellRenderer: (params) => {
          if (params.value === null || params.value === undefined) {
            return <span style={{ color: "#94a3b8" }}>نامشخص</span>;
          }
          return (
            <span
              style={{
                color: params.value ? "#22c55e" : "#ef4444",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              {params.value ? "✅ مجاز" : "❌ ممنوع"}
            </span>
          );
        },
      },
      {
        field: "counts_for_attendance",
        headerName: "محاسبه در حضور و غیاب",
        width: 178,
        minWidth: 162,
        maxWidth: 210,
        fieldType: "boolean",
        filter: "agSetColumnFilter",
        sortable: true,
        filterParams: {
          valueFormatter: ({ value }: { value: unknown }) => {
            if (value === true) return "بله";
            if (value === false) return "خیر";
            return "نامشخص";
          },
        },
        cellRenderer: (params) => {
          const value = params.value;
          if (value !== true && value !== false) {
            return <span style={{ color: "#94a3b8" }}>نامشخص</span>;
          }

          return (
            <span
              style={{
                color: value ? "#16a34a" : "#dc2626",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 54,
                padding: "3px 9px",
                borderRadius: 999,
                background: value
                  ? "color-mix(in srgb, #16a34a 12%, transparent)"
                  : "color-mix(in srgb, #dc2626 12%, transparent)",
              }}
            >
              {value ? "بله" : "خیر"}
            </span>
          );
        },
      },

      // NEW: Log Type column
      {
        field: "log_type",
        headerName: "نوع لاگ",
        width: 130,
        filter: true,
        sortable: true,
        valueFormatter: (params) => {
          if (!params.value) return "---";
          const types: Record<string, string> = {
            detection: "تشخیص",
            unknown: "ناشناس",
            manual: "دستی",
            excel_import: "ورود اکسل",
            // Add more mappings as needed
          };
          return types[params.value] || params.value;
        },
      },

      // NEW: Room Name column
      {
        field: "room_name",
        headerName: "اتاق",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "---",
      },

      // NEW: Created At column
      {
        field: "created_at",
        headerName: "تاریخ ایجاد",
        width: 180,
        filter: true,
        sortable: true,
        fieldType: "date",
        valueFormatter: (params) =>
          formatBrowserLocalDateTime(params.value, {
            placeholder: "---",
            options: {
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            },
          }),
      },

      // NEW: Updated At column
      {
        field: "updated_at",
        headerName: "تاریخ بروزرسانی",
        width: 180,
        filter: true,
        sortable: true,
        fieldType: "date",
        valueFormatter: (params) =>
          formatBrowserLocalDateTime(params.value, {
            placeholder: "---",
            options: {
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            },
          }),
      },

      // NEW: Created By column
      {
        field: "created_by_username",
        headerName: "ایجاد کننده",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "---",
      },

      // NEW: Updated By column
      {
        field: "updated_by_username",
        headerName: "بروزرسانی کننده",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "---",
      },
      {
        field: "face_image_url",
        headerName: "چهره",
        width: 112,
        filter: false,
        sortable: false,
        cellRenderer: (params) => {
          const log = params.data as ReportData;
          if (!log) return null;
          const thumbnailUrl = logFaceUrl(log);

          if (!thumbnailUrl) {
            return (
              <span style={{ color: "var(--app-muted)", fontSize: "var(--app-font-size-sm)" }}>
                بدون تصویر
              </span>
            );
          }

          return (
            <button
              type="button"
              className="log-face-thumb"
              data-log-id={log.id}
              aria-label="نمایش جزئیات کامل لاگ"
              title="نمایش جزئیات کامل لاگ"
              style={{
                width: "100%",
                height: "100%",
                minHeight: 44,
                border: "none",
                background: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                padding: 4,
              }}
            >
              <img
                src={thumbnailUrl}
                alt="تصویر چهره"
                width={42}
                height={42}
                loading="lazy"
                decoding="async"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  objectFit: "cover",
                  border: "1px solid var(--app-border)",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                }}
              />
            </button>
          );
        },
      },
      // NEW: Edit Column
      {
        field: "id",
        headerName: "عملیات",
        width: 160,
        filter: false,
        sortable: false,
        cellRenderer: (params) => {
          const log = params.data as ReportData;
          if (!log) return null;
          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
                width: "100%",
                padding: "4px",
                gap: "6px",
              }}
            >
              {canEditLogs && <TableActionButton action="edit" className="edit-log-btn" data-log-id={log.id} />}
              {canDeleteLogs && <TableActionButton action="delete" className="delete-log-btn" data-log-id={log.id} />}
              {!canEditLogs && !canDeleteLogs && <span style={{ color: "var(--text-muted)" }}>—</span>}
            </div>
          );
        },
      },
    ],
    [canDeleteLogs, canEditLogs],
  );

  // ============================================================
  // Click handlers for table actions
  // ============================================================
  useEffect(() => {
    const handleIconClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      const faceThumb = target.closest(".log-face-thumb");
      if (faceThumb) {
        const id = faceThumb.getAttribute("data-log-id");
        if (id) {
          e.preventDefault();
          e.stopPropagation();
          const log = reportsById.get(Number.parseInt(id, 10));
          if (log) {
            setSelectedLogForDetails(log);
          }
        }
        return;
      }

      const editBtn = target.closest(".edit-log-btn");
      if (canEditLogs && editBtn) {
        const id = editBtn.getAttribute("data-log-id");
        if (id) {
          e.preventDefault();
          e.stopPropagation();
          const log = reportsById.get(Number.parseInt(id, 10));
          if (log) {
            handleEditLog(log);
          }
        }
        return;
      }

      const deleteBtn = target.closest(".delete-log-btn");
      if (canDeleteLogs && deleteBtn) {
        const id = deleteBtn.getAttribute("data-log-id");
        if (id) {
          e.preventDefault();
          e.stopPropagation();
          const logId = parseInt(id);
          handleDeleteLog(logId);
        }
      }
    };

    document.addEventListener("click", handleIconClick);
    return () => document.removeEventListener("click", handleIconClick);
  }, [canDeleteLogs, canEditLogs, handleDeleteLog, reportsById]);

  // ============================================================
  // Render content (without outer Layout)
  // ============================================================
  const content = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
      }}
    >
      <Card
        style={{
          padding: "8px",
          flex: 1,
          minHeight: 0,
          overflow: "visible",
        }}
      >
        {error && (
          <div
            role="alert"
            style={{
              marginBottom: 6,
              padding: "6px 10px",
              borderRadius: 9,
              border: "1px solid color-mix(in srgb, #ef4444 35%, transparent)",
              background: "color-mix(in srgb, #ef4444 8%, transparent)",
              color: "#ef4444",
              fontSize: "var(--app-font-size-sm)",
            }}
          >
            {error}
          </div>
        )}

        <div
          style={{
            flex: "0 0 auto",
            marginBottom: 6,
            minHeight: 40,
          }}
        >
          <CheckInFilterToolbar
            appliedFilters={appliedFilters}
            onApply={handleApplyFilters}
            onReset={handleResetFilters}
            onRefresh={() => fetchData(true)}
            onCreate={() => setIsCreateModalOpen(true)}
            onImport={() => setIsImportModalOpen(true)}
            loading={isLoading || isDeleting}
          />
        </div>

        <AGGridTable<ReportData>
          data={reportsData}
          columns={columns}
          rowModelType="serverSide"
          serverSideFetch={fetchRows}
          serverSideOptions={{
            pageSize: 20,
            minPageSize: 1,
            maxPageSize: 100,
            setFilterValuesMode: "loaded",
            gridOperationsMode: "loaded",
            abortPreviousRequests: true,
          }}
          serverSideRefreshKey={serverSideRefreshKey}
          estimatedRowCount={totalReports}
          cacheBlockSize={20}
          maxBlocksInCache={2}
          getRowId={(row) => row.id}
          title={`ثبت تردد · ${totalReports.toLocaleString("fa-IR")} رکورد`}
          loading={isLoading}
          lang="fa"
          withPagination
          pageSize={20}
          pageSizeOptions={[10, 20, 50, 100]}
          withSearch
          withExcelExport
          withCsvExport
          withRefresh={false}
          withColumnFit
          withSidebar
          withGrouping
          withSelection={false}
          withStats={false}
          showGridWhenEmpty
          emptyState={
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                minHeight: 100,
                color: "var(--app-muted)",
                fontSize: "var(--app-font-size-sm)",
              }}
            >
              <span>هیچ ترددی با فیلترهای انتخاب‌شده پیدا نشد.</span>
              <button
                type="button"
                onClick={handleResetFilters}
                style={{
                  border: "1px solid var(--app-border)",
                  borderRadius: 8,
                  padding: "5px 9px",
                  background: "var(--app-surface)",
                  color: "var(--accent)",
                  cursor: "pointer",
                  font: "inherit",
                }}
              >
                حذف فیلترها
              </button>
            </div>
          }
          rowHeight={56}
          headerHeight={40}
          className="h-full"
          storageKey="reports-tab"
          autoPersistColumnState
          autoRestoreColumnState
          themeMode={isDark ? "dark" : "light"}
          visualDensity="comfortable"
          designVariant="elevated"
          minGridHeight={240}
          controllerRef={gridControllerRef}
        />
      </Card>

      {selectedLogForDetails && <LogDetailModal
        isOpen={Boolean(selectedLogForDetails)}
        log={selectedLogForDetails}
        initialFocus="face"
        onClose={() => setSelectedLogForDetails(null)}
        title="جزئیات کامل لاگ"
      />}

      {isImportModalOpen && <LogImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={() => fetchData(true)}
      />}

      {isCreateModalOpen && <LogModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateLog}
        mode="create"
        baseUrl={URLs.fastapi.api}
      />}

      {canEditLogs && selectedLogForEdit && isEditModalOpen && (
        <LogModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedLogForEdit(null);
          }}
          onSubmit={() => Promise.resolve(true)}
          mode="edit"
          initialData={selectedLogForEdit}
          onSuccess={handleEditSuccess}
          baseUrl={URLs.fastapi.api}
        />
      )}
    </div>
  );

  // اگر embedded=false باشد، با Layout برگردان (برای استفاده مستقل)
  if (!embedded) {
    return (
      <Layout
        title="📊 سیستم گزارش‌گیری پیشرفته"
        subtitle="گزارش‌های دقیق از حضور و تشخیص چهره"
        showHeader
        showFooter={false}
      >
        {content}
      </Layout>
    );
  }

  return content;
});

ReportsTab.displayName = "ReportsTab";
export default ReportsTab;
