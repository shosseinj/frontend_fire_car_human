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
  Camera,
  Check,
  CircleCheck,
  CircleX,
  Clock3,
  Copy,
  Database,
  ExternalLink,
  Fingerprint,
  ImageIcon,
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
  humanLogBodyUrl,
  humanLogEventVideo,
  humanLogFaceUrl,
  humanLogFaceVideo,
  humanLogSnapshotUrl,
  type HumanLogMediaStatus,
  type LogMediaLike,
  resolveMediaPath,
} from "../../utils/logMedia";
import styles from "./AppModal.module.css";
import { formatBrowserLocalDateTime, formatDateTimeLiteral } from "../../utils/dateUtils";
import { getPlateLogNumber } from "../../utils/plateLog";

export type LogDetailKind = "face" | "plate" | "fire_smoke";

type LogDetailModalProps = {
  isOpen: boolean;
  log: LogMediaLike | null;
  onClose: () => void;
  title?: string;
  initialFocus?: "face" | "body";
  logKind?: LogDetailKind;
};

type LogDetailRecord = LogMediaLike & Record<string, unknown>;
type DetailTab = "media" | "details";
type MediaKind = "images" | "videos";
type ImageKey = "face" | "body" | "snapshot" | "plate";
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
  status: HumanLogMediaStatus;
  fallbackImage?: string | null;
  allowCompatibilityConversion?: boolean;
  compatibilityScope?: "plate";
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


const directionLabel = (value: unknown) => {
  const normalized = cleanText(value)?.toLowerCase();
  const labels: Record<string, string> = {
    entry: "ورود",
    exit: "خروج",
    unknown: "نامشخص",
  };
  return normalized ? labels[normalized] ?? normalized : "نامشخص";
};

const sourceTypeLabel = (value: unknown) => {
  const normalized = cleanText(value)?.toLowerCase();
  const labels: Record<string, string> = {
    camera: "دوربین",
    manual: "ثبت دستی",
    video: "ویدیوی ثابت",
  };
  return normalized ? labels[normalized] ?? normalized : "نامشخص";
};

const severityLabel = (value: unknown) => {
  const normalized = cleanText(value)?.toLowerCase();
  const labels: Record<string, string> = {
    low: "کم",
    medium: "متوسط",
    high: "زیاد",
  };
  return normalized ? labels[normalized] ?? normalized : "نامشخص";
};

const detectLogKind = (record: LogDetailRecord | null): LogDetailKind => {
  if (!record) return "face";
  if (
    cleanText(record.plate_number) ||
    cleanText(record.plate_full_number) ||
    cleanText(record.raw_plate_text) ||
    cleanText(record.plate_crop_path) ||
    record.plate_id !== undefined
  ) {
    return "plate";
  }
  if (
    record.fire_count !== undefined ||
    record.smoke_count !== undefined ||
    record.fire_confidence !== undefined ||
    record.smoke_confidence !== undefined ||
    cleanText(record.incident_id)
  ) {
    return "fire_smoke";
  }
  return "face";
};

const logDetailEndpoint = (kind: LogDetailKind, logId: number) => {
  if (kind === "plate") return URLs.fastapi.plateLogById(logId);
  if (kind === "fire_smoke") return URLs.fastapi.fireLogById(logId);
  return URLs.fastapi.logById(logId);
};

const logDetailEndpointLabel = (kind: LogDetailKind, logId: number | null) => {
  const id = logId ?? "{log_id}";
  if (kind === "plate") return `GET /api/v1/plate-logs/${id}`;
  if (kind === "fire_smoke") return `GET /api/v1/fire-logs/${id}`;
  return `GET /api/v1/logs/${id}`;
};

const fireHazardLabel = (record: LogDetailRecord) => {
  const explicit = cleanText(record.hazard_type)?.toLowerCase();
  if (explicit === "fire") return "حریق";
  if (explicit === "smoke") return "دود";
  if (explicit === "fire_smoke" || explicit === "fire_and_smoke") return "حریق و دود";

  const fireCount = readNumber(record, "fire_count") ?? 0;
  const smokeCount = readNumber(record, "smoke_count") ?? 0;
  const fireConfidence = readNumber(record, "fire_confidence") ?? 0;
  const smokeConfidence = readNumber(record, "smoke_confidence") ?? 0;
  const hasFire = fireCount > 0 || fireConfidence > 0;
  const hasSmoke = smokeCount > 0 || smokeConfidence > 0;
  if (hasFire && hasSmoke) return "حریق و دود";
  if (hasSmoke) return "دود";
  if (hasFire) return "حریق";
  return "رویداد حریق و دود";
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

const MEDIA_FIELD_PATTERN = /(face|body|snapshot|reference|image|thumbnail|frame|plate_crop|video)/i;

const hasUsableMediaValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value !== "string") return true;
  const cleaned = cleanText(value);
  return Boolean(cleaned);
};

const HUMAN_CANONICAL_MEDIA_FIELDS = new Set([
  "face_image_url",
  "face_thumbnail",
  "body_image_64",
  "body_image_base64",
  "body_image_url",
  "body_thumbnail",
  "snapshot_image_url",
  "video_url",
  "video_status",
  "face_video_url",
  "face_video_status",
  "unknown_faces_url",
  "unknown_faces_path",
  "media_finalized_at",
]);

const DASHBOARD_COMPOSITE_BODY_FIELDS = new Set([
  "body_image_64",
  "body_image_base64",
  "body_image",
  "body_image_path",
  "body_image_url",
  "body_thumbnail",
  "person_image",
  "person_image_url",
]);

const DETECTED_FACE_FIELDS = new Set([
  "face_image_base64",
  "face_image",
  "face_image_url",
  "face_crop_url",
  "detected_face_url",
  "face_thumbnail",
  "face_image_path",
]);

const hasExplicitDetectedFace = (record: LogDetailRecord): boolean =>
  Array.from(DETECTED_FACE_FIELDS).some((key) => hasUsableMediaValue(record[key]));

const mergeLogDetails = (
  base: LogDetailRecord,
  payload: Record<string, unknown>,
  kind: LogDetailKind,
): LogDetailRecord => {
  const merged: LogDetailRecord = { ...base };
  const preserveDashboardFace = hasExplicitDetectedFace(base);

  if (kind === "face") {
    // Live dashboard/person cards may contain a body + reference composite in
    // body_image_base64. The detail endpoint is authoritative for the body tab,
    // so remove every live-only body fallback before applying its response.
    DASHBOARD_COMPOSITE_BODY_FIELDS.forEach((key) => {
      merged[key] = null;
    });
  }
  if (kind === "plate") {
    const canonicalPlateNumber = getPlateLogNumber({
      plate_number: cleanText(payload.plate_number) ?? cleanText(base.plate_number),
      plate_full_number: cleanText(payload.plate_full_number) ?? cleanText(base.plate_full_number),
    });
    if (canonicalPlateNumber) {
      merged.plate_number = cleanText(payload.plate_number) ?? canonicalPlateNumber;
      merged.plate_full_number = canonicalPlateNumber;
    }
  }
  for (const [key, value] of Object.entries(payload)) {
    if (
      kind === "face" &&
      HUMAN_CANONICAL_MEDIA_FIELDS.has(key)
    ) {
      if (preserveDashboardFace && DETECTED_FACE_FIELDS.has(key)) continue;
      // For human logs, the detail response is authoritative even when a media
      // field is null. This removes optimistic/fallback URLs for missing files.
      merged[key] = value;
      continue;
    }
    if (MEDIA_FIELD_PATTERN.test(key) && !hasUsableMediaValue(value)) continue;
    if (preserveDashboardFace && DETECTED_FACE_FIELDS.has(key)) continue;
    merged[key] = value;
  }
  return merged;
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

const mediaErrorMessage = (video: HTMLVideoElement): string => {
  const code = video.error?.code;
  if (code === 3 || code === 4) {
    return "نسخه سازگار ویدیو آماده شد، اما مرورگر هنوز نتوانست آن را پخش کند؛ ممکن است فایل اصلی ناقص یا آسیب‌دیده باشد.";
  }
  if (code === 2) {
    return "ارتباط با سرور هنگام پخش ویدیو قطع شد. دوباره تلاش کنید.";
  }
  if (code === 1) {
    return "پخش ویدیو متوقف شد.";
  }
  return "مرورگر نتوانست ویدیوی دریافت‌شده را پخش کند.";
};

const extractVideoPlaybackError = async (response: Response): Promise<string> => {
  const fallback = `آماده‌سازی ویدیو با خطا مواجه شد (${response.status}).`;
  try {
    const payload = (await response.json()) as { detail?: unknown; message?: unknown };
    const detail = cleanText(payload.detail);
    const message = cleanText(payload.message);
    return detail || message || fallback;
  } catch {
    return fallback;
  }
};

const createPlateBrowserVideoFromFrame = async (
  imageSource: string,
  signal: AbortSignal,
): Promise<Blob | null> => {
  if (
    typeof document === "undefined" ||
    typeof MediaRecorder === "undefined" ||
    typeof HTMLCanvasElement === "undefined"
  ) {
    return null;
  }

  const response = await fetch(imageSource, {
    cache: "no-store",
    credentials: "same-origin",
    signal,
    headers: { Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8" },
  });
  if (!response.ok) return null;

  const imageBlob = await response.blob();
  if (!imageBlob.size || signal.aborted) return null;

  const localImageUrl = URL.createObjectURL(imageBlob);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Plate frame could not be decoded"));
      image.src = localImageUrl;
    });

    if (signal.aborted || !image.naturalWidth || !image.naturalHeight) return null;

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context || typeof canvas.captureStream !== "function") return null;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const mimeType = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ].find((candidate) => MediaRecorder.isTypeSupported(candidate));
    if (!mimeType) return null;

    const stream = canvas.captureStream(4);
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 1_500_000,
    });

    const recording = new Promise<Blob | null>((resolve) => {
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => resolve(null);
      recorder.onstop = () => {
        const output = chunks.length ? new Blob(chunks, { type: mimeType }) : null;
        resolve(output && output.size ? output : null);
      };
    });

    recorder.start(250);
    // The current Plate Log backend intentionally stores a one-frame MP4. Redraw
    // the same authoritative detection frame for a little over one second so
    // Chromium can encode an equivalent browser-native clip when mp4v/FFmpeg is
    // unavailable. This fallback is Plate-only and never changes other videos.
    const redrawTimer = window.setInterval(() => {
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    }, 200);

    await new Promise((resolve) => window.setTimeout(resolve, 1_200));
    window.clearInterval(redrawTimer);
    if (recorder.state !== "inactive") recorder.stop();

    const output = await recording;
    stream.getTracks().forEach((track) => track.stop());
    if (signal.aborted) return null;
    return output;
  } finally {
    URL.revokeObjectURL(localImageUrl);
  }
};

function AuthenticatedVideo({
  source,
  label,
  status,
  fallbackImage,
  allowCompatibilityConversion = true,
  compatibilityScope,
}: {
  source: string | null;
  label: string;
  status: HumanLogMediaStatus;
  fallbackImage?: string | null;
  allowCompatibilityConversion?: boolean;
  compatibilityScope?: "plate";
}) {
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [compatibleUrl, setCompatibleUrl] = useState<string | null>(null);
  const [isPreparingCompatibleVideo, setIsPreparingCompatibleVideo] = useState(false);
  const [showImageFallback, setShowImageFallback] = useState(false);
  const conversionAbortRef = useRef<AbortController | null>(null);
  const conversionInProgressRef = useRef(false);
  const compatibleUrlRef = useRef<string | null>(null);

  // Human log media helpers already convert backend URLs such as
  // /api/v1/logs/{id}/video to the same-origin protected-media route. Giving
  // that URL directly to <video> lets the browser issue normal Range requests
  // instead of downloading the complete file into a Blob first.
  const playbackUrl = useMemo(() => {
    const resolved = resolveMediaPath(source);
    if (!resolved) return null;
    const separator = resolved.includes("?") ? "&" : "?";
    return `${resolved}${separator}playback=${reloadKey}`;
  }, [reloadKey, source]);

  const clearCompatibleVideo = useCallback(() => {
    const current = compatibleUrlRef.current;
    compatibleUrlRef.current = null;
    if (current) URL.revokeObjectURL(current);
    setCompatibleUrl(null);
  }, []);

  const prepareCompatibleVideo = useCallback(async () => {
    if (!playbackUrl || conversionInProgressRef.current) return;

    conversionAbortRef.current?.abort();
    const controller = new AbortController();
    conversionAbortRef.current = controller;
    conversionInProgressRef.current = true;
    setIsPreparingCompatibleVideo(true);
    setError(null);

    try {
      const requestUrl = new URL(playbackUrl, window.location.origin);
      if (
        requestUrl.origin !== window.location.origin ||
        requestUrl.pathname !== "/api/protected-media" ||
        !requestUrl.searchParams.has("url")
      ) {
        throw new Error("این ویدیو از مسیر محافظت‌شده سامانه دریافت نشده و امکان تبدیل خودکار آن وجود ندارد.");
      }
      requestUrl.searchParams.set("browser_video", "1");
      if (compatibilityScope === "plate") {
        requestUrl.searchParams.set("plate_video", "1");
      }
      const response = await fetch(`${requestUrl.pathname}${requestUrl.search}`, {
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
        headers: { Accept: "video/mp4,video/*;q=0.9,*/*;q=0.8" },
      });
      if (!response.ok) throw new Error(await extractVideoPlaybackError(response));

      const blob = await response.blob();
      if (!blob.size) throw new Error("فایل ویدیوی آماده‌شده خالی است.");
      if (controller.signal.aborted) return;

      const objectUrl = URL.createObjectURL(
        blob.type === "video/mp4" ? blob : new Blob([blob], { type: "video/mp4" }),
      );
      clearCompatibleVideo();
      compatibleUrlRef.current = objectUrl;
      setCompatibleUrl(objectUrl);
    } catch (requestError) {
      if (controller.signal.aborted) return;

      if (compatibilityScope === "plate" && fallbackImage) {
        try {
          const browserNativeVideo = await createPlateBrowserVideoFromFrame(
            fallbackImage,
            controller.signal,
          );
          if (browserNativeVideo && !controller.signal.aborted) {
            const objectUrl = URL.createObjectURL(browserNativeVideo);
            clearCompatibleVideo();
            compatibleUrlRef.current = objectUrl;
            setCompatibleUrl(objectUrl);
            setShowImageFallback(false);
            setError(null);
            return;
          }
        } catch {
          // If MediaRecorder/canvas is unavailable, keep the previous image
          // fallback rather than turning a healthy Plate Log into an error.
        }
      }

      if (fallbackImage) {
        setShowImageFallback(true);
        setError(null);
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "آماده‌سازی نسخه سازگار ویدیو با خطا مواجه شد.",
        );
      }
    } finally {
      if (conversionAbortRef.current === controller) {
        conversionAbortRef.current = null;
      }
      conversionInProgressRef.current = false;
      if (!controller.signal.aborted) setIsPreparingCompatibleVideo(false);
    }
  }, [clearCompatibleVideo, compatibilityScope, fallbackImage, playbackUrl]);

  useEffect(() => {
    conversionAbortRef.current?.abort();
    conversionAbortRef.current = null;
    conversionInProgressRef.current = false;
    clearCompatibleVideo();
    setIsPreparingCompatibleVideo(false);
    setShowImageFallback(false);
    setError(null);
  }, [clearCompatibleVideo, playbackUrl, status]);

  useEffect(() => {
    if (
      compatibilityScope !== "plate" ||
      status !== "ready" ||
      !playbackUrl ||
      compatibleUrlRef.current ||
      conversionInProgressRef.current
    ) {
      return;
    }

    // Plate Log MP4 files are currently MPEG-4 Part 2 (mp4v), which Chromium
    // commonly rejects. Prepare a browser-compatible source immediately instead
    // of waiting for a visually blank <video> element to emit its codec error.
    void prepareCompatibleVideo();
  }, [compatibilityScope, playbackUrl, prepareCompatibleVideo, status]);

  useEffect(
    () => () => {
      conversionAbortRef.current?.abort();
      const current = compatibleUrlRef.current;
      compatibleUrlRef.current = null;
      if (current) URL.revokeObjectURL(current);
    },
    [],
  );

  if (status === "writing") {
    return (
      <div className={styles.logDetailVideoLoading} role="status">
        <LoaderCircle className={styles.logDetailSpin} size={30} aria-hidden="true" />
        <strong>ویدیو در حال آماده‌سازی است</strong>
        <span>{label} هنوز توسط سرور نهایی نشده است. پس از آماده‌شدن دوباره تلاش کنید.</span>
      </div>
    );
  }

  if (status === "missing" || !playbackUrl) {
    return (
      <div className={styles.logDetailMediaEmpty}>
        <Video size={30} aria-hidden="true" />
        <strong>ویدیویی برای این لاگ ثبت نشده است</strong>
        <span>فیلد مربوط به {label} در پاسخ سرور خالی است.</span>
      </div>
    );
  }

  if (isPreparingCompatibleVideo) {
    return (
      <div className={styles.logDetailVideoLoading} role="status" aria-live="polite">
        <LoaderCircle className={styles.logDetailSpin} size={30} aria-hidden="true" />
        <strong>در حال آماده‌سازی ویدیو برای مرورگر</strong>
        <span>نسخه اصلی دریافت شده و فقط یک‌بار به فرمت قابل پخش تبدیل می‌شود.</span>
      </div>
    );
  }

  if (showImageFallback && fallbackImage) {
    return (
      <div
        style={{
          width: "100%",
          minHeight: 360,
          display: "grid",
          alignContent: "center",
          justifyItems: "center",
          gap: 12,
        }}
      >
        <img
          className={styles.logDetailVideo}
          src={fallbackImage}
          alt={`فریم ثبت‌شده برای ${label}`}
        />
        <div className={styles.logDetailMediaEmpty} style={{ minHeight: 0, padding: 14 }}>
          <MonitorPlay size={24} aria-hidden="true" />
          <strong>فریم واقعی این ویدیو نمایش داده شد</strong>
          <span>
            فایل اصلی Plate Log با codec فعلی بک‌اند در این مرورگر قابل پخش نیست؛
            چون ویدیوی Plate Log فعلی از همان فریم تشخیص ساخته می‌شود، فریم واقعی رویداد نمایش داده شده است.
          </span>
          {playbackUrl ? (
            <a href={playbackUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={15} aria-hidden="true" />
              باز کردن فایل اصلی
            </a>
          ) : null}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.logDetailMediaError} role="alert">
        <AlertTriangle size={30} aria-hidden="true" />
        <strong>ویدیو قابل پخش نیست</strong>
        <span>{error}</span>
        <button
          type="button"
          onClick={() => {
            conversionAbortRef.current?.abort();
            conversionAbortRef.current = null;
            conversionInProgressRef.current = false;
            clearCompatibleVideo();
            setIsPreparingCompatibleVideo(false);
            setError(null);
            setReloadKey((value) => value + 1);
          }}
        >
          <RefreshCw size={16} aria-hidden="true" />
          تلاش مجدد
        </button>
      </div>
    );
  }

  return (
    <video
      key={compatibleUrl || playbackUrl}
      className={styles.logDetailVideo}
      controls
      playsInline
      preload="metadata"
      poster={fallbackImage || undefined}
      src={compatibleUrl || playbackUrl}
      onError={(event) => {
        if (!compatibleUrl && allowCompatibilityConversion) {
          void prepareCompatibleVideo();
          return;
        }
        if (fallbackImage) {
          setShowImageFallback(true);
          setError(null);
          return;
        }
        setError(mediaErrorMessage(event.currentTarget));
      }}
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
  logKind,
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
  const resolvedKind = logKind ?? detectLogKind(sourceLog);
  const resolvedLog =
    details &&
    getLogId(details) === logId &&
    detectLogKind(details) === resolvedKind
      ? details
      : sourceLog;

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const resetTimer = window.setTimeout(() => {
      setActiveTab("media");
      setMediaKind("images");
      setActiveImageKey(resolvedKind === "face" ? (initialFocus === "body" ? "body" : "snapshot") : "snapshot");
      setActiveVideoKey("event");
      setCopied(false);
    }, 0);
    return () => window.clearTimeout(resetTimer);
  }, [initialFocus, isOpen, logId, resolvedKind]);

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
          const response = await authFetch(logDetailEndpoint(resolvedKind, logId), {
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
            setDetails(mergeLogDetails(sourceLog, payload, resolvedKind));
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
  }, [isOpen, logId, resolvedKind, retryKey, sourceLog]);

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

    if (resolvedKind === "plate") {
      const plateLogId = getLogId(resolvedLog);
      const hasSnapshotReference = [
        resolvedLog.snapshot_thumbnail,
        resolvedLog.snap_shot_url,
        resolvedLog.snapshot_url,
        resolvedLog.snapshot_path,
        resolvedLog.snapshot_image_url,
        resolvedLog.snapshot_image,
      ].some(hasUsableMediaValue);
      const snapshotEndpoint =
        hasSnapshotReference && plateLogId !== null
          ? resolveMediaPath(URLs.fastapi.plateLogSnapshot(plateLogId))
          : null;
      const thumbnailEndpoint =
        hasUsableMediaValue(resolvedLog.snapshot_thumbnail) && plateLogId !== null
          ? resolveMediaPath(URLs.fastapi.plateLogThumbnail(plateLogId))
          : null;
      const snapshot = resolveImage(
        resolvedLog.snapshot_thumbnail,
        resolvedLog.snap_shot_url,
        resolvedLog.snapshot_url,
        resolvedLog.snapshot_path,
        resolvedLog.snapshot_image_url,
        resolvedLog.snapshot_image,
        snapshotEndpoint,
      );
      const snapshotThumbnail = resolveImage(
        resolvedLog.snapshot_thumbnail,
        thumbnailEndpoint,
        snapshot,
      );
      const plateCrop = resolveImage(resolvedLog.plate_crop_path);

      return [
        {
          key: "snapshot",
          label: "تصویر خودرو و پلاک",
          description: "فریم کامل ثبت‌شده در لحظه تشخیص پلاک",
          src: snapshot,
          thumbnail: snapshotThumbnail,
          icon: <Camera size={20} />,
        },
        {
          key: "plate",
          label: "برش پلاک",
          description: "تصویر برش‌خورده پلاک در صورت ارسال توسط بک‌اند",
          src: plateCrop,
          thumbnail: plateCrop,
          icon: <Fingerprint size={20} />,
        },
      ];
    }

    if (resolvedKind === "fire_smoke") {
      const snapshot = resolveImage(
        resolvedLog.snapshot_url,
        resolvedLog.snapshot_path,
        resolvedLog.snapshot_image,
        resolvedLog.snapshot_image_url,
      );

      return [
        {
          key: "snapshot",
          label: "تصویر رویداد",
          description: "فریم ثبت‌شده در لحظه تشخیص حریق یا دود",
          src: snapshot,
          thumbnail: snapshot,
          icon: <AlertTriangle size={20} />,
        },
      ];
    }

    const face = humanLogFaceUrl(resolvedLog);
    const bodySource: LogDetailRecord = details
      ? resolvedLog
      : {
          ...resolvedLog,
          // Never show the dashboard composite while the authoritative detail
          // request is still loading. A canonical URL from list/check-in data is
          // safe to show immediately; an inline data URL is the live composite.
          body_image_64: null,
          body_image_base64: null,
          body_image_url:
            typeof resolvedLog.body_image_url === "string"
            && resolvedLog.body_image_url.trim().startsWith("data:")
              ? null
              : resolvedLog.body_image_url,
        };
    const body = humanLogBodyUrl(bodySource);
    const snapshot = humanLogSnapshotUrl(resolvedLog);

    // The human-log API advertises only these three image resources. In particular,
    // `unknown_faces_path` is the face-focused video and must never enter <img>.
    const items: ImageMediaItem[] = [
      {
        key: "snapshot",
        label: "فریم دوربین",
        description: "نمای کامل صحنه در زمان ثبت لاگ",
        src: snapshot,
        thumbnail: snapshot,
        icon: <Camera size={20} />,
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
        key: "face",
        label: "تصویر چهره",
        description: "برش چهره ثبت‌شده در لحظه تشخیص",
        src: face,
        thumbnail: resolveImage(resolvedLog.face_thumbnail, face),
        icon: <ScanFace size={20} />,
      },
    ];
    return items;
  }, [details, resolvedKind, resolvedLog]);

  const videoItems = useMemo<VideoMediaItem[]>(() => {
    if (!resolvedLog) return [];

    if (resolvedKind !== "face") {
      const plateLogId = resolvedKind === "plate" ? getLogId(resolvedLog) : null;
      const hasVideoReference = hasUsableMediaValue(resolvedLog.video_url) || hasUsableMediaValue(resolvedLog.video_path);
      const source =
        resolveImage(resolvedLog.video_url, resolvedLog.video_path) ||
        (resolvedKind === "plate" && hasVideoReference && plateLogId !== null
          ? resolveMediaPath(URLs.fastapi.plateLogVideo(plateLogId))
          : null);
      const plateFallbackImage =
        resolvedKind === "plate"
          ? resolveImage(
              resolvedLog.snapshot_thumbnail,
              resolvedLog.snap_shot_url,
              resolvedLog.snapshot_url,
              resolvedLog.snapshot_path,
              resolvedLog.snapshot_image_url,
              resolvedLog.snapshot_image,
            )
          : null;
      return [
        {
          key: "event",
          label: resolvedKind === "plate" ? "ویدیوی تشخیص پلاک" : "ویدیوی رویداد",
          description:
            resolvedKind === "plate"
              ? "کلیپ مربوط به زمان تشخیص پلاک"
              : "کلیپ مربوط به رویداد حریق یا دود",
          src: source,
          status: source ? "ready" : "missing",
          fallbackImage: plateFallbackImage,
          // Plate Log videos are currently emitted as mp4v by the backend. The
          // browser first tries the authenticated original file with normal Range
          // requests; if the codec is unsupported, use the plate-scoped compatibility
          // conversion route. That route can self-prepare the project's bundled
          // FFmpeg without changing video behavior for any other log type.
          allowCompatibilityConversion: true,
          compatibilityScope: resolvedKind === "plate" ? "plate" : undefined,
        },
      ];
    }

    const eventVideo = humanLogEventVideo(resolvedLog);
    const faceVideo = humanLogFaceVideo(resolvedLog);
    const items: VideoMediaItem[] = [
      {
        key: "event",
        label: "ویدیوی رویداد",
        description: "کلیپ کامل مربوط به زمان تشخیص",
        ...eventVideo,
      },
      {
        key: "face",
        label: "ویدیوی چهره",
        description: "کلیپ متمرکز بر چهره تشخیص‌داده‌شده",
        ...faceVideo,
      },
    ];
    return items;
  }, [resolvedKind, resolvedLog]);

  const availableImages = useMemo(
    () => imageItems.filter((item) => Boolean(item.src)),
    [imageItems],
  );
  const availableVideos = useMemo(
    () => videoItems.filter((item) => item.status !== "missing"),
    [videoItems],
  );

  useEffect(() => {
    if (!isOpen) return;
    if (availableImages.length === 0 && availableVideos.length > 0) {
      setMediaKind("videos");
    }
  }, [availableImages.length, availableVideos.length, isOpen]);

  const preferredImageKey: ImageKey =
    resolvedKind === "face" ? (initialFocus === "body" ? "body" : "snapshot") : "snapshot";
  const activeImage =
    imageItems.find((item) => item.key === activeImageKey && item.src) ||
    imageItems.find((item) => item.key === preferredImageKey && item.src) ||
    availableImages[0] ||
    imageItems.find((item) => item.key === activeImageKey) ||
    null;
  const activeVideo =
    videoItems.find(
      (item) => item.key === activeVideoKey && item.status !== "missing",
    ) ||
    availableVideos[0] ||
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
  const kind = resolvedKind;
  const fullName =
    cleanText(record.full_name) ||
    [cleanText(record.fname), cleanText(record.lname)].filter(Boolean).join(" ") ||
    cleanText(record.person) ||
    "فرد ناشناس";
  const personCode = cleanText(record.person) || "---";
  const plateNumber =
    cleanText(record.plate_number) ||
    cleanText(record.plate_full_number) ||
    cleanText(record.raw_plate_text) ||
    "پلاک نامشخص";
  const hazardLabel = fireHazardLabel(record);
  const cameraName =
    cleanText(record.camera_name) ||
    cleanText(record.camera_id) ||
    cleanText(record.camera) ||
    "دوربین نامشخص";
  const locationPath = [
    cleanText(record.building_name),
    cleanText(record.section_name),
    cleanText(record.room_name),
  ]
    .filter(Boolean)
    .join(" / ");
  const fireConfidence = readNumber(record, "fire_confidence");
  const smokeConfidence = readNumber(record, "smoke_confidence");
  const confidenceRaw =
    kind === "fire_smoke"
      ? fireConfidence === null && smokeConfidence === null
        ? record.confidence
        : Math.max(fireConfidence ?? 0, smokeConfidence ?? 0)
      : record.confidence;
  const confidence = formatConfidence(confidenceRaw);
  const confidenceValue = confidencePercent(confidenceRaw);
  const accessGranted =
    typeof record.access_granted === "boolean" ? record.access_granted : null;
  const countsForAttendance =
    typeof record.counts_for_attendance === "boolean"
      ? record.counts_for_attendance
      : null;
  const isPlateVerified =
    typeof record.is_verified === "boolean" ? record.is_verified : false;
  const fireSeverity = cleanText(record.severity)?.toLowerCase() || "medium";
  const logType =
    kind === "plate"
      ? "تشخیص پلاک"
      : kind === "fire_smoke"
        ? hazardLabel
        : logTypeLabel(record.log_type);
  const detectionCanonical =
    kind === "fire_smoke"
      ? cleanText(record.detection_time) || cleanText(record.time)
      : record.detection_time;
  const detectionJalali =
    cleanText(record.detection_time_jalali) ||
    formatPreferredLocalDateTime(record.detection_time_local, detectionCanonical);
  const avatar = kind === "face" ? humanLogFaceUrl(record) : null;
  const isKnown = Boolean(
    readNumber(record, "personnel_id") ||
      cleanText(record.full_name) ||
      (cleanText(record.fname) && cleanText(record.lname)),
  );

  const headerIcon =
    kind === "face" ? (
      <ScanFace size={25} />
    ) : kind === "plate" ? (
      <Fingerprint size={25} />
    ) : (
      <AlertTriangle size={25} />
    );
  const headerEyebrow =
    kind === "face"
      ? "گزارش تشخیص چهره"
      : kind === "plate"
        ? "گزارش تشخیص پلاک"
        : "گزارش حریق و دود";
  const headerDescription =
    kind === "face"
      ? "اطلاعات کامل، تصاویر پایه‌۶۴ و ویدیوهای احراز هویت‌شده این رویداد"
      : kind === "plate"
        ? "اطلاعات کامل پلاک، تصویر خودرو، برش پلاک و ویدیوی ثبت‌شده"
        : "اطلاعات کامل رویداد، تعداد تشخیص‌ها، سطح اطمینان، تصویر و ویدیو";
  const primaryStatusLabel =
    kind === "face" ? logType : kind === "plate" ? "تشخیص پلاک" : hazardLabel;
  const secondaryStatusLabel =
    kind === "face"
      ? accessGranted === true
        ? "دسترسی مجاز"
        : accessGranted === false
          ? "دسترسی رد شده"
          : "وضعیت نامشخص"
      : kind === "plate"
        ? isPlateVerified
          ? "تأیید شده"
          : "تأیید نشده"
        : `شدت ${severityLabel(record.severity)}`;
  const secondaryStatusTone: "success" | "danger" | "neutral" =
    kind === "face"
      ? accessGranted === true
        ? "success"
        : accessGranted === false
          ? "danger"
          : "neutral"
      : kind === "plate"
        ? isPlateVerified
          ? "success"
          : "neutral"
        : fireSeverity === "high"
          ? "danger"
          : fireSeverity === "low"
            ? "success"
            : "neutral";
  const secondaryStatusIcon =
    secondaryStatusTone === "success" ? (
      <CircleCheck size={17} />
    ) : secondaryStatusTone === "danger" ? (
      <CircleX size={17} />
    ) : (
      <ShieldQuestion size={17} />
    );

  const heroLabel =
    kind === "face"
      ? isKnown
        ? "هویت شناسایی‌شده"
        : "هویت ناشناس"
      : kind === "plate"
        ? "پلاک شناسایی‌شده"
        : "نوع رویداد";
  const heroTitle =
    kind === "face" ? fullName : kind === "plate" ? plateNumber : hazardLabel;
  const heroSubtitle =
    kind === "face"
      ? personCode
      : kind === "plate"
        ? cleanText(record.raw_plate_text) || `شناسه لاگ: ${valueOrDash(record.id)}`
        : cleanText(record.incident_id) || `شدت: ${severityLabel(record.severity)}`;
  const heroGraphic =
    kind === "face" ? (
      avatar ? (
        <img src={avatar} decoding="async" alt={`تصویر ${fullName}`} className={styles.logDetailAvatar} />
      ) : (
        <UserRound size={34} aria-hidden="true" />
      )
    ) : kind === "plate" ? (
      <Fingerprint size={34} aria-hidden="true" />
    ) : (
      <AlertTriangle size={34} aria-hidden="true" />
    );
  const heroStatePositive =
    kind === "face"
      ? isKnown
      : kind === "plate"
        ? isPlateVerified
        : fireSeverity !== "high";
  const heroStateTitle =
    kind === "face"
      ? isKnown
        ? "فرد شناسایی‌شده"
        : "فرد ناشناس"
      : kind === "plate"
        ? isPlateVerified
          ? "پلاک تأییدشده"
          : "پلاک تأییدنشده"
        : `شدت ${severityLabel(record.severity)}`;
  const heroMetaSecondary =
    kind === "face"
      ? locationPath
      : kind === "plate"
        ? `${directionLabel(record.direction)} / ${sourceTypeLabel(record.source_type)}`
        : `شدت ${severityLabel(record.severity)}`;
  const metricConfidenceLabel =
    kind === "face"
      ? "سطح اعتماد"
      : kind === "plate"
        ? "اطمینان تشخیص پلاک"
        : "بالاترین اطمینان";

  const faceIdentityItems: DetailItem[] = [
    { label: "شناسه لاگ", value: record.id, direction: "ltr", emphasize: true },
    { label: "شناسه فرد / کد ملی", value: personCode, direction: "ltr" },
    { label: "نام و نام خانوادگی", value: fullName },
    { label: "نام", value: record.fname },
    { label: "نام خانوادگی", value: record.lname },
    { label: "شناسه پرسنل", value: record.personnel_id, direction: "ltr" },
    { label: "شناسه تصویر مرجع", value: record.ref_img_id, direction: "ltr" },
  ];

  const faceDetectionItems: DetailItem[] = [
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

  const faceLocationItems: DetailItem[] = [
    { label: "ساختمان", value: record.building_name },
    { label: "شناسه ساختمان", value: record.building_id, direction: "ltr" },
    { label: "بخش", value: record.section_name },
    { label: "شناسه بخش", value: record.section_id, direction: "ltr" },
    { label: "دوربین", value: cameraName, emphasize: true },
    { label: "شناسه دوربین", value: record.camera_id, direction: "ltr" },
    { label: "اتاق", value: record.room_name },
    { label: "شناسه اتاق", value: record.room_id, direction: "ltr" },
  ];

  const faceAuditItems: DetailItem[] = [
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

  const detailGroups: Array<{
    key: string;
    icon: ReactNode;
    title: string;
    subtitle: string;
    items: DetailItem[];
  }> =
    kind === "plate"
      ? [
          {
            key: "plate",
            icon: <Fingerprint size={20} />,
            title: "اطلاعات پلاک",
            subtitle: "شماره پلاک و شناسه‌های مرتبط",
            items: [
              { label: "شناسه لاگ", value: record.id, direction: "ltr", emphasize: true },
              { label: "شماره کامل پلاک", value: plateNumber, direction: "ltr", emphasize: true },
              { label: "متن خام پلاک", value: record.raw_plate_text, direction: "ltr" },
              { label: "شناسه پلاک ثبت‌شده", value: record.plate_id, direction: "ltr" },
            ],
          },
          {
            key: "plate-detection",
            icon: <ShieldCheck size={20} />,
            title: "نتیجه تشخیص",
            subtitle: "اعتماد، جهت حرکت و وضعیت تأیید",
            items: [
              { label: "سطح اعتماد", value: confidence, emphasize: true },
              { label: "جهت حرکت", value: directionLabel(record.direction) },
              { label: "نوع منبع", value: sourceTypeLabel(record.source_type) },
              { label: "تأیید شده", value: isPlateVerified },
              { label: "یادداشت", value: record.notes },
            ],
          },
          {
            key: "plate-source",
            icon: <Camera size={20} />,
            title: "منبع و رسانه",
            subtitle: "دوربین و فایل‌های ذخیره‌شده رویداد",
            items: [
              { label: "شناسه دوربین", value: cameraName, direction: "ltr", emphasize: true },
              { label: "تصویر صحنه", value: record.snapshot_thumbnail ?? record.snap_shot_url ?? record.snapshot_url ?? record.snapshot_path ?? record.snapshot_image_url ?? record.snapshot_image, direction: "ltr" },
              { label: "برش پلاک", value: record.plate_crop_path, direction: "ltr" },
              { label: "ویدیوی رویداد", value: record.video_url, direction: "ltr" },
            ],
          },
          {
            key: "plate-audit",
            icon: <Database size={20} />,
            title: "تأیید و ثبت",
            subtitle: "اطلاعات ایجاد، تأیید و آخرین ویرایش",
            items: [
              { label: "ایجادکننده", value: record.created_by_user_id, direction: "ltr" },
              { label: "تأییدکننده", value: record.verified_by_user_id, direction: "ltr" },
              { label: "زمان تأیید", value: formatDateValue(record.verified_at), direction: "ltr" },
              { label: "زمان ایجاد", value: formatDateValue(record.created_at), direction: "ltr" },
              { label: "آخرین به‌روزرسانی", value: formatDateValue(record.updated_at), direction: "ltr" },
            ],
          },
        ]
      : kind === "fire_smoke"
        ? [
            {
              key: "incident",
              icon: <AlertTriangle size={20} />,
              title: "رویداد حریق و دود",
              subtitle: "شناسه رخداد، نوع خطر و سطح شدت",
              items: [
                { label: "شناسه لاگ", value: record.id, direction: "ltr", emphasize: true },
                { label: "شناسه رخداد", value: record.incident_id, direction: "ltr" },
                { label: "نوع خطر", value: hazardLabel, emphasize: true },
                { label: "شدت", value: severityLabel(record.severity) },
                { label: "پنجره تشخیص", value: record.window_seconds == null ? null : `${valueOrDash(record.window_seconds)} ثانیه` },
              ],
            },
            {
              key: "fire-detection",
              icon: <ShieldCheck size={20} />,
              title: "نتایج تشخیص",
              subtitle: "تعداد و سطح اطمینان حریق و دود",
              items: [
                { label: "تعداد حریق", value: record.fire_count, emphasize: true },
                { label: "اطمینان حریق", value: formatConfidence(record.fire_confidence) },
                { label: "تعداد دود", value: record.smoke_count, emphasize: true },
                { label: "اطمینان دود", value: formatConfidence(record.smoke_confidence) },
              ],
            },
            {
              key: "fire-source",
              icon: <Camera size={20} />,
              title: "منبع و زمان",
              subtitle: "دوربین یا فایل ورودی و زمان ثبت رویداد",
              items: [
                { label: "منبع", value: cameraName, direction: "ltr", emphasize: true },
                { label: "زمان رویداد", value: formatDateValue(detectionCanonical), direction: "ltr" },
                { label: "زمان محلی مرورگر", value: formatBrowserLocalDateTime(detectionCanonical, { placeholder: "---" }), direction: "ltr" },
              ],
            },
            {
              key: "fire-media",
              icon: <ImageIcon size={20} />,
              title: "رسانه‌های رویداد",
              subtitle: "تصویر و ویدیوی ذخیره‌شده توسط بک‌اند",
              items: [
                { label: "تصویر رویداد", value: record.snapshot_url, direction: "ltr" },
                { label: "ویدیوی رویداد", value: record.video_url, direction: "ltr" },
              ],
            },
          ]
        : [
            {
              key: "identity",
              icon: <UserRound size={20} />,
              title: "هویت و تشخیص",
              subtitle: "مشخصات فرد و شناسه‌های مرتبط",
              items: faceIdentityItems,
            },
            {
              key: "detection",
              icon: <ShieldCheck size={20} />,
              title: "نتیجه تشخیص",
              subtitle: "اعتماد، نوع لاگ و وضعیت دسترسی",
              items: faceDetectionItems,
            },
            {
              key: "location",
              icon: <MapPin size={20} />,
              title: "موقعیت سازمانی",
              subtitle: "ساختمان، بخش، دوربین و اتاق",
              items: faceLocationItems,
            },
            {
              key: "audit",
              icon: <Database size={20} />,
              title: "ردیابی و ثبت",
              subtitle: "اطلاعات ایجاد و آخرین ویرایش رکورد",
              items: faceAuditItems,
            },
          ];

  const endpointLabel = logDetailEndpointLabel(kind, logId);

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
              {headerIcon}
            </span>
            <div className={styles.logDetailTitleCopy}>
              <div className={styles.logDetailEyebrow}>
                <span>{headerEyebrow}</span>
                {logId !== null && (
                  <button type="button" onClick={handleCopyId} className={styles.logDetailIdButton}>
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    <span dir="ltr">#{logId}</span>
                  </button>
                )}
              </div>
              <h2 id="log-detail-title">{title}</h2>
              <p id="log-detail-description">{headerDescription}</p>
            </div>
          </div>

          <div className={styles.logDetailHeaderActions}>
            <div className={styles.logDetailHeaderStatus}>
              <span className={cx(styles.logDetailStatusChip, styles.logDetailStatusNeutral)}>
                {primaryStatusLabel}
              </span>
              <span
                className={cx(
                  styles.logDetailStatusChip,
                  secondaryStatusTone === "success" && styles.logDetailStatusSuccess,
                  secondaryStatusTone === "danger" && styles.logDetailStatusDanger,
                  secondaryStatusTone === "neutral" && styles.logDetailStatusNeutral,
                )}
              >
                {secondaryStatusIcon}
                {secondaryStatusLabel}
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
                    {heroGraphic}
                    <span
                      className={cx(
                        styles.logDetailIdentityDot,
                        heroStatePositive
                          ? styles.logDetailIdentityKnown
                          : styles.logDetailIdentityUnknown,
                      )}
                      title={heroStateTitle}
                    />
                  </div>
                  <div className={styles.logDetailIdentityCopy}>
                    <span className={styles.logDetailIdentityLabel}>{heroLabel}</span>
                    <h3 dir={kind === "plate" ? "ltr" : undefined}>{heroTitle}</h3>
                    <p dir="ltr">{heroSubtitle}</p>
                    <div className={styles.logDetailIdentityMeta}>
                      <span>
                        <Camera size={16} />
                        {cameraName}
                      </span>
                      {heroMetaSecondary && (
                        <span>
                          <MapPin size={16} />
                          {heroMetaSecondary}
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
                      <span>{metricConfidenceLabel}</span>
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
                <span className={styles.logDetailSyncState} aria-live="polite">
                  {isLoading ? (
                    <>
                      <LoaderCircle className={styles.logDetailSpin} size={17} />
                      در حال همگام‌سازی
                    </>
                  ) : details ? (
                    <>
                      <CircleCheck size={17} />
                      داده کامل سرور
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={17} />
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
                      رسانه‌ها از پاسخ <code dir="ltr">{endpointLabel}</code> و مسیرهای ذخیره‌شده نمایش داده می‌شوند.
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
                              decoding="async"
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
                                  <img src={item.thumbnail} loading="lazy" decoding="async" alt="" aria-hidden="true" />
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
                              onClick={() => item.status !== "missing" && setActiveVideoKey(item.key)}
                              disabled={item.status === "missing"}
                              className={
                                item.key === activeVideo?.key ? styles.logDetailVideoChoiceActive : undefined
                              }
                            >
                              <Video size={17} />
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </header>
                      <div className={styles.logDetailVideoStage}>
                        <AuthenticatedVideo
                          source={activeVideo?.src || null}
                          label={activeVideo?.label || "ویدیو"}
                          status={activeVideo?.status ?? "missing"}
                          fallbackImage={activeVideo?.fallbackImage || null}
                          allowCompatibilityConversion={activeVideo?.allowCompatibilityConversion}
                          compatibilityScope={activeVideo?.compatibilityScope}
                        />
                      </div>
                    </div>
                  )}
                </section>
              )}

              {activeTab === "details" && (
                <section className={cx(styles.logDetailTabPanel, styles.logDetailGroupsGrid)} aria-label="اطلاعات کامل لاگ">
                  {detailGroups.map((group) => (
                    <DetailGroup
                      key={group.key}
                      icon={group.icon}
                      title={group.title}
                      subtitle={group.subtitle}
                      items={group.items}
                    />
                  ))}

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

            </>
          )}
        </main>
      </div>
    </div>,
    document.body,
  );
}