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
import { normalizeApiList } from "../utils/apiResponse";
import { readApiResponseError } from "../utils/apiError";
import { fetchCameraRecords } from "./cameraApi";

async function request<T>(url: string, init?: RequestInit, fallback = "خطا در ارتباط با سرور"): Promise<T> {
  const response = await authFetch(url, init);
  if (!response.ok) throw await readApiResponseError(response, fallback);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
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
  const hazardType =
    typeof record.hazard_type === "string"
      ? record.hazard_type
      : fireCount > 0 && smokeCount > 0
        ? "fire_and_smoke"
        : smokeCount > 0
          ? "smoke"
          : "fire";
  const confidence =
    record.confidence == null
      ? Math.max(Number(record.fire_confidence ?? 0), Number(record.smoke_confidence ?? 0)) || null
      : Number(record.confidence);
  return {
    ...(record as unknown as FireLog),
    id: Number(record.id),
    camera_id: String(record.camera_id ?? record.camera ?? ""),
    detection_time: String(record.detection_time ?? record.time ?? ""),
    hazard_type: hazardType as FireLog["hazard_type"],
    severity: String(record.severity ?? "medium") as FireLog["severity"],
    confidence,
    snapshot_url: (record.snapshot_url as string | null | undefined) ?? null,
    video_url: (record.video_url as string | null | undefined) ?? null,
    thumbnail_url: (record.thumbnail_url as string | null | undefined) ?? null,
    created_at: String(record.created_at ?? record.time ?? ""),
    updated_at: String(record.updated_at ?? record.time ?? ""),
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
  list: async (signal?: AbortSignal) => {
    const payload = await request<unknown>(
      buildUrl(`${URLs.fastapi.carPlates}/`, { active_only: true, skip: 0, limit: 500 }),
      { signal },
      "خطا در دریافت پلاک‌ها",
    );
    return normalizeApiList<CarPlate>(payload, ["items"]).map(normalizeCarPlate);
  },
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
  list: async (signal?: AbortSignal) => {
    const payload = await request<unknown>(
      buildUrl(URLs.fastapi.plateLogs, { skip: 0, limit: 500 }),
      { signal },
      "خطا در دریافت لاگ‌های پلاک",
    );
    return normalizeApiList<PlateLog>(payload, ["items"]);
  },
  create: (payload: PlateLogPayload) =>
    request<PlateLog>(
      `${URLs.fastapi.plateLogs}/`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ثبت لاگ پلاک",
    ),
  update: (id: number, payload: Partial<PlateLogPayload> & { is_verified?: boolean }) =>
    request<PlateLog>(
      URLs.fastapi.plateLogById(id),
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ویرایش لاگ پلاک",
    ),
  remove: (id: number) =>
    request<{ message: string }>(URLs.fastapi.plateLogById(id), { method: "DELETE" }, "خطا در حذف لاگ پلاک"),
};

export const fireLogsApi = {
  list: async (filters: FireLogListFilters = {}, signal?: AbortSignal) => {
    const payload = await request<unknown>(
      buildUrl(`${URLs.fastapi.fireLogs}/`, {
        camera_id: filters.camera_id,
        hazard_type: filters.hazard_type,
        severity: filters.severity,
        detected_from: filters.detected_from,
        detected_to: filters.detected_to,
        skip: filters.skip ?? 0,
        limit: filters.limit ?? 500,
      }),
      { signal },
      "خطا در دریافت لاگ‌های حریق و دود",
    );
    return normalizeApiList<unknown>(payload, ["items"]).map(normalizeFireLog);
  },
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
