import type { PaginatedResponse, Point } from "../types/location";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parsePaginatedResponse = <T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): PaginatedResponse<T> => {
  if (!isRecord(value)) return { items: [], count: 0, total: 0 };
  const items = Array.isArray(value.items) ? value.items.filter(isItem) : [];
  const count = typeof value.count === "number" && Number.isFinite(value.count)
    ? Math.max(0, Math.trunc(value.count))
    : items.length;
  const total = typeof value.total === "number" && Number.isFinite(value.total)
    ? Math.max(0, Math.trunc(value.total))
    : count;
  return { items, count, total };
};

const isPolygonTuple = (value: unknown): value is [number, number] =>
  Array.isArray(value) &&
  value.length === 2 &&
  typeof value[0] === "number" &&
  Number.isFinite(value[0]) &&
  typeof value[1] === "number" &&
  Number.isFinite(value[1]);

export const parsePolygonJson = (value: string | null | undefined): Point[] => {
  if (!value?.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed) || !parsed.every(isPolygonTuple)) return [];
    return parsed.map(([x, y]) => ({ x, y }));
  } catch {
    return [];
  }
};

export const serializePolygon = (points: Point[]): string => {
  if (points.length < 3) {
    throw new Error("برای ثبت ناحیه حداقل سه نقطه لازم است.");
  }
  if (points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
    throw new Error("مختصات ناحیه معتبر نیست.");
  }
  return JSON.stringify(points.map((point) => [point.x, point.y]));
};

export const nullableTrimmed = (value: FormDataEntryValue | null): string | null => {
  const text = typeof value === "string" ? value.trim() : "";
  return text || null;
};
