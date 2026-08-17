import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { normalizeMinuteDuration } from "../utils/durationMinutes";
import {
  DEFAULT_CHECK_IN_FILTERS,
  buildDetectionLogFilterQuery,
  type CheckInFilters,
} from "../utils/checkInFilters";

export type DetectionLog = {
  id: number;
  person: string;
  confidence: number | null;
  detection_time: string;
  face_image_url: string | null;
  face_image_path?: string | null;
  face_thumbnail?: string | null;
  body_image_url?: string | null;
  body_image_path?: string | null;
  body_thumbnail?: string | null;
  full_frame_url?: string | null;
  full_frame_path?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  video_url: string | null;
  video_path?: string | null;
  ref_img_id: number | null;
  fname: string | null;
  lname: string | null;
  full_name: string | null;
  room_id: number | null;
  access_granted: boolean | null;
  counts_for_attendance: boolean;
  illegal_presence_minutes?: number | string | null;
  building_name?: string | null;
  section_name?: string | null;
  camera_name?: string | null;
  unknown_faces_path?: string | null;
  log_type?: string | null;
  room_name?: string | null;
  created_at?: string;
  updated_at?: string;
  media_finalized_at?: string | null;
  created_by_username?: string | null;
  updated_by_username?: string | null;
};

export type ReportData = {
  id: number;
  person: string;
  full_name: string | null;
  confidence: number | null;
  face_image_url: string | null;
  face_image_path?: string | null;
  face_thumbnail?: string | null;
  body_image_url?: string | null;
  body_image_path?: string | null;
  body_thumbnail?: string | null;
  full_frame_url?: string | null;
  full_frame_path?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  video_url: string | null;
  video_path?: string | null;
  detection_time: string;
  building_name: string | null;
  section_name: string | null;
  camera_name: string | null;
  room_id: number | null;
  access_granted: boolean | null;
  counts_for_attendance: boolean;
  illegal_presence_minutes: number;
  ref_img_id: number | null;
  log_type?: string | null;
  unknown_faces_path?: string | null;
  room_name?: string | null;
  created_at?: string;
  updated_at?: string;
  media_finalized_at?: string | null;
  created_by_username?: string | null;
  updated_by_username?: string | null;
};

type CheckInCacheEntry = {
  data: ReportData[];
  updatedAt: number;
};

type CheckInInflightEntry = {
  promise: Promise<ReportData[]>;
  controller: AbortController;
};

type LoadCheckInReportsOptions = {
  force?: boolean;
  signal?: AbortSignal;
  source?: "page" | "prefetch" | "refresh";
};

const CHECK_IN_CACHE_TTL_MS = 60_000;
const CHECK_IN_CACHE_MAX_ENTRIES = 8;
const CHECK_IN_CACHE = new Map<string, CheckInCacheEntry>();
const CHECK_IN_INFLIGHT = new Map<string, CheckInInflightEntry>();

const runtimeNow = (): number =>
  typeof performance !== "undefined" ? performance.now() : Date.now();

const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === "AbortError";

const createAbortError = (): DOMException =>
  new DOMException("The operation was aborted.", "AbortError");

const waitForSharedRequest = <T>(
  promise: Promise<T>,
  signal?: AbortSignal,
): Promise<T> => {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(createAbortError());

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      cleanup();
      reject(createAbortError());
    };
    const cleanup = () => signal.removeEventListener("abort", onAbort);

    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (error) => {
        cleanup();
        reject(error);
      },
    );
  });
};

export const buildCheckInReportsKey = (filters: CheckInFilters): string => {
  const params = buildDetectionLogFilterQuery(filters, { skip: 0, limit: 1000 });
  return buildUrl(`${URLs.fastapi.logs}/filter`, params);
};

const rememberCheckInReports = (key: string, data: ReportData[]) => {
  CHECK_IN_CACHE.delete(key);
  CHECK_IN_CACHE.set(key, { data, updatedAt: Date.now() });

  while (CHECK_IN_CACHE.size > CHECK_IN_CACHE_MAX_ENTRIES) {
    const oldestKey = CHECK_IN_CACHE.keys().next().value as string | undefined;
    if (!oldestKey) break;
    CHECK_IN_CACHE.delete(oldestKey);
  }
};

export const getCachedCheckInReports = (
  filters: CheckInFilters,
): ReportData[] | null => CHECK_IN_CACHE.get(buildCheckInReportsKey(filters))?.data ?? null;

export const invalidateCheckInReports = (filters?: CheckInFilters): void => {
  if (filters) {
    CHECK_IN_CACHE.delete(buildCheckInReportsKey(filters));
    return;
  }
  CHECK_IN_CACHE.clear();
};

const convertToReportData = (log: DetectionLog): ReportData => {
  const normalized: ReportData = {
    id: log.id,
    person: log.person || "Unknown",
    full_name: log.full_name || null,
    confidence: log.confidence,
    face_image_url: log.face_image_url,
    face_image_path: log.face_image_path || null,
    face_thumbnail: log.face_thumbnail || null,
    body_image_url: log.body_image_url || null,
    body_image_path: log.body_image_path || null,
    body_thumbnail: log.body_thumbnail || null,
    full_frame_url: log.full_frame_url || null,
    full_frame_path: log.full_frame_path || null,
    image_url: log.image_url || null,
    image_path: log.image_path || null,
    video_url: log.video_url,
    video_path: log.video_path || null,
    detection_time: log.detection_time,
    building_name: log.building_name || null,
    section_name: log.section_name || null,
    camera_name: log.camera_name || null,
    room_id: log.room_id ?? null,
    access_granted: log.access_granted ?? null,
    counts_for_attendance: log.counts_for_attendance ?? true,
    illegal_presence_minutes: normalizeMinuteDuration(log.illegal_presence_minutes),
    ref_img_id: log.ref_img_id ?? null,
    log_type: log.log_type || null,
    unknown_faces_path: log.unknown_faces_path || null,
    room_name: log.room_name || null,
    created_at: log.created_at,
    updated_at: log.updated_at,
    media_finalized_at: log.media_finalized_at ?? null,
    created_by_username: log.created_by_username || null,
    updated_by_username: log.updated_by_username || null,
  };

  return normalized;
};

const reportDevelopmentTimings = (details: {
  source: string;
  rows: number;
  responseBytes: number | null;
  headersMs: number;
  payloadMs: number;
  transformMs: number;
  totalMs: number;
}) => {
  const runtimeProcess = (globalThis as typeof globalThis & {
    process?: { env?: { NODE_ENV?: string } };
  }).process;
  if (runtimeProcess?.env?.NODE_ENV === "production") return;
  console.info("[CheckIn performance]", details);
};

export const loadCheckInReports = async (
  filters: CheckInFilters,
  options: LoadCheckInReportsOptions = {},
): Promise<ReportData[]> => {
  const { force = false, signal, source = "page" } = options;
  const key = buildCheckInReportsKey(filters);
  const cached = CHECK_IN_CACHE.get(key);

  if (!force && cached && Date.now() - cached.updatedAt < CHECK_IN_CACHE_TTL_MS) {
    return cached.data;
  }

  if (force) {
    CHECK_IN_CACHE.delete(key);
    const existing = CHECK_IN_INFLIGHT.get(key);
    existing?.controller.abort();
    CHECK_IN_INFLIGHT.delete(key);
  }

  const existing = CHECK_IN_INFLIGHT.get(key);
  if (existing && !existing.controller.signal.aborted) {
    return waitForSharedRequest(existing.promise, signal);
  }
  if (existing) CHECK_IN_INFLIGHT.delete(key);

  const controller = new AbortController();
  let entry: CheckInInflightEntry;

  const request = (async () => {
    const startedAt = runtimeNow();
    const response = await authFetch(key, {
      cache: "no-store",
      signal: controller.signal,
    });
    const headersAt = runtimeNow();

    let payload: unknown = [];
    try {
      payload = await response.json();
    } catch {
      payload = [];
    }
    const payloadAt = runtimeNow();

    if (!response.ok) {
      let errorDetail = "خطا در دریافت اطلاعات";
      if (
        payload &&
        typeof payload === "object" &&
        typeof (payload as { detail?: unknown }).detail === "string"
      ) {
        errorDetail = (payload as { detail: string }).detail;
      } else if (response.status === 500) {
        errorDetail = "خطای سرور داخلی. لطفاً با پشتیبانی تماس بگیرید.";
      }
      throw new Error(errorDetail);
    }

    const sourceRows = Array.isArray(payload) ? (payload as DetectionLog[]) : [];
    const reports = new Array<ReportData>(sourceRows.length);
    for (let index = 0; index < sourceRows.length; index += 1) {
      reports[index] = convertToReportData(sourceRows[index]);
    }
    const transformedAt = runtimeNow();

    rememberCheckInReports(key, reports);
    reportDevelopmentTimings({
      source,
      rows: reports.length,
      responseBytes: Number(response.headers.get("content-length")) || null,
      headersMs: Math.round((headersAt - startedAt) * 10) / 10,
      payloadMs: Math.round((payloadAt - headersAt) * 10) / 10,
      transformMs: Math.round((transformedAt - payloadAt) * 10) / 10,
      totalMs: Math.round((transformedAt - startedAt) * 10) / 10,
    });

    return reports;
  })().finally(() => {
    if (CHECK_IN_INFLIGHT.get(key) === entry) {
      CHECK_IN_INFLIGHT.delete(key);
    }
  });

  entry = { promise: request, controller };
  CHECK_IN_INFLIGHT.set(key, entry);

  try {
    return await waitForSharedRequest(request, signal);
  } catch (error) {
    if (signal?.aborted && !isAbortError(error)) throw createAbortError();
    throw error;
  }
};


export type CheckInReportsPage = {
  rows: ReportData[];
  total: number;
  totalKnown: boolean;
};

export const loadCheckInReportsPage = async (
  filters: CheckInFilters,
  pagination: {
    skip: number;
    limit: number;
    signal?: AbortSignal;
    search?: string;
    includeThumbnails?: boolean;
  },
): Promise<CheckInReportsPage> => {
  const url = buildUrl(
    `${URLs.fastapi.logs}/filter`,
    {
      ...buildDetectionLogFilterQuery(filters, {
        skip: pagination.skip,
        limit: pagination.limit,
      }),
      include_thumbnails: pagination.includeThumbnails ?? true,
      search: pagination.search || undefined,
    },
  );
  const response = await authFetch(url, {
    cache: "no-store",
    signal: pagination.signal,
  });

  let payload: unknown = [];
  try {
    payload = await response.json();
  } catch {
    payload = [];
  }

  if (!response.ok) {
    let errorDetail = "خطا در دریافت اطلاعات";
    if (
      payload &&
      typeof payload === "object" &&
      typeof (payload as { detail?: unknown }).detail === "string"
    ) {
      errorDetail = (payload as { detail: string }).detail;
    }
    throw new Error(errorDetail);
  }

  const sourceRows = Array.isArray(payload) ? (payload as DetectionLog[]) : [];
  const rows = sourceRows.map(convertToReportData);
  const rawTotalHeader = response.headers.get("X-Total-Count");
  const totalHeader = rawTotalHeader === null ? Number.NaN : Number(rawTotalHeader);

  const totalKnown = Number.isFinite(totalHeader) || rows.length < pagination.limit;
  return {
    rows,
    total: Number.isFinite(totalHeader)
      ? Math.max(0, totalHeader)
      : pagination.skip + rows.length,
    totalKnown,
  };
};

let defaultPrefetchPromise: Promise<ReportData[]> | null = null;

export const prefetchDefaultCheckInReports = (): Promise<ReportData[]> => {
  const cached = getCachedCheckInReports(DEFAULT_CHECK_IN_FILTERS);
  if (cached) return Promise.resolve(cached);
  if (defaultPrefetchPromise) return defaultPrefetchPromise;

  defaultPrefetchPromise = loadCheckInReports(DEFAULT_CHECK_IN_FILTERS, {
    source: "prefetch",
  }).finally(() => {
    defaultPrefetchPromise = null;
  });

  return defaultPrefetchPromise;
};
