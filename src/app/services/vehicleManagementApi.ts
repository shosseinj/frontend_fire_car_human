import { buildUrl, URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import type {
  CameraOption,
  CarPlate,
  FireLog,
  FireLogListFilters,
  FireLogPayload,
  CarPlatePayload,
  ModelExportJob,
  PlateLog,
  PlateLogPayload,
} from "../types/vehicleManagement";
import { normalizeApiList, normalizeApiPage, type ApiPaginatedList } from "../utils/apiResponse";
import { readApiResponseError } from "../utils/apiError";
import { fetchCameraRecords } from "./cameraApi";
import { getPlateLogNumber } from "../utils/plateLog";

async function request<T>(url: string, init?: RequestInit, fallback = "خطا در ارتباط با سرور"): Promise<T> {
  const response = await authFetch(url, init);
  if (!response.ok) throw await readApiResponseError(response, fallback);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function requestPage<T>(
  url: string,
  init: RequestInit | undefined,
  preferredKeys: Array<"items" | "data" | "results" | "records">,
  normalize: (value: unknown) => T,
  fallback: string,
): Promise<ApiPaginatedList<T>> {
  const response = await authFetch(url, init);
  if (!response.ok) throw await readApiResponseError(response, fallback);
  const payload = await response.json();
  const page = normalizeApiPage<unknown>(response, payload, preferredKeys);
  return { items: page.items.map(normalize), total: page.total, totalKnown: page.totalKnown };
}

async function requestMediaBlob(
  url: string,
  init?: RequestInit,
  fallback = "خطا در دریافت رسانه از سرور",
): Promise<Blob> {
  const response = await authFetch(url, {
    cache: "no-store",
    ...init,
  });
  if (!response.ok) throw await readApiResponseError(response, fallback);

  const blob = await response.blob();
  if (!blob.size) throw new Error("فایل رسانه‌ای دریافت‌شده خالی است.");
  return blob;
}

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {};

const nullableString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value : null;

const nullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const normalizeCarPlate = (value: CarPlate): CarPlate => {
  const record = asRecord(value);
  const createdAt = (record.created_at_utc ?? record.created_at ?? null) as string | null;
  const updatedAt = (record.updated_at_utc ?? record.updated_at ?? null) as string | null;
  const deletedAt = (record.deleted_at_utc ?? record.deleted_at ?? null) as string | null;
  return {
    ...value,
    created_at_utc: createdAt,
    updated_at_utc: updatedAt,
    deleted_at_utc: deletedAt,
    created_at: createdAt,
    updated_at: updatedAt,
    deleted_at: deletedAt,
  };
};

const normalizeCameraOption = (value: unknown): CameraOption | null => {
  const record = asRecord(value);
  const id = Number(record.id);
  const sourceUri = typeof record.source_uri === "string" ? record.source_uri.trim() : "";
  const sourceId = typeof record.source_id === "string" ? record.source_id.trim() : sourceUri;
  if (!Number.isInteger(id) || id <= 0 || !sourceUri || !sourceId) return null;
  return {
    id,
    source_uri: sourceUri,
    source_id: sourceId,
    camera_name: typeof record.camera_name === "string" ? record.camera_name : null,
    name: typeof record.name === "string" ? record.name : null,
  };
};

const normalizeFireLog = (value: unknown): FireLog => {
  const record = asRecord(value);
  const fireCount = Number(record.fire_count ?? 0);
  const smokeCount = Number(record.smoke_count ?? 0);
  const rawHazard = String(record.hazard_type ?? "").trim();
  const hazardType: FireLog["hazard_type"] =
    rawHazard === "fire" || rawHazard === "smoke" || rawHazard === "fire_smoke"
      ? rawHazard
      : rawHazard === "fire_and_smoke" || (fireCount > 0 && smokeCount > 0)
        ? "fire_smoke"
        : smokeCount > 0
          ? "smoke"
          : "fire";
  const fireConfidence = nullableNumber(record.fire_confidence);
  const smokeConfidence = nullableNumber(record.smoke_confidence);
  const confidence = nullableNumber(record.confidence) ??
    (fireConfidence === null && smokeConfidence === null
      ? null
      : Math.max(fireConfidence ?? 0, smokeConfidence ?? 0));
  const detectionTime = String(record.detection_time ?? record.time ?? "");
  return {
    ...(record as unknown as FireLog),
    id: Number(record.id),
    camera_id: String(record.camera_id ?? record.camera ?? ""),
    detection_time: detectionTime,
    hazard_type: hazardType,
    severity: String(record.severity ?? "medium") as FireLog["severity"],
    fire_confidence: fireConfidence,
    smoke_confidence: smokeConfidence,
    confidence,
    snapshot_url: nullableString(record.snapshot_url),
    video_url: nullableString(record.video_url),
    created_at: String(record.created_at ?? detectionTime),
    updated_at: String(record.updated_at ?? record.created_at ?? detectionTime),
  };
};

const normalizePlateLog = (value: unknown): PlateLog => {
  const record = asRecord(value);
  const detectionTime = String(record.detection_time ?? "");
  const plateNumber = getPlateLogNumber(record);
  return {
    ...(record as unknown as PlateLog),
    id: Number(record.id),
    plate_id: nullableNumber(record.plate_id),
    // Backend read models use plate_number. Keep plate_full_number populated as
    // the UI compatibility alias without losing the backend field.
    plate_number: nullableString(record.plate_number) ?? plateNumber,
    plate_full_number: plateNumber,
    raw_plate_text: nullableString(record.raw_plate_text),
    detection_time: detectionTime,
    camera_id: String(record.camera_id ?? ""),
    confidence: nullableNumber(record.confidence),
    direction: String(record.direction ?? "unknown") as PlateLog["direction"],
    source_type: String(record.source_type ?? "camera") as PlateLog["source_type"],
    snapshot_thumbnail: nullableString(record.snapshot_thumbnail),
    snap_shot_url: nullableString(record.snap_shot_url),
    snapshot_url: nullableString(record.snapshot_url),
    snapshot_path: nullableString(record.snapshot_path),
    snapshot_image_url: nullableString(record.snapshot_image_url),
    snapshot_image: nullableString(record.snapshot_image),
    video_url: nullableString(record.video_url),
    video_path: nullableString(record.video_path),
    plate_crop_path: nullableString(record.plate_crop_path),
    notes: nullableString(record.notes),
    is_verified: Boolean(record.is_verified),
    created_by_user_id: nullableNumber(record.created_by_user_id),
    verified_by_user_id: nullableNumber(record.verified_by_user_id),
    verified_at: nullableString(record.verified_at),
    created_at: String(record.created_at ?? detectionTime),
    updated_at: String(record.updated_at ?? record.created_at ?? detectionTime),
  };
};

export const modelExportsApi = {
  list: async (signal?: AbortSignal) => {
    const payload = await request<unknown>(URLs.fastapi.modelExports, { signal }, "خطا در دریافت خروجی‌های مدل");
    return normalizeApiList<ModelExportJob>(payload, ["items"]);
  },
  create: (payload: FormData) =>
    request<ModelExportJob>(
      URLs.fastapi.modelEngineExports,
      { method: "POST", body: payload },
      "خطا در ایجاد خروجی مدل",
    ),
  read: (id: string, signal?: AbortSignal) =>
    request<ModelExportJob>(URLs.fastapi.modelExportById(id), { signal }, "خطا در دریافت جزئیات خروجی مدل"),
};

export const carPlatesApi = {
  listPage: ({
    skip = 0,
    limit = 50,
    search,
    activeOnly = true,
    signal,
  }: {
    skip?: number;
    limit?: number;
    search?: string;
    activeOnly?: boolean;
    signal?: AbortSignal;
  } = {}) =>
    requestPage<CarPlate>(
      buildUrl(`${URLs.fastapi.carPlates}/`, {
        active_only: activeOnly,
        search: search || undefined,
        skip,
        limit,
      }),
      { signal },
      ["items"],
      (value) => normalizeCarPlate(value as CarPlate),
      "خطا در دریافت پلاک‌ها",
    ),
  list: async (signal?: AbortSignal) =>
    (await carPlatesApi.listPage({ skip: 0, limit: 500, signal })).items,
  create: async (payload: CarPlatePayload) =>
    normalizeCarPlate(await request<CarPlate>(
      `${URLs.fastapi.carPlates}/`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ثبت پلاک",
    )),
  update: async (id: number, payload: Partial<CarPlatePayload>) =>
    normalizeCarPlate(await request<CarPlate>(
      URLs.fastapi.carPlateById(id),
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ویرایش پلاک",
    )),
  remove: (id: number) =>
    request<{ message: string }>(URLs.fastapi.carPlateById(id), { method: "DELETE" }, "خطا در حذف پلاک"),
};

export const plateLogsApi = {
  listPage: ({
    skip = 0,
    limit = 50,
    search,
    signal,
  }: {
    skip?: number;
    limit?: number;
    search?: string;
    signal?: AbortSignal;
  } = {}) =>
    requestPage<PlateLog>(
      buildUrl(URLs.fastapi.plateLogs, {
        search: search || undefined,
        skip,
        limit,
      }),
      { signal },
      ["items"],
      normalizePlateLog,
      "خطا در دریافت لاگ‌های پلاک",
    ),
  list: async (signal?: AbortSignal) =>
    (await plateLogsApi.listPage({ skip: 0, limit: 500, signal })).items,
  create: async (payload: PlateLogPayload) =>
    normalizePlateLog(await request<unknown>(
      `${URLs.fastapi.plateLogs}/`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ثبت لاگ پلاک",
    )),
  update: async (id: number, payload: Partial<PlateLogPayload> & { is_verified?: boolean }) =>
    normalizePlateLog(await request<unknown>(
      URLs.fastapi.plateLogById(id),
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ویرایش لاگ پلاک",
    )),
  remove: (id: number) =>
    request<{ message: string }>(URLs.fastapi.plateLogById(id), { method: "DELETE" }, "خطا در حذف لاگ پلاک"),
};

export const fireLogsApi = {
  listPage: async (
    filters: FireLogListFilters & { search?: string } = {},
    signal?: AbortSignal,
  ) =>
    requestPage<FireLog>(
      buildUrl(`${URLs.fastapi.fireLogs}/`, {
        camera_id: filters.camera_id,
        hazard_type: filters.hazard_type,
        severity: filters.severity,
        detected_from: filters.detected_from,
        detected_to: filters.detected_to,
        search: filters.search || undefined,
        skip: filters.skip ?? 0,
        limit: filters.limit ?? 50,
      }),
      { signal },
      ["items"],
      normalizeFireLog,
      "خطا در دریافت لاگ‌های حریق و دود",
    ),
  list: async (filters: FireLogListFilters = {}, signal?: AbortSignal) =>
    (await fireLogsApi.listPage({ ...filters, limit: filters.limit ?? 500 }, signal)).items,
  read: async (id: number, signal?: AbortSignal) =>
    normalizeFireLog(await request<unknown>(URLs.fastapi.fireLogById(id), { signal }, "خطا در دریافت جزئیات لاگ حریق و دود")),
  create: async (payload: FireLogPayload) =>
    normalizeFireLog(await request<unknown>(
      `${URLs.fastapi.fireLogs}/`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ثبت لاگ حریق و دود",
    )),
  update: async (id: number, payload: Partial<FireLogPayload>) =>
    normalizeFireLog(await request<unknown>(
      URLs.fastapi.fireLogById(id),
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ویرایش لاگ حریق و دود",
    )),
  snapshot: (id: number, signal?: AbortSignal) =>
    requestMediaBlob(
      URLs.fastapi.fireLogSnapshot(id),
      { signal, headers: { Accept: "image/*" } },
      "خطا در دریافت تصویر لاگ حریق و دود",
    ),
  video: (id: number, signal?: AbortSignal) =>
    requestMediaBlob(
      URLs.fastapi.fireLogVideo(id),
      { signal, headers: { Accept: "video/*" } },
      "خطا در دریافت ویدیوی لاگ حریق و دود",
    ),
  remove: (id: number) =>
    request<{ message: string }>(URLs.fastapi.fireLogById(id), { method: "DELETE" }, "خطا در حذف لاگ حریق و دود"),
};

export const cameraOptionsApi = {
  list: async (signal?: AbortSignal) =>
    (await fetchCameraRecords({ signal }))
      .map(normalizeCameraOption)
      .filter((camera): camera is CameraOption => camera !== null),
};
