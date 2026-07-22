export type PersonnelIdentityOption = {
  id: number;
  national_code?: string | null;
  personnel_code?: string | null;
  code?: string | null;
};

export type LogPersonIdentity = {
  personnelId: number | null;
  personCode: string | null;
};

type UnknownRecord = Record<string, unknown>;

const UNKNOWN_PERSON_TOKENS = new Set([
  "",
  "unknown",
  "unknown person",
  "none",
  "null",
  "undefined",
  "ناشناس",
  "فرد ناشناس",
  "مهمان/ناشناس",
]);

const toRecord = (value: unknown): UnknownRecord | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;

const toLatinDigits = (value: string): string =>
  value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

const normalizeText = (value: unknown): string | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const normalized = toLatinDigits(String(value)).trim();
  return normalized || null;
};

const normalizePersonCode = (value: unknown): string | null => {
  const normalized = normalizeText(value);
  if (!normalized) return null;

  const comparable = normalized.toLocaleLowerCase("en-US").replace(/\s+/g, " ");
  if (
    UNKNOWN_PERSON_TOKENS.has(comparable) ||
    comparable.startsWith("unknown") ||
    comparable.includes("ناشناس")
  ) {
    return null;
  }

  return normalized;
};

const toPositiveInteger = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value !== "string" || !/^\d+$/.test(toLatinDigits(value.trim()))) return null;
  const parsed = Number(toLatinDigits(value.trim()));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const firstPersonCode = (...values: unknown[]): string | null => {
  for (const value of values) {
    const normalized = normalizePersonCode(value);
    if (normalized) return normalized;
  }
  return null;
};

const firstPersonnelId = (...values: unknown[]): number | null => {
  for (const value of values) {
    const normalized = toPositiveInteger(value);
    if (normalized) return normalized;
  }
  return null;
};

export function extractLogPersonIdentity(log: unknown): LogPersonIdentity | null {
  const record = toRecord(log);
  if (!record) return null;

  const personRecord = toRecord(record.person);
  const personnelRecord = toRecord(record.personnel);

  const personnelId = firstPersonnelId(
    record.personnel_id,
    record.person_id,
    personnelRecord?.id,
    personnelRecord?.personnel_id,
    personRecord?.id,
    personRecord?.personnel_id,
  );

  const personCode = firstPersonCode(
    record.national_code,
    record.person_code,
    record.personnel_code,
    personnelRecord?.national_code,
    personnelRecord?.person_code,
    personnelRecord?.personnel_code,
    personnelRecord?.code,
    personRecord?.national_code,
    personRecord?.person_code,
    personRecord?.personnel_code,
    personRecord?.code,
    typeof record.person === "object" ? null : record.person,
  );

  if (personnelId === null && personCode === null) return null;
  return { personnelId, personCode };
}

const getPersonnelCode = (personnel: PersonnelIdentityOption): string | null =>
  firstPersonCode(personnel.national_code, personnel.personnel_code, personnel.code);

export function matchLogPersonToPersonnel(
  log: unknown,
  personnelList: readonly PersonnelIdentityOption[],
): number {
  const identity = extractLogPersonIdentity(log);
  if (!identity) return 0;

  if (identity.personnelId !== null) {
    const byId = personnelList.find((personnel) => personnel.id === identity.personnelId);
    if (byId) return byId.id;
  }

  if (identity.personCode !== null) {
    const normalizedCode = normalizePersonCode(identity.personCode);
    const byCode = personnelList.find(
      (personnel) => getPersonnelCode(personnel) === normalizedCode,
    );
    if (byCode) return byCode.id;
  }

  return 0;
}

export function resolvePersonSelection(params: {
  log: unknown;
  personnelList: readonly PersonnelIdentityOption[];
  currentSelection: number;
  userChangedSelection: boolean;
}): number {
  if (params.userChangedSelection) return params.currentSelection;
  return matchLogPersonToPersonnel(params.log, params.personnelList);
}
