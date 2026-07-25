export const PERSONNEL_CREATE_IMAGE_FIELD = "images" as const;
export const PERSONNEL_APPEND_IMAGE_FIELD = "files" as const;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

export const getPersonnelUploadedImageCount = (payload: unknown): number => {
  if (Array.isArray(payload)) return payload.length;

  const record = asRecord(payload);
  if (!record) return 0;

  if (
    typeof record.total_success === "number" &&
    Number.isFinite(record.total_success)
  ) {
    return Math.max(0, Math.trunc(record.total_success));
  }

  if (Array.isArray(record.images)) return record.images.length;

  const personnel = asRecord(record.personnel);
  if (personnel && Array.isArray(personnel.images)) {
    return personnel.images.length;
  }

  if (Array.isArray(record.results)) {
    return record.results.filter((item) => asRecord(item)?.success === true)
      .length;
  }

  return 0;
};
