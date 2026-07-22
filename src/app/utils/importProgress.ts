export type ImportProgressStatus =
  "pending" | "running" | "completed" | "failed" | "cancelled" | "expired";

export type ImportProgressPhase =
  | "pending"
  | "reading_file"
  | "validating_file"
  | "extracting_archive"
  | "processing_rows"
  | "processing_images"
  | "finalizing"
  | "completed"
  | "failed"
  | string;

export type ImportProgressRecord = {
  version: string;
  progressId: string;
  importType: string;
  sourceFilename: string | null;
  status: ImportProgressStatus;
  phase: ImportProgressPhase;
  percent: number;
  message: string;
  currentItem: string | null;
  processedItems: number;
  totalItems: number;
  successfulItems: number;
  failedItems: number;
  warningItems: number;
  skippedItems: number;
  isTerminal: boolean;
  error: string | null;
};

const TERMINAL_STATUSES = new Set<ImportProgressStatus>([
  "completed",
  "failed",
  "cancelled",
  "expired",
]);

const VALID_STATUSES = new Set<ImportProgressStatus>([
  "pending",
  "running",
  "completed",
  "failed",
  "cancelled",
  "expired",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized ? normalized : null;
}

function asCount(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0;
}

function asPercent(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.min(100, parsed));
}

function asStatus(value: unknown): ImportProgressStatus {
  const normalized = asString(value)
    .trim()
    .toLowerCase() as ImportProgressStatus;
  return VALID_STATUSES.has(normalized) ? normalized : "running";
}

export function normalizeImportProgress(
  value: unknown,
): ImportProgressRecord | null {
  if (!isRecord(value)) return null;

  const progressId = asString(value.progress_id).trim();
  if (!progressId) return null;

  const status = asStatus(value.status);
  const phase = asString(value.phase, status).trim() || status;
  const explicitTerminal =
    typeof value.is_terminal === "boolean" ? value.is_terminal : false;

  return {
    version: asString(value.version, "1.0"),
    progressId,
    importType: asString(value.import_type),
    sourceFilename: asNullableString(value.source_filename),
    status,
    phase,
    percent: asPercent(value.percent),
    message: asString(value.message),
    currentItem: asNullableString(value.current_item),
    processedItems: asCount(value.processed_items),
    totalItems: asCount(value.total_items),
    successfulItems: asCount(value.successful_items),
    failedItems: asCount(value.failed_items),
    warningItems: asCount(value.warning_items),
    skippedItems: asCount(value.skipped_items),
    isTerminal: explicitTerminal || TERMINAL_STATUSES.has(status),
    error: asNullableString(value.error),
  };
}

export function getImportProgressLabel(
  progress: ImportProgressRecord | null,
): string {
  if (!progress) return "در انتظار دریافت پیشرفت واقعی از سرور...";

  const itemSuffix =
    progress.totalItems > 0
      ? ` (${progress.processedItems.toLocaleString("fa-IR")} از ${progress.totalItems.toLocaleString("fa-IR")})`
      : "";

  switch (progress.phase) {
    case "pending":
      return "در انتظار شروع پردازش در سرور...";
    case "reading_file":
      return "در حال خواندن فایل در سرور...";
    case "validating_file":
      return "در حال اعتبارسنجی فایل...";
    case "extracting_archive":
      return "در حال استخراج فایل ZIP...";
    case "processing_rows":
      return `در حال پردازش ردیف‌های اکسل${itemSuffix}`;
    case "processing_images":
      return `در حال پردازش تصاویر${itemSuffix}`;
    case "finalizing":
      return "در حال نهایی‌سازی نتیجه ورود اطلاعات...";
    case "completed":
      return "پردازش با موفقیت کامل شد.";
    case "failed":
      return progress.error || "پردازش در سرور ناموفق بود.";
    default:
      return progress.message || `در حال پردازش${itemSuffix}`;
  }
}
