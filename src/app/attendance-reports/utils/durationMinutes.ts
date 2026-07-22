export type MinuteDurationValue = number | string | null | undefined;

const normalizeDigits = (value: string): string =>
  value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

export const normalizeMinuteDuration = (
  value: MinuteDurationValue,
): number => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  }

  if (typeof value !== "string") return 0;

  const normalized = normalizeDigits(value.trim());
  if (!normalized) return 0;

  const clockMatch = normalized.match(
    /^(-)?(\d+):([0-5]?\d)(?::([0-5]?\d(?:\.\d+)?))?$/,
  );
  if (clockMatch) {
    if (clockMatch[1]) return 0;

    const hours = Number(clockMatch[2]);
    const minutes = Number(clockMatch[3]);
    const seconds = Number(clockMatch[4] ?? 0);
    if (![hours, minutes, seconds].every(Number.isFinite)) return 0;

    return Math.max(0, Math.round(hours * 60 + minutes + seconds / 60));
  }

  const numericMinutes = Number(normalized);
  return Number.isFinite(numericMinutes)
    ? Math.max(0, Math.round(numericMinutes))
    : 0;
};

export const formatMinuteDuration = (
  value: MinuteDurationValue,
): string => {
  const totalMinutes = normalizeMinuteDuration(value);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};
