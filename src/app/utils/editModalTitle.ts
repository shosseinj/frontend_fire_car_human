export const normalizeEditLabel = (value: unknown): string | null => {
  if (typeof value === "string") {
    const normalized = value.trim();
    if (!normalized || normalized === "[object Object]") return null;
    return normalized;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value.toLocaleString("fa-IR");
  }

  return null;
};

export const getEditRecordLabel = (
  candidates: readonly unknown[],
  recordId?: unknown,
  fallback = "رکورد انتخاب‌شده",
): string => {
  for (const candidate of candidates) {
    const normalized = normalizeEditLabel(candidate);
    if (normalized) return normalized;
  }

  const normalizedId = normalizeEditLabel(recordId);
  return normalizedId ? `شماره ${normalizedId}` : fallback;
};

export const buildEditModalTitle = (
  entityName: string,
  candidates: readonly unknown[],
  recordId?: unknown,
): string => `ویرایش ${entityName} «${getEditRecordLabel(candidates, recordId)}»`;
