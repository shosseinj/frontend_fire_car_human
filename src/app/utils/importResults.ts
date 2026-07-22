"use client";

export type ImportResultType = "excel" | "zip";

export type ImportResultIssue = {
  row?: number | string;
  nationalCode?: string;
  name?: string;
  reason: string;
};

export type ImportResultSummary = {
  id: string;
  type: ImportResultType;
  fileName: string;
  fileSize: number;
  createdAt: string;
  totalCount: number;
  successCount: number;
  failedCount: number;
  skippedCount: number;
  updatedCount: number;
  createdCount: number;
  message?: string;
  issues: ImportResultIssue[];
  rawResult?: unknown;
};

const STORAGE_KEY = "app:last-import-result";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function toOptionalNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : undefined;
  }
  return undefined;
}

function pickNumber(
  sources: UnknownRecord[],
  keys: string[],
): number | undefined {
  for (const source of sources) {
    for (const key of keys) {
      const value = toOptionalNumber(source[key]);
      if (value !== undefined) return value;
    }
  }
  return undefined;
}

function readString(record: UnknownRecord, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function normalizeCommonIssue(issue: unknown, index: number): ImportResultIssue {
  if (typeof issue === "string") return { reason: issue };
  const record = asRecord(issue);
  if (!Object.keys(record).length) {
    return { reason: `خطای نامشخص شماره ${index + 1}` };
  }

  const row = record.row;
  return {
    row:
      typeof row === "string" || typeof row === "number" ? row : undefined,
    nationalCode: readString(record, ["national_code", "nationalCode"]),
    name: readString(record, ["name", "full_name", "file", "folder"]),
    reason:
      readString(record, ["reason", "error", "message"]) ?? "خطای نامشخص",
  };
}

function normalizeExcelResult(
  result: UnknownRecord,
  summary: UnknownRecord,
): Pick<
  ImportResultSummary,
  | "totalCount"
  | "successCount"
  | "failedCount"
  | "skippedCount"
  | "updatedCount"
  | "createdCount"
  | "issues"
> {
  const successfulRows = asArray(
    result.successful_rows ?? result.successfulRows,
  );
  const failedRows = asArray(result.failed_rows ?? result.failedRows);
  const skippedRows = asArray(result.skipped_rows ?? result.skippedRows);
  const sources = [summary, result];

  const successCount = Math.trunc(
    pickNumber(sources, [
      "successful",
      "successful_count",
      "success_count",
    ]) ?? successfulRows.length,
  );
  const failedCount = Math.trunc(
    pickNumber(sources, ["failed", "failed_count", "error_count"]) ??
      failedRows.length,
  );
  const skippedCount = Math.trunc(
    pickNumber(sources, ["skipped", "skipped_count"]) ?? skippedRows.length,
  );
  const createdCount = Math.trunc(
    pickNumber(sources, ["created", "created_count", "inserted"]) ?? 0,
  );
  const updatedCount = Math.trunc(
    pickNumber(sources, ["updated", "updated_count"]) ?? 0,
  );
  const totalCount = Math.trunc(
    pickNumber(sources, ["total_rows", "total", "total_count"]) ??
      successCount + failedCount + skippedCount,
  );

  return {
    totalCount,
    successCount,
    failedCount,
    skippedCount,
    updatedCount,
    createdCount,
    issues: [...failedRows, ...skippedRows].map(normalizeCommonIssue),
  };
}

function normalizeZipIssues(
  details: unknown[],
  skippedFolders: unknown[],
): ImportResultIssue[] {
  const issues: ImportResultIssue[] = [];

  details.forEach((rawDetail, detailIndex) => {
    const detail = asRecord(rawDetail);
    const nationalCode = readString(detail, ["national_code"]);
    const status = readString(detail, ["status"])?.toLowerCase();
    const errorDetails = asArray(detail.error_details);

    errorDetails.forEach((rawError, errorIndex) => {
      const error = asRecord(rawError);
      issues.push({
        row: nationalCode ?? detailIndex + 1,
        nationalCode,
        name: readString(error, ["file", "name"]),
        reason:
          readString(error, ["error", "reason", "message"]) ??
          `خطای تصویر شماره ${errorIndex + 1}`,
      });
    });

    if (
      errorDetails.length === 0 &&
      status &&
      status !== "success"
    ) {
      issues.push({
        row: nationalCode ?? detailIndex + 1,
        nationalCode,
        reason:
          readString(detail, ["message", "error", "reason"]) ??
          (status === "warning"
            ? "این پوشه بدون تصویر قابل پردازش بود."
            : "پردازش تصاویر این پرسنل ناموفق بود."),
      });
    }
  });

  skippedFolders.forEach((rawFolder, index) => {
    const folder = asRecord(rawFolder);
    const folderName = readString(folder, ["folder", "national_code"]);
    issues.push({
      row: folderName ?? index + 1,
      nationalCode: folderName,
      name: folderName,
      reason:
        readString(folder, ["reason", "error", "message"]) ??
        "پوشه رد شد.",
    });
  });

  return issues.slice(0, 200);
}

function normalizeZipResult(
  result: UnknownRecord,
  summary: UnknownRecord,
): Pick<
  ImportResultSummary,
  | "totalCount"
  | "successCount"
  | "failedCount"
  | "skippedCount"
  | "updatedCount"
  | "createdCount"
  | "issues"
> {
  const details = asArray(result.details);
  const skippedFolders = asArray(result.skipped_folders);
  const skippedCount = Math.trunc(
    pickNumber([summary, result], ["skipped_folders", "skipped_count"]) ??
      skippedFolders.length,
  );

  const detailRecords = details.map(asRecord);
  const processedFromDetails = detailRecords.reduce(
    (sum, detail) => sum + (toOptionalNumber(detail.processed) ?? 0),
    0,
  );
  const failedFromDetails = detailRecords.reduce(
    (sum, detail) => sum + (toOptionalNumber(detail.errors) ?? 0),
    0,
  );
  const totalImagesFromDetails = detailRecords.reduce(
    (sum, detail) => sum + (toOptionalNumber(detail.total_images) ?? 0),
    0,
  );

  // در پاسخ ZIP، total_processed و total_images_saved تعداد تصاویر موفق‌اند؛
  // total_persons تعداد پوشه‌های پرسنل است. کارت‌های اصلی گزارش باید تصویری باشند.
  const successCount = Math.trunc(
    pickNumber([summary, result], ["total_images_saved", "total_processed"]) ??
      processedFromDetails,
  );
  const failedCount = Math.trunc(
    pickNumber([summary, result], ["total_errors", "failed_images"]) ??
      failedFromDetails,
  );
  const totalCount = Math.trunc(
    Math.max(totalImagesFromDetails, successCount + failedCount),
  );

  const successfulPersonnel = detailRecords.filter(
    (detail) => readString(detail, ["status"])?.toLowerCase() === "success",
  ).length;

  return {
    totalCount,
    successCount,
    failedCount,
    skippedCount,
    // برای ZIP این دو مقدار در UI اصلی استفاده نمی‌شوند؛ تعداد پرسنل موفق را
    // برای دسترسی احتمالی بعدی در createdCount نگه می‌داریم.
    updatedCount: 0,
    createdCount: successfulPersonnel,
    issues: normalizeZipIssues(details, skippedFolders),
  };
}

export function toImportSummary(input: {
  type: ImportResultType;
  fileName: string;
  fileSize: number;
  rawResult: unknown;
}): ImportResultSummary {
  const result = asRecord(input.rawResult);
  const summary = asRecord(result.summary);
  const normalized =
    input.type === "zip"
      ? normalizeZipResult(result, summary)
      : normalizeExcelResult(result, summary);

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: input.type,
    fileName: input.fileName,
    fileSize: input.fileSize,
    createdAt: new Date().toISOString(),
    ...normalized,
    message:
      readString(result, ["message", "detail"]) ??
      readString(summary, ["message"]),
    rawResult: input.rawResult,
  };
}

export function saveImportResult(result: ImportResultSummary): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
}

export function readImportResult(): ImportResultSummary | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as ImportResultSummary;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}
