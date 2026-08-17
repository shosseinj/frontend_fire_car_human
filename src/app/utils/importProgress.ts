export type ImportProgressStatus =
  | "queued"
  | "pending"
  | "running"
  | "completed"
  | "completed_with_errors"
  | "failed"
  | "cancelled"
  | "expired";

export type ImportProgressPhase =
  | "pending"
  | "reading_file"
  | "validating_file"
  | "extracting_archive"
  | "processing_rows"
  | "processing_images"
  | "finalizing"
  | "completed"
  | "completed_with_errors"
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
  result: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

const TERMINAL_STATUSES = new Set<ImportProgressStatus>([
  "completed",
  "completed_with_errors",
  "failed",
  "cancelled",
  "expired",
]);

const VALID_STATUSES = new Set<ImportProgressStatus>([
  "queued",
  "pending",
  "running",
  "completed",
  "completed_with_errors",
  "failed",
  "cancelled",
  "expired",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstDefined(
  source: Record<string, unknown>,
  keys: readonly string[],
): unknown {
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) return source[key];
  }
  return undefined;
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

function asNullableString(value: unknown): string | null {
  const normalized = asString(value).trim();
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

function inferPhase(
  explicitPhase: unknown,
  status: ImportProgressStatus,
  importType: string,
): ImportProgressPhase {
  const phase = asString(explicitPhase).trim();
  if (phase) return phase;
  if (status === "queued" || status === "pending") return "pending";
  if (status === "completed_with_errors") return "completed_with_errors";
  if (status === "completed") return "completed";
  if (status === "failed" || status === "cancelled" || status === "expired") {
    return "failed";
  }
  return importType === "personnel_zip" ? "processing_images" : "processing_rows";
}

/**
 * Normalize both the current FastAPI ImportProgressRecord contract and the
 * older frontend contract. Current backend fields include:
 * id, total_rows, imported_rows, skipped_rows, failed_rows,
 * progress_percent, error_message and result.
 */
export function normalizeImportProgress(
  value: unknown,
): ImportProgressRecord | null {
  if (!isRecord(value)) return null;

  const progressId = asString(
    firstDefined(value, ["id", "progress_id", "job_id"]),
  ).trim();
  if (!progressId) return null;

  const status = asStatus(value.status);
  const importType = asString(value.import_type);
  const totalItems = asCount(firstDefined(value, ["total_rows", "total_items"]));
  const successfulItems = asCount(
    firstDefined(value, ["imported_rows", "successful_items"]),
  );
  const skippedItems = asCount(
    firstDefined(value, ["skipped_rows", "skipped_items"]),
  );
  const failedItems = asCount(
    firstDefined(value, ["failed_rows", "failed_items"]),
  );
  const processedItems = asCount(
    firstDefined(value, ["processed_rows", "processed_items"]),
  ) || successfulItems + skippedItems + failedItems;
  const explicitTerminal =
    typeof value.is_terminal === "boolean" ? value.is_terminal : false;
  const result = isRecord(value.result) ? value.result : null;
  const resultMessage = result ? asString(result.message) : "";

  return {
    version: asString(value.version, "2.0"),
    progressId,
    importType,
    sourceFilename: asNullableString(value.source_filename),
    status,
    phase: inferPhase(value.phase, status, importType),
    percent: asPercent(
      firstDefined(value, ["progress_percent", "percent"]),
    ),
    message: asString(value.message, resultMessage),
    currentItem: asNullableString(value.current_item),
    processedItems,
    totalItems,
    successfulItems,
    failedItems,
    warningItems: asCount(value.warning_items),
    skippedItems,
    isTerminal: explicitTerminal || TERMINAL_STATUSES.has(status),
    error: asNullableString(
      firstDefined(value, ["error_message", "error"]),
    ),
    result,
    created_at: asString(value.created_at),
    updated_at: asString(value.updated_at),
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
      return "فایل در صف پردازش سرور قرار دارد...";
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
    case "completed_with_errors":
      return "پردازش کامل شد؛ بعضی موارد ناموفق بودند.";
    case "failed":
      return progress.error || "پردازش در سرور ناموفق بود.";
    default:
      return progress.message || `در حال پردازش${itemSuffix}`;
  }
}
