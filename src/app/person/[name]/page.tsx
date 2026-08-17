/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import dynamic from "next/dynamic";
import {
  useEffect,
  useState,
  Suspense,
  useMemo,
  useCallback,
} from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Layout from "../../components/layout/Layout";
import AGGridTable from "../../components/ui/ag-grid-table";
import type { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../../components/ui/ag-grid-table/serverSideData";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch, useAuth } from "@/app/providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { alertSuccess, toastError, toastInfo } from "../../utils/alerts";
import { formatBrowserLocalDateTime, getDateTimeSortValue } from "../../utils/dateUtils";
import { logFaceUrl } from "../../utils/logMedia";
import { canCreatePersonnel, canManageApplication, canReadApplication } from "../../utils/permissions";
import pageStyles from "./PersonDetailsPage.module.css";

const PersonModal = dynamic(() => import("../../components/modals/PersonModal"), {
  ssr: false,
});

const LogDetailModal = dynamic(() => import("../../components/modals/LogDetailModal"), {
  ssr: false,
});

type DetectionLog = {
  id: number;
  person: string;
  full_name: string;
  fname?: string;
  lname?: string;
  confidence: number;
  detection_time: string;
  face_image_path?: string;
  face_thumbnail?: string;
  body_image_path?: string;
  body_image_url?: string;
  body_thumbnail?: string;
  full_frame_path?: string;
  full_frame_url?: string;
  image_path?: string;
  image_url?: string;
  video_path?: string;
  camera_id?: string | null;
  created_at?: string;
  face_image_url?: string;
  video_url?: string;
  unknown_faces_path?: string;
  ref_img_id?: number;
  room_id?: number;
  access_granted?: boolean;
  jalali_detection_year?: number;
  jalali_detection_month?: string;
  jalali_detection_day?: string;
  building_name?: string | null;
  section_name?: string | null;
  camera_name?: string | null;
};

type PersonnelInfo = {
  id: number;
  fullname: string;
  national_code: string;
  department: string | null;
  staff: boolean | null;
  created_at_jalali: string;
  person_type?: string;
};

type SavePersonRequest = {
  id: number;
  name_front: string;
  national_code_1?: string;
  national_code_2?: string;
  person_type?: "employee" | "guest";
};

type PersonReportRow = DetectionLog & {
  display_person: string;
  display_name: string;
};

type PersonnelApiRecord = {
  id?: unknown;
  fname?: unknown;
  lname?: unknown;
  full_name?: unknown;
  fullname?: unknown;
  national_code?: unknown;
  department_name?: unknown;
  created_at_jalali?: unknown;
  employee_type?: unknown;
};

const normalizePersianLookup = (value: unknown): string =>
  String(value ?? "")
    .normalize("NFKC")
    .replace(/\+/g, " ")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200d]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("fa-IR");

const normalizeNationalCode = (value: unknown): string =>
  normalizePersianLookup(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/\s+/g, "");

const personnelRecordsFromPayload = (payload: unknown): PersonnelApiRecord[] => {
  if (Array.isArray(payload)) return payload as PersonnelApiRecord[];
  if (!payload || typeof payload !== "object") return [];

  const record = payload as Record<string, unknown>;
  for (const key of ["items", "data", "results", "personnel"] as const) {
    if (Array.isArray(record[key])) return record[key] as PersonnelApiRecord[];
  }
  return [];
};

const personnelFullName = (record: PersonnelApiRecord): string => {
  const explicitName =
    typeof record.full_name === "string"
      ? record.full_name
      : typeof record.fullname === "string"
        ? record.fullname
        : "";
  if (explicitName.trim()) return explicitName.trim();

  return `${typeof record.fname === "string" ? record.fname : ""} ${
    typeof record.lname === "string" ? record.lname : ""
  }`.trim();
};

const toPersonnelInfo = (
  record: PersonnelApiRecord,
  fallbackIdentifier: string,
): PersonnelInfo | null => {
  const id = Number(record.id);
  if (!Number.isInteger(id) || id <= 0) return null;

  const employeeType =
    typeof record.employee_type === "string" ? record.employee_type : undefined;
  const nationalCode =
    typeof record.national_code === "string" && record.national_code.trim()
      ? record.national_code.trim()
      : fallbackIdentifier;

  return {
    id,
    fullname: personnelFullName(record) || fallbackIdentifier,
    national_code: nationalCode,
    department:
      typeof record.department_name === "string" && record.department_name.trim()
        ? record.department_name
        : null,
    staff: employeeType ? employeeType === "employee" : null,
    created_at_jalali: typeof record.created_at_jalali === "string" ? record.created_at_jalali : "",
    person_type: employeeType,
  };
};

const getEmployeeTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    employee: "کارکنان",
    contractor: "پیمانکار",
    customer: "مشتری",
    guest: "مهمان",
    unknown: "ناشناس",
  };

  return labels[type] || type;
};

export default function PersonDetailsPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "50px", textAlign: "center" }}>
          در حال بارگذاری...
        </div>
      }
    >
      <PersonDetailsContent />
    </Suspense>
  );
}

function PersonDetailsContent() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const canReadLogs = canReadApplication(user);
  const canCreateFromLog = canCreatePersonnel(user) && canReadLogs;
  const canManageImages = canManageApplication(user);
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const personIdentifier = normalizePersianLookup(
    decodeURIComponent(params.name as string),
  );

  const logIdFromQuery = searchParams.get("logId");
  const personnelIdParam = Number(searchParams.get("personnel_id"));
  const personnelIdFromQuery =
    Number.isInteger(personnelIdParam) && personnelIdParam > 0
      ? personnelIdParam
      : null;
  const [selectedLogId, setSelectedLogId] = useState<number | null>(
    logIdFromQuery ? parseInt(logIdFromQuery) : null,
  );
  const [logs, setLogs] = useState<DetectionLog[]>([]);
  const [resolvedPersonnelId, setResolvedPersonnelId] = useState<number | null>(null);
  const [totalLogs, setTotalLogs] = useState(0);
  const [bestLogId, setBestLogId] = useState<number | null>(null);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [personnelInfo, setPersonnelInfo] = useState<PersonnelInfo | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isGridLoading, setIsGridLoading] = useState(false);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [newName, setNewName] = useState("");
  const [nationalCode1, setNationalCode1] = useState("");
  const [nationalCode2, setNationalCode2] = useState("");
  const [personType, setPersonType] = useState<"employee" | "guest">(
    "employee",
  );
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
  const [isAddImagesModalOpen, setIsAddImagesModalOpen] = useState(false);
  const [selectedLogForDetails, setSelectedLogForDetails] =
    useState<PersonReportRow | null>(null);
  const [detailInitialFocus, setDetailInitialFocus] = useState<"face" | "body">(
    "face",
  );
  const [stats, setStats] = useState({
    total: 0,
    averageConfidence: 0,
    firstDetection: "",
    lastDetection: "",
  });

  // Resolve either a national-code route or a legacy full-name route to one personnel record.
  const fetchPersonnelInfo = async (
    identifier: string,
  ): Promise<PersonnelInfo | null> => {
    const normalizedIdentifier = normalizePersianLookup(identifier);
    const normalizedIdentifierCode = normalizeNationalCode(identifier);
    if (!normalizedIdentifier) return null;

    try {
      // The direct endpoint is authoritative when the route already contains a national code.
      if (/^\d{8,12}$/.test(normalizedIdentifierCode)) {
        const directResponse = await authFetch(
          `${URLs.fastapi.personnel}/search/${encodeURIComponent(normalizedIdentifierCode)}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
          },
        );

        if (directResponse.ok) {
          const directPayload =
            (await directResponse.json()) as PersonnelApiRecord | null;
          if (directPayload) {
            const directPerson = toPersonnelInfo(directPayload, identifier);
            if (directPerson) return directPerson;
          }
        }
      }

      // Older cards/routes use the person's display name. Search personnel and resolve
      // the actual national code/personnel ID instead of sending that name as national_code.
      const listResponse = await authFetch(
        buildUrl(`${URLs.fastapi.personnel}/`, {
          skip: 0,
          limit: 1000,
          search: identifier,
        }),
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
        },
      );

      if (!listResponse.ok) return null;

      const records = personnelRecordsFromPayload(await listResponse.json());
      const exactMatch = records.find((record) => {
        const recordCode = normalizeNationalCode(record.national_code);
        const recordName = normalizePersianLookup(personnelFullName(record));
        return (
          (Boolean(recordCode) && recordCode === normalizedIdentifierCode) ||
          (Boolean(recordName) && recordName === normalizedIdentifier)
        );
      });

      // The backend search is already restricted to fname/lname/national_code. A single
      // result is a safe compatibility fallback for spacing or Persian/Arabic glyph variants.
      const matchedRecord = exactMatch ?? (records.length === 1 ? records[0] : null);
      return matchedRecord ? toPersonnelInfo(matchedRecord, identifier) : null;
    } catch (error) {
      console.error("Error fetching personnel info:", error);
      return null;
    }
  };

  // Main function to fetch this person's logs by personnel_id.
  const fetchPersonLogs = async () => {
    try {
      setIsLoading(true);
      setError("");
      setSaveError("");

      if (!personIdentifier || personIdentifier === "undefined") {
        throw new Error("شناسه شخص معتبر نیست");
      }

      const isUnknownCode =
        personIdentifier === "Unknown" ||
        personIdentifier === "ناشناس" ||
        personIdentifier === "مهمان ناشناس" ||
        personIdentifier.toLowerCase().includes("unknown");

      if (isUnknownCode) {
        toastInfo("این بخش در حال آماده سازی است");
        setError("این بخش در حال آماده سازی است");
        return;
      }

      let resolvedPersonnelId = personnelIdFromQuery;

      // Compatibility fallback for old links that only contain logId.
      if (!resolvedPersonnelId && selectedLogId && canReadLogs) {
        const logResponse = await authFetch(
          `${URLs.fastapi.logs}/${selectedLogId}`,
          { cache: "no-store" },
        );
        if (logResponse.ok) {
          const selectedLog = (await logResponse.json()) as {
            personnel_id?: unknown;
          };
          const logPersonnelId = Number(selectedLog.personnel_id);
          if (Number.isInteger(logPersonnelId) && logPersonnelId > 0) {
            resolvedPersonnelId = logPersonnelId;
          }
        }
      }

      // Some live-card payloads may not contain personnel_id yet. Resolve the
      // route's name/national-code through the personnel endpoint as a final
      // compatibility fallback instead of leaving the detail page empty.
      if (!resolvedPersonnelId) {
        const resolvedPersonnel = await fetchPersonnelInfo(personIdentifier);
        if (resolvedPersonnel) {
          resolvedPersonnelId = resolvedPersonnel.id;
          setPersonnelInfo(resolvedPersonnel);
          setNewName(resolvedPersonnel.fullname);
        }
      }

      if (!resolvedPersonnelId) {
        throw new Error("شناسه پرسنل برای نمایش لاگ‌ها پیدا نشد");
      }

      // Personnel details are loaded by the same numeric ID, but log loading never
      // depends on name or national_code matching.
      const personnelResponse = await authFetch(
        `${URLs.fastapi.personnel}/${resolvedPersonnelId}`,
        { cache: "no-store" },
      );
      if (personnelResponse.ok) {
        const personnelPayload =
          (await personnelResponse.json()) as PersonnelApiRecord;
        const personnel = toPersonnelInfo(personnelPayload, personIdentifier);
        if (personnel) {
          setPersonnelInfo(personnel);
          setNewName(personnel.fullname);
        }
      }

      if (!canReadLogs) {
        setResolvedPersonnelId(resolvedPersonnelId);
        setTotalLogs(0);
        setLogs([]);
        setBestLogId(null);
        setStats({ total: 0, averageConfidence: 0, firstDetection: "", lastDetection: "" });
        return;
      }

      // The current backend exposes /logs/filter but no /logs/filter-stats.
      // Calling the removed path is interpreted as /logs/{log_id} and returns
      // a 422 int_parsing error for the literal value "filter-stats". Load this
      // person's filtered rows from the supported endpoint and derive the page
      // summary from the same authoritative records.
      const summaryResponse = await authFetch(
        buildUrl(`${URLs.fastapi.logs}/filter`, {
          period: "last_month",
          personnel_id: resolvedPersonnelId,
          include_thumbnails: false,
          skip: 0,
          limit: 1000,
        }),
        { cache: "no-store" },
      );

      if (!summaryResponse.ok) {
        throw new Error(`خطا در دریافت لاگ‌های شخص (${summaryResponse.status})`);
      }

      const summaryPayload: unknown = await summaryResponse.json();
      const summaryLogs = Array.isArray(summaryPayload)
        ? (summaryPayload as DetectionLog[])
        : [];
      const orderedLogs = [...summaryLogs].sort((left, right) => {
        const leftTime = getDateTimeSortValue(left.detection_time || left.created_at || "");
        const rightTime = getDateTimeSortValue(right.detection_time || right.created_at || "");
        const safeLeft = leftTime ?? 0;
        const safeRight = rightTime ?? 0;
        return safeLeft - safeRight;
      });
      const confidenceValues = summaryLogs
        .map((log) => Number(log.confidence))
        .filter((value) => Number.isFinite(value));
      const bestLog = summaryLogs.reduce<DetectionLog | null>((best, log) => {
        if (!best) return log;
        return Number(log.confidence) > Number(best.confidence) ? log : best;
      }, null);
      const total = summaryLogs.length;
      setResolvedPersonnelId(resolvedPersonnelId);
      setTotalLogs(total);
      setLogs(summaryLogs);
      setBestLogId(bestLog?.id ?? null);
      setStats({
        total,
        averageConfidence:
          confidenceValues.length > 0
            ? confidenceValues.reduce((sum, value) => sum + value, 0) /
              confidenceValues.length
            : 0,
        firstDetection: orderedLogs[0]?.detection_time || orderedLogs[0]?.created_at || "",
        lastDetection:
          orderedLogs[orderedLogs.length - 1]?.detection_time ||
          orderedLogs[orderedLogs.length - 1]?.created_at ||
          "",
      });
      setServerSideRefreshKey((current) => current + 1);
    } catch (error) {
      console.error("Error fetching person logs:", error);
      const message =
        error instanceof Error
          ? error.message
          : "خطا در دریافت اطلاعات شخص. لطفا دوباره تلاش کنید.";
      toastError(message, "خطا");
      setError(message);
      setLogs([]);
      setStats({
        total: 0,
        averageConfidence: 0,
        firstDetection: "",
        lastDetection: "",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Reset state when national code changes
  useEffect(() => {
    // Reset all state when navigating to a new person
    setPersonnelInfo(null);
    setResolvedPersonnelId(null);
    setLogs([]);
    setTotalLogs(0);
    setBestLogId(null);
    setError("");
    setSaveError("");
    setNewName("");
    setNationalCode1("");
    setNationalCode2("");
    setPersonType("employee");

    // Fetch new person data
    fetchPersonLogs();
  }, [personIdentifier, personnelIdFromQuery]);

  const handleCreatePersonFromLog = async (formData: FormData) => {
    if (!canCreateFromLog) throw new Error("مجوز لازم برای ثبت شخص از روی لاگ را ندارید.");
    try {
      const completedResult = formData.get("result");

      if (!completedResult) {
        throw new Error("نتیجه عملیات ثبت شخص دریافت نشد");
      }

      // PersonModal already performs the real create/add-images request.
      // This callback only reports success and refreshes the current page.
      const parsedResult = JSON.parse(completedResult.toString()) as {
        images?: unknown[];
      };

      await fetchPersonLogs();
      return parsedResult;
    } catch (error) {
      console.error(error);
      toastError(
        error instanceof Error ? error.message : "خطا در ثبت شخص",
        "خطا",
      );
      setSaveError(error instanceof Error ? error.message : "خطا در ثبت شخص");
    }
  };

  const handleAddImagesToExistingPerson = async (formData: FormData) => {
    if (!canManageImages) throw new Error("مجوز لازم برای مدیریت تصاویر پرسنل را ندارید.");
    try {
      const resultStr = formData.get("result");
      const result = resultStr ? JSON.parse(resultStr.toString()) : undefined;
      await fetchPersonLogs();
      return result;
    } catch (error) {
      console.error("Error adding images:", error);
      toastError(
        error instanceof Error ? error.message : "خطا در افزودن تصاویر",
        "خطا",
      );
      setSaveError(
        error instanceof Error ? error.message : "خطا در افزودن تصاویر",
      );
    }
  };

  const getBestLogId = (): number | null => bestLogId;

  const handleSavePerson = async () => {
    if (!canCreateFromLog) {
      toastError("مجوز لازم برای ثبت شخص از روی لاگ را ندارید.", "دسترسی محدود");
      return;
    }
    if (!newName.trim()) {
      toastError("لطفاً نام جدید را وارد کنید", "خطای اعتبارسنجی");
      setSaveError("لطفاً نام جدید را وارد کنید");
      return;
    }

    if (nationalCode1 && !/^\d{10}$/.test(nationalCode1)) {
      toastError("کد ملی اول باید 10 رقم باشد", "خطای اعتبارسنجی");
      setSaveError("کد ملی اول باید 10 رقم باشد");
      return;
    }

    if (nationalCode2 && !/^\d{10}$/.test(nationalCode2)) {
      toastError("کد ملی دوم باید 10 رقم باشد", "خطای اعتبارسنجی");
      setSaveError("کد ملی دوم باید 10 رقم باشد");
      return;
    }

    const bestLogId = getBestLogId();

    if (!bestLogId) {
      toastError("لاگی برای ذخیره‌سازی یافت نشد", "خطای اعتبارسنجی");
      setSaveError("لاگی برای ذخیره‌سازی یافت نشد");
      return;
    }

    try {
      setIsSaving(true);
      setSaveError("");

      const saveRequest: SavePersonRequest = {
        id: bestLogId,
        name_front: newName.trim(),
        national_code_1: nationalCode1.trim() || undefined,
        national_code_2: nationalCode2.trim() || undefined,
        person_type: personType,
      };

      const response = await authFetch(`${URLs.fastapi.base}/ws-save/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(saveRequest),
      });

      if (!response.ok) {
        throw new Error(`Save failed with status: ${response.status}`);
      }

      await alertSuccess(`شخص "${newName}" با موفقیت ذخیره شد!`, "ذخیره موفق");
      fetchPersonLogs();
    } catch (error) {
      console.error("Error saving person:", error);
      toastError("خطا در ذخیره شخص. لطفا دوباره تلاش کنید.", "خطا");
      setSaveError("خطا در ذخیره شخص. لطفا دوباره تلاش کنید.");
    } finally {
      setIsSaving(false);
    }
  };

  const fetchPersonLogRows = useCallback<AGGridServerSideFetch<DetectionLog>>(
    async (request) => {
      if (!resolvedPersonnelId || !canReadLogs) return { rows: [], totalRows: 0, meta: { totalRowsExact: true } };

      const isDerivedRequest = request.purpose === "derived-cache";
      if (!isDerivedRequest) setIsGridLoading(true);
      try {
        const response = await authFetch(
          buildUrl(`${URLs.fastapi.logs}/filter`, {
            include_thumbnails: true,
            skip: request.skip,
            limit: request.limit,
            period: "last_month",
            personnel_id: resolvedPersonnelId,
            search: request.quickFilter || undefined,
          }),
          { cache: "no-store", signal: request.signal },
        );
        if (!response.ok) {
          throw new Error(`خطا در دریافت لاگ‌های شخص (${response.status})`);
        }
        const payload: unknown = await response.json();
        const rows = Array.isArray(payload) ? (payload as DetectionLog[]) : [];
        const rawTotalHeader = response.headers.get("X-Total-Count");
        const totalHeader = rawTotalHeader === null ? Number.NaN : Number(rawTotalHeader);
        const total = Number.isFinite(totalHeader)
          ? Math.max(0, totalHeader)
          : request.skip + rows.length;
        const totalKnown = Number.isFinite(totalHeader) || rows.length < request.limit;
        if (!isDerivedRequest) {
          setLogs(rows);
          // /logs/filter does not currently return X-Total-Count. Keep the
          // summary count loaded above instead of replacing it with the size of
          // the first server-side grid block.
          setTotalLogs((current) => Math.max(current, total));
        }
        return { rows, totalRows: total, meta: { totalRowsExact: totalKnown } };
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        if (!isDerivedRequest) {
          toastError(
            error instanceof Error ? error.message : "خطا در دریافت لاگ‌های شخص",
            "خطا",
          );
        }
        throw error;
      } finally {
        if (!isDerivedRequest && !request.signal?.aborted) setIsGridLoading(false);
      }
    },
    [canReadLogs, resolvedPersonnelId],
  );

  const formatConfidence = (confidence: number) => {
    return `${(confidence * 100).toFixed(1)}%`;
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence > 0.7) return "var(--success)";
    if (confidence > 0.4) return "var(--warning)";
    return "var(--danger)";
  };

  // Prepare rows and columns for the shared AG Grid table.
  const reportData = useMemo<PersonReportRow[]>(() => {
    return logs.map((log) => ({
      ...log,
      display_person:
        log.person === "Unknown" || log.person?.startsWith("Unknown")
          ? "مهمان/ناشناس"
          : log.person || "---",
      display_name:
        log.full_name ||
        `${log.fname || ""} ${log.lname || ""}`.trim() ||
        "---",
    }));
  }, [logs]);

  const reportColumns = useMemo<AGGridColumn<PersonReportRow>[]>(
    () => [
      {
        field: "building_name",
        headerName: "ساختمان",
        minWidth: 140,
        flex: 1,
        filter: true,
        sortable: true,
        valueFormatter: ({ value }) => value || "---",
      },
      {
        field: "section_name",
        headerName: "بخش",
        minWidth: 130,
        flex: 1,
        filter: true,
        sortable: true,
        valueFormatter: ({ value }) => value || "---",
      },
      {
        field: "camera_name",
        headerName: "دوربین",
        minWidth: 130,
        flex: 1,
        filter: true,
        sortable: true,
        valueFormatter: ({ value }) => value || "---",
      },
      {
        field: "confidence",
        headerName: "سطح اعتماد",
        width: 130,
        filter: true,
        sortable: true,
        fieldType: "number",
        valueFormatter: ({ value }) =>
          value == null ? "نامشخص" : `${(Number(value) * 100).toFixed(1)}%`,
        cellStyle: ({ value }) => {
          const confidence = Number(value);
          const color =
            confidence > 0.7
              ? "#22c55e"
              : confidence > 0.4
                ? "#f59e0b"
                : "#ef4444";
          return { color, fontWeight: 800 };
        },
      },
      {
        field: "detection_time",
        headerName: "تاریخ و زمان تشخیص",
        minWidth: 190,
        flex: 1.2,
        filter: "jalaliDate",
        fieldType: "date",
        isDateField: true,
        sortable: true,
        valueFormatter: ({ value }) =>
          formatBrowserLocalDateTime(value, {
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
        field: "face_image_url",
        headerName: "چهره",
        width: 92,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => {
          if (!data) return null;
          const thumbnail = logFaceUrl(data);

          return (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setDetailInitialFocus("body");
                setSelectedLogForDetails(data);
              }}
              disabled={!thumbnail}
              title={thumbnail ? "نمایش تصاویر لاگ" : "تصویری موجود نیست"}
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: 0,
                background: "transparent",
                cursor: thumbnail ? "pointer" : "default",
                opacity: thumbnail ? 1 : 0.55,
              }}
            >
              {thumbnail ? (
                <img
                  src={thumbnail}
                  alt="تصویر چهره"
                  loading="lazy"
                  decoding="async"
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "10px",
                    objectFit: "cover",
                    border: "1px solid var(--app-border)",
                  }}
                />
              ) : (
                <span style={{ fontSize: "var(--app-font-size-2xs)" }}>بدون تصویر</span>
              )}
            </button>
          );
        },
      },
      {
        field: "id",
        headerName: "جزئیات",
        width: 100,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) =>
          data ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setDetailInitialFocus("face");
                setSelectedLogForDetails(data);
              }}
              style={{
                minHeight: "30px",
                padding: "5px 10px",
                border: "1px solid rgba(var(--accent-rgb), 0.28)",
                borderRadius: "9px",
                background: "rgba(var(--accent-rgb), 0.12)",
                color: "var(--accent)",
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: 800,
              }}
            >
              جزئیات
            </button>
          ) : null,
      },
    ],
    [],
  );

  const isUnknownPerson = !personnelInfo || !personnelInfo.id;

  const displayName =
    personnelInfo?.fullname ||
    (personIdentifier === "Unknown" ||
    personIdentifier === "ناشناس" ||
    personIdentifier === "مهمان ناشناس" ||
    personIdentifier?.toLowerCase().includes("unknown")
      ? "مهمان ناشناس"
      : personIdentifier);

  const personnelTypeLabel = personnelInfo?.person_type
    ? getEmployeeTypeLabel(personnelInfo.person_type)
    : personnelInfo?.staff === true
      ? "کارکنان"
      : personnelInfo?.staff === false
        ? "مهمان"
        : "ثبت نشده";

  const createdAtLabel = personnelInfo?.created_at_jalali
    ? formatBrowserLocalDateTime(personnelInfo.created_at_jalali, {
        placeholder: "—",
        options: { year: "numeric", month: "long", day: "numeric" },
      })
    : "—";

  return (
    <Layout
      title="پروفایل و تاریخچه تردد"
      subtitle="اطلاعات شخص، شاخص‌های تشخیص و سوابق ثبت‌شده"
      showHeader={true}
      showFooter={true}
    >
      {isPersonModalOpen && (
        <PersonModal
          isOpen
          onClose={() => setIsPersonModalOpen(false)}
          onSubmit={handleCreatePersonFromLog}
          mode="create"
          isLogMode={true}
          selectedLogId={selectedLogId}
        />
      )}

      {isAddImagesModalOpen && (
        <PersonModal
          isOpen
          onClose={() => setIsAddImagesModalOpen(false)}
          onSubmit={handleAddImagesToExistingPerson}
          mode="create"
          isLogMode={false}
          isAddImagesOnly={true}
          selectedLogId={selectedLogId}
          existingPersonId={personnelInfo?.id}
          existingPersonName={displayName}
        />
      )}

      <main className={pageStyles.page} dir="rtl">
        <section className={pageStyles.hero} aria-labelledby="person-title">
          <div className={pageStyles.heroTop}>
            <div className={pageStyles.identity}>
              <div className={pageStyles.avatar} aria-hidden="true">
                {displayName.trim().charAt(0).toUpperCase() || "؟"}
              </div>

              <div className={pageStyles.identityCopy}>
                <span className={pageStyles.eyebrow}>
                  <span aria-hidden="true">👤</span>
                  پرونده تشخیص چهره
                </span>

                <div className={pageStyles.titleRow}>
                  <h1 id="person-title">{displayName}</h1>
                  <span
                    className={`${pageStyles.statusBadge} ${
                      isUnknownPerson
                        ? pageStyles.statusUnknown
                        : pageStyles.statusKnown
                    }`}
                  >
                    {isUnknownPerson ? "نیازمند شناسایی" : "پرسنل شناخته‌شده"}
                  </span>
                </div>

                <p className={pageStyles.subtitle}>
                  {isLoading
                    ? "در حال دریافت اطلاعات و سوابق شخص..."
                    : `${stats.total} تشخیص ثبت‌شده با میانگین اطمینان ${formatConfidence(
                        stats.averageConfidence,
                      )}`}
                </p>
              </div>
            </div>

            <div className={pageStyles.actions}>
              <button
                type="button"
                className={pageStyles.actionButton}
                onClick={() => router.back()}
              >
                <span aria-hidden="true">→</span>
                بازگشت
              </button>

              <button
                type="button"
                className={pageStyles.actionButton}
                onClick={fetchPersonLogs}
                disabled={isLoading}
              >
                <span aria-hidden="true">↻</span>
                تازه‌سازی
              </button>

              {canCreateFromLog && selectedLogId !== null && isUnknownPerson && (
                <button
                  type="button"
                  className={pageStyles.primaryButton}
                  onClick={() => setIsPersonModalOpen(true)}
                >
                  <span aria-hidden="true">＋</span>
                  ثبت شخص از روی لاگ
                </button>
              )}

              {canManageImages && !isUnknownPerson && personnelInfo?.id && (
                <button
                  type="button"
                  className={pageStyles.primaryButton}
                  onClick={() => setIsAddImagesModalOpen(true)}
                >
                  <span aria-hidden="true">📸</span>
                  افزودن تصاویر
                </button>
              )}
            </div>
          </div>

          <div className={pageStyles.metaGrid}>
            <div className={pageStyles.metaItem}>
              <span className={pageStyles.metaLabel}>کد ملی</span>
              <span className={pageStyles.metaValue}>
                {personnelInfo?.national_code || personIdentifier || "—"}
              </span>
            </div>
            <div className={pageStyles.metaItem}>
              <span className={pageStyles.metaLabel}>نوع شخص</span>
              <span className={pageStyles.metaValue}>{personnelTypeLabel}</span>
            </div>
            <div className={pageStyles.metaItem}>
              <span className={pageStyles.metaLabel}>محل خدمت</span>
              <span className={pageStyles.metaValue}>
                {personnelInfo?.department || "ثبت نشده"}
              </span>
            </div>
            <div className={pageStyles.metaItem}>
              <span className={pageStyles.metaLabel}>تاریخ ثبت پرونده</span>
              <span className={pageStyles.metaValue}>{createdAtLabel}</span>
            </div>
          </div>
        </section>

        <section className={pageStyles.statsGrid} aria-label="آمار تشخیص‌ها">
          <article className={pageStyles.statCard}>
            <div className={pageStyles.statIcon} aria-hidden="true">
              ◎
            </div>
            <div className={pageStyles.statCopy}>
              <strong
                className={pageStyles.statValue}
                style={{ color: "var(--accent)" }}
              >
                {stats.total}
              </strong>
              <span className={pageStyles.statLabel}>کل تشخیص‌ها</span>
              <span className={pageStyles.statHint}>رکورد ثبت‌شده</span>
            </div>
          </article>

          <article className={pageStyles.statCard}>
            <div className={pageStyles.statIcon} aria-hidden="true">
              ◉
            </div>
            <div className={pageStyles.statCopy}>
              <strong
                className={pageStyles.statValue}
                style={{ color: getConfidenceColor(stats.averageConfidence) }}
              >
                {formatConfidence(stats.averageConfidence)}
              </strong>
              <span className={pageStyles.statLabel}>میانگین اطمینان</span>
              <span className={pageStyles.statHint}>کیفیت تطبیق چهره</span>
            </div>
          </article>

          <article className={pageStyles.statCard}>
            <div className={pageStyles.statIcon} aria-hidden="true">
              ◷
            </div>
            <div className={pageStyles.statCopy}>
              <strong
                className={pageStyles.statValue}
                style={{ color: "var(--success)" }}
              >
                {stats.firstDetection || "—"}
              </strong>
              <span className={pageStyles.statLabel}>اولین تشخیص</span>
              <span className={pageStyles.statHint}>قدیمی‌ترین رکورد</span>
            </div>
          </article>

          <article className={pageStyles.statCard}>
            <div className={pageStyles.statIcon} aria-hidden="true">
              ◴
            </div>
            <div className={pageStyles.statCopy}>
              <strong
                className={pageStyles.statValue}
                style={{ color: "var(--warning)" }}
              >
                {stats.lastDetection || "—"}
              </strong>
              <span className={pageStyles.statLabel}>آخرین تشخیص</span>
              <span className={pageStyles.statHint}>جدیدترین رکورد</span>
            </div>
          </article>
        </section>

        <section
          className={pageStyles.tableSection}
          aria-labelledby="logs-title"
        >
          <header className={pageStyles.tableHeader}>
            <div className={pageStyles.tableHeading}>
              <div className={pageStyles.tableTitleRow}>
                <h2 id="logs-title">تاریخچه تشخیص‌ها</h2>
                <span className={pageStyles.tableCount}>
                  {logs.length} رکورد
                </span>
              </div>
              <p className={pageStyles.tableDescription}>
                جستجو، مرتب‌سازی، فیلتر و خروجی گرفتن از تمام ترددهای ثبت‌شده
              </p>
            </div>
          </header>

          <div className={pageStyles.gridArea}>
            {isLoading ? (
              <div className={pageStyles.stateCard}>
                <div className={pageStyles.stateContent}>
                  <div className={pageStyles.loader} aria-hidden="true" />
                  <h3 className={pageStyles.stateTitle}>در حال دریافت سوابق</h3>
                  <p className={pageStyles.stateText}>
                    اطلاعات شخص و جدول تشخیص‌ها در حال بارگذاری است.
                  </p>
                </div>
              </div>
            ) : error === "این بخش در حال آماده سازی است" ? (
              <div className={pageStyles.stateCard}>
                <div className={pageStyles.stateContent}>
                  <div className={pageStyles.stateIcon} aria-hidden="true">
                    🚧
                  </div>
                  <h3 className={pageStyles.stateTitle}>در حال آماده‌سازی</h3>
                  <p className={pageStyles.stateText}>
                    نمایش گزارش کامل برای اشخاص ناشناس هنوز فعال نشده است.
                  </p>
                </div>
              </div>
            ) : error && logs.length === 0 ? (
              <div className={pageStyles.stateCard}>
                <div className={pageStyles.stateContent}>
                  <div className={pageStyles.stateIcon} aria-hidden="true">
                    ⚠️
                  </div>
                  <h3 className={pageStyles.stateTitle}>
                    دریافت اطلاعات ناموفق بود
                  </h3>
                  <p className={pageStyles.stateText}>{error}</p>
                  <button
                    type="button"
                    className={pageStyles.retryButton}
                    onClick={fetchPersonLogs}
                  >
                    تلاش مجدد
                  </button>
                </div>
              </div>
            ) : totalLogs === 0 ? (
              <div className={pageStyles.stateCard}>
                <div className={pageStyles.stateContent}>
                  <div className={pageStyles.stateIcon} aria-hidden="true">
                    📭
                  </div>
                  <h3 className={pageStyles.stateTitle}>رکوردی یافت نشد</h3>
                  <p className={pageStyles.stateText}>
                    هنوز هیچ تشخیصی برای {displayName} ثبت نشده است.
                  </p>
                </div>
              </div>
            ) : (
              <AGGridTable<PersonReportRow>
                data={reportData}
                columns={reportColumns}
                rowModelType="serverSide"
                serverSideFetch={fetchPersonLogRows}
                serverSideOptions={{
                  pageSize: 20,
                  minPageSize: 1,
                  maxPageSize: 100,
                  abortPreviousRequests: true,
                }}
                serverSideRefreshKey={serverSideRefreshKey}
                estimatedRowCount={totalLogs}
                cacheBlockSize={20}
                maxBlocksInCache={2}
                loading={isGridLoading}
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
                rowHeight={56}
                headerHeight={40}
                className="h-full"
                onRefresh={fetchPersonLogs}
                storageKey="person-details-logs-table"
                autoPersistColumnState
                autoRestoreColumnState
                themeMode={theme === "dark" ? "dark" : "light"}
                visualDensity="compact"
                designVariant="minimal"
                minGridHeight="100%"
                getRowId={(row) => row.id}
              />
            )}
          </div>
        </section>
      </main>

      {selectedLogForDetails && (
        <LogDetailModal
          isOpen
          log={selectedLogForDetails}
          initialFocus={detailInitialFocus}
          onClose={() => setSelectedLogForDetails(null)}
          title={
            detailInitialFocus === "body"
              ? "تصاویر و جزئیات لاگ"
              : "جزئیات کامل لاگ"
          }
        />
      )}
    </Layout>
  );
}
