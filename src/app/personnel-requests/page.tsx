"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import { TableActionButton, TableActionGroup } from "../components/ui/TableActionButton";
import { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import { buildUrl, URLs } from "../config/urls";
import { useTheme } from "../providers/ThemeProvider";
import { authFetch } from "../providers/AuthProvider";
import { alertSuccess, confirmApp, toastError } from "../utils/alerts";
import { formatBrowserLocalDateTime } from "../utils/dateUtils";
import { normalizeApiPage } from "../utils/apiResponse";

const RequestModal = dynamic(() => import("../components/modals/RequestModal"), { ssr: false });

type PersonnelRequest = {
  id: number;
  personnel_id: number;
  personnel_name?: string;
  request_type:
    | "earned_leave"
    | "sick_leave"
    | "unpaid_leave"
    | "mission"
    | "overtime";
  duration_type: "daily" | "hourly";
  duration_days: number | null;
  duration_minutes: number | null;
  duration_hours: number | null;
  start_date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  description: string | null;
  status: "waiting" | "accepted" | "rejected";
  admin_notes: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  reviewed_by: number | null;
  reviewed_at: string | null;
};

type PersonnelRequestApiResponse = Omit<
  PersonnelRequest,
  "duration_days" | "duration_minutes" | "duration_hours"
> & {
  duration_days?: number | string | null;
  duration_minutes?: number | string | null;
  duration_hours?: number | string | null;
};

const REQUEST_TYPES = [
  { value: "earned_leave", label: "مرخصی استحقاقی" },
  { value: "sick_leave", label: "مرخصی استعلاجی" },
  { value: "unpaid_leave", label: "مرخصی بدون حقوق" },
  { value: "mission", label: "مأموریت" },
  { value: "overtime", label: "اضافه کاری" },
];

const STATUS_LABELS: Record<string, string> = {
  waiting: "در انتظار",
  accepted: "تأیید شده",
  rejected: "رد شده",
};

const STATUS_COLORS: Record<string, string> = {
  waiting: "#f59e0b",
  accepted: "#10b981",
  rejected: "#ef4444",
};

const formatRequestDateTime = (value: unknown): string =>
  formatBrowserLocalDateTime(value, {
    placeholder: "—",
    options: { dateStyle: "medium", timeStyle: "short" },
  });

const formatOptionalRequestText = (value: unknown): string => {
  if (value === null || value === undefined) return "—";
  const text = String(value).trim();
  return text ? text : "—";
};

const formatRequestTime = (value: unknown): string => {
  const text = formatOptionalRequestText(value);
  if (text === "—") return text;
  const match = text.match(/^(\d{1,2}):(\d{2})/);
  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : text;
};

const formatReviewerId = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "—";
  const numericValue = Number(value);
  return Number.isFinite(numericValue)
    ? numericValue.toLocaleString("fa-IR")
    : String(value);
};

const normalizeNullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : null;
};

const normalizePersonnelRequest = (
  request: PersonnelRequestApiResponse,
): PersonnelRequest => ({
  ...request,
  duration_days: normalizeNullableNumber(request.duration_days),
  duration_minutes: normalizeNullableNumber(request.duration_minutes),
  duration_hours: normalizeNullableNumber(request.duration_hours),
});

const formatDurationNumber = (value: unknown): string => {
  const numericValue = normalizeNullableNumber(value);
  return numericValue === null
    ? "—"
    : numericValue.toLocaleString("fa-IR", { maximumFractionDigits: 2 });
};

export default function PersonnelRequestsPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [requests, setRequests] = useState<PersonnelRequest[]>([]);
  const [totalRequests, setTotalRequests] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<PersonnelRequest | null>(
    null,
  );
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");

  const BASE_URL = URLs.fastapi.api;

  const fetchRequests = useCallback<AGGridServerSideFetch<PersonnelRequest>>(async (request) => {
    try {
      setLoading(true);
      const response = await authFetch(
        buildUrl(`${BASE_URL}/personnel-requests/`, {
          search: request.quickFilter || undefined,
          skip: request.skip,
          limit: request.limit,
        }),
        { signal: request.signal },
      );
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const page = normalizeApiPage<PersonnelRequestApiResponse>(response, await response.json());
      const rows = page.items.map(normalizePersonnelRequest);
      setRequests(rows);
      setTotalRequests(page.total);
      return { rows, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      console.error("Error fetching requests:", err);
      toastError("خطا در دریافت لیست درخواست‌ها", "خطا");
      throw err;
    } finally {
      if (!request.signal?.aborted) setLoading(false);
    }
  }, [BASE_URL]);

  const refreshRequests = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  const handleCreateRequest = async (formData: any) => {
    try {
      const response = await authFetch(`${BASE_URL}/personnel-requests/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`,
        );
      }
      setIsModalOpen(false);
      await refreshRequests();
      void alertSuccess("درخواست با موفقیت ثبت شد!", "ثبت موفق");
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "خطا در ثبت درخواست",
        "خطا",
      );
      throw err;
    }
  };

  const handleUpdateRequest = async (formData: any) => {
    if (!editingRequest) return;
    try {
      const response = await authFetch(
        `${BASE_URL}/personnel-requests/${editingRequest.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        },
      );
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`,
        );
      }
      setIsModalOpen(false);
      setEditingRequest(null);
      await refreshRequests();
      void alertSuccess("درخواست با موفقیت به‌روزرسانی شد!", "ویرایش موفق");
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "خطا در به‌روزرسانی درخواست",
        "خطا",
      );
      throw err;
    }
  };

  const handleDeleteRequest = async (req: PersonnelRequest) => {
    const confirmed = await confirmApp("آیا از حذف درخواست اطمینان دارید؟");
    if (!confirmed) return;
    try {
      const response = await authFetch(
        `${BASE_URL}/personnel-requests/${req.id}`,
        {
          method: "DELETE",
        },
      );
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`,
        );
      }
      await refreshRequests();
      void alertSuccess("درخواست با موفقیت حذف شد!", "حذف موفق");
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "خطا در حذف درخواست",
        "خطا",
      );
    }
  };

  const handleApproveRequest = async (req: PersonnelRequest) => {
    const notes = prompt("یادداشت مدیر (اختیاری):");
    if (notes === null) return;

    const url = new URL(`${BASE_URL}/personnel-requests/${req.id}/approve`);
    if (notes) url.searchParams.append("admin_notes", notes);

    try {
      const response = await authFetch(url.toString(), { method: "PATCH" });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`,
        );
      }
      await refreshRequests();
      void alertSuccess("درخواست تأیید شد!", "تأیید موفق");
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "خطا در تأیید درخواست",
        "خطا",
      );
    }
  };

  const handleRejectRequest = async (req: PersonnelRequest) => {
    const reason = prompt("دلیل رد درخواست (الزامی):");
    if (!reason) return;
    const notes = prompt("یادداشت مدیر (اختیاری):") || "";

    const url = new URL(`${BASE_URL}/personnel-requests/${req.id}/reject`);
    url.searchParams.append("rejection_reason", reason);
    if (notes) url.searchParams.append("admin_notes", notes);

    try {
      const response = await authFetch(url.toString(), { method: "PATCH" });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`,
        );
      }
      await refreshRequests();
      void alertSuccess("درخواست رد شد!", "ثبت موفق");
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "خطا در رد درخواست",
        "خطا",
      );
    }
  };

  const openCreateModal = () => {
    setModalMode("create");
    setEditingRequest(null);
    setIsModalOpen(true);
  };

  const openEditModal = (req: PersonnelRequest) => {
    setModalMode("edit");
    setEditingRequest(req);
    setIsModalOpen(true);
  };

  // ============================================================
  // Columns Definition with AGGridColumn & JSX
  // ============================================================
  const columns: AGGridColumn<PersonnelRequest>[] = [
      {
        field: "id",
        headerName: "شناسه",
        width: 80,
        filter: true,
        sortable: true,
      },
      {
        field: "personnel_id",
        headerName: "شناسه پرسنل",
        width: 120,
        filter: true,
        sortable: true,
      },
      {
        field: "personnel_name",
        headerName: "نام پرسنل",
        width: 150,
        filter: true,
        sortable: true,
        valueGetter: (params: any) => params.data?.personnel_name || "—",
      },
      {
        field: "request_type",
        headerName: "نوع درخواست",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          const type = REQUEST_TYPES.find((t) => t.value === params.value);
          return type ? type.label : params.value;
        },
      },
      {
        field: "duration_type",
        headerName: "نوع مدت",
        width: 125,
        filter: true,
        sortable: true,
        valueFormatter: (params) =>
          params.value === "daily"
            ? "روزانه"
            : params.value === "hourly"
              ? "ساعتی"
              : "—",
      },
      {
        field: "duration_days",
        headerName: "مدت روزانه",
        width: 130,
        filter: true,
        sortable: true,
        valueFormatter: (params) =>
          params.data?.duration_type === "daily" && params.value !== null
            ? `${formatDurationNumber(params.value)} روز`
            : "—",
      },
      {
        field: "duration_hours",
        headerName: "مدت ساعتی",
        width: 130,
        filter: true,
        sortable: true,
        valueFormatter: (params) =>
          params.data?.duration_type === "hourly" && params.value !== null
            ? `${formatDurationNumber(params.value)} ساعت`
            : "—",
      },
      {
        field: "duration_minutes",
        headerName: "مدت (دقیقه)",
        width: 135,
        filter: true,
        sortable: true,
        valueFormatter: (params) =>
          params.data?.duration_type === "hourly" && params.value !== null
            ? `${formatDurationNumber(params.value)} دقیقه`
            : "—",
      },
      {
        field: "start_date",
        headerName: "تاریخ شروع",
        width: 120,
        filter: true,
        sortable: true,
      },
      {
        field: "end_date",
        headerName: "تاریخ پایان",
        width: 120,
        filter: true,
        sortable: true,
      },
      {
        field: "start_time",
        headerName: "ساعت شروع",
        width: 115,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatRequestTime(params.value),
      },
      {
        field: "end_time",
        headerName: "ساعت پایان",
        width: 115,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatRequestTime(params.value),
      },
      {
        field: "status",
        headerName: "وضعیت",
        width: 120,
        filter: true,
        sortable: true,
        cellRenderer: (params: any) => {
          const status = params.value;
          const label = STATUS_LABELS[status] || status;
          const color = STATUS_COLORS[status] || "#64748b";
          return (
            <span
              style={{
                color: color,
                fontWeight: "bold",
                background: `${color}20`,
                padding: "4px 8px",
                borderRadius: "4px",
              }}
            >
              {label}
            </span>
          );
        },
      },
      {
        field: "description",
        headerName: "توضیحات",
        minWidth: 190,
        maxWidth: 300,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatOptionalRequestText(params.value),
        tooltipValueGetter: (params) => formatOptionalRequestText(params.value),
      },
      {
        field: "admin_notes",
        headerName: "یادداشت مدیر",
        minWidth: 180,
        maxWidth: 280,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatOptionalRequestText(params.value),
        tooltipValueGetter: (params) => formatOptionalRequestText(params.value),
      },
      {
        field: "rejection_reason",
        headerName: "دلیل رد",
        minWidth: 180,
        maxWidth: 280,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatOptionalRequestText(params.value),
        tooltipValueGetter: (params) => formatOptionalRequestText(params.value),
      },
      {
        field: "reviewed_by",
        headerName: "شناسه بررسی‌کننده",
        width: 155,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatReviewerId(params.value),
      },
      {
        field: "reviewed_at",
        headerName: "زمان بررسی",
        fieldType: "date",
        width: 175,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatRequestDateTime(params.value),
      },
      {
        field: "created_at",
        headerName: "تاریخ ایجاد",
        fieldType: "date",
        width: 175,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatRequestDateTime(params.value),
      },
      {
        field: "updated_at",
        headerName: "آخرین ویرایش",
        fieldType: "date",
        width: 175,
        filter: true,
        sortable: true,
        valueFormatter: (params) => formatRequestDateTime(params.value),
      },
      {
        field: "actions",
        headerName: "عملیات",
        width: 220,
        minWidth: 220,
        maxWidth: 220,
        filter: false,
        sortable: false,
        pinned: "left",
        hide: false,
        cellRenderer: (params: any) => {
          const req = params.data as PersonnelRequest;
          if (!req) return null;
          const isWaiting = req.status === "waiting";

          return (
            <TableActionGroup>
              <TableActionButton
                action="edit"
                label="ویرایش"
                title="ویرایش درخواست"
                aria-label="ویرایش درخواست"
                onClick={() => openEditModal(req)}
              />
              {isWaiting && (
                <>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      void handleApproveRequest(req);
                    }}
                    aria-label="تأیید درخواست"
                    title="تأیید درخواست"
                    data-grid-action="true"
                    style={{
                      width: 32,
                      height: 32,
                      display: "grid",
                      placeItems: "center",
                      background: "rgba(16, 185, 129, 0.1)",
                      border: "1px solid rgba(16, 185, 129, 0.28)",
                      borderRadius: "8px",
                      color: "#10b981",
                      cursor: "pointer",
                      fontFamily: "var(--app-font-family)",
                      fontSize: "var(--app-font-size-sm)",
                    }}
                  >
                    ✓
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      void handleRejectRequest(req);
                    }}
                    aria-label="رد درخواست"
                    title="رد درخواست"
                    data-grid-action="true"
                    style={{
                      width: 32,
                      height: 32,
                      display: "grid",
                      placeItems: "center",
                      background: "rgba(245, 158, 11, 0.1)",
                      border: "1px solid rgba(245, 158, 11, 0.28)",
                      borderRadius: "8px",
                      color: "#f59e0b",
                      cursor: "pointer",
                      fontFamily: "var(--app-font-family)",
                      fontSize: "var(--app-font-size-sm)",
                    }}
                  >
                    ✕
                  </button>
                </>
              )}
              <TableActionButton
                action="delete"
                onClick={() => void handleDeleteRequest(req)}
              />
            </TableActionGroup>
          );
        },
      },
  ];

  // ============================================================
  // Styles
  // ============================================================
  const styles = {
    mainContent: {
      maxWidth: "1400px",
      margin: "0 auto",
      width: "100%",
      flex: 1,
      minHeight: 0,
      display: "flex" as const,
      flexDirection: "column" as const,
      gap: "6px",
    },
    glassCard: {
      background: isDark ? "rgba(16, 18, 27, 0.7)" : "rgba(255, 255, 255, 0.9)",
      backdropFilter: "blur(12px)",
      border: isDark
        ? "1px solid rgba(255, 255, 255, 0.1)"
        : "1px solid rgba(0, 0, 0, 0.1)",
      boxShadow: isDark
        ? "0 8px 32px rgba(0, 0, 0, 0.3)"
        : "0 8px 32px rgba(0, 0, 0, 0.1)",
      borderRadius: "16px",
      padding: "24px",
      flex: 1,
      minHeight: 0,
      display: "flex" as const,
      flexDirection: "column" as const,
    },
    headerSection: {
      display: "flex" as const,
      justifyContent: "space-between" as const,
      alignItems: "center" as const,
      marginBottom: "24px",
      flexWrap: "wrap" as const,
      gap: "12px",
      flexShrink: 0,
    },
    title: {
      fontSize: "1.3rem",
      fontWeight: "700",
      color: "var(--accent)",
      margin: 0,
    },
    subtitle: {
      fontSize: "0.85rem",
      color: "#94a3b8",
      marginTop: "4px",
    },
    createButton: {
      padding: "12px 24px",
      background: "linear-gradient(135deg, #10b981, #059669)",
      color: "white",
      border: "none",
      borderRadius: "10px",
      cursor: "pointer",
      fontWeight: "600",
      fontSize: "0.95rem",
      display: "flex",
      alignItems: "center",
      gap: "8px",
      transition: "all 0.3s ease",
    },
    errorMessage: {
      marginBottom: "20px",
      padding: "12px",
      background: "rgba(239, 68, 68, 0.1)",
      border: "1px solid rgba(239, 68, 68, 0.3)",
      borderRadius: "8px",
      color: "#ef4444",
      fontSize: "0.85rem",
      textAlign: "center" as const,
      flexShrink: 0,
    },
    successMessage: {
      marginBottom: "20px",
      padding: "12px",
      background: "rgba(34, 197, 94, 0.1)",
      border: "1px solid rgba(34, 197, 94, 0.3)",
      borderRadius: "8px",
      color: "#22c55e",
      fontSize: "0.85rem",
      textAlign: "center" as const,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
      flexShrink: 0,
    },
    tableContainer: {
      flex: 1,
      minHeight: 0,
      display: "flex" as const,
      flexDirection: "column" as const,
    },
  };

  // ============================================================
  // Render
  // ============================================================
  return (
    <Layout
      title="📝 مدیریت درخواست‌های پرسنلی"
      subtitle="ثبت و پیگیری درخواست‌های مرخصی، مأموریت و اضافه‌کاری"
      showHeader={true}
      showFooter={true}
    >
      <style>
        {`
          .hover-effect:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
          }
          .fade-in {
            animation: slideIn 0.3s ease-out;
          }
          @keyframes slideIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>

      <div style={styles.mainContent}>
        <div style={styles.glassCard}>
          {/* Header */}
          <div style={styles.headerSection}>
            <div>
              <h2 style={styles.title}>📋 لیست درخواست‌ها</h2>
              <p style={styles.subtitle}>
                مجموعاً {requests.length} درخواست در سیستم ثبت شده است
              </p>
            </div>
            <button
              onClick={openCreateModal}
              style={styles.createButton}
              className="hover-effect"
            >
              <span>➕</span>
              <span>ثبت درخواست جدید</span>
            </button>
          </div>

          {/* Info box */}
          <div
            style={{
              marginBottom: "6px",
              padding: "10px 16px",
              background: "rgba(var(--accent-rgb), 0.1)",
              border: "1px solid rgba(var(--accent-rgb), 0.2)",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "var(--app-font-size-sm)",
              color: isDark ? "var(--accent)" : "var(--accent)",
              flexShrink: 0,
            }}
          >
            <span>ℹ️</span>
            <span>
              مدیریت درخواست‌های پرسنلی. برای ثبت درخواست جدید روی دکمه "ثبت
              درخواست جدید" کلیک کنید.
            </span>
          </div>

          {/* Grid */}
          <div style={styles.tableContainer}>
            <AGGridTable<PersonnelRequest>
              data={requests}
              columns={columns}
              getRowId={(row) => row.id}
              title=""
              loading={loading}
              lang="fa"
              withPagination={true}
              pageSize={20}
              rowModelType="serverSide"
              serverSideFetch={fetchRequests}
              serverSideOptions={{ pageSize: 20, maxPageSize: 1000 }}
              serverSideRefreshKey={serverSideRefreshKey}
              estimatedRowCount={totalRequests}
              cacheBlockSize={20}
              maxBlocksInCache={2}
              pageSizeOptions={[10, 20, 50, 100]}
              withSearch={true}
              withExcelExport={true}
              withCsvExport={true}
              withRefresh={true}
              withColumnFit={true}
              withSidebar={true}
              withGrouping={true}
              withSelection={false}
              withStats={false}
              rowHeight={42}
              headerHeight={34}
              className="flex-1 min-h-0"
              onRefresh={refreshRequests}
              storageKey="personnel-requests-table-v3"
              autoPersistColumnState={true}
              autoRestoreColumnState={true}
              themeMode={isDark ? "dark" : "light"}
              visualDensity="compact"
              designVariant="minimal"
            />
          </div>
        </div>
      </div>

      {/* Request Modal */}
      {isModalOpen && (
        <RequestModal
          isOpen
          onClose={() => {
            setIsModalOpen(false);
            setEditingRequest(null);
          }}
          onSubmit={
            modalMode === "create" ? handleCreateRequest : handleUpdateRequest
          }
          mode={modalMode}
          initialData={editingRequest}
        />
      )}
    </Layout>
  );
}
