"use client";

export type ImportResultType = "excel" | "zip";
export type ImportResultStatus = "success" | "partial" | "failed";
export type ImportResultItemStatus = "success" | "warning" | "error" | "skipped";

export type ImportResultIssue = {
  row?: number | string;
  nationalCode?: string;
  name?: string;
  reason: string;
  status?: Exclude<ImportResultItemStatus, "success">;
};

export type ImportResultItem = {
  status: ImportResultItemStatus;
  row?: number | string;
  nationalCode?: string;
  name?: string;
  reason?: string;
};

export type ImportResultSummary = {
  id: string;
  type: ImportResultType;
  status: ImportResultStatus;
  fileName: string;
  fileSize: number;
  createdAt: string;
  totalCount: number;
  successCount: number;
  failedCount: number;
  warningCount: number;
  skippedCount: number;
  updatedCount: number;
  createdCount: number;
  message?: string;
  issues: ImportResultIssue[];
  items: ImportResultItem[];
  rawResult?: unknown;
};

const STORAGE_KEY = "app:last-import-result";

type UnknownRecord = Record<string, unknown>;

type NormalizedCounts = Pick<
  ImportResultSummary,
  | "totalCount"
  | "successCount"
  | "failedCount"
  | "warningCount"
  | "skippedCount"
  | "updatedCount"
  | "createdCount"
  | "issues"
  | "items"
>;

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

function readRow(record: UnknownRecord, fallback?: number): number | string | undefined {
  const value = record.row ?? record.index ?? record.folder ?? record.national_code;
  if (typeof value === "string" || typeof value === "number") return value;
  return fallback;
}

function normalizeStatus(value: unknown): ImportResultItemStatus | undefined {
  if (typeof value !== "string") return undefined;
  switch (value.trim().toLowerCase()) {
    case "success":
    case "successful":
    case "ok":
    case "saved":
    case "enrolled":
      return "success";
    case "warning":
    case "partial":
    case "completed_with_warnings":
      return "warning";
    case "skipped":
    case "skip":
    case "ignored":
      return "skipped";
    case "error":
    case "failed":
    case "failure":
    case "invalid":
      return "error";
    default:
      return undefined;
  }
}

function resolveSummaryStatus(counts: {
  successCount: number;
  failedCount: number;
  warningCount: number;
  skippedCount: number;
  totalCount: number;
}): ImportResultStatus {
  if (counts.successCount > 0) {
    return counts.failedCount > 0 || counts.warningCount > 0 || counts.skippedCount > 0
      ? "partial"
      : "success";
  }
  return counts.totalCount > 0 || counts.failedCount > 0 || counts.warningCount > 0 || counts.skippedCount > 0
    ? "failed"
    : "failed";
}

function issueKey(issue: ImportResultIssue): string {
  const identity = issue.name ?? issue.nationalCode ?? issue.row ?? "";
  return [issue.status ?? "error", identity, issue.reason]
    .join("|")
    .toLocaleLowerCase("fa-IR");
}

function dedupeIssues(issues: ImportResultIssue[]): ImportResultIssue[] {
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const key = issueKey(issue);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeCommonIssue(
  issue: unknown,
  index: number,
  status: Exclude<ImportResultItemStatus, "success"> = "error",
): ImportResultIssue {
  if (typeof issue === "string") return { reason: issue, status };
  const record = asRecord(issue);
  if (!Object.keys(record).length) {
    return { reason: `خطای نامشخص شماره ${index + 1}`, status };
  }

  return {
    row: readRow(record, index + 1),
    nationalCode: readString(record, ["national_code", "nationalCode"]),
    name: readString(record, ["file", "filename", "name", "full_name", "folder"]),
    reason:
      readString(record, ["error_reason", "reason", "error", "message", "detail"]) ??
      "خطای نامشخص",
    status,
  };
}

function issueToItem(issue: ImportResultIssue): ImportResultItem {
  return {
    status: issue.status ?? "error",
    row: issue.row,
    nationalCode: issue.nationalCode,
    name: issue.name,
    reason: issue.reason,
  };
}

function normalizeExcelResult(
  result: UnknownRecord,
  summary: UnknownRecord,
): NormalizedCounts {
  const successfulRows = asArray(result.successful_rows ?? result.successfulRows);
  const failedRows = asArray(result.failed_rows ?? result.failedRows);
  const warningRows = asArray(result.warning_rows ?? result.warningRows ?? result.warnings);
  const skippedRows = asArray(result.skipped_rows ?? result.skippedRows);
  const sources = [summary, result];

  const successCount = Math.trunc(
    pickNumber(sources, ["successful", "successful_count", "success_count", "imported_count"]) ??
      successfulRows.length,
  );
  const failedCount = Math.trunc(
    pickNumber(sources, ["failed", "failed_count", "error_count"]) ?? failedRows.length,
  );
  const warningCount = Math.trunc(
    pickNumber(sources, ["warnings", "warning_count", "warning_items"]) ?? warningRows.length,
  );
  const skippedCount = Math.trunc(
    pickNumber(sources, ["skipped", "skipped_count", "skipped_items"]) ?? skippedRows.length,
  );
  const createdCount = Math.trunc(
    pickNumber(sources, ["created", "created_count", "inserted"]) ?? 0,
  );
  const updatedCount = Math.trunc(
    pickNumber(sources, ["updated", "updated_count"]) ?? 0,
  );
  const totalCount = Math.trunc(
    pickNumber(sources, ["total_rows", "total", "total_count", "total_items"]) ??
      successCount + failedCount + warningCount + skippedCount,
  );

  const failedIssues = failedRows.map((row, index) => normalizeCommonIssue(row, index, "error"));
  const warningIssues = warningRows.map((row, index) => normalizeCommonIssue(row, index, "warning"));
  const skippedIssues = skippedRows.map((row, index) => normalizeCommonIssue(row, index, "skipped"));

  return {
    totalCount,
    successCount,
    failedCount,
    warningCount,
    skippedCount,
    updatedCount,
    createdCount,
    issues: dedupeIssues([...failedIssues, ...warningIssues, ...skippedIssues]),
    items: [
      ...successfulRows.map((row, index) => {
        const record = asRecord(row);
        return {
          status: "success" as const,
          row: readRow(record, index + 1),
          nationalCode: readString(record, ["national_code", "nationalCode"]),
          name: readString(record, ["name", "full_name"]),
        };
      }),
      ...failedIssues.map(issueToItem),
      ...warningIssues.map(issueToItem),
      ...skippedIssues.map(issueToItem),
    ],
  };
}

function classifyZipDetail(rawDetail: unknown, index: number): ImportResultItem {
  const detail = asRecord(rawDetail);
  const errorDetails = asArray(detail.error_details);
  const warningDetails = asArray(detail.warning_details);
  const errorCount = toOptionalNumber(detail.errors) ?? errorDetails.length;
  const warningCount = toOptionalNumber(detail.warnings) ?? warningDetails.length;
  let status = normalizeStatus(detail.status);

  if (status === "success" && errorCount > 0) status = "warning";
  if (!status && errorCount > 0) status = "error";
  if (!status && warningCount > 0) status = "warning";
  status ??= "success";

  return {
    status,
    row: readRow(detail, index + 1),
    nationalCode: readString(detail, ["national_code", "nationalCode"]),
    name: readString(detail, ["file", "filename", "name", "folder"]),
    reason: readString(detail, ["error_reason", "error", "reason", "message"]),
  };
}

function normalizeZipDetailIssues(details: unknown[]): ImportResultIssue[] {
  const issues: ImportResultIssue[] = [];

  details.forEach((rawDetail, detailIndex) => {
    const detail = asRecord(rawDetail);
    const item = classifyZipDetail(rawDetail, detailIndex);
    const errorDetails = asArray(detail.error_details);
    const warningDetails = asArray(detail.warning_details);

    errorDetails.forEach((rawError, errorIndex) => {
      const error = asRecord(rawError);
      issues.push({
        row: item.row,
        nationalCode: item.nationalCode,
        name: readString(error, ["file", "filename", "name"]) ?? item.name,
        reason:
          readString(error, ["error_reason", "error", "reason", "message"]) ??
          `خطای تصویر شماره ${errorIndex + 1}`,
        status: "error",
      });
    });

    warningDetails.forEach((rawWarning, warningIndex) => {
      const warning = asRecord(rawWarning);
      issues.push({
        row: item.row,
        nationalCode: item.nationalCode,
        name: readString(warning, ["file", "filename", "name"]) ?? item.name,
        reason:
          readString(warning, ["warning", "reason", "message"]) ??
          `هشدار شماره ${warningIndex + 1}`,
        status: "warning",
      });
    });

    if (errorDetails.length === 0 && warningDetails.length === 0 && item.status !== "success") {
      issues.push({
        row: item.row,
        nationalCode: item.nationalCode,
        name: item.name,
        reason:
          item.reason ??
          (item.status === "warning"
            ? "این مورد با هشدار پردازش شد."
            : item.status === "skipped"
              ? "این مورد نادیده گرفته شد."
              : "پردازش این مورد ناموفق بود."),
        status: item.status,
      });
    }
  });

  return issues;
}

function normalizeZipResult(
  sourceResult: UnknownRecord,
  sourceSummary: UnknownRecord,
): NormalizedCounts {
  const report = asRecord(sourceResult.report);
  const result = Object.keys(report).length ? report : sourceResult;
  const summary = Object.keys(asRecord(report.summary)).length
    ? asRecord(report.summary)
    : sourceSummary;
  const faceStats = {
    ...asRecord(summary.face_stats),
    ...asRecord(sourceResult.face_stats),
    ...asRecord(result.face_stats),
  };

  const details = asArray(result.details ?? result.items ?? sourceResult.details);
  const topLevelErrors = asArray(result.errors ?? sourceResult.errors);
  const topLevelWarnings = asArray(result.warnings ?? sourceResult.warnings);
  const skippedItems = asArray(
    result.skipped_folders ?? result.skipped ?? sourceResult.skipped_folders ?? sourceResult.skipped,
  );

  const detailItems = details.map(classifyZipDetail);
  const classifiedSuccess = detailItems.filter((item) => item.status === "success").length;
  const classifiedErrors = detailItems.filter((item) => item.status === "error").length;
  const classifiedWarnings = detailItems.filter((item) => item.status === "warning").length;
  const classifiedSkipped = detailItems.filter((item) => item.status === "skipped").length;
  const sources = [summary, result, sourceResult, faceStats];

  const failedCount = Math.trunc(
    pickNumber(sources, ["total_failed", "total_errors", "failed_items", "failed_count", "errors"]) ??
      Math.max(topLevelErrors.length, classifiedErrors),
  );
  const warningCount = Math.trunc(
    pickNumber(sources, ["warning_items", "warning_count", "total_warnings", "warnings"]) ??
      Math.max(topLevelWarnings.length, classifiedWarnings),
  );
  const skippedCount = Math.trunc(
    pickNumber(sources, ["skipped_items", "skipped_count", "skipped_folders", "skipped_unknown_name"]) ??
      Math.max(skippedItems.length, classifiedSkipped),
  );
  const successCount = Math.trunc(
    pickNumber(sources, [
      "qdrant_enrolled_count",
      "qdrant_enrolled",
      "enrolled",
      "successful_items",
      "successful_count",
      "success_count",
    ]) ?? classifiedSuccess,
  );
  const totalCount = Math.trunc(
    pickNumber(sources, ["total_images_in_zip", "total_items", "total_count", "total"]) ??
      Math.max(details.length + skippedItems.length, successCount + failedCount + warningCount + skippedCount),
  );

  const detailIssues = normalizeZipDetailIssues(details);
  const errorIssues = topLevelErrors.map((item, index) => normalizeCommonIssue(item, index, "error"));
  const warningIssues = topLevelWarnings.map((item, index) => normalizeCommonIssue(item, index, "warning"));
  const skippedIssues = skippedItems.map((item, index) => normalizeCommonIssue(item, index, "skipped"));
  const issues = dedupeIssues([...errorIssues, ...detailIssues, ...warningIssues, ...skippedIssues]).slice(0, 500);

  const extraItems = [
    ...errorIssues.map(issueToItem),
    ...warningIssues.map(issueToItem),
    ...skippedIssues.map(issueToItem),
  ];

  return {
    totalCount,
    successCount,
    failedCount,
    warningCount,
    skippedCount,
    updatedCount: 0,
    createdCount: successCount,
    issues,
    items: [...detailItems, ...extraItems],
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
    status: resolveSummaryStatus(normalized),
    fileName: input.fileName,
    fileSize: input.fileSize,
    createdAt: new Date().toISOString(),
    ...normalized,
    message:
      readString(result, ["message", "detail"]) ??
      readString(asRecord(result.report), ["message"]) ??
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
    const parsed = JSON.parse(raw) as Partial<ImportResultSummary>;
    const successCount = Math.max(0, Number(parsed.successCount) || 0);
    const failedCount = Math.max(0, Number(parsed.failedCount) || 0);
    const warningCount = Math.max(0, Number(parsed.warningCount) || 0);
    const skippedCount = Math.max(0, Number(parsed.skippedCount) || 0);
    const totalCount = Math.max(
      0,
      Number(parsed.totalCount) || successCount + failedCount + warningCount + skippedCount,
    );
    return {
      id: typeof parsed.id === "string" ? parsed.id : `${Date.now()}-stored`,
      type: parsed.type === "zip" ? "zip" : "excel",
      status:
        parsed.status === "success" || parsed.status === "partial" || parsed.status === "failed"
          ? parsed.status
          : resolveSummaryStatus({ successCount, failedCount, warningCount, skippedCount, totalCount }),
      fileName: typeof parsed.fileName === "string" ? parsed.fileName : "فایل واردشده",
      fileSize: Math.max(0, Number(parsed.fileSize) || 0),
      createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : new Date().toISOString(),
      totalCount,
      successCount,
      failedCount,
      warningCount,
      skippedCount,
      updatedCount: Math.max(0, Number(parsed.updatedCount) || 0),
      createdCount: Math.max(0, Number(parsed.createdCount) || 0),
      message: typeof parsed.message === "string" ? parsed.message : undefined,
      issues: Array.isArray(parsed.issues) ? parsed.issues : [],
      items: Array.isArray(parsed.items) ? parsed.items : [],
      rawResult: parsed.rawResult,
    };
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}
