import { isRecord, unwrapApiError } from "./apiError";

export type PersonnelImageResultStatus = "success" | "partial" | "failed";

export type PersonnelImageResultItem = {
  index: number;
  fileName: string;
  success: boolean;
  failureCode?: string | null;
  failureMessage?: string | null;
};

export type PersonnelImageResultSummary = {
  status: PersonnelImageResultStatus;
  totalCount: number;
  successCount: number;
  failedCount: number;
  items: PersonnelImageResultItem[];
};

type NormalizePersonnelImageResultOptions = {
  expectedTotal?: number;
  fileNames?: string[];
};

const toCount = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : null;
};

const unwrapResultRecord = (value: unknown): Record<string, unknown> | null => {
  const payload = unwrapApiError(value);
  if (!isRecord(payload)) return null;

  if (isRecord(payload.detail)) {
    const detail = payload.detail;
    if (
      Array.isArray(detail.results) ||
      toCount(detail.total_success) !== null ||
      toCount(detail.total_failed) !== null
    ) {
      return detail;
    }
  }

  return payload;
};

export const hasPersonnelImageResult = (value: unknown): boolean => {
  const record = unwrapResultRecord(value);
  if (!record) return false;
  return (
    Array.isArray(record.results) ||
    Array.isArray(record.images) ||
    (isRecord(record.personnel) && Array.isArray(record.personnel.images)) ||
    toCount(record.total_success) !== null ||
    toCount(record.total_failed) !== null
  );
};

export const normalizePersonnelImageResult = (
  value: unknown,
  options: NormalizePersonnelImageResultOptions = {},
): PersonnelImageResultSummary | null => {
  const record = unwrapResultRecord(value);
  if (!record) return null;

  const fileNames = options.fileNames ?? [];
  const rawResults = Array.isArray(record.results) ? record.results : [];
  const parsedItems: PersonnelImageResultItem[] = rawResults.map((rawItem, index) => {
    const item = isRecord(rawItem) ? rawItem : {};
    return {
      index,
      fileName: fileNames[index] || `تصویر ${index + 1}`,
      success: item.success === true,
      failureCode:
        typeof item.failure_code === "string" ? item.failure_code : null,
      failureMessage:
        typeof item.failure_message === "string" && item.failure_message.trim()
          ? item.failure_message.trim()
          : null,
    };
  });

  const explicitSuccess = toCount(record.total_success);
  const explicitFailed = toCount(record.total_failed);
  const images = Array.isArray(record.images)
    ? record.images
    : isRecord(record.personnel) && Array.isArray(record.personnel.images)
      ? record.personnel.images
      : null;

  let successCount =
    explicitSuccess ??
    (rawResults.length
      ? parsedItems.filter((item) => item.success).length
      : images?.length ?? 0);

  const inferredTotal =
    (explicitSuccess ?? 0) + (explicitFailed ?? 0) ||
    rawResults.length ||
    images?.length ||
    0;
  const expectedTotal = Math.max(0, options.expectedTotal ?? inferredTotal);

  let failedCount =
    explicitFailed ??
    (rawResults.length
      ? parsedItems.filter((item) => !item.success).length
      : Math.max(0, expectedTotal - successCount));

  const totalCount = Math.max(expectedTotal, successCount + failedCount);
  successCount = Math.min(successCount, totalCount);
  failedCount = Math.max(failedCount, totalCount - successCount);

  const items = [...parsedItems];
  const missingFailureItems = Math.max(
    0,
    failedCount - items.filter((item) => !item.success).length,
  );
  for (let offset = 0; offset < missingFailureItems; offset += 1) {
    const index = items.length;
    items.push({
      index,
      fileName: fileNames[index] || `تصویر ${index + 1}`,
      success: false,
      failureCode: "result_not_returned",
      failureMessage:
        "این تصویر ثبت نشد، اما سرور دلیل جداگانه‌ای برای آن برنگرداند.",
    });
  }

  const status: PersonnelImageResultStatus =
    successCount === 0 && failedCount > 0
      ? "failed"
      : failedCount > 0
        ? "partial"
        : "success";

  return {
    status,
    totalCount,
    successCount,
    failedCount,
    items,
  };
};
