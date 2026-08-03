export type ApiListEnvelope<T> = {
  items?: T[];
  data?: T[];
  results?: T[];
  records?: T[];
  cameras?: T[];
  sections?: T[];
  buildings?: T[];
  rooms?: T[];
  users?: T[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function normalizeApiList<T>(
  payload: unknown,
  preferredKeys: Array<keyof ApiListEnvelope<T>> = [],
): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!isRecord(payload)) return [];

  const keys: Array<keyof ApiListEnvelope<T>> = [
    ...preferredKeys,
    "items",
    "data",
    "results",
    "records",
    "cameras",
    "sections",
    "buildings",
    "rooms",
    "users",
  ];

  for (const key of keys) {
    const value = payload[key];
    if (Array.isArray(value)) return value as T[];
  }

  return [];
}

export type ApiPaginatedList<T> = {
  items: T[];
  total: number;
  /** True only when the response body/header supplied an authoritative total. */
  totalKnown: boolean;
};

const toFiniteCount = (value: unknown): number | null => {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : null;
};

/**
 * Normalizes list payloads while preserving existing array contracts.
 * Paginated array endpoints expose their filtered total through X-Total-Count;
 * envelope endpoints can continue returning total/count in the JSON body.
 */
export function normalizeApiPage<T>(
  response: Response,
  payload: unknown,
  preferredKeys: Array<keyof ApiListEnvelope<T>> = [],
): ApiPaginatedList<T> {
  const items = normalizeApiList<T>(payload, preferredKeys);
  const record = isRecord(payload) ? payload : null;
  const suppliedTotal =
    toFiniteCount(response.headers.get("x-total-count")) ??
    toFiniteCount(record?.total) ??
    toFiniteCount(record?.total_count) ??
    toFiniteCount(record?.count);
  return {
    items,
    total: suppliedTotal ?? items.length,
    totalKnown: suppliedTotal !== null,
  };
}
