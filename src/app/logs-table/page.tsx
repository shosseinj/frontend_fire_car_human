"use client";

import dynamic from "next/dynamic";
/* eslint-disable @next/next/no-img-element */

import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Eye,
  Images,
  Rows3,
  ScanFace,
  Search,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import CheckInFilterToolbar from "../attendance-reports/components/CheckInFilterToolbar";
import {
  DEFAULT_CHECK_IN_FILTERS,
  buildDetectionLogFilterQuery,
  type CheckInFilters,
} from "../attendance-reports/utils/checkInFilters";
import { URLs, buildUrl } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import {
  logBodyUrl,
  logFaceUrl,
  logSnapshotUrl,
  type LogMediaLike,
} from "../utils/logMedia";
import styles from "./LogsTablePage.module.css";

const LogDetailModal = dynamic(() => import("../components/modals/LogDetailModal"), {
  ssr: false,
});

type DetectionLog = LogMediaLike & {
  id: number;
  person?: string | null;
  full_name?: string | null;
  fname?: string | null;
  lname?: string | null;
  confidence?: number | null;
  detection_time?: string | null;
  detection_time_local?: string | null;
  detection_time_jalali?: string | null;
  snapshot_image_url?: string | null;
  snapshot_thumbnail?: string | null;
  camera_name?: string | null;
  room_name?: string | null;
  section_name?: string | null;
  building_name?: string | null;
  access_granted?: boolean | null;
  counts_for_attendance?: boolean | null;
  log_type?: string | null;
};

type RecognitionStatus = "known" | "review" | "unknown";

type LoadedRange = {
  start: number;
  end: number;
};

const PAGE_SIZE_OPTIONS = [25, 50, 100];
const INITIAL_PAGE_SIZE = 50;

const cleanText = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value).trim();

const normalizeDigits = (value: string): string =>
  value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/\D/g, "");

const isUnknownLog = (log: DetectionLog): boolean => {
  const person = cleanText(log.person).toLowerCase();
  return (
    !person ||
    person === "unknown" ||
    person === "ناشناس" ||
    person.includes("unknown")
  );
};

const getRecognitionStatus = (log: DetectionLog): RecognitionStatus => {
  if (isUnknownLog(log)) return "unknown";
  if (cleanText(log.full_name) || /^\d{10}$/.test(normalizeDigits(cleanText(log.person)))) {
    return "known";
  }
  return "review";
};

const getPersonName = (log: DetectionLog): string => {
  const fullName = cleanText(log.full_name);
  if (fullName) return fullName;
  const joinedName = [cleanText(log.fname), cleanText(log.lname)]
    .filter(Boolean)
    .join(" ");
  if (joinedName) return joinedName;
  return isUnknownLog(log) ? "شخص ناشناس" : "بدون نام ثبت‌شده";
};

const getNationalCode = (log: DetectionLog): string => {
  if (isUnknownLog(log)) return "—";
  return cleanText(log.person) || "—";
};

const fallbackLogDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const fallbackLogTimeFormatter = new Intl.DateTimeFormat("fa-IR", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const getLogDateParts = (log: DetectionLog): { date: string; time: string } => {
  const jalaliPattern =
    /^(1[2-5]\d{2})[/-](\d{1,2})[/-](\d{1,2})(?:[ T]+(\d{1,2}:\d{2}(?::\d{2})?))?/;

  for (const candidate of [
    log.detection_time_jalali,
    log.detection_time_local,
    log.detection_time,
  ]) {
    const rawCandidate = cleanText(candidate)
      .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
    const jalaliMatch = rawCandidate.match(jalaliPattern);
    if (!jalaliMatch) continue;

    const [, year, month, day, time] = jalaliMatch;
    return {
      date: `${year}/${month.padStart(2, "0")}/${day.padStart(2, "0")}`,
      time: time || "—",
    };
  }

  const raw = cleanText(log.detection_time_local) || cleanText(log.detection_time);
  if (!raw) return { date: "—", time: "—" };
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return { date: "—", time: "—" };

  return {
    date: fallbackLogDateFormatter.format(parsed),
    time: fallbackLogTimeFormatter.format(parsed),
  };
};

const getLocationLabel = (log: DetectionLog): string =>
  [log.building_name, log.section_name, log.room_name]
    .map(cleanText)
    .filter(Boolean)
    .join(" / ") || "—";

const getLogTypeLabel = (value: unknown): string => {
  const normalized = cleanText(value).toLowerCase();
  const labels: Record<string, string> = {
    camera: "دوربین",
    detection: "تشخیص دوربین",
    manual: "ثبت دستی",
    excel_import: "ورود اکسل",
    import: "ورود فایل",
    unknown: "ناشناس",
  };
  return labels[normalized] || cleanText(value) || "—";
};

const formatConfidence = (value: unknown): string => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "—";
  const percent = numeric >= 0 && numeric <= 1 ? numeric * 100 : numeric;
  return `${percent.toLocaleString("fa-IR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}٪`;
};

const extractApiError = async (response: Response): Promise<string> => {
  const fallback = `دریافت رویدادها با خطای ${response.status} روبه‌رو شد.`;
  try {
    const payload = (await response.json()) as {
      detail?: string | Array<{ msg?: string; message?: string }>;
      message?: string;
    };
    if (typeof payload.detail === "string") return payload.detail;
    if (Array.isArray(payload.detail)) {
      const messages = payload.detail
        .map((item) => item.msg || item.message)
        .filter(Boolean);
      if (messages.length) return messages.join("، ");
    }
    return payload.message || fallback;
  } catch {
    return fallback;
  }
};

function LogImageCell({
  src,
  label,
  icon,
  onOpen,
  wide = false,
}: {
  src: string | null;
  label: string;
  icon: "face" | "scene";
  onOpen: () => void;
  wide?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onOpen();
  };

  return (
    <button
      type="button"
      className={`${styles.imageButton} ${wide ? styles.imageButtonWide : ""}`}
      onClick={handleClick}
      aria-label={`نمایش جزئیات ${label}`}
      title="نمایش جزئیات رویداد"
    >
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt={label}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className={styles.imageFallback} aria-hidden="true">
          {icon === "face" ? <ScanFace size={26} /> : <Images size={26} />}
          <small>بدون تصویر</small>
        </span>
      )}
    </button>
  );
}

export default function LogsTablePage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [rows, setRows] = useState<DetectionLog[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(INITIAL_PAGE_SIZE);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [knownTotal, setKnownTotal] = useState<number | null>(null);
  const [loadedRange, setLoadedRange] = useState<LoadedRange>({ start: 0, end: 0 });
  const [appliedFilters, setAppliedFilters] = useState<CheckInFilters>(
    DEFAULT_CHECK_IN_FILTERS,
  );
  const [nationalCodeSearch, setNationalCodeSearch] = useState("");
  const [debouncedNationalCode, setDebouncedNationalCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<DetectionLog | null>(null);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedNationalCode(normalizeDigits(nationalCodeSearch));
      setKnownTotal(null);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timeoutId);
  }, [nationalCodeSearch]);

  const fetchLogs = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestId = ++requestIdRef.current;
    const skip = (page - 1) * pageSize;

    setLoading(true);
    setError(null);

    try {
      const query = buildDetectionLogFilterQuery(appliedFilters, {
        skip,
        limit: pageSize,
      });

      if (debouncedNationalCode) {
        delete query.personnel_id;
        query.national_code = debouncedNationalCode;
      }

      const response = await authFetch(
        buildUrl(`${URLs.fastapi.logs}/filter`, query),
        {
          cache: "no-store",
          signal: controller.signal,
        },
      );

      if (!response.ok) throw new Error(await extractApiError(response));

      const payload: unknown = await response.json();
      if (requestId !== requestIdRef.current) return;

      const pageRows = Array.isArray(payload)
        ? (payload as DetectionLog[])
        : [];
      const rawTotalHeader = response.headers.get("X-Total-Count");
      const totalHeader = rawTotalHeader === null ? Number.NaN : Number(rawTotalHeader);
      const total = Number.isFinite(totalHeader)
        ? Math.max(0, totalHeader)
        : pageRows.length < pageSize
          ? skip + pageRows.length
          : null;

      if (total !== null) {
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        if (page > totalPages) {
          setPage(totalPages);
          return;
        }
      }

      setRows(pageRows);
      setKnownTotal(total);
      setHasNextPage(
        total === null
          ? pageRows.length === pageSize
          : skip + pageRows.length < total,
      );
      setLoadedRange({
        start: pageRows.length ? skip + 1 : 0,
        end: skip + pageRows.length,
      });
    } catch (fetchError) {
      if (controller.signal.aborted) return;
      const message =
        fetchError instanceof Error
          ? fetchError.message
          : "خطا در دریافت رویدادها";
      setError(message);
      setRows([]);
      setHasNextPage(false);
      setLoadedRange({ start: 0, end: 0 });
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [appliedFilters, debouncedNationalCode, page, pageSize]);

  useEffect(() => {
    void fetchLogs();
    return () => abortRef.current?.abort();
  }, [fetchLogs]);

  const handleApplyFilters = useCallback((filters: CheckInFilters) => {
    setAppliedFilters(filters);
    setKnownTotal(null);
    setPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setAppliedFilters(DEFAULT_CHECK_IN_FILTERS);
    setNationalCodeSearch("");
    setDebouncedNationalCode("");
    setKnownTotal(null);
    setPage(1);
  }, []);

  const handlePageSizeChange = (value: string) => {
    const nextPageSize = Number(value);
    if (!PAGE_SIZE_OPTIONS.includes(nextPageSize)) return;
    setPageSize(nextPageSize);
    setKnownTotal(null);
    setPage(1);
  };

  const columns = useMemo<AGGridColumn<DetectionLog>[]>(
    () => [
      {
        field: "face_image_url",
        headerName: "تصویر چهره",
        width: 136,
        minWidth: 126,
        maxWidth: 150,
        pinned: "right",
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => {
          if (!data) return null;
          return (
            <LogImageCell
              src={logFaceUrl(data)}
              label={`چهره ${getPersonName(data)}`}
              icon="face"
              onOpen={() => setSelectedLog(data)}
            />
          );
        },
      },
      {
        field: "snapshot_image_url",
        headerName: "تصویر دوربین",
        width: 176,
        minWidth: 160,
        maxWidth: 210,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => {
          if (!data) return null;
          return (
            <LogImageCell
              src={logSnapshotUrl(data) || logBodyUrl(data)}
              label={`نمای دوربین ${cleanText(data.camera_name) || "رویداد"}`}
              icon="scene"
              wide
              onOpen={() => setSelectedLog(data)}
            />
          );
        },
      },
      {
        field: "full_name",
        headerName: "نام و نام خانوادگی",
        minWidth: 205,
        flex: 1,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => {
          if (!data) return "—";
          return (
            <div className={styles.personCell}>
              <strong>{getPersonName(data)}</strong>
              <span>{getNationalCode(data)}</span>
            </div>
          );
        },
      },
      {
        field: "detection_time_jalali",
        headerName: "تاریخ",
        width: 128,
        minWidth: 118,
        sortable: false,
        filter: false,
        valueGetter: ({ data }) => (data ? getLogDateParts(data).date : "—"),
        cellStyle: { direction: "ltr", textAlign: "center", fontWeight: 700 },
      },
      {
        field: "detection_time",
        headerName: "ساعت",
        width: 104,
        minWidth: 96,
        sortable: false,
        filter: false,
        valueGetter: ({ data }) => (data ? getLogDateParts(data).time : "—"),
        cellStyle: { direction: "ltr", textAlign: "center", fontWeight: 700 },
      },
      {
        field: "camera_name",
        headerName: "دوربین",
        minWidth: 160,
        flex: 0.8,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => (
          <div className={styles.cameraCell}>
            <Camera size={17} aria-hidden="true" />
            <span>{cleanText(data?.camera_name) || "دوربین نامشخص"}</span>
          </div>
        ),
      },
      {
        field: "room_name",
        headerName: "موقعیت",
        minWidth: 210,
        flex: 1,
        sortable: false,
        filter: false,
        valueGetter: ({ data }) => (data ? getLocationLabel(data) : "—"),
        wrapText: true,
      },
      {
        field: "person",
        headerName: "وضعیت تشخیص",
        width: 140,
        minWidth: 132,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => {
          if (!data) return null;
          const status = getRecognitionStatus(data);
          const labels: Record<RecognitionStatus, string> = {
            known: "شناخته‌شده",
            review: "نیازمند بررسی",
            unknown: "ناشناس",
          };
          return (
            <span className={`${styles.badge} ${styles[`badge_${status}`]}`}>
              {labels[status]}
            </span>
          );
        },
      },
      {
        field: "confidence",
        headerName: "اطمینان",
        width: 128,
        minWidth: 118,
        sortable: false,
        filter: false,
        cellRenderer: ({ value }) => {
          const numeric = Number(value);
          const normalized = Number.isFinite(numeric)
            ? Math.max(0, Math.min(100, numeric <= 1 ? numeric * 100 : numeric))
            : 0;
          return (
            <div className={styles.confidenceCell}>
              <strong>{formatConfidence(value)}</strong>
              <span aria-hidden="true">
                <i style={{ width: `${normalized}%` }} />
              </span>
            </div>
          );
        },
      },
      {
        field: "access_granted",
        headerName: "دسترسی",
        width: 118,
        minWidth: 108,
        sortable: false,
        filter: false,
        cellRenderer: ({ value }) => {
          const label =
            value === true ? "مجاز" : value === false ? "غیرمجاز" : "نامشخص";
          const tone =
            value === true ? "success" : value === false ? "danger" : "neutral";
          return (
            <span className={`${styles.badge} ${styles[`badge_${tone}`]}`}>
              {label}
            </span>
          );
        },
      },
      {
        field: "log_type",
        headerName: "نوع رویداد",
        width: 126,
        minWidth: 116,
        sortable: false,
        filter: false,
        valueFormatter: ({ value }) => getLogTypeLabel(value),
      },
      {
        field: "id",
        headerName: "جزئیات",
        width: 88,
        minWidth: 82,
        maxWidth: 96,
        pinned: "left",
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => {
          if (!data) return null;
          return (
            <button
              type="button"
              className={styles.detailsButton}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setSelectedLog(data);
              }}
              aria-label={`مشاهده جزئیات رویداد ${data.id}`}
              title="مشاهده جزئیات"
            >
              <Eye size={18} />
            </button>
          );
        },
      },
    ],
    [],
  );

  const rangeText = useMemo(() => {
    if (!loadedRange.end) return "بدون رویداد";
    if (knownTotal !== null) {
      return `نمایش ${loadedRange.start.toLocaleString("fa-IR")} تا ${loadedRange.end.toLocaleString("fa-IR")} از ${knownTotal.toLocaleString("fa-IR")}`;
    }
    return `نمایش ${loadedRange.start.toLocaleString("fa-IR")} تا ${loadedRange.end.toLocaleString("fa-IR")} · ادامه دارد`;
  }, [knownTotal, loadedRange]);

  return (
    <Layout
      title="لاگ‌های تشخیص چهره"
      subtitle="مرور کامل و صفحه‌بندی‌شده لاگ‌های تشخیص با تصاویر چهره و دوربین"
    >
      <main className={styles.page} dir="rtl">
        <section className={styles.hero} aria-labelledby="logs-table-title">
          <div className={styles.heroCopy}>
            <span className={styles.heroIcon} aria-hidden="true">
              <Rows3 size={26} />
            </span>
            <div>
              <h1 id="logs-table-title">لاگ‌های تشخیص چهره</h1>
              <p>
                تاریخچه کامل لاگ‌ها از API اصلی، با ردیف‌های تصویری و بارگذاری
                صفحه‌به‌صفحه
              </p>
            </div>
          </div>
          <div className={styles.heroStats} aria-label="خلاصه جدول">
            <span>
              <b>{page.toLocaleString("fa-IR")}</b>
              صفحه جاری
            </span>
            <span>
              <b>{rows.length.toLocaleString("fa-IR")}</b>
              رویداد بارگذاری‌شده
            </span>
            <span>
              <b>{pageSize.toLocaleString("fa-IR")}</b>
              ظرفیت هر صفحه
            </span>
          </div>
        </section>

        <section className={styles.controlCard} aria-label="جستجو و فیلترها">
          <div className={styles.searchField}>
            <Search size={18} aria-hidden="true" />
            <input
              value={nationalCodeSearch}
              onChange={(event) => setNationalCodeSearch(event.target.value)}
              inputMode="numeric"
              autoComplete="off"
              placeholder="جستجوی دقیق با کد ملی"
              aria-label="جستجوی لاگ‌ها با کد ملی"
            />
            {nationalCodeSearch && (
              <button
                type="button"
                onClick={() => setNationalCodeSearch("")}
                aria-label="پاک کردن جستجو"
                title="پاک کردن"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className={styles.filterToolbar}>
            <CheckInFilterToolbar
              appliedFilters={appliedFilters}
              onApply={handleApplyFilters}
              onReset={handleResetFilters}
              onRefresh={fetchLogs}
              loading={loading}
            />
          </div>
        </section>

        {error && (
          <div className={styles.errorBanner} role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => void fetchLogs()}>
              تلاش مجدد
            </button>
          </div>
        )}

        <section className={styles.gridCard} aria-busy={loading}>
          <div className={styles.gridHeading}>
            <div>
              <h2>گزارش ترددها</h2>
              <p>{rangeText}</p>
            </div>
          </div>

          <div className={styles.tableShell}>
            <AGGridTable<DetectionLog>
              data={rows}
              columns={columns}
              title="رویدادهای تشخیص"
              description={rangeText}
              lang="fa"
              withSearch={false}
              withPagination={false}
              withRefresh={false}
              withColumnFit
              withSidebar
              withGrouping={false}
              withSelection={false}
              withStats={false}
              withExcelExport={false}
              withCsvExport={false}
              rowHeight={118}
              headerHeight={44}
              minGridHeight="clamp(540px, 66vh, 820px)"
              getRowId={(row) => row.id}
              onRowClick={(row) => setSelectedLog(row)}
              storageKey="logs-table-image-grid"
              autoPersistColumnState
              autoRestoreColumnState
              themeMode={isDark ? "dark" : "light"}
              visualDensity="comfortable"
              designVariant="elevated"
              showGridWhenEmpty
              emptyState={
                <div className={styles.emptyState}>
                  <ScanFace size={34} />
                  <strong>رویدادی پیدا نشد</strong>
                  <span>جستجو یا فیلترهای فعال را تغییر دهید.</span>
                </div>
              }
            />

            {loading && (
              <div className={styles.loadingOverlay} role="status">
                <span />
                <p>در حال دریافت رویدادها...</p>
              </div>
            )}
          </div>

          <footer className={styles.pagination} aria-label="صفحه‌بندی رویدادها">
            <div className={styles.paginationSummary}>
              <span>صفحه</span>
              <strong>{page.toLocaleString("fa-IR")}</strong>
              {knownTotal !== null && (
                <small>
                  مجموع {knownTotal.toLocaleString("fa-IR")} رویداد
                </small>
              )}
            </div>

            <div className={styles.pageSizeControl}>
              <label htmlFor="logs-page-size">تعداد در صفحه</label>
              <select
                id="logs-page-size"
                value={pageSize}
                onChange={(event) => handlePageSizeChange(event.target.value)}
                disabled={loading}
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size.toLocaleString("fa-IR")}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.paginationActions}>
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || page === 1}
              >
                <ChevronRight size={18} />
                صفحه قبل
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={loading || !hasNextPage}
              >
                صفحه بعد
                <ChevronLeft size={18} />
              </button>
            </div>
          </footer>
        </section>
      </main>

      {selectedLog && (
        <LogDetailModal
          isOpen
          log={selectedLog}
          initialFocus="face"
          onClose={() => setSelectedLog(null)}
          title="جزئیات کامل رویداد"
        />
      )}
    </Layout>
  );
}
