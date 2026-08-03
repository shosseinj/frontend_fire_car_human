// src/app/attendance-reports/components/PersonnelRequestsTab.tsx
"use client";

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import AGGridTable from "../../components/ui/ag-grid-table";
import { TableActionButton } from "../../components/ui/TableActionButton";
import type { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../../components/ui/ag-grid-table/serverSideData";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { toastError } from "../../utils/alerts";
import { normalizeApiPage } from "../../utils/apiResponse";
import { Card, ActionBtn, DeleteModal } from "./UI";
import { ThemeCtx, token, topBarStyle } from "../utils/shared";
import { useAlerts } from "../hooks";

const RequestModal = dynamic(() => import("../../components/modals/RequestModal"), { ssr: false });

type RequestType =
  | "earned_leave"
  | "sick_leave"
  | "unpaid_leave"
  | "mission"
  | "overtime";

type RequestDurationType = "daily" | "hourly";
type RequestStatus = "waiting" | "accepted" | "rejected";

type PersonnelRequest = {
  id: number;
  personnel_id: number;
  request_type: RequestType;
  duration_type: RequestDurationType;
  duration_days: number | string | null;
  duration_minutes: number | string | null;
  duration_hours?: number | string | null;
  total_duration_minutes?: number | string | null;
  calculated_duration_minutes?: number | string | null;
  duration?: number | string | null;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  description: string | null;
  status: RequestStatus;
  admin_notes: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  reviewed_by?: number | null;
  reviewed_at?: string | null;

  // برای سازگاری با نسخه‌هایی که نام را مستقیماً برمی‌گردانند.
  full_name?: string | null;
  personnel_name?: string | null;
  national_code?: string | null;
};

type PersonnelImagePreview = {
  id: number;
  personnel_id?: number;
  image_base64?: string | null;
  image_url?: string | null;
  is_primary?: boolean | null;
  uploaded_at?: string | null;
};

type PersonnelRequestRow = PersonnelRequest & {
  personnel_name_display: string;
  national_code_display: string;
  request_type_display: string;
  duration_type_display: string;
  duration_days_display: string;
  duration_minutes_display: string;
  start_time_display: string;
  end_time_display: string;
  status_display: string;
};

const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  earned_leave: "مرخصی استحقاقی",
  sick_leave: "مرخصی استعلاجی",
  unpaid_leave: "مرخصی بدون حقوق",
  mission: "مأموریت",
  overtime: "اضافه‌کاری",
};

const DURATION_TYPE_LABELS: Record<RequestDurationType, string> = {
  daily: "روزانه",
  hourly: "ساعتی",
};

const STATUS_LABELS: Record<RequestStatus, string> = {
  waiting: "در انتظار",
  accepted: "تأیید شده",
  rejected: "رد شده",
};

const STATUS_COLORS: Record<RequestStatus, string> = {
  waiting: "#f59e0b",
  accepted: "#10b981",
  rejected: "#ef4444",
};

const persianNumberFormatter = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 4,
  minimumFractionDigits: 0,
});

const formatPersianNumber = (value: number): string =>
  persianNumberFormatter.format(value);

const formatClock = (value: string | null | undefined): string => {
  if (!value) return "—";

  const normalized = String(value).trim();
  const match = normalized.match(/(?:^|T|\s)(\d{1,2}):([0-5]\d)/);

  return match
    ? `${match[1].padStart(2, "0")}:${match[2]}`
    : "—";
};

const normalizeImageSource = (
  value: string | null | undefined,
): string | null => {
  if (!value) return null;

  const normalized = value.trim();
  if (!normalized) return null;

  if (
    normalized.startsWith("data:image/") ||
    normalized.startsWith("http://") ||
    normalized.startsWith("https://") ||
    normalized.startsWith("blob:")
  ) {
    return normalized;
  }

  return `data:image/jpeg;base64,${normalized}`;
};

const parseClockToMinutes = (
  value: string | null | undefined,
): number | null => {
  if (!value) return null;

  const normalized = String(value).trim();
  const match = normalized.match(/(?:^|T|\s)(\d{1,2}):([0-5]\d)/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
};

const parseMinuteDuration = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "string") {
    const normalized = value.trim();
    if (!normalized) return null;

    const clockMatch = normalized.match(/^(\d+):([0-5]\d)$/);
    if (clockMatch) {
      return Number(clockMatch[1]) * 60 + Number(clockMatch[2]);
    }
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue >= 0
    ? Math.round(numericValue)
    : null;
};

const getHourlyMinutes = (request: PersonnelRequest): number | null => {
  const minuteCandidates = [
    request.duration_minutes,
    request.total_duration_minutes,
    request.calculated_duration_minutes,
    request.duration,
  ];

  for (const candidate of minuteCandidates) {
    const parsedMinutes = parseMinuteDuration(candidate);
    if (parsedMinutes !== null) return parsedMinutes;
  }

  if (
    request.duration_hours !== null &&
    request.duration_hours !== undefined &&
    request.duration_hours !== ""
  ) {
    const durationHours = Number(request.duration_hours);
    if (Number.isFinite(durationHours) && durationHours >= 0) {
      return Math.round(durationHours * 60);
    }
  }

  const startMinutes = parseClockToMinutes(request.start_time);
  const endMinutes = parseClockToMinutes(request.end_time);

  if (startMinutes === null || endMinutes === null) return null;

  let difference = endMinutes - startMinutes;
  if (difference < 0) difference += 24 * 60;

  return difference;
};

const formatHourlyDuration = (request: PersonnelRequest): string => {
  const totalMinutes = getHourlyMinutes(request);
  if (totalMinutes === null || totalMinutes < 0) return "—";

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) {
    return `${formatPersianNumber(hours)} ساعت و ${formatPersianNumber(minutes)} دقیقه`;
  }
  if (hours > 0) return `${formatPersianNumber(hours)} ساعت`;
  return `${formatPersianNumber(minutes)} دقیقه`;
};

const normalizeApiDetail = (detail: unknown): string => {
  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => normalizeApiDetail(item))
      .filter(Boolean)
      .join("، ");
  }

  if (detail && typeof detail === "object") {
    const record = detail as Record<string, unknown>;
    if (record.detail !== undefined) return normalizeApiDetail(record.detail);
    if (typeof record.msg === "string") return record.msg;
    if (typeof record.message === "string") return record.message;

    return Object.values(record)
      .map((value) => normalizeApiDetail(value))
      .filter(Boolean)
      .join("، ");
  }

  return "";
};

const readApiError = async (
  response: Response,
  fallback: string,
): Promise<string> => {
  const payload: unknown = await response.json().catch(() => null);
  return normalizeApiDetail(payload) || fallback;
};

const normalizeRequestRows = (
  requests: PersonnelRequest[],
): PersonnelRequestRow[] =>
  requests.map((request) => {
    const responseName = String(
      request.full_name || request.personnel_name || "",
    ).trim();

    return {
      ...request,
      personnel_name_display:
        responseName || `پرسنل ${formatPersianNumber(request.personnel_id)}`,
      national_code_display: String(request.national_code || "").trim() || "—",
      request_type_display:
        REQUEST_TYPE_LABELS[request.request_type] || request.request_type || "—",
      duration_type_display:
        DURATION_TYPE_LABELS[request.duration_type] || request.duration_type || "—",
      duration_days_display:
        request.duration_type === "daily" &&
        request.duration_days !== null &&
        Number.isFinite(Number(request.duration_days))
          ? `${formatPersianNumber(Number(request.duration_days))} روز`
          : "—",
      duration_minutes_display:
        request.duration_type === "hourly"
          ? formatHourlyDuration(request)
          : "—",
      start_time_display: formatClock(request.start_time),
      end_time_display: formatClock(request.end_time),
      status_display: STATUS_LABELS[request.status] || request.status || "—",
    };
  });

type PersonnelRequestsTabProps = {
  embedded?: boolean;
};

export default function PersonnelRequestsTab({
  embedded = true,
}: PersonnelRequestsTabProps) {
  const { isDark } = useContext(ThemeCtx);
  const { showSuccess, showError, AlertsUI } = useAlerts();

  const [requests, setRequests] = useState<PersonnelRequestRow[]>([]);
  const requestsById = useMemo(() => new Map(requests.map((request) => [request.id, request] as const)), [requests]);
  const [durationFilter, setDurationFilter] =
    useState<RequestDurationType>("daily");
  const [dailyRequestsCount, setDailyRequestsCount] = useState(0);
  const [hourlyRequestsCount, setHourlyRequestsCount] = useState(0);
  const [allRequestsCount, setAllRequestsCount] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reviewRequest, setReviewRequest] =
    useState<PersonnelRequestRow | null>(null);
  const [reviewImages, setReviewImages] = useState<PersonnelImagePreview[]>([]);
  const [reviewImagesLoading, setReviewImagesLoading] = useState(false);
  const [expandedImage, setExpandedImage] = useState<string | null>(null);
  const imageCacheRef = useRef(
    new Map<number, PersonnelImagePreview[]>(),
  );
  const imageRequestCacheRef = useRef(
    new Map<number, Promise<PersonnelImagePreview[]>>(),
  );
  const [reviewNotes, setReviewNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    show: boolean;
    id: number | null;
    name: string;
  }>({ show: false, id: null, name: "" });

  const BASE_URL = URLs.fastapi.api;

  const fetchRequests = useCallback<AGGridServerSideFetch<PersonnelRequestRow>>(
    async (request) => {
      try {
        setLoading(true);
        const response = await authFetch(
          buildUrl(`${BASE_URL}/personnel-requests/`, {
            duration_type: durationFilter,
            search: request.quickFilter || undefined,
            skip: request.skip,
            limit: request.limit,
          }),
          { cache: "no-store", signal: request.signal },
        );

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `خطا در دریافت درخواست‌ها (${response.status})`,
            ),
          );
        }

        const payload: unknown = await response.json();
        const page = normalizeApiPage<PersonnelRequest>(response, payload);
        const rows = normalizeRequestRows(page.items);
        setRequests(rows);
        setDailyRequestsCount(Number(response.headers.get("X-Daily-Count")) || 0);
        setHourlyRequestsCount(Number(response.headers.get("X-Hourly-Count")) || 0);
        setAllRequestsCount(Number(response.headers.get("X-All-Count")) || page.total);
        return { rows, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        console.error("Error fetching personnel requests:", error);
        const message =
          error instanceof Error
            ? error.message
            : "خطا در دریافت لیست درخواست‌ها";
        toastError(message, "خطا");
        throw error;
      } finally {
        if (!request.signal?.aborted) setLoading(false);
      }
    },
    [BASE_URL, durationFilter],
  );

  const refreshRequests = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;

    const syncHourlyRequestTypeOptions = () => {
      const modal = document.querySelector<HTMLElement>(
        '[aria-labelledby="request-modal-title"]',
      );
      if (!modal) return;

      const requestTypeSelect =
        modal.querySelector<HTMLSelectElement>("#request-type");
      if (!requestTypeSelect) return;

      const hourlyModeButton = Array.from(
        modal.querySelectorAll<HTMLButtonElement>('[role="radio"]'),
      ).find((button) => button.textContent?.includes("درخواست ساعتی"));

      const isHourlyMode =
        hourlyModeButton?.getAttribute("aria-checked") === "true";
      const unavailableHourlyTypes = new Set(["sick_leave", "unpaid_leave"]);

      Array.from(requestTypeSelect.options).forEach((option) => {
        const shouldHide =
          isHourlyMode && unavailableHourlyTypes.has(option.value);

        option.hidden = shouldHide;
        option.disabled = shouldHide;
      });

      if (
        isHourlyMode &&
        unavailableHourlyTypes.has(requestTypeSelect.value)
      ) {
        requestTypeSelect.value = "earned_leave";
        requestTypeSelect.dispatchEvent(
          new Event("change", { bubbles: true }),
        );
      }
    };

    const observer = new MutationObserver(syncHourlyRequestTypeOptions);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-checked"],
    });

    syncHourlyRequestTypeOptions();

    return () => observer.disconnect();
  }, [isModalOpen]);

  const handleCreateRequest = useCallback(
    async (formData: unknown) => {
      try {
        let requestPayload = formData;

        if (formData && typeof formData === "object" && !Array.isArray(formData)) {
          const normalizedPayload = {
            ...(formData as Record<string, unknown>),
          };

          if (normalizedPayload.duration_type === "hourly") {
            if (
              normalizedPayload.request_type === "sick_leave" ||
              normalizedPayload.request_type === "unpaid_leave"
            ) {
              throw new Error(
                "مرخصی استعلاجی و مرخصی بدون حقوق برای درخواست ساعتی قابل انتخاب نیستند",
              );
            }

            const calculatedMinutes = getHourlyMinutes(
              normalizedPayload as unknown as PersonnelRequest,
            );

            if (calculatedMinutes !== null) {
              normalizedPayload.duration_minutes = calculatedMinutes;
            }
          }

          requestPayload = normalizedPayload;
        }

        const response = await authFetch(`${BASE_URL}/personnel-requests/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestPayload),
        });

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `خطا در ثبت درخواست (${response.status})`,
            ),
          );
        }

        showSuccess("درخواست با موفقیت ثبت شد");
        setIsModalOpen(false);
        await refreshRequests();
        return true;
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "خطا در ثبت درخواست";
        showError(message);
        throw error;
      }
    },
    [BASE_URL, refreshRequests, showError, showSuccess],
  );

  const handleDeleteRequest = useCallback(async () => {
    if (deleteConfirm.id === null) return;

    try {
      const response = await authFetch(
        `${BASE_URL}/personnel-requests/${deleteConfirm.id}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error(
          await readApiError(
            response,
            `خطا در حذف درخواست (${response.status})`,
          ),
        );
      }

      showSuccess(`درخواست «${deleteConfirm.name}» با موفقیت حذف شد`);
      setDeleteConfirm({ show: false, id: null, name: "" });
      await refreshRequests();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "خطا در حذف درخواست";
      showError(message);
      setDeleteConfirm({ show: false, id: null, name: "" });
    }
  }, [BASE_URL, deleteConfirm, refreshRequests, showError, showSuccess]);

  const handleApproveRequest = useCallback(
    async (request: PersonnelRequestRow, notes: string) => {
      const url = new URL(
        `${BASE_URL}/personnel-requests/${request.id}/approve`,
      );
      if (notes.trim()) url.searchParams.set("admin_notes", notes.trim());

      try {
        setReviewSubmitting(true);
        const response = await authFetch(url.toString(), { method: "PATCH" });
        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `خطا در تأیید درخواست (${response.status})`,
            ),
          );
        }

        showSuccess("درخواست تأیید شد");
        setReviewRequest(null);
        setReviewNotes("");
        setRejectionReason("");
        await refreshRequests();
      } catch (error: unknown) {
        showError(
          error instanceof Error ? error.message : "خطا در تأیید درخواست",
        );
      } finally {
        setReviewSubmitting(false);
      }
    },
    [BASE_URL, refreshRequests, showError, showSuccess],
  );

  const handleRejectRequest = useCallback(
    async (
      request: PersonnelRequestRow,
      reason: string,
      notes: string,
    ) => {
      if (!reason.trim()) {
        showError("وارد کردن دلیل رد درخواست الزامی است");
        return;
      }

      const url = new URL(
        `${BASE_URL}/personnel-requests/${request.id}/reject`,
      );
      url.searchParams.set("rejection_reason", reason.trim());
      if (notes.trim()) url.searchParams.set("admin_notes", notes.trim());

      try {
        setReviewSubmitting(true);
        const response = await authFetch(url.toString(), { method: "PATCH" });
        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `خطا در رد درخواست (${response.status})`,
            ),
          );
        }

        showSuccess("درخواست رد شد");
        setReviewRequest(null);
        setReviewNotes("");
        setRejectionReason("");
        await refreshRequests();
      } catch (error: unknown) {
        showError(
          error instanceof Error ? error.message : "خطا در رد درخواست",
        );
      } finally {
        setReviewSubmitting(false);
      }
    },
    [BASE_URL, refreshRequests, showError, showSuccess],
  );

  const loadPersonnelImages = useCallback(
    async (personnelId: number): Promise<PersonnelImagePreview[]> => {
      const cachedImages = imageCacheRef.current.get(personnelId);
      if (cachedImages) return cachedImages;

      const pendingRequest = imageRequestCacheRef.current.get(personnelId);
      if (pendingRequest) return pendingRequest;

      const requestPromise = (async () => {
        const response = await authFetch(
          `${BASE_URL}/personnel/${personnelId}/images`,
          {
            cache: "force-cache",
            headers: { Accept: "application/json" },
          },
        );

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `خطا در دریافت تصاویر پرسنل (${response.status})`,
            ),
          );
        }

        const payload: unknown = await response.json();
        const payloadRecord =
          payload && typeof payload === "object" && !Array.isArray(payload)
            ? (payload as Record<string, unknown>)
            : null;

        const rawImages = Array.isArray(payload)
          ? payload
          : Array.isArray(payloadRecord?.images)
            ? payloadRecord.images
            : Array.isArray(payloadRecord?.items)
              ? payloadRecord.items
              : Array.isArray(payloadRecord?.data)
                ? payloadRecord.data
                : [];

        const orderedImages = (rawImages as PersonnelImagePreview[])
          .filter((image) =>
            Boolean(
              image &&
                normalizeImageSource(image.image_base64 || image.image_url),
            ),
          )
          .sort((first, second) => {
            const primaryDifference =
              Number(Boolean(second.is_primary)) -
              Number(Boolean(first.is_primary));

            if (primaryDifference !== 0) return primaryDifference;
            return Number(second.id || 0) - Number(first.id || 0);
          })
          .slice(0, 1);

        imageCacheRef.current.set(personnelId, orderedImages);
        return orderedImages;
      })();

      imageRequestCacheRef.current.set(personnelId, requestPromise);

      try {
        return await requestPromise;
      } finally {
        imageRequestCacheRef.current.delete(personnelId);
      }
    },
    [BASE_URL],
  );

  const fetchReviewImages = useCallback(
    async (personnelId: number) => {
      const cachedImages = imageCacheRef.current.get(personnelId);

      if (cachedImages) {
        setReviewImages(cachedImages);
        setReviewImagesLoading(false);
        return;
      }

      try {
        setReviewImagesLoading(true);
        setReviewImages([]);
        setReviewImages(await loadPersonnelImages(personnelId));
      } catch (error: unknown) {
        console.error("Error fetching request personnel images:", error);
        setReviewImages([]);
      } finally {
        setReviewImagesLoading(false);
      }
    },
    [loadPersonnelImages],
  );

  useEffect(() => {
    if (!requests.length) return;

    const timer = window.setTimeout(() => {
      const personnelIds = Array.from(
        new Set(requests.map((request) => request.personnel_id)),
      ).slice(0, 10);

      personnelIds.forEach((personnelId) => {
        void loadPersonnelImages(personnelId).catch(() => undefined);
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadPersonnelImages, requests]);

  const openReviewModal = useCallback(
    (request: PersonnelRequestRow) => {
      setReviewRequest(request);
      setReviewNotes(request.admin_notes || "");
      setRejectionReason(request.rejection_reason || "");
      void fetchReviewImages(request.personnel_id);
    },
    [fetchReviewImages],
  );

  const closeReviewModal = useCallback(() => {
    if (reviewSubmitting) return;

    setReviewRequest(null);
    setReviewImages([]);
    setReviewImagesLoading(false);
    setExpandedImage(null);
    setReviewNotes("");
    setRejectionReason("");
  }, [reviewSubmitting]);

  const filteredRequests = requests;

  const openDeleteConfirm = useCallback((request: PersonnelRequestRow) => {
    setDeleteConfirm({
      show: true,
      id: request.id,
      name: `${request.request_type_display} - ${request.personnel_name_display}`,
    });
  }, []);

  const columns = useMemo<AGGridColumn<PersonnelRequestRow>[]>(() => {
    const commonColumns: AGGridColumn<PersonnelRequestRow>[] = [
      {
        field: "personnel_name_display",
        headerName: "نام پرسنل",
        width: 190,
        minWidth: 170,
        filter: true,
        sortable: true,
      },
      {
        field: "national_code_display",
        headerName: "کد ملی",
        width: 130,
        minWidth: 120,
        filter: true,
        sortable: true,
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "request_type_display",
        headerName: "نوع درخواست",
        width: 155,
        minWidth: 145,
        filter: true,
        sortable: true,
      },
    ];

    const dailyColumns: AGGridColumn<PersonnelRequestRow>[] = [
      {
        field: "duration_days_display",
        headerName: "مدت روزانه",
        width: 130,
        minWidth: 120,
        filter: true,
        sortable: true,
      },
      {
        field: "start_date",
        headerName: "تاریخ شروع",
        width: 130,
        minWidth: 120,
        filter: true,
        sortable: true,
        valueFormatter: ({ value }) => value || "—",
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "end_date",
        headerName: "تاریخ پایان",
        width: 130,
        minWidth: 120,
        filter: true,
        sortable: true,
        valueFormatter: ({ value }) => value || "—",
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
    ];

    const hourlyColumns: AGGridColumn<PersonnelRequestRow>[] = [
      {
        field: "duration_minutes_display",
        headerName: "مدت ساعتی",
        width: 175,
        minWidth: 155,
        filter: true,
        sortable: true,
      },
      {
        field: "start_date",
        headerName: "تاریخ درخواست",
        width: 135,
        minWidth: 125,
        filter: true,
        sortable: true,
        valueFormatter: ({ value }) => value || "—",
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "start_time_display",
        headerName: "ساعت شروع",
        width: 120,
        minWidth: 110,
        filter: true,
        sortable: true,
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "end_time_display",
        headerName: "ساعت پایان",
        width: 120,
        minWidth: 110,
        filter: true,
        sortable: true,
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
    ];

    const trailingColumns: AGGridColumn<PersonnelRequestRow>[] = [
      // {
      //   field: "status_display",
      //   headerName: "وضعیت",
      //   width: 135,
      //   minWidth: 125,
      //   filter: "agSetColumnFilter",
      //   sortable: true,
      //   cellRenderer: (params) => {
      //     const request = params.data;
      //     if (!request) return "—";

      //     const color = STATUS_COLORS[request.status] || "#64748b";

      //     return (
      //       <span
      //         style={{
      //           color,
      //           background: `${color}1f`,
      //           border: `1px solid ${color}40`,
      //           borderRadius: "999px",
      //           display: "inline-flex",
      //           alignItems: "center",
      //           justifyContent: "center",
      //           minWidth: "82px",
      //           padding: "3px 9px",
      //           fontSize: "var(--app-font-size-xs)",
      //           fontWeight: 800,
      //           whiteSpace: "nowrap",
      //         }}
      //       >
      //         {request.status_display}
      //       </span>
      //     );
      //   },
      // },
      {
        field: "description",
        headerName: "توضیحات",
        minWidth: 220,
        flex: 1,
        filter: true,
        sortable: true,
        tooltipField: "description",
        valueFormatter: ({ value }) => value || "—",
      },
      {
        field: "id",
        headerName: "عملیات",
        width: 260,
        minWidth: 240,
        filter: false,
        sortable: false,
        pinned: "left",
        cellRenderer: (params) => {
          const request = params.data;
          if (!request) return null;

          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                height: "100%",
              }}
            >
              <button
                type="button"
                className="review-btn"
                data-id={request.id}
                title={
                  request.status === "waiting"
                    ? "مشاهده و بررسی درخواست"
                    : "مشاهده جزئیات درخواست"
                }
                aria-label={
                  request.status === "waiting"
                    ? "مشاهده و بررسی درخواست"
                    : "مشاهده جزئیات درخواست"
                }
                style={{
                  height: "30px",
                  padding: "0 10px",
                  border: "1px solid rgba(59, 130, 246, 0.32)",
                  borderRadius: "7px",
                  background: "rgba(59, 130, 246, 0.1)",
                  color: "#3b82f6",
                  cursor: "pointer",
                  fontSize: "var(--app-font-size-sm)",
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                }}
              >
                مشاهده
              </button>

              {request.status === "waiting" && (
                <>
                  <button
                    type="button"
                    className="approve-btn"
                    data-id={request.id}
                    title="تأیید درخواست"
                    aria-label="تأیید درخواست"
                    style={{
                      height: "30px",
                      padding: "0 9px",
                      border: "1px solid rgba(16, 185, 129, 0.32)",
                      borderRadius: "7px",
                      background: "rgba(16, 185, 129, 0.1)",
                      color: "#10b981",
                      cursor: "pointer",
                      fontSize: "var(--app-font-size-xs)",
                      fontWeight: 900,
                      whiteSpace: "nowrap",
                    }}
                  >
                    تأیید
                  </button>

                  <button
                    type="button"
                    className="reject-btn"
                    data-id={request.id}
                    title="رد درخواست"
                    aria-label="رد درخواست"
                    style={{
                      height: "30px",
                      padding: "0 9px",
                      border: "1px solid rgba(239, 68, 68, 0.32)",
                      borderRadius: "7px",
                      background: "rgba(239, 68, 68, 0.1)",
                      color: "#ef4444",
                      cursor: "pointer",
                      fontSize: "var(--app-font-size-xs)",
                      fontWeight: 900,
                      whiteSpace: "nowrap",
                    }}
                  >
                    رد
                  </button>
                </>
              )}

              <TableActionButton
                action="delete"
                className="delete-btn"
                data-id={request.id}
                data-name={`${request.request_type_display} - ${request.personnel_name_display}`}
              />
            </div>
          );
        },
      },
    ];

    return [
      ...commonColumns,
      ...(durationFilter === "daily" ? dailyColumns : hourlyColumns),
      ...trailingColumns,
    ];
  }, [durationFilter]);

  useEffect(() => {
    const handleGridClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const button = target.closest("button") as HTMLButtonElement | null;
      if (!button) return;

      const requestId = Number(button.dataset.id);
      if (!Number.isFinite(requestId)) return;

      const request = requestsById.get(requestId);
      if (!request) return;

      if (button.classList.contains("delete-btn")) {
        openDeleteConfirm(request);
      } else if (button.classList.contains("review-btn")) {
        openReviewModal(request);
      } else if (button.classList.contains("approve-btn")) {
        const confirmed = window.confirm(
          `درخواست «${request.request_type_display}» برای ${request.personnel_name_display} تأیید شود؟`,
        );
        if (confirmed) {
          void handleApproveRequest(request, "");
        }
      } else if (button.classList.contains("reject-btn")) {
        const reason = window.prompt("دلیل رد درخواست را وارد کنید:");
        if (!reason?.trim()) return;

        const notes = window.prompt("یادداشت مدیر (اختیاری):") || "";
        void handleRejectRequest(request, reason, notes);
      }
    };

    const handleGridPointerOver = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      const button = target.closest("button.review-btn") as HTMLButtonElement | null;
      if (!button) return;

      const requestId = Number(button.dataset.id);
      if (!Number.isFinite(requestId)) return;

      const request = requestsById.get(requestId);
      if (!request) return;

      void loadPersonnelImages(request.personnel_id).catch(() => undefined);
    };

    document.addEventListener("click", handleGridClick);
    document.addEventListener("pointerover", handleGridPointerOver);

    return () => {
      document.removeEventListener("click", handleGridClick);
      document.removeEventListener("pointerover", handleGridPointerOver);
    };
  }, [
    handleApproveRequest,
    handleRejectRequest,
    loadPersonnelImages,
    openDeleteConfirm,
    openReviewModal,
    requestsById,
  ]);

  const content = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: token.gap,
        height: "100%",
      }}
    >
      {AlertsUI}

      {embedded && (
        <div style={topBarStyle(isDark)}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "14px",
              width: "100%",
            }}
          >
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: "1.1rem",
                  fontWeight: 700,
                  color: isDark ? "#f1f5f9" : "#0f172a",
                }}
              >
                📋 لیست درخواست‌ها
              </h2>
              <p
                style={{
                  margin: "5px 0 0",
                  fontSize: "0.8rem",
                  color: token.muted,
                }}
              >
                {durationFilter === "daily"
                  ? `${formatPersianNumber(dailyRequestsCount)} درخواست روزانه`
                  : `${formatPersianNumber(hourlyRequestsCount)} درخواست ساعتی`}
                {" از "}
                {formatPersianNumber(allRequestsCount)} درخواست ثبت‌شده
              </p>
            </div>

            <div
              role="tablist"
              aria-label="نوع مدت درخواست"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "4px",
                borderRadius: "11px",
                border: `1px solid ${
                  isDark
                    ? "rgba(148, 163, 184, 0.2)"
                    : "rgba(15, 23, 42, 0.1)"
                }`,
                background: isDark
                  ? "rgba(15, 23, 42, 0.6)"
                  : "rgba(241, 245, 249, 0.9)",
              }}
            >
              {(
                [
                  {
                    value: "daily" as const,
                    label: "درخواست‌های روزانه",
                    count: dailyRequestsCount,
                  },
                  {
                    value: "hourly" as const,
                    label: "درخواست‌های ساعتی",
                    count: hourlyRequestsCount,
                  },
                ] as const
              ).map((item) => {
                const active = durationFilter === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDurationFilter(item.value)}
                    style={{
                      height: "34px",
                      padding: "0 12px",
                      border: active
                        ? "1px solid rgba(var(--accent-rgb), 0.35)"
                        : "1px solid transparent",
                      borderRadius: "8px",
                      background: active
                        ? "rgba(var(--accent-rgb), 0.14)"
                        : "transparent",
                      color: active
                        ? "var(--accent)"
                        : isDark
                          ? "#cbd5e1"
                          : "#475569",
                      cursor: "pointer",
                      fontSize: "var(--app-font-size-sm)",
                      fontWeight: 850,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.label} ({formatPersianNumber(item.count)})
                  </button>
                );
              })}
            </div>

            <ActionBtn
              gradient="linear-gradient(135deg, #10b981, #059669)"
              shadow="rgba(16, 185, 129, 0.30)"
              onClick={() => setIsModalOpen(true)}
            >
              ➕ ثبت درخواست جدید
            </ActionBtn>
          </div>
        </div>
      )}

      <Card style={{ padding: "12px", flex: 1, minHeight: 0 }}>
        <AGGridTable<PersonnelRequestRow>
          data={filteredRequests}
          columns={columns}
          rowModelType="serverSide"
          serverSideFetch={fetchRequests}
          serverSideOptions={{
            pageSize: 20,
            minPageSize: 1,
            maxPageSize: 100,
            abortPreviousRequests: true,
          }}
          serverSideRefreshKey={serverSideRefreshKey}
          estimatedRowCount={
            durationFilter === "daily" ? dailyRequestsCount : hourlyRequestsCount
          }
          cacheBlockSize={20}
          maxBlocksInCache={2}
          getRowId={(row) => row.id}
          title=""
          loading={loading}
          lang="fa"
          withPagination
          pageSize={20}
          pageSizeOptions={[10, 20, 50, 100]}
          withSearch
          withExcelExport
          withCsvExport
          withRefresh
          withColumnFit
          withSidebar
          withGrouping
          withSelection={false}
          withStats={false}
          rowHeight={58}
          headerHeight={46}
          className="h-full"
          onRefresh={refreshRequests}
          storageKey={`personnel-requests-${durationFilter}-v5`}
          autoPersistColumnState
          autoRestoreColumnState
          themeMode={isDark ? "dark" : "light"}
          visualDensity="comfortable"
          designVariant="elevated"
        />
      </Card>

      {isModalOpen && (
        <RequestModal
          isOpen
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleCreateRequest}
          mode="create"
          initialData={null}
        />
      )}

      {reviewRequest && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !reviewSubmitting) {
              closeReviewModal();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            background: "rgba(15, 23, 42, 0.58)",
            backdropFilter: "blur(5px)",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="بررسی درخواست پرسنلی"
            dir="rtl"
            style={{
              width: "min(760px, 96vw)",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "18px",
              border: `1px solid ${
                isDark ? "rgba(148, 163, 184, 0.2)" : "rgba(15, 23, 42, 0.12)"
              }`,
              background: isDark ? "#111827" : "#ffffff",
              color: isDark ? "#f8fafc" : "#0f172a",
              boxShadow: "0 24px 70px rgba(15, 23, 42, 0.35)",
            }}
          >
            <header
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                padding: "18px 20px",
                borderBottom: `1px solid ${
                  isDark
                    ? "rgba(148, 163, 184, 0.16)"
                    : "rgba(15, 23, 42, 0.08)"
                }`,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 900 }}>
                  بررسی درخواست {reviewRequest.request_type_display}
                </h3>
                <p
                  style={{
                    margin: "5px 0 0",
                    color: isDark ? "#94a3b8" : "#64748b",
                    fontSize: "var(--app-font-size-sm)",
                  }}
                >
                  {reviewRequest.personnel_name_display}
                </p>
              </div>

              <button
                type="button"
                onClick={closeReviewModal}
                disabled={reviewSubmitting}
                aria-label="بستن"
                style={{
                  width: "34px",
                  height: "34px",
                  border: `1px solid ${
                    isDark
                      ? "rgba(148, 163, 184, 0.2)"
                      : "rgba(15, 23, 42, 0.12)"
                  }`,
                  borderRadius: "9px",
                  background: "transparent",
                  color: "inherit",
                  cursor: reviewSubmitting ? "not-allowed" : "pointer",
                  fontSize: "1rem",
                }}
              >
                ✕
              </button>
            </header>

            <div style={{ padding: "20px" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 360px), 1fr))",
                  gap: "16px",
                  alignItems: "start",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(170px, 1fr))",
                    gap: "10px",
                  }}
                >
                  {[
                    ["نام پرسنل", reviewRequest.personnel_name_display],
                    ["کد ملی", reviewRequest.national_code_display],
                    ["نوع درخواست", reviewRequest.request_type_display],
                    ["نوع مدت", reviewRequest.duration_type_display],
                    [
                      "مدت درخواست",
                      reviewRequest.duration_type === "daily"
                        ? reviewRequest.duration_days_display
                        : reviewRequest.duration_minutes_display,
                    ],
                    ...(reviewRequest.duration_type === "daily"
                      ? [
                          [
                            "تاریخ شروع",
                            reviewRequest.start_date || "—",
                          ],
                          [
                            "تاریخ پایان",
                            reviewRequest.end_date || "—",
                          ],
                        ]
                      : [
                          [
                            "تاریخ درخواست",
                            reviewRequest.start_date || "—",
                          ],
                          [
                            "ساعت شروع",
                            reviewRequest.start_time_display,
                          ],
                          [
                            "ساعت پایان",
                            reviewRequest.end_time_display,
                          ],
                        ]),
                    ["وضعیت", reviewRequest.status_display],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      style={{
                        padding: "11px 12px",
                        borderRadius: "11px",
                        border: `1px solid ${
                          isDark
                            ? "rgba(148, 163, 184, 0.15)"
                            : "rgba(15, 23, 42, 0.08)"
                        }`,
                        background: isDark
                          ? "rgba(30, 41, 59, 0.65)"
                          : "rgba(248, 250, 252, 0.9)",
                      }}
                    >
                      <div
                        style={{
                          marginBottom: "5px",
                          color: isDark ? "#94a3b8" : "#64748b",
                          fontSize: "var(--app-font-size-sm)",
                          fontWeight: 700,
                        }}
                      >
                        {label}
                      </div>
                      <div
                        style={{
                          fontSize: "0.84rem",
                          fontWeight: 800,
                        }}
                      >
                        {value}
                      </div>
                    </div>
                  ))}
                </div>

                <aside
                  aria-label="تصویر مرجع پرسنل"
                  style={{
                    width: "min(190px, 100%)",
                    padding: "12px",
                    borderRadius: "13px",
                    border: `1px solid ${
                      isDark
                        ? "rgba(148, 163, 184, 0.16)"
                        : "rgba(15, 23, 42, 0.09)"
                    }`,
                    background: isDark
                      ? "rgba(30, 41, 59, 0.55)"
                      : "rgba(248, 250, 252, 0.95)",
                  }}
                >
                  <div
                    style={{
                      marginBottom: "9px",
                      color: isDark ? "#cbd5e1" : "#334155",
                      fontSize: "var(--app-font-size-xs)",
                      fontWeight: 850,
                    }}
                  >
                    تصویر مرجع پرسنل
                  </div>

                  {reviewImagesLoading ? (
                    <div
                      style={{
                        display: "grid",
                        placeItems: "center",
                        minHeight: "86px",
                        color: isDark ? "#94a3b8" : "#64748b",
                        fontSize: "var(--app-font-size-sm)",
                        fontWeight: 700,
                      }}
                    >
                      در حال دریافت تصاویر...
                    </div>
                  ) : reviewImages.length ? (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr",
                        gap: "8px",
                      }}
                    >
                      {reviewImages.map((image, index) => {
                        const source = normalizeImageSource(
                          image.image_base64 || image.image_url,
                        );

                        return source ? (
                          <button
                            key={image.id || index}
                            type="button"
                            onClick={() => setExpandedImage(source)}
                            title="برای مشاهده بزرگ‌تر کلیک کنید"
                            aria-label="نمایش بزرگ تصویر مرجع پرسنل"
                            style={{
                              position: "relative",
                              overflow: "hidden",
                              aspectRatio: "1 / 1",
                              padding: 0,
                              borderRadius: "10px",
                              border: image.is_primary
                                ? "2px solid #10b981"
                                : `1px solid ${
                                    isDark
                                      ? "rgba(148, 163, 184, 0.25)"
                                      : "rgba(15, 23, 42, 0.12)"
                                  }`,
                              background: isDark ? "#0f172a" : "#e2e8f0",
                              cursor: "zoom-in",
                            }}
                          >
                            <img
                              src={source}
                              alt={`تصویر مرجع ${reviewRequest.personnel_name_display}`}
                              loading="eager"
                              decoding="async"
                              fetchPriority="high"
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                display: "block",
                              }}
                            />
                            {image.is_primary && (
                              <span
                                style={{
                                  position: "absolute",
                                  right: "4px",
                                  bottom: "4px",
                                  padding: "2px 5px",
                                  borderRadius: "999px",
                                  background: "rgba(16, 185, 129, 0.9)",
                                  color: "#ffffff",
                                  fontSize: "var(--app-font-size-xs)",
                                  fontWeight: 900,
                                }}
                              >
                                اصلی
                              </span>
                            )}
                          </button>
                        ) : null;
                      })}
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        placeItems: "center",
                        minHeight: "86px",
                        borderRadius: "10px",
                        border: `1px dashed ${
                          isDark
                            ? "rgba(148, 163, 184, 0.28)"
                            : "rgba(100, 116, 139, 0.3)"
                        }`,
                        color: isDark ? "#94a3b8" : "#64748b",
                        fontSize: "var(--app-font-size-sm)",
                        fontWeight: 700,
                        textAlign: "center",
                      }}
                    >
                      تصویر مرجعی برای این پرسنل ثبت نشده است
                    </div>
                  )}
                </aside>
              </div>

              <div style={{ marginTop: "14px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontSize: "var(--app-font-size-sm)",
                    fontWeight: 800,
                  }}
                >
                  توضیحات درخواست
                </label>
                <div
                  style={{
                    minHeight: "64px",
                    padding: "11px 12px",
                    borderRadius: "11px",
                    border: `1px solid ${
                      isDark
                        ? "rgba(148, 163, 184, 0.15)"
                        : "rgba(15, 23, 42, 0.08)"
                    }`,
                    background: isDark
                      ? "rgba(30, 41, 59, 0.65)"
                      : "rgba(248, 250, 252, 0.9)",
                    fontSize: "0.82rem",
                    lineHeight: 1.8,
                  }}
                >
                  {reviewRequest.description || "توضیحی ثبت نشده است."}
                </div>
              </div>

              {reviewRequest.status === "waiting" ? (
                <>
                  <div style={{ marginTop: "14px" }}>
                    <label
                      htmlFor="request-admin-notes"
                      style={{
                        display: "block",
                        marginBottom: "6px",
                        fontSize: "var(--app-font-size-sm)",
                        fontWeight: 800,
                      }}
                    >
                      یادداشت مدیر (اختیاری)
                    </label>
                    <textarea
                      id="request-admin-notes"
                      value={reviewNotes}
                      onChange={(event) => setReviewNotes(event.target.value)}
                      rows={3}
                      disabled={reviewSubmitting}
                      style={{
                        width: "100%",
                        resize: "vertical",
                        borderRadius: "10px",
                        border: `1px solid ${
                          isDark
                            ? "rgba(148, 163, 184, 0.28)"
                            : "rgba(15, 23, 42, 0.16)"
                        }`,
                        background: isDark ? "#0f172a" : "#ffffff",
                        color: "inherit",
                        padding: "10px 12px",
                        outline: "none",
                        font: "inherit",
                      }}
                    />
                  </div>

                  <div style={{ marginTop: "12px" }}>
                    <label
                      htmlFor="request-rejection-reason"
                      style={{
                        display: "block",
                        marginBottom: "6px",
                        fontSize: "var(--app-font-size-sm)",
                        fontWeight: 800,
                      }}
                    >
                      دلیل رد درخواست
                    </label>
                    <textarea
                      id="request-rejection-reason"
                      value={rejectionReason}
                      onChange={(event) =>
                        setRejectionReason(event.target.value)
                      }
                      rows={3}
                      disabled={reviewSubmitting}
                      placeholder="برای رد درخواست، وارد کردن دلیل الزامی است."
                      style={{
                        width: "100%",
                        resize: "vertical",
                        borderRadius: "10px",
                        border: `1px solid ${
                          isDark
                            ? "rgba(248, 113, 113, 0.36)"
                            : "rgba(239, 68, 68, 0.28)"
                        }`,
                        background: isDark ? "#0f172a" : "#ffffff",
                        color: "inherit",
                        padding: "10px 12px",
                        outline: "none",
                        font: "inherit",
                      }}
                    />
                  </div>
                </>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "10px",
                    marginTop: "14px",
                  }}
                >
                  <div
                    style={{
                      padding: "11px 12px",
                      borderRadius: "11px",
                      border: `1px solid ${
                        isDark
                          ? "rgba(148, 163, 184, 0.15)"
                          : "rgba(15, 23, 42, 0.08)"
                      }`,
                    }}
                  >
                    <strong style={{ display: "block", marginBottom: "6px" }}>
                      یادداشت مدیر
                    </strong>
                    {reviewRequest.admin_notes || "—"}
                  </div>
                  {reviewRequest.status === "rejected" && (
                    <div
                      style={{
                        padding: "11px 12px",
                        borderRadius: "11px",
                        border: "1px solid rgba(239, 68, 68, 0.24)",
                      }}
                    >
                      <strong style={{ display: "block", marginBottom: "6px" }}>
                        دلیل رد
                      </strong>
                      {reviewRequest.rejection_reason || "—"}
                    </div>
                  )}
                </div>
              )}
            </div>

            <footer
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: "9px",
                padding: "14px 20px 18px",
                borderTop: `1px solid ${
                  isDark
                    ? "rgba(148, 163, 184, 0.16)"
                    : "rgba(15, 23, 42, 0.08)"
                }`,
              }}
            >
              <button
                type="button"
                onClick={closeReviewModal}
                disabled={reviewSubmitting}
                style={{
                  minWidth: "86px",
                  height: "38px",
                  borderRadius: "9px",
                  border: `1px solid ${
                    isDark
                      ? "rgba(148, 163, 184, 0.24)"
                      : "rgba(15, 23, 42, 0.14)"
                  }`,
                  background: "transparent",
                  color: "inherit",
                  cursor: reviewSubmitting ? "not-allowed" : "pointer",
                  fontWeight: 800,
                }}
              >
                بستن
              </button>

              {reviewRequest.status === "waiting" && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      void handleRejectRequest(
                        reviewRequest,
                        rejectionReason,
                        reviewNotes,
                      )
                    }
                    disabled={reviewSubmitting}
                    style={{
                      minWidth: "108px",
                      height: "38px",
                      border: "1px solid rgba(239, 68, 68, 0.3)",
                      borderRadius: "9px",
                      background: "rgba(239, 68, 68, 0.1)",
                      color: "#ef4444",
                      cursor: reviewSubmitting ? "not-allowed" : "pointer",
                      fontWeight: 900,
                    }}
                  >
                    رد درخواست
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleApproveRequest(reviewRequest, reviewNotes)
                    }
                    disabled={reviewSubmitting}
                    style={{
                      minWidth: "118px",
                      height: "38px",
                      border: "1px solid rgba(16, 185, 129, 0.3)",
                      borderRadius: "9px",
                      background: "rgba(16, 185, 129, 0.12)",
                      color: "#10b981",
                      cursor: reviewSubmitting ? "not-allowed" : "pointer",
                      fontWeight: 900,
                    }}
                  >
                    {reviewSubmitting ? "در حال ثبت..." : "تأیید درخواست"}
                  </button>
                </>
              )}
            </footer>
          </section>
        </div>
      )}

      {expandedImage && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setExpandedImage(null);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 12000,
            display: "grid",
            placeItems: "center",
            padding: "24px",
            background: "rgba(2, 6, 23, 0.88)",
            backdropFilter: "blur(8px)",
          }}
        >
          <button
            type="button"
            onClick={() => setExpandedImage(null)}
            aria-label="بستن تصویر"
            style={{
              position: "fixed",
              top: "22px",
              left: "22px",
              width: "42px",
              height: "42px",
              border: "1px solid rgba(255, 255, 255, 0.3)",
              borderRadius: "11px",
              background: "rgba(15, 23, 42, 0.72)",
              color: "#ffffff",
              cursor: "pointer",
              fontSize: "1.1rem",
              fontWeight: 900,
            }}
          >
            ✕
          </button>

          <img
            src={expandedImage}
            alt={`تصویر بزرگ ${reviewRequest?.personnel_name_display || "پرسنل"}`}
            loading="eager"
            decoding="async"
            style={{
              display: "block",
              maxWidth: "min(92vw, 1100px)",
              maxHeight: "88vh",
              objectFit: "contain",
              borderRadius: "14px",
              boxShadow: "0 28px 90px rgba(0, 0, 0, 0.55)",
            }}
          />
        </div>
      )}

      <DeleteModal
        show={deleteConfirm.show}
        name={deleteConfirm.name}
        entity="درخواست"
        onConfirm={handleDeleteRequest}
        onCancel={() =>
          setDeleteConfirm({ show: false, id: null, name: "" })
        }
      />
    </div>
  );

  if (!embedded) {
    const Layout = require("../../components/layout/Layout").default;
    return (
      <Layout
        title="📝 مدیریت درخواست‌های پرسنلی"
        subtitle="ثبت و پیگیری درخواست‌های مرخصی، مأموریت و اضافه‌کاری"
        showHeader
        showFooter
      >
        {content}
      </Layout>
    );
  }

  return content;
}