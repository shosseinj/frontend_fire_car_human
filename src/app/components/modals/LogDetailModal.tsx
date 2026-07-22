"use client";

/* eslint-disable @next/next/no-img-element */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  Camera,
  Check,
  CircleCheck,
  CircleX,
  Clock3,
  Copy,
  Database,
  DoorOpen,
  ExternalLink,
  FileImage,
  Fingerprint,
  ImageIcon,
  Layers3,
  LoaderCircle,
  MapPin,
  MonitorPlay,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  ShieldQuestion,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import {
  getLogId,
  type LogMediaLike,
  resolveMediaPath,
} from "../../utils/logMedia";
import { safeMediaUrl } from "../../utils/safeMediaUrl";
import styles from "./AppModal.module.css";
import { formatBrowserLocalDateTime, formatDateTimeLiteral } from "../../utils/dateUtils";

type LogDetailModalProps = {
  isOpen: boolean;
  log: LogMediaLike | null;
  onClose: () => void;
  title?: string;
  initialFocus?: "face" | "body";
};

type LogDetailRecord = LogMediaLike & Record<string, unknown>;
type DetailTab = "media" | "details" | "timeline";
type MediaKind = "images" | "videos";
type ImageKey = "face" | "body" | "snapshot" | "reference" | "unknown";
type VideoKey = "event" | "face";

type ImageMediaItem = {
  key: ImageKey;
  label: string;
  description: string;
  src: string | null;
  thumbnail: string | null;
  icon: ReactNode;
};

type VideoMediaItem = {
  key: VideoKey;
  label: string;
  description: string;
  src: string | null;
};

type DetailItem = {
  label: string;
  value: unknown;
  direction?: "rtl" | "ltr";
  emphasize?: boolean;
};

const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

const EMPTY_VALUES = new Set(["", "none", "null", "undefined", "nan"]);

const cleanText = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text || EMPTY_VALUES.has(text.toLowerCase())) return null;
  return text;
};

const valueOrDash = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "---";
  if (typeof value === "boolean") return value ? "بله" : "خیر";
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : value.toLocaleString("fa-IR", { maximumFractionDigits: 3 });
  }
  return cleanText(value) ?? "---";
};

const readNumber = (record: LogDetailRecord, key: string): number | null => {
  const raw = record[key];
  if (raw === null || raw === undefined || raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatConfidence = (value: unknown) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "---";
  const percent = numeric >= 0 && numeric <= 1 ? numeric * 100 : numeric;
  return `${percent.toLocaleString("fa-IR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}٪`;
};

const confidencePercent = (value: unknown) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  const percent = numeric >= 0 && numeric <= 1 ? numeric * 100 : numeric;
  return Math.min(100, Math.max(0, percent));
};

const formatDateValue = (value: unknown) =>
  formatDateTimeLiteral(value, "---");

const formatPreferredLocalDateTime = (localValue: unknown, canonicalValue: unknown) => {
  const local = cleanText(localValue);
  return local
    ? formatDateTimeLiteral(local, "---")
    : formatBrowserLocalDateTime(canonicalValue, { placeholder: "---" });
};

const logTypeLabel = (value: unknown) => {
  const raw = cleanText(value);
  if (!raw) return "نامشخص";
  const normalized = raw.toLowerCase();
  const labels: Record<string, string> = {
    known: "شناخته‌شده",
    recognized: "شناخته‌شده",
    unknown: "ناشناس",
    guest: "مهمان",
    uncertain: "نامطمئن",
    unsure: "نامطمئن",
    manual: "ثبت دستی",
    import: "ورودی فایل",
  };
  return labels[normalized] ?? raw;
};

const extractApiError = async (response: Response) => {
  const fallback = `خطا در دریافت جزئیات لاگ (${response.status})`;
  try {
    const payload = (await response.json()) as {
      detail?: string | Array<{ msg?: string; message?: string }>;
      message?: string;
    };
    if (typeof payload.detail === "string") return payload.detail;
    if (Array.isArray(payload.detail)) {
      const messages = payload.detail
        .map((item) => item?.msg || item?.message)
        .filter(Boolean);
      if (messages.length) return messages.join("، ");
    }
    return payload.message || fallback;
  } catch {
    return fallback;
  }
};

const resolveImage = (...values: unknown[]): string | null => {
  for (const value of values) {
    const text = cleanText(value);
    if (!text) continue;
    const resolved = resolveMediaPath(text);
    if (resolved) return resolved;
  }
  return null;
};

function DetailGroup({
  icon,
  title,
  subtitle,
  items,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  items: DetailItem[];
}) {
  return (
    <section className={styles.logDetailGroup}>
      <header className={styles.logDetailGroupHeader}>
        <span className={styles.logDetailGroupIcon} aria-hidden="true">
          {icon}
        </span>
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
      </header>
      <div className={styles.logDetailFields}>
        {items.map((item) => (
          <div key={item.label} className={styles.logDetailField}>
            <span>{item.label}</span>
            <strong
              dir={item.direction}
              className={item.emphasize ? styles.logDetailFieldEmphasis : undefined}
              title={valueOrDash(item.value)}
            >
              {valueOrDash(item.value)}
            </strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function LoadingWorkspace() {
  return (
    <div className={styles.logDetailLoading} role="status" aria-live="polite">
      <div className={styles.logDetailLoadingHeader}>
        <span className={styles.logDetailSkeletonCircle} />
        <div>
          <span className={styles.logDetailSkeletonLine} />
          <span className={cx(styles.logDetailSkeletonLine, styles.logDetailSkeletonLineShort)} />
        </div>
      </div>
      <div className={styles.logDetailSkeletonGrid}>
        <span className={styles.logDetailSkeletonPanel} />
        <span className={styles.logDetailSkeletonPanel} />
        <span className={styles.logDetailSkeletonPanel} />
        <span className={styles.logDetailSkeletonPanel} />
      </div>
      <p>در حال دریافت اطلاعات کامل و رسانه‌های لاگ از سرور…</p>
    </div>
  );
}

function AuthenticatedVideo({ source, label }: { source: string | null; label: string }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const safeSource = useMemo(
    () =>
      safeMediaUrl(source, {
        allowImageData: false,
        allowBlob: true,
        allowExternalHttp: true,
      }),
    [source],
  );

  useEffect(() => {
    const controller = new AbortController();
    let createdUrl: string | null = null;

    const startTimer = window.setTimeout(() => {
      setBlobUrl(null);
      setError(null);

      if (!safeSource) {
        setIsLoading(false);
        return;
      }

      if (safeSource.startsWith("blob:")) {
        setBlobUrl(safeSource);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      void (async () => {
        try {
          const response = await authFetch(safeSource, {
            cache: "no-store",
            signal: controller.signal,
            headers: { Accept: "video/*" },
          });
          if (!response.ok) throw new Error(await extractApiError(response));
          const blob = await response.blob();
          if (!blob.size) throw new Error("فایل ویدیو خالی است.");
          createdUrl = URL.createObjectURL(blob);
          if (!controller.signal.aborted) setBlobUrl(createdUrl);
        } catch (requestError) {
          if (controller.signal.aborted) return;
          setError(
            requestError instanceof Error
              ? requestError.message
              : "ویدیو از سرور دریافت نشد.",
          );
        } finally {
          if (!controller.signal.aborted) setIsLoading(false);
        }
      })();
    }, 0);

    return () => {
      window.clearTimeout(startTimer);
      controller.abort();
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [safeSource, reloadKey]);

  if (!safeSource) {
    return (
      <div className={styles.logDetailMediaEmpty}>
        <Video size={30} aria-hidden="true" />
        <strong>ویدیویی برای این لاگ ثبت نشده است</strong>
        <span>فیلد مربوط به {label} در پاسخ سرور خالی است.</span>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={styles.logDetailVideoLoading} role="status">
        <LoaderCircle className={styles.logDetailSpin} size={30} aria-hidden="true" />
        <strong>در حال دریافت امن ویدیو…</strong>
        <span>فایل با توکن احراز هویت بارگذاری می‌شود.</span>
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      <div className={styles.logDetailMediaError} role="alert">
        <AlertTriangle size={30} aria-hidden="true" />
        <strong>ویدیو قابل پخش نیست</strong>
        <span>{error || "مرورگر نتوانست فایل ویدیو را آماده کند."}</span>
        <button type="button" onClick={() => setReloadKey((value) => value + 1)}>
          <RefreshCw size={16} aria-hidden="true" />
          تلاش مجدد
        </button>
      </div>
    );
  }

  return (
    <video
      className={styles.logDetailVideo}
      src={blobUrl}
      controls
      playsInline
      preload="metadata"
    >
      مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
    </video>
  );
}

export default function LogDetailModal({
  isOpen,
  log,
  onClose,
  title = "جزئیات کامل لاگ",
  initialFocus = "face",
}: LogDetailModalProps) {
  const [mounted, setMounted] = useState(false);
  const [details, setDetails] = useState<LogDetailRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [activeTab, setActiveTab] = useState<DetailTab>("media");
  const [mediaKind, setMediaKind] = useState<MediaKind>("images");
  const [activeImageKey, setActiveImageKey] = useState<ImageKey>(initialFocus);
  const [activeVideoKey, setActiveVideoKey] = useState<VideoKey>("event");
  const [copied, setCopied] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const sourceLog = log as LogDetailRecord | null;
  const logId = sourceLog ? getLogId(sourceLog) : null;
  const resolvedLog = details && getLogId(details) === logId ? details : sourceLog;

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const resetTimer = window.setTimeout(() => {
      setActiveTab("media");
      setMediaKind("images");
      setActiveImageKey(initialFocus);
      setActiveVideoKey("event");
      setCopied(false);
    }, 0);
    return () => window.clearTimeout(resetTimer);
  }, [initialFocus, isOpen, logId]);

  useEffect(() => {
    if (!isOpen || !sourceLog) return;

    const controller = new AbortController();
    const startTimer = window.setTimeout(() => {
      setDetails(null);
      setError(null);

      if (logId === null) {
        setIsLoading(false);
        setError("شناسه معتبری برای دریافت جزئیات این لاگ وجود ندارد.");
        return;
      }

      setIsLoading(true);
      void (async () => {
        try {
          const response = await authFetch(URLs.fastapi.logById(logId), {
            cache: "no-store",
            signal: controller.signal,
            headers: { Accept: "application/json" },
          });
          if (!response.ok) throw new Error(await extractApiError(response));

          const payload = (await response.json()) as Record<string, unknown>;
          if (!payload || typeof payload !== "object" || Number(payload.id) !== logId) {
            throw new Error("پاسخ دریافت‌شده با شناسه لاگ انتخاب‌شده مطابقت ندارد.");
          }

          if (!controller.signal.aborted) {
            setDetails({ ...sourceLog, ...payload } as LogDetailRecord);
          }
        } catch (requestError) {
          if (controller.signal.aborted) return;
          setError(
            requestError instanceof Error
              ? requestError.message
              : "جزئیات کامل لاگ از سرور دریافت نشد.",
          );
        } finally {
          if (!controller.signal.aborted) setIsLoading(false);
        }
      })();
    }, 0);

    return () => {
      window.clearTimeout(startTimer);
      controller.abort();
    };
  }, [isOpen, logId, retryKey, sourceLog]);

  useEffect(() => {
    if (!isOpen || !mounted) return;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 40);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !modalRef.current) return;
      const focusable = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], video[controls], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute("disabled"));
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isOpen, mounted, onClose]);

  const imageItems = useMemo<ImageMediaItem[]>(() => {
    if (!resolvedLog) return [];

    const face = resolveImage(
      resolvedLog.face_image,
      resolvedLog.face_thumbnail,
      resolvedLog.face_image_url,
    );
    const body = resolveImage(
      resolvedLog.body_image,
      resolvedLog.body_thumbnail,
      resolvedLog.body_image_url,
    );
    const snapshot = resolveImage(
      resolvedLog.snapshot_image,
      resolvedLog.snapshot_thumbnail,
      resolvedLog.snapshot_image_url,
    );
    const reference = resolveImage(resolvedLog.reference_image);
    const unknown = resolveImage(
      resolvedLog.unknown_faces_url,
      resolvedLog.unknown_faces_path,
    );

    return [
      {
        key: "face",
        label: "تصویر چهره",
        description: "برش چهره ثبت‌شده در لحظه تشخیص",
        src: face,
        thumbnail: resolveImage(resolvedLog.face_thumbnail, face),
        icon: <ScanFace size={20} />,
      },
      {
        key: "body",
        label: "تصویر بدن",
        description: "تصویر کامل بدن یا سوژه تشخیص‌داده‌شده",
        src: body,
        thumbnail: resolveImage(resolvedLog.body_thumbnail, body),
        icon: <UserRound size={20} />,
      },
      {
        key: "snapshot",
        label: "فریم دوربین",
        description: "نمای کامل صحنه در زمان ثبت لاگ",
        src: snapshot,
        thumbnail: resolveImage(resolvedLog.snapshot_thumbnail, snapshot),
        icon: <Camera size={20} />,
      },
      {
        key: "reference",
        label: "تصویر مرجع",
        description: "تصویر پرسنلی استفاده‌شده برای تطبیق",
        src: reference,
        thumbnail: reference,
        icon: <Fingerprint size={20} />,
      },
      {
        key: "unknown",
        label: "چهره‌های ناشناس",
        description: "رسانه تکمیلی چهره‌های ناشناس",
        src: unknown,
        thumbnail: unknown,
        icon: <FileImage size={20} />,
      },
    ];
  }, [resolvedLog]);

  const videoItems = useMemo<VideoMediaItem[]>(() => {
    if (!resolvedLog) return [];
    return [
      {
        key: "event",
        label: "ویدیوی رویداد",
        description: "کلیپ کامل مربوط به زمان تشخیص",
        src: resolveImage(resolvedLog.video_url),
      },
      {
        key: "face",
        label: "ویدیوی چهره",
        description: "کلیپ متمرکز بر چهره تشخیص‌داده‌شده",
        src: resolveImage(resolvedLog.face_video_url),
      },
    ];
  }, [resolvedLog]);

  const availableImages = useMemo(
    () => imageItems.filter((item) => Boolean(item.src)),
    [imageItems],
  );
  const availableVideos = useMemo(
    () => videoItems.filter((item) => Boolean(item.src)),
    [videoItems],
  );

  const preferredImageKey: ImageKey = initialFocus === "body" ? "body" : "face";
  const activeImage =
    imageItems.find((item) => item.key === activeImageKey && item.src) ||
    imageItems.find((item) => item.key === preferredImageKey && item.src) ||
    availableImages[0] ||
    imageItems.find((item) => item.key === activeImageKey) ||
    null;
  const activeVideo =
    videoItems.find((item) => item.key === activeVideoKey && item.src) ||
    availableVideos[0] ||
    videoItems.find((item) => item.key === activeVideoKey) ||
    null;

  const handleCopyId = useCallback(async () => {
    if (logId === null) return;
    try {
      await navigator.clipboard.writeText(String(logId));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }, [logId]);

  if (!mounted || !isOpen || !sourceLog) return null;

  const record = resolvedLog ?? sourceLog;
  const fullName =
    cleanText(record.full_name) ||
    [cleanText(record.fname), cleanText(record.lname)].filter(Boolean).join(" ") ||
    cleanText(record.person) ||
    "فرد ناشناس";
  const personCode = cleanText(record.person) || "---";
  const cameraName = cleanText(record.camera_name) || "دوربین نامشخص";
  const locationPath = [
    cleanText(record.building_name),
    cleanText(record.section_name),
    cleanText(record.room_name),
  ]
    .filter(Boolean)
    .join(" / ");
  const confidence = formatConfidence(record.confidence);
  const confidenceValue = confidencePercent(record.confidence);
  const accessGranted =
    typeof record.access_granted === "boolean" ? record.access_granted : null;
  const countsForAttendance =
    typeof record.counts_for_attendance === "boolean"
      ? record.counts_for_attendance
      : null;
  const logType = logTypeLabel(record.log_type);
  const detectionJalali =
    cleanText(record.detection_time_jalali) ||
    formatPreferredLocalDateTime(record.detection_time_local, record.detection_time);
  const avatar = resolveImage(record.face_thumbnail, record.face_image);
  const isKnown = Boolean(
    readNumber(record, "personnel_id") ||
      cleanText(record.full_name) ||
      (cleanText(record.fname) && cleanText(record.lname)),
  );

  const identityItems: DetailItem[] = [
    { label: "شناسه لاگ", value: record.id, direction: "ltr", emphasize: true },
    { label: "شناسه فرد / کد ملی", value: personCode, direction: "ltr" },
    { label: "نام و نام خانوادگی", value: fullName },
    { label: "نام", value: record.fname },
    { label: "نام خانوادگی", value: record.lname },
    { label: "شناسه پرسنل", value: record.personnel_id, direction: "ltr" },
    { label: "شناسه تصویر مرجع", value: record.ref_img_id, direction: "ltr" },
  ];

  const detectionItems: DetailItem[] = [
    { label: "سطح اعتماد", value: confidence, emphasize: true },
    { label: "نوع لاگ", value: logType },
    { label: "دسترسی مجاز", value: accessGranted },
    { label: "محاسبه در حضور و غیاب", value: countsForAttendance },
    { label: "زمان تشخیص شمسی", value: record.detection_time_jalali, direction: "ltr" },
    {
      label: "زمان تشخیص محلی",
      value: formatPreferredLocalDateTime(record.detection_time_local, record.detection_time),
      direction: "ltr",
    },
    { label: "زمان تشخیص UTC", value: formatDateValue(record.detection_time_utc), direction: "ltr" },
  ];

  const locationItems: DetailItem[] = [
    { label: "ساختمان", value: record.building_name },
    { label: "شناسه ساختمان", value: record.building_id, direction: "ltr" },
    { label: "بخش", value: record.section_name },
    { label: "شناسه بخش", value: record.section_id, direction: "ltr" },
    { label: "دوربین", value: cameraName, emphasize: true },
    { label: "شناسه دوربین", value: record.camera_id, direction: "ltr" },
    { label: "اتاق", value: record.room_name },
    { label: "شناسه اتاق", value: record.room_id, direction: "ltr" },
  ];

  const auditItems: DetailItem[] = [
    { label: "ایجادکننده", value: record.created_by_username },
    { label: "شناسه ایجادکننده", value: record.created_by, direction: "ltr" },
    { label: "آخرین ویرایش‌کننده", value: record.updated_by_username },
    { label: "شناسه ویرایش‌کننده", value: record.updated_by, direction: "ltr" },
    {
      label: "زمان ایجاد",
      value: formatPreferredLocalDateTime(record.created_at_local, record.created_at || record.created_at_utc),
      direction: "ltr",
    },
    {
      label: "آخرین به‌روزرسانی",
      value: formatPreferredLocalDateTime(record.updated_at_local, record.updated_at || record.updated_at_utc),
      direction: "ltr",
    },
  ];

  const timelineRows = [
    {
      key: "detection",
      title: "زمان تشخیص",
      icon: <ScanFace size={20} />,
      jalali: record.detection_time_jalali,
      local: record.detection_time_local,
      canonical: record.detection_time,
      utc: record.detection_time_utc,
    },
    {
      key: "created",
      title: "زمان ایجاد رکورد",
      icon: <Database size={20} />,
      jalali: record.created_at_jalali,
      local: record.created_at_local,
      canonical: record.created_at || record.created_at_utc,
      utc: record.created_at_utc,
    },
    {
      key: "updated",
      title: "آخرین به‌روزرسانی",
      icon: <RefreshCw size={20} />,
      jalali: record.updated_at_jalali,
      local: record.updated_at_local,
      canonical: record.updated_at || record.updated_at_utc,
      utc: record.updated_at_utc,
    },
  ];

  return createPortal(
    <div
      className={cx(styles.overlay, styles.logDetailOverlay)}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      dir="rtl"
    >
      <div
        ref={modalRef}
        className={cx("app-modal-card", styles.modalCard, styles.logDetailCard)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-detail-title"
        aria-describedby="log-detail-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.logDetailHeader}>
          <div className={styles.logDetailTitleCluster}>
            <span className={styles.logDetailBrandIcon} aria-hidden="true">
              <ScanFace size={25} />
            </span>
            <div className={styles.logDetailTitleCopy}>
              <div className={styles.logDetailEyebrow}>
                <span>گزارش تشخیص</span>
                {logId !== null && (
                  <button type="button" onClick={handleCopyId} className={styles.logDetailIdButton}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span dir="ltr">#{logId}</span>
                  </button>
                )}
              </div>
              <h2 id="log-detail-title">{title}</h2>
              <p id="log-detail-description">
                اطلاعات کامل، تصاویر پایه‌۶۴ و ویدیوهای احراز هویت‌شده این رویداد
              </p>
            </div>
          </div>

          <div className={styles.logDetailHeaderActions}>
            <div className={styles.logDetailHeaderStatus}>
              <span className={cx(styles.logDetailStatusChip, styles.logDetailStatusNeutral)}>
                {logType}
              </span>
              <span
                className={cx(
                  styles.logDetailStatusChip,
                  accessGranted === true && styles.logDetailStatusSuccess,
                  accessGranted === false && styles.logDetailStatusDanger,
                  accessGranted === null && styles.logDetailStatusNeutral,
                )}
              >
                {accessGranted === true ? (
                  <CircleCheck size={15} />
                ) : accessGranted === false ? (
                  <CircleX size={15} />
                ) : (
                  <ShieldQuestion size={15} />
                )}
                {accessGranted === true
                  ? "دسترسی مجاز"
                  : accessGranted === false
                    ? "دسترسی رد شده"
                    : "وضعیت نامشخص"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRetryKey((value) => value + 1)}
              className={styles.logDetailRefreshButton}
              disabled={isLoading || logId === null}
              aria-label="دریافت مجدد جزئیات لاگ"
            >
              <RefreshCw className={isLoading ? styles.logDetailSpin : undefined} size={17} />
              <span>به‌روزرسانی</span>
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className={styles.logDetailCloseButton}
              aria-label="بستن جزئیات لاگ"
            >
              <X size={22} />
            </button>
          </div>
        </header>

        <main className={styles.logDetailBody}>
          {isLoading && !details ? (
            <LoadingWorkspace />
          ) : (
            <>
              {error && (
                <div className={styles.logDetailErrorBanner} role="alert">
                  <AlertTriangle size={21} aria-hidden="true" />
                  <div>
                    <strong>دریافت اطلاعات کامل با خطا روبه‌رو شد</strong>
                    <span>{error}</span>
                  </div>
                  <button type="button" onClick={() => setRetryKey((value) => value + 1)}>
                    <RefreshCw size={16} />
                    تلاش مجدد
                  </button>
                </div>
              )}

              <section className={styles.logDetailHero}>
                <div className={styles.logDetailIdentity}>
                  <div className={styles.logDetailAvatarWrap}>
                    {avatar ? (
                      <img src={avatar} alt={`تصویر ${fullName}`} className={styles.logDetailAvatar} />
                    ) : (
                      <UserRound size={34} aria-hidden="true" />
                    )}
                    <span
                      className={cx(
                        styles.logDetailIdentityDot,
                        isKnown ? styles.logDetailIdentityKnown : styles.logDetailIdentityUnknown,
                      )}
                      title={isKnown ? "فرد شناسایی‌شده" : "فرد ناشناس"}
                    />
                  </div>
                  <div className={styles.logDetailIdentityCopy}>
                    <span className={styles.logDetailIdentityLabel}>
                      {isKnown ? "هویت شناسایی‌شده" : "هویت ناشناس"}
                    </span>
                    <h3>{fullName}</h3>
                    <p dir="ltr">{personCode}</p>
                    <div className={styles.logDetailIdentityMeta}>
                      <span>
                        <Camera size={14} />
                        {cameraName}
                      </span>
                      {locationPath && (
                        <span>
                          <MapPin size={14} />
                          {locationPath}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className={styles.logDetailMetricGrid}>
                  <article className={styles.logDetailMetricCard}>
                    <span className={styles.logDetailMetricIcon}>
                      <ShieldCheck size={20} />
                    </span>
                    <div>
                      <span>سطح اعتماد</span>
                      <strong>{confidence}</strong>
                    </div>
                    <div className={styles.logDetailConfidenceTrack} aria-hidden="true">
                      <span style={{ width: `${confidenceValue}%` }} />
                    </div>
                  </article>
                  <article className={styles.logDetailMetricCard}>
                    <span className={styles.logDetailMetricIcon}>
                      <Clock3 size={20} />
                    </span>
                    <div>
                      <span>زمان تشخیص</span>
                      <strong dir="ltr">{detectionJalali || "---"}</strong>
                    </div>
                  </article>
                  <article className={styles.logDetailMetricCard}>
                    <span className={styles.logDetailMetricIcon}>
                      <ImageIcon size={20} />
                    </span>
                    <div>
                      <span>رسانه‌های موجود</span>
                      <strong>{availableImages.length + availableVideos.length} مورد</strong>
                    </div>
                  </article>
                </div>
              </section>

              <nav className={styles.logDetailTabs} aria-label="بخش‌های جزئیات لاگ">
                <button
                  type="button"
                  onClick={() => setActiveTab("media")}
                  className={activeTab === "media" ? styles.logDetailTabActive : undefined}
                  aria-current={activeTab === "media" ? "page" : undefined}
                >
                  <ImageIcon size={17} />
                  رسانه‌ها
                  <span>{availableImages.length + availableVideos.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("details")}
                  className={activeTab === "details" ? styles.logDetailTabActive : undefined}
                  aria-current={activeTab === "details" ? "page" : undefined}
                >
                  <Fingerprint size={17} />
                  اطلاعات کامل
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("timeline")}
                  className={activeTab === "timeline" ? styles.logDetailTabActive : undefined}
                  aria-current={activeTab === "timeline" ? "page" : undefined}
                >
                  <CalendarClock size={17} />
                  خط زمانی
                </button>
                <span className={styles.logDetailSyncState} aria-live="polite">
                  {isLoading ? (
                    <>
                      <LoaderCircle className={styles.logDetailSpin} size={15} />
                      در حال همگام‌سازی
                    </>
                  ) : details ? (
                    <>
                      <CircleCheck size={15} />
                      داده کامل سرور
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={15} />
                      اطلاعات اولیه
                    </>
                  )}
                </span>
              </nav>

              {activeTab === "media" && (
                <section className={styles.logDetailTabPanel} aria-label="رسانه‌های لاگ">
                  <div className={styles.logDetailMediaToolbar}>
                    <div className={styles.logDetailSegmented}>
                      <button
                        type="button"
                        onClick={() => setMediaKind("images")}
                        className={mediaKind === "images" ? styles.logDetailSegmentActive : undefined}
                      >
                        <ImageIcon size={16} />
                        تصاویر
                        <span>{availableImages.length}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaKind("videos")}
                        className={mediaKind === "videos" ? styles.logDetailSegmentActive : undefined}
                      >
                        <Video size={16} />
                        ویدیوها
                        <span>{availableVideos.length}</span>
                      </button>
                    </div>
                    <p>
                      تصاویر کامل مستقیماً از پاسخ <code dir="ltr">GET /api/v1/logs/{logId ?? "{log_id}"}</code> نمایش داده می‌شوند.
                    </p>
                  </div>

                  {mediaKind === "images" ? (
                    <div className={styles.logDetailImageWorkspace}>
                      <article className={styles.logDetailViewer}>
                        <header className={styles.logDetailViewerHeader}>
                          <div>
                            <span>{activeImage?.icon}</span>
                            <div>
                              <h3>{activeImage?.label || "تصاویر لاگ"}</h3>
                              <p>{activeImage?.description || "رسانه تصویری انتخاب نشده است."}</p>
                            </div>
                          </div>
                          {activeImage?.src && (
                            <a href={activeImage.src} target="_blank" rel="noreferrer">
                              <ExternalLink size={16} />
                              نمایش کامل
                            </a>
                          )}
                        </header>
                        <div className={styles.logDetailImageStage}>
                          {activeImage?.src ? (
                            <img
                              src={activeImage.src}
                              alt={activeImage.label}
                              className={styles.logDetailMainImage}
                            />
                          ) : (
                            <div className={styles.logDetailMediaEmpty}>
                              <ImageIcon size={34} aria-hidden="true" />
                              <strong>تصویری برای نمایش وجود ندارد</strong>
                              <span>رسانه تصویری این لاگ در پاسخ سرور موجود نیست.</span>
                            </div>
                          )}
                        </div>
                      </article>

                      <aside className={styles.logDetailImageRail} aria-label="انتخاب تصویر">
                        <header>
                          <div>
                            <ImageIcon size={18} />
                            <strong>گالری تصاویر</strong>
                          </div>
                          <span>{availableImages.length} موجود</span>
                        </header>
                        <div className={styles.logDetailImageChoices}>
                          {imageItems.map((item) => (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => item.src && setActiveImageKey(item.key)}
                              disabled={!item.src}
                              className={cx(
                                styles.logDetailImageChoice,
                                item.key === activeImage?.key && styles.logDetailImageChoiceActive,
                              )}
                            >
                              <span className={styles.logDetailThumb}>
                                {item.thumbnail ? (
                                  <img src={item.thumbnail} alt="" aria-hidden="true" />
                                ) : (
                                  item.icon
                                )}
                              </span>
                              <span className={styles.logDetailChoiceCopy}>
                                <strong>{item.label}</strong>
                                <small>{item.src ? "آماده نمایش" : "موجود نیست"}</small>
                              </span>
                              {item.src ? <CircleCheck size={16} /> : <CircleX size={16} />}
                            </button>
                          ))}
                        </div>
                      </aside>
                    </div>
                  ) : (
                    <div className={styles.logDetailVideoWorkspace}>
                      <header className={styles.logDetailVideoToolbar}>
                        <div>
                          <MonitorPlay size={20} />
                          <div>
                            <h3>{activeVideo?.label || "ویدیوهای لاگ"}</h3>
                            <p>{activeVideo?.description || "ویدیویی انتخاب نشده است."}</p>
                          </div>
                        </div>
                        <div className={styles.logDetailVideoChoices}>
                          {videoItems.map((item) => (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => item.src && setActiveVideoKey(item.key)}
                              disabled={!item.src}
                              className={
                                item.key === activeVideo?.key ? styles.logDetailVideoChoiceActive : undefined
                              }
                            >
                              <Video size={15} />
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </header>
                      <div className={styles.logDetailVideoStage}>
                        <AuthenticatedVideo source={activeVideo?.src || null} label={activeVideo?.label || "ویدیو"} />
                      </div>
                    </div>
                  )}
                </section>
              )}

              {activeTab === "details" && (
                <section className={cx(styles.logDetailTabPanel, styles.logDetailGroupsGrid)} aria-label="اطلاعات کامل لاگ">
                  <DetailGroup
                    icon={<UserRound size={20} />}
                    title="هویت و تشخیص"
                    subtitle="مشخصات فرد و شناسه‌های مرتبط"
                    items={identityItems}
                  />
                  <DetailGroup
                    icon={<ShieldCheck size={20} />}
                    title="نتیجه تشخیص"
                    subtitle="اعتماد، نوع لاگ و وضعیت دسترسی"
                    items={detectionItems}
                  />
                  <DetailGroup
                    icon={<MapPin size={20} />}
                    title="موقعیت سازمانی"
                    subtitle="ساختمان، بخش، دوربین و اتاق"
                    items={locationItems}
                  />
                  <DetailGroup
                    icon={<Database size={20} />}
                    title="ردیابی و ثبت"
                    subtitle="اطلاعات ایجاد و آخرین ویرایش رکورد"
                    items={auditItems}
                  />

                  {Boolean(record.import_source_parts) && typeof record.import_source_parts === "object" && (
                    <section className={cx(styles.logDetailGroup, styles.logDetailImportGroup)}>
                      <header className={styles.logDetailGroupHeader}>
                        <span className={styles.logDetailGroupIcon} aria-hidden="true">
                          <Database size={20} />
                        </span>
                        <div>
                          <h3>منبع ورود اطلاعات</h3>
                          <p>جزئیات ثبت‌شده هنگام ورود یا پردازش فایل</p>
                        </div>
                      </header>
                      <pre dir="ltr">{JSON.stringify(record.import_source_parts, null, 2)}</pre>
                    </section>
                  )}
                </section>
              )}

              {activeTab === "timeline" && (
                <section className={cx(styles.logDetailTabPanel, styles.logDetailTimeline)} aria-label="خط زمانی لاگ">
                  <header className={styles.logDetailTimelineIntro}>
                    <span>
                      <CalendarClock size={23} />
                    </span>
                    <div>
                      <h3>خط زمانی چندمنطقه‌ای</h3>
                      <p>زمان‌های شمسی، محلی و UTC مستقیماً از پاسخ به‌روزشده بک‌اند خوانده می‌شوند.</p>
                    </div>
                  </header>

                  <div className={styles.logDetailTimelineList}>
                    {timelineRows.map((row, index) => (
                      <article key={row.key} className={styles.logDetailTimelineCard}>
                        <div className={styles.logDetailTimelineMarker}>
                          <span>{row.icon}</span>
                          {index < timelineRows.length - 1 && <i aria-hidden="true" />}
                        </div>
                        <div className={styles.logDetailTimelineContent}>
                          <header>
                            <h4>{row.title}</h4>
                            {index === 0 && <span>رویداد اصلی</span>}
                          </header>
                          <div className={styles.logDetailTimeGrid}>
                            <div>
                              <span>تقویم شمسی</span>
                              <strong dir="ltr">{formatDateValue(row.jalali)}</strong>
                            </div>
                            <div>
                              <span>زمان محلی</span>
                              <strong dir="ltr">{formatPreferredLocalDateTime(row.local, row.canonical)}</strong>
                            </div>
                            <div>
                              <span>زمان UTC</span>
                              <strong dir="ltr">{formatDateValue(row.utc)}</strong>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>

                  <div className={styles.logDetailLocationSummary}>
                    <div>
                      <Building2 size={20} />
                      <span>ساختمان</span>
                      <strong>{valueOrDash(record.building_name)}</strong>
                    </div>
                    <div>
                      <Layers3 size={20} />
                      <span>بخش</span>
                      <strong>{valueOrDash(record.section_name)}</strong>
                    </div>
                    <div>
                      <Camera size={20} />
                      <span>دوربین</span>
                      <strong>{cameraName}</strong>
                    </div>
                    <div>
                      <DoorOpen size={20} />
                      <span>اتاق</span>
                      <strong>{valueOrDash(record.room_name)}</strong>
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>
    </div>,
    document.body,
  );
}
