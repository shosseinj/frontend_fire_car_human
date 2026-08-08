const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export type PlateLogNumberLike = {
  plate_number?: string | null;
  plate_full_number?: string | null;
};

export const toEnglishPlateDigits = (value: string) =>
  value
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));

export const toPersianPlateDigits = (value: string) =>
  toEnglishPlateDigits(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);

export const getPlateLogNumber = (row?: PlateLogNumberLike | null) =>
  row?.plate_number?.trim() || row?.plate_full_number?.trim() || "";

/**
 * Canonical comparison/search form for Iranian plate values.
 * It intentionally removes visual separators and the optional "ایران" label,
 * while normalizing Persian/Arabic digits and Arabic letter variants.
 */
export const normalizeIranianPlateSearch = (value: unknown): string => {
  const compact = toEnglishPlateDigits(String(value ?? ""))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ایران/gi, "")
    .replace(/[\s\-_/.,،٫]+/g, "")
    .replace(/\u0640/g, "")
    .replace(/[\u200c\u200d]/g, "")
    .trim()
    .toLocaleLowerCase("fa-IR");

  // People often type the visual right-to-left order as
  // "ایران 67 12 ب 345". Convert that to the canonical data order.
  const visualOrder = compact.match(/^(\d{2})(\d{2})([A-Za-zآ-ی]{1,3})(\d{3})$/);
  if (visualOrder) {
    return `${visualOrder[2]}${visualOrder[3]}${visualOrder[4]}${visualOrder[1]}`;
  }

  return compact;
};

export const parseIranianPlate = (value?: string | null) => {
  const normalized = normalizeIranianPlateSearch(value).replace(/[^0-9A-Za-zآ-ی]/g, "");
  const match = normalized.match(/^(\d{2})([A-Za-zآ-ی]{1,3})(\d{3})(\d{2})$/);
  if (!match) return null;

  return {
    left: match[1],
    letter: match[2],
    middle: match[3],
    region: match[4],
    normalized,
  };
};
