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
