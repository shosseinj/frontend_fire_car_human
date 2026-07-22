/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import {
  useEffect,
  useState,
  Suspense,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Layout from "../../components/layout/Layout";
import AGGridTable from "../../components/ui/ag-grid-table";
import type { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import LogDetailModal from "../../components/modals/LogDetailModal";
import PersonModal from "../../components/modals/PersonModal";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "@/app/providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { alertSuccess, toastError, toastInfo } from "../../utils/alerts";
import {
  compareDateTimeValues,
  formatBrowserLocalDateTime,
  parseDateTimeValue,
} from "../../utils/dateUtils";
import { logFaceUrl } from "../../utils/logMedia";
import pageStyles from "./PersonDetailsPage.module.css";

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
  camera_id?: number | null;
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
  created_at: string;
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

const getEmployeeTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    employee: "کارمند",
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
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const personNationalCode = decodeURIComponent(params.name as string);

  // Use ref to track if this is the first mount
  const isFirstMount = useRef(true);

  const logIdFromQuery = searchParams.get("logId");
  const [selectedLogId, setSelectedLogId] = useState<number | null>(
    logIdFromQuery ? parseInt(logIdFromQuery) : null,
  );
  const [logs, setLogs] = useState<DetectionLog[]>([]);
  const [personnelInfo, setPersonnelInfo] = useState<PersonnelInfo | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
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

  // Function to get personnel info directly from national code
  const fetchPersonnelInfo = async (
    nationalCode: string,
  ): Promise<PersonnelInfo | null> => {
    try {
      // Try to get personnel info from the personnel endpoint
      const response = await authFetch(
        `${URLs.fastapi.personnel}/search/${encodeURIComponent(nationalCode)}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (response.ok) {
        const data = await response.json();
        if (data && data.id) {
          return {
            id: data.id,
            fullname: data.full_name || data.fullname || nationalCode,
            national_code: nationalCode,
            department: data.department || null,
            staff: data.staff || data.person_type === "employee" || null,
            created_at: data.created_at || "",
            person_type: data.person_type,
          };
        }
      }

      // Fallback: try to get from all personnel list
      const allPersonnelResponse = await authFetch(
        `${URLs.fastapi.personnel}/`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (allPersonnelResponse.ok) {
        const allPersonnel = await allPersonnelResponse.json();
        const found = Array.isArray(allPersonnel)
          ? allPersonnel.find(
              (p) =>
                p.national_code === nationalCode ||
                p.national_code_1 === nationalCode ||
                p.national_code_2 === nationalCode,
            )
          : null;

        if (found && found.id) {
          return {
            id: found.id,
            fullname: found.full_name || found.fullname || nationalCode,
            national_code: nationalCode,
            department: found.department || null,
            staff: found.staff || found.person_type === "employee" || null,
            created_at: found.created_at || "",
            person_type: found.person_type,
          };
        }
      }

      return null;
    } catch (error) {
      console.error("Error fetching personnel info:", error);
      return null;
    }
  };

  // Main function to fetch person logs
  const fetchPersonLogs = async () => {
    try {
      setIsLoading(true);
      setError("");
      setSaveError("");

      if (!personNationalCode || personNationalCode === "undefined") {
        throw new Error("کد ملی معتبر نیست");
      }

      const isUnknownCode =
        personNationalCode === "Unknown" ||
        personNationalCode === "ناشناس" ||
        personNationalCode === "مهمان ناشناس" ||
        personNationalCode.toLowerCase().includes("unknown");

      if (isUnknownCode) {
        toastInfo("این بخش در حال آماده سازی است");
        setError("این بخش در حال آماده سازی است");
        setIsLoading(false);
        return;
      }

      // First, try to get personnel info to determine if this is a known person
      const personnel = await fetchPersonnelInfo(personNationalCode);

      if (personnel) {
        setPersonnelInfo(personnel);
        setNewName(personnel.fullname);

        // Fetch logs using personnel ID
        const logsResponse = await authFetch(
          buildUrl(`${URLs.fastapi.logs}/filter`, {
            personnel_id: personnel.id,
            include_thumbnails: true,
            limit: 200,
          }),
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
          },
        );

        if (logsResponse.ok) {
          const logsArray = await logsResponse.json();
          const sortedLogs = Array.isArray(logsArray)
            ? logsArray.sort((a, b) =>
                compareDateTimeValues(b.detection_time, a.detection_time),
              )
            : [];
          setLogs(sortedLogs);
          calculateStats(sortedLogs);
        } else {
          setLogs([]);
          calculateStats([]);
        }
      } else {
        // This is an unknown person
        setPersonnelInfo(null);
        setNewName("");

        // Try to fetch logs using the national code directly
        try {
          const logsResponse = await authFetch(
            buildUrl(`${URLs.fastapi.logs}/filter`, {
              national_code: personNationalCode,
              include_thumbnails: true,
              limit: 200,
            }),
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
              },
              cache: "no-store",
            },
          );

          if (logsResponse.ok) {
            const logsArray = await logsResponse.json();
            const sortedLogs = Array.isArray(logsArray)
              ? logsArray.sort((a, b) =>
                  compareDateTimeValues(b.detection_time, a.detection_time),
                )
              : [];
            setLogs(sortedLogs);
            calculateStats(sortedLogs);
          } else {
            setLogs([]);
            calculateStats([]);
            toastError("پرسنل با این کد ملی یافت نشد", "خطا");
            setError("پرسنل با این کد ملی یافت نشد");
          }
        } catch (err) {
          setLogs([]);
          calculateStats([]);
          toastError("پرسنل با این کد ملی یافت نشد", "خطا");
          setError("پرسنل با این کد ملی یافت نشد");
        }
      }
    } catch (error) {
      console.error("Error fetching person logs:", error);
      toastError(
        error instanceof Error
          ? error.message
          : "خطا در دریافت اطلاعات شخص. لطفا دوباره تلاش کنید.",
        "خطا",
      );
      setError(
        error instanceof Error
          ? error.message
          : "خطا در دریافت اطلاعات شخص. لطفا دوباره تلاش کنید.",
      );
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

  const calculateStats = (logsArray: DetectionLog[]) => {
    if (logsArray.length > 0) {
      const totalConfidence = logsArray.reduce(
        (sum, log) => sum + (log.confidence || 0),
        0,
      );
      const averageConfidence = totalConfidence / logsArray.length;
      const detectionTimes = logsArray
        .map((log) => parseDateTimeValue(log.detection_time))
        .filter((date): date is Date => Boolean(date));
      const timestamps = detectionTimes.map((date) => date.getTime());
      const firstDetection = timestamps.length
        ? new Date(Math.min(...timestamps))
        : null;
      const lastDetection = timestamps.length
        ? new Date(Math.max(...timestamps))
        : null;

      setStats({
        total: logsArray.length,
        averageConfidence,
        firstDetection: formatBrowserLocalDateTime(firstDetection, {
          placeholder: "—",
          options: { year: "numeric", month: "numeric", day: "numeric" },
        }),
        lastDetection: formatBrowserLocalDateTime(lastDetection, {
          placeholder: "—",
          options: { year: "numeric", month: "numeric", day: "numeric" },
        }),
      });
    } else {
      setStats({
        total: 0,
        averageConfidence: 0,
        firstDetection: "",
        lastDetection: "",
      });
    }
  };

  // Reset state when national code changes
  useEffect(() => {
    // Reset all state when navigating to a new person
    setPersonnelInfo(null);
    setLogs([]);
    setError("");
    setSaveError("");
    setNewName("");
    setNationalCode1("");
    setNationalCode2("");
    setPersonType("employee");

    // Fetch new person data
    fetchPersonLogs();
  }, [personNationalCode]);

  const handleCreatePersonFromLog = async (formData: FormData) => {
    try {
      const completedResult = formData.get("result");

      if (!completedResult) {
        throw new Error("نتیجه عملیات ثبت شخص دریافت نشد");
      }

      // PersonModal already performs the real create/add-images request.
      // This callback only reports success and refreshes the current page.
      const isImagesOnly = formData.get("isAddImagesOnly") === "true";
      const parsedResult = JSON.parse(completedResult.toString()) as {
        images?: unknown[];
      };

      toastInfo(
        isImagesOnly
          ? `${parsedResult.images?.length || 0} تصویر با موفقیت به پرسنل اضافه شد!`
          : "شخص با موفقیت از روی تصاویر لاگ ثبت شد!",
      );
      setIsPersonModalOpen(false);
      await fetchPersonLogs();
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
    try {
      const resultStr = formData.get("result");
      if (resultStr) {
        const result = JSON.parse(resultStr as string);
        toastInfo(
          `${result.images?.length || 0} تصویر با موفقیت به پرسنل اضافه شد!`,
        );
        setIsAddImagesModalOpen(false);
        await fetchPersonLogs();
      } else {
        toastInfo("تصاویر با موفقیت به پرسنل اضافه شد!");
        setIsAddImagesModalOpen(false);
        await fetchPersonLogs();
      }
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

  const getBestLogId = (): number | null => {
    if (logs.length === 0) return null;

    if (selectedLogId && logs.some((log) => log.id === selectedLogId)) {
      return selectedLogId;
    }

    let bestLog = logs[0];
    let highestConfidence = logs[0].confidence;

    for (const log of logs) {
      if (log.confidence > highestConfidence) {
        highestConfidence = log.confidence;
        bestLog = log;
      }
    }

    return bestLog.id;
  };

  const handleSavePerson = async () => {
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
        field: "display_person",
        headerName: "کد ملی",
        minWidth: 140,
        flex: 1,
        filter: true,
        sortable: true,
      },
      {
        field: "display_name",
        headerName: "نام و نام خانوادگی",
        minWidth: 180,
        flex: 1.2,
        filter: true,
        sortable: true,
      },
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
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "10px",
                    objectFit: "cover",
                    border: "1px solid var(--app-border)",
                  }}
                />
              ) : (
                <span style={{ fontSize: "11px" }}>بدون تصویر</span>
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
                fontSize: "11px",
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
    (personNationalCode === "Unknown" ||
    personNationalCode === "ناشناس" ||
    personNationalCode === "مهمان ناشناس" ||
    personNationalCode?.toLowerCase().includes("unknown")
      ? "مهمان ناشناس"
      : personNationalCode);

  const personnelTypeLabel = personnelInfo?.person_type
    ? getEmployeeTypeLabel(personnelInfo.person_type)
    : personnelInfo?.staff === true
      ? "کارمند"
      : personnelInfo?.staff === false
        ? "مهمان"
        : "ثبت نشده";

  const createdAtLabel = personnelInfo?.created_at
    ? formatBrowserLocalDateTime(personnelInfo.created_at, {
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
      <PersonModal
        isOpen={isPersonModalOpen}
        onClose={() => setIsPersonModalOpen(false)}
        onSubmit={handleCreatePersonFromLog}
        mode="create"
        isLogMode={true}
        selectedLogId={selectedLogId}
      />

      <PersonModal
        isOpen={isAddImagesModalOpen}
        onClose={() => setIsAddImagesModalOpen(false)}
        onSubmit={handleAddImagesToExistingPerson}
        mode="create"
        isLogMode={false}
        isAddImagesOnly={true}
        selectedLogId={selectedLogId}
        existingPersonId={personnelInfo?.id}
        existingPersonName={displayName}
      />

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

              {selectedLogId !== null && isUnknownPerson && (
                <button
                  type="button"
                  className={pageStyles.primaryButton}
                  onClick={() => setIsPersonModalOpen(true)}
                >
                  <span aria-hidden="true">＋</span>
                  ثبت شخص از روی لاگ
                </button>
              )}

              {!isUnknownPerson && personnelInfo?.id && (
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
                {personnelInfo?.national_code || personNationalCode || "—"}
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
            ) : logs.length === 0 ? (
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
                loading={isLoading}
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

      <LogDetailModal
        isOpen={Boolean(selectedLogForDetails)}
        log={selectedLogForDetails}
        initialFocus={detailInitialFocus}
        onClose={() => setSelectedLogForDetails(null)}
        title={
          detailInitialFocus === "body"
            ? "تصاویر و جزئیات لاگ"
            : "جزئیات کامل لاگ"
        }
      />
    </Layout>
  );
}
