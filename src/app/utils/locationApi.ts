import type { PaginatedResponse, Point } from "../types/location";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

type ItemParser<T> = (item: unknown) => T | null;

const toParser = <T>(parser: ItemParser<T> | ((item: unknown) => item is T)): ItemParser<T> =>
  (item) => {
    const result = parser(item);
    return typeof result === "boolean" ? (result ? item as T : null) : result;
  };

export const parsePaginatedResponse = <T>(
  value: unknown,
  parser: ItemParser<T> | ((item: unknown) => item is T),
): PaginatedResponse<T> => {
  const parseItem = toParser(parser);
  const sourceItems = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.items)
      ? value.items
      : [];
  const items = sourceItems
    .map(parseItem)
    .filter((item): item is T => item !== null);
  const hasCount = isRecord(value) && typeof value.count === "number" && Number.isFinite(value.count);
  const hasTotal = isRecord(value) && typeof value.total === "number" && Number.isFinite(value.total);
  const count = hasCount ? Math.max(0, Math.trunc(value.count as number)) : items.length;
  const total = hasTotal ? Math.max(0, Math.trunc(value.total as number)) : count;
  return { items, count, total, totalKnown: hasTotal || hasCount };
};


export const parsePaginatedHttpResponse = <T>(
  response: Response,
  value: unknown,
  parser: ItemParser<T> | ((item: unknown) => item is T),
): PaginatedResponse<T> => {
  const page = parsePaginatedResponse(value, parser);
  const rawHeaderTotal = response.headers.get("x-total-count");
  const headerTotal = rawHeaderTotal === null ? Number.NaN : Number(rawHeaderTotal);
  return Number.isFinite(headerTotal)
    ? { ...page, total: Math.max(0, Math.trunc(headerTotal)), totalKnown: true }
    : page;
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

export const serializePolygonPoints = (points: Point[]): number[][] => {
  if (points.length < 3) {
    throw new Error("برای ثبت ناحیه حداقل سه نقطه لازم است.");
  }
  if (points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
    throw new Error("مختصات ناحیه معتبر نیست.");
  }
  return points.map((point) => [point.x, point.y]);
};

export const serializePolygon = (points: Point[]): string =>
  JSON.stringify(serializePolygonPoints(points));

export const parsePolygonPoints = (value: string | null | undefined): number[][] | null => {
  const points = parsePolygonJson(value);
  return points.length >= 3 ? serializePolygonPoints(points) : null;
};

export const nullableTrimmed = (value: FormDataEntryValue | null): string | null => {
  const text = typeof value === "string" ? value.trim() : "";
  return text || null;
};
