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

async function request<T>(url: string, init?: RequestInit, fallback = "خطا در ارتباط با سرور"): Promise<T> {
  const response = await authFetch(url, init);
  if (!response.ok) throw await readApiResponseError(response, fallback);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const modelExportsApi = {
  list: async (signal?: AbortSignal) => {
    const payload = await request<unknown>(
      buildUrl(URLs.fastapi.modelExports, { skip: 0, limit: 500 }),
      { signal },
      "خطا در دریافت خروجی‌های مدل",
    );
    return normalizeApiList<ModelExportJob>(payload, ["items"]);
  },
  create: (payload: FormData) =>
    request<{ id: number; state: string }>(
      URLs.fastapi.modelExports,
      { method: "POST", body: payload },
      "خطا در ایجاد خروجی مدل",
    ),
  remove: (id: number) =>
    request<void>(URLs.fastapi.modelExportById(id), { method: "DELETE" }, "خطا در حذف خروجی مدل"),
  read: (id: number, signal?: AbortSignal) =>
    request<ModelExportJob>(URLs.fastapi.modelExportById(id), { signal }, "خطا در دریافت جزئیات خروجی مدل"),
};

export const carPlatesApi = {
  list: async (signal?: AbortSignal) => {
    const payload = await request<unknown>(
      buildUrl(`${URLs.fastapi.carPlates}/`, { active_only: true, skip: 0, limit: 500 }),
      { signal },
      "خطا در دریافت پلاک‌ها",
    );
    return normalizeApiList<CarPlate>(payload, ["items"]);
  },
  create: (payload: CarPlatePayload) =>
    request<CarPlate>(
      `${URLs.fastapi.carPlates}/`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ثبت پلاک",
    ),
  update: (id: number, payload: Partial<CarPlatePayload>) =>
    request<CarPlate>(
      URLs.fastapi.carPlateById(id),
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ویرایش پلاک",
    ),
  remove: (id: number) =>
    request<{ message: string }>(URLs.fastapi.carPlateById(id), { method: "DELETE" }, "خطا در حذف پلاک"),
};

export const plateLogsApi = {
  list: async (signal?: AbortSignal) => {
    const payload = await request<unknown>(
      buildUrl(`${URLs.fastapi.plateLogs}/`, { skip: 0, limit: 500 }),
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
    return normalizeApiList<FireLog>(payload, ["items"]);
  },
  read: (id: number, signal?: AbortSignal) =>
    request<FireLog>(URLs.fastapi.fireLogById(id), { signal }, "خطا در دریافت جزئیات لاگ حریق و دود"),
  create: (payload: FireLogPayload) =>
    request<FireLog>(
      `${URLs.fastapi.fireLogs}/`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ثبت لاگ حریق و دود",
    ),
  update: (id: number, payload: Partial<FireLogPayload>) =>
    request<FireLog>(
      URLs.fastapi.fireLogById(id),
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      "خطا در ویرایش لاگ حریق و دود",
    ),
  remove: (id: number) =>
    request<{ message: string }>(URLs.fastapi.fireLogById(id), { method: "DELETE" }, "خطا در حذف لاگ حریق و دود"),
};

export const cameraOptionsApi = {
  list: async (signal?: AbortSignal) => {
    const payload = await request<unknown>(
      buildUrl(URLs.fastapi.cameras, { skip: 0, limit: 1000 }),
      { signal },
      "خطا در دریافت دوربین‌ها",
    );
    return normalizeApiList<CameraOption>(payload, ["cameras"]);
  },
};
