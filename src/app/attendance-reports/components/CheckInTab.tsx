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
import { type AGGridTableController } from "../../components/ui/ag-grid-table/gridActions";
import { formatBrowserLocalDateTime } from "../../utils/dateUtils";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { alertSuccess, confirmApp, toastError } from "../../utils/alerts";
import { ThemeCtx } from "../utils/shared";
import { Card } from "./UI";
import Layout from "../../components/layout/Layout";
import Image from "next/image";
import { logFaceUrl } from "../../utils/logMedia";
import { buildDetectionLogCreatePayload } from "../utils/logPayload";
import CheckInFilterToolbar from "./CheckInFilterToolbar";
import {
  formatMinuteDuration,
  normalizeMinuteDuration,
} from "../utils/durationMinutes";
import {
  DEFAULT_CHECK_IN_FILTERS,
  buildDetectionLogFilterQuery,
  type CheckInFilters,
} from "../utils/checkInFilters";

const LogModal = dynamic(() => import("../../components/modals/LogModal"), { ssr: false });
const LogDetailModal = dynamic(() => import("../../components/modals/LogDetailModal"), { ssr: false });
const LogImportModal = dynamic(() => import("../../components/modals/LogImportModal"), { ssr: false });

// ============================================================
// Types
// ============================================================
type DetectionLog = {
  id: number;
  person: string;
  confidence: number | null;
  detection_time: string;
  detection_time_persian: string;
  face_image_url: string | null;
  face_image_path?: string | null;
  face_thumbnail?: string | null;
  body_image_url?: string | null;
  body_image_path?: string | null;
  body_thumbnail?: string | null;
  full_frame_url?: string | null;
  full_frame_path?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  video_url: string | null;
  video_path?: string | null;
  ref_img_id: number | null;
  fname: string | null;
  lname: string | null;
  full_name: string | null;
  room_id: number | null;
  access_granted: boolean | null;
  counts_for_attendance: boolean;
  illegal_presence_minutes?: number | string | null;
  building_name?: string | null;
  section_name?: string | null;
  camera_name?: string | null;
  unknown_faces_path?: string | null;
  log_type?: string | null;
  room_name?: string | null;
  created_at?: string;
  updated_at?: string;
  created_by_username?: string | null;
  updated_by_username?: string | null;
};

type ReportData = {
  id: number;
  person: string;
  full_name: string | null;
  confidence: number | null;
  face_image_url: string | null;
  face_image_path?: string | null;
  face_thumbnail?: string | null;
  body_image_url?: string | null;
  body_image_path?: string | null;
  body_thumbnail?: string | null;
  full_frame_url?: string | null;
  full_frame_path?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  video_url: string | null;
  video_path?: string | null;
  detection_time: string;
  building_name: string | null;
  section_name: string | null;
  camera_name: string | null;
  room_id: number | null;
  access_granted: boolean | null;
  counts_for_attendance: boolean;
  illegal_presence_minutes: number;
  ref_img_id: number | null;
  log_type?: string | null;
  unknown_faces_path?: string | null;
  room_name?: string | null;
  created_at?: string;
  updated_at?: string;
  created_by_username?: string | null;
  updated_by_username?: string | null;
};

// ============================================================
// Helpers
// ============================================================
const convertToReportData = (log: DetectionLog): ReportData => ({
  id: log.id,
  person: log.person || "Unknown",
  full_name: log.full_name || null,
  confidence: log.confidence,
  face_image_url: log.face_image_url,
  face_image_path: log.face_image_path || null,
  face_thumbnail: log.face_thumbnail || null,
  body_image_url: log.body_image_url || null,
  body_image_path: log.body_image_path || null,
  body_thumbnail: log.body_thumbnail || null,
  full_frame_url: log.full_frame_url || null,
  full_frame_path: log.full_frame_path || null,
  image_url: log.image_url || null,
  image_path: log.image_path || null,
  video_url: log.video_url,
  video_path: log.video_path || null,
  detection_time: log.detection_time,
  building_name: log.building_name || null,
  section_name: log.section_name || null,
  camera_name: log.camera_name || null,
  room_id: log.room_id ?? null,
  access_granted: log.access_granted ?? null,
  counts_for_attendance: log.counts_for_attendance ?? true,
  illegal_presence_minutes: normalizeMinuteDuration(
    log.illegal_presence_minutes,
  ),
  ref_img_id: log.ref_img_id ?? null,
  log_type: log.log_type || null,
  unknown_faces_path: log.unknown_faces_path || null,
  room_name: log.room_name || null,
  created_at: log.created_at,
  updated_at: log.updated_at,
  created_by_username: log.created_by_username || null,
  updated_by_username: log.updated_by_username || null,
});

const CHECK_IN_CACHE_TTL_MS = 60_000;
const CHECK_IN_CACHE_MAX_ENTRIES = 8;
type CheckInCacheEntry = { data: ReportData[]; updatedAt: number };
const CHECK_IN_CACHE = new Map<string, CheckInCacheEntry>();

type CheckInInflightEntry = {
  promise: Promise<ReportData[]>;
  signal?: AbortSignal;
};

const CHECK_IN_INFLIGHT = new Map<string, CheckInInflightEntry>();

const buildCheckInCacheKey = (filters: CheckInFilters): string => {
  const params = buildDetectionLogFilterQuery(filters, { skip: 0, limit: 1000 });
  return buildUrl(`${URLs.fastapi.logs}/filter`, params);
};

const rememberCheckInReports = (key: string, data: ReportData[]) => {
  CHECK_IN_CACHE.delete(key);
  CHECK_IN_CACHE.set(key, { data, updatedAt: Date.now() });
  while (CHECK_IN_CACHE.size > CHECK_IN_CACHE_MAX_ENTRIES) {
    const oldest = CHECK_IN_CACHE.keys().next().value as string | undefined;
    if (!oldest) break;
    CHECK_IN_CACHE.delete(oldest);
  }
};

const loadCheckInReports = async (
  filters: CheckInFilters,
  force = false,
  signal?: AbortSignal,
): Promise<ReportData[]> => {
  const key = buildCheckInCacheKey(filters);
  const cached = CHECK_IN_CACHE.get(key);
  if (!force && cached && Date.now() - cached.updatedAt < CHECK_IN_CACHE_TTL_MS) {
    return cached.data;
  }
  if (force) CHECK_IN_CACHE.delete(key);

  const existing = CHECK_IN_INFLIGHT.get(key);
  if (existing?.signal?.aborted) {
    // React Strict Mode aborts the first mount request in development. Do not
    // let the second mount reuse that already-aborted shared promise.
    CHECK_IN_INFLIGHT.delete(key);
  } else if (existing) {
    if (!force) return existing.promise;
    try {
      await existing.promise;
    } catch {
      // A forced refresh still starts a fresh request after a failed/stale one.
    }
  }

  let entry: CheckInInflightEntry;
  const request = (async () => {
    const response = await authFetch(key, { cache: "no-store", signal });
    if (!response.ok) {
      let errorDetail = "خطا در دریافت اطلاعات";
      try {
        const errorData = await response.json() as { detail?: unknown };
        if (typeof errorData.detail === "string") errorDetail = errorData.detail;
      } catch {
        if (response.status === 500) errorDetail = "خطای سرور داخلی. لطفاً با پشتیبانی تماس بگیرید.";
      }
      throw new Error(errorDetail);
    }
    const data: unknown = await response.json();
    const reports = Array.isArray(data)
      ? (data as DetectionLog[]).map(convertToReportData)
      : [];
    rememberCheckInReports(key, reports);
    return reports;
  })().finally(() => {
    // An aborted Strict Mode request may finish after its replacement started.
    // Only delete the entry that belongs to this exact request.
    if (CHECK_IN_INFLIGHT.get(key) === entry) {
      CHECK_IN_INFLIGHT.delete(key);
    }
  });

  entry = { promise: request, signal };
  CHECK_IN_INFLIGHT.set(key, entry);
  return request;
};

// ============================================================
// Main Component
// ============================================================
type ReportsTabProps = {
  embedded?: boolean;
};

const ReportsTab = memo(({ embedded = true }: ReportsTabProps) => {
  const { isDark } = useContext(ThemeCtx);

  const initialCacheKey = buildCheckInCacheKey(DEFAULT_CHECK_IN_FILTERS);
  const initialCache = CHECK_IN_CACHE.get(initialCacheKey);
  const [reportsData, setReportsData] = useState<ReportData[]>(initialCache?.data ?? []);
  const [isLoading, setIsLoading] = useState(!initialCache);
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

  const latestRequestIdRef = useRef(0);
  const activeRequestControllerRef = useRef<AbortController | null>(null);
  const gridControllerRef = useRef<AGGridTableController<ReportData> | null>(null);

  const handleApplyFilters = useCallback((filters: CheckInFilters) => {
    gridControllerRef.current?.getGridApi()?.paginationGoToFirstPage();
    setAppliedFilters({ ...filters });
  }, []);

  const handleResetFilters = useCallback(() => {
    gridControllerRef.current?.getGridApi()?.paginationGoToFirstPage();
    setAppliedFilters({ ...DEFAULT_CHECK_IN_FILTERS });
  }, []);

  // ============================================================
  // Fetch function — cache-first with in-flight request de-duplication
  // ============================================================
  const fetchData = useCallback(async (force = false) => {
    activeRequestControllerRef.current?.abort();
    const controller = new AbortController();
    activeRequestControllerRef.current = controller;
    const requestId = ++latestRequestIdRef.current;
    const cacheKey = buildCheckInCacheKey(appliedFilters);
    const cached = CHECK_IN_CACHE.get(cacheKey);

    if (cached) {
      setReportsData(cached.data);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
    setError("");

    try {
      const reports = await loadCheckInReports(
        appliedFilters,
        force,
        controller.signal,
      );
      if (requestId !== latestRequestIdRef.current) return;
      setReportsData(reports);
    } catch (err) {
      if (controller.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
        return;
      }
      if (requestId !== latestRequestIdRef.current) return;
      console.error("Fetch error:", err);
      const message = err instanceof Error ? err.message : "خطا در دریافت اطلاعات";
      toastError(message, "خطا");
      setError(message);
      if (!cached) setReportsData([]);
    } finally {
      if (activeRequestControllerRef.current === controller) {
        activeRequestControllerRef.current = null;
      }
      if (requestId === latestRequestIdRef.current) setIsLoading(false);
    }
  }, [appliedFilters]);

  useEffect(() => {
    const cacheKey = buildCheckInCacheKey(appliedFilters);
    const cached = CHECK_IN_CACHE.get(cacheKey);
    if (cached) {
      setReportsData(cached.data);
      setIsLoading(false);
    }
    void fetchData(false);
    return () => {
      latestRequestIdRef.current += 1;
      activeRequestControllerRef.current?.abort();
      activeRequestControllerRef.current = null;
    };
  }, [appliedFilters, fetchData]);

  const handleDeleteLog = useCallback(async (logId: number) => {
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
  }, [fetchData]);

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
              <Image
                src={thumbnailUrl}
                alt="تصویر چهره"
                width={42}
                height={42}
                unoptimized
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
              {/* Edit Button */}
              <TableActionButton action="edit" className="edit-log-btn" data-log-id={log.id} />

              {/* Delete Button */}
              <TableActionButton action="delete" className="delete-log-btn" data-log-id={log.id} />
            </div>
          );
        },
      },
    ],
    [],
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
      if (editBtn) {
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
      if (deleteBtn) {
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
  }, [handleDeleteLog, reportsById]);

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
          getRowId={(row) => row.id}
          title={`ثبت تردد · ${reportsData.length.toLocaleString("fa-IR")} رکورد`}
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

      {selectedLogForEdit && isEditModalOpen && (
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
