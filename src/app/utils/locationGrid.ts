import { formatBrowserLocalDateTime } from "./dateUtils";

interface LegacyEffectiveSettingsSummary {
  enable_processing: boolean;
  process_fire: boolean;
  process_plate: boolean;
  margin_level: number;
  draw_box: boolean;
  draw_face: boolean;
  draw_skeleton: boolean;
  draw_zones: boolean;
  face_rec_score: number;
  face_det_score: number;
  human_det_score: number;
  confirmation_threshold: number;
}

export const EMPTY_CELL = "—";
export const GLOBAL_SETTING_LABEL = "استفاده از تنظیمات عمومی";

export function formatLocalDateTime(value: unknown): string {
  return formatBrowserLocalDateTime(value, { placeholder: EMPTY_CELL });
}

export function formatNullableText(value: unknown): string {
  if (value === null || value === undefined || value === "") return EMPTY_CELL;
  return String(value);
}

export function formatBoolean(value: unknown): string {
  if (value === null || value === undefined) return EMPTY_CELL;
  return value ? "فعال" : "غیرفعال";
}

export function formatInheritedBoolean(value: unknown): string {
  if (value === null || value === undefined) return GLOBAL_SETTING_LABEL;
  return value ? "فعال" : "غیرفعال";
}

export function formatScore(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return GLOBAL_SETTING_LABEL;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : EMPTY_CELL;
}

export function maskCameraUrl(value: unknown): string {
  if (typeof value !== "string" || !value) return EMPTY_CELL;
  try {
    const url = new URL(value);
    if (!url.username && !url.password) return value;
    const username = url.username ? "***" : "";
    const password = url.password ? ":***" : "";
    return `${url.protocol}//${username}${password}@${url.host}${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value.replace(/^(\w+:\/\/)[^/@\s]+@/i, "$1***:***@");
  }
}

export function formatEffectiveSettings(
  value: LegacyEffectiveSettingsSummary | null | undefined,
): string {
  if (!value) return EMPTY_CELL;
  const safeScore = (score: unknown) => {
    const numeric = Number(score);
    return Number.isFinite(numeric) ? numeric.toFixed(2) : EMPTY_CELL;
  };
  return [
    `پردازش: ${value.enable_processing ? "فعال" : "غیرفعال"}`,
    `حریق: ${value.process_fire ? "فعال" : "غیرفعال"}`,
    `پلاک: ${value.process_plate ? "فعال" : "غیرفعال"}`,
    `حاشیه: ${formatNullableText(value.margin_level)}`,
    `تشخیص چهره: ${safeScore(value.face_det_score)}`,
    `شناسایی چهره: ${safeScore(value.face_rec_score)}`,
    `تشخیص انسان: ${safeScore(value.human_det_score)}`,
    `آستانه تأیید نهایی: ${safeScore(value.confirmation_threshold)}`,
  ].join(" | ");
}
