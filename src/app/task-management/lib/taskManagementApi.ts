import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { fetchCameraRecords } from "../../services/cameraApi";
import { isCameraTask, isCameraSourceType, type CameraSourceType, type CameraTask } from "../../types/camera";
import { PROCESSING_TO_BACKEND_TASK, type ProcessingSource, type ProcessingType, type TaskDrawOptions, type TaskThresholds } from "../types";

type CameraApiItem = {
  camera_id: string;
  name: string;
  source_uri: string | null;
  source_type?: string;
  enabled?: boolean;
  tasks?: CameraTask[];
  frame_width?: number;
  frame_height?: number;
  metadata?: Record<string, unknown>;
  effective_settings?: Record<string, unknown>;
};

type SourceApiItem = {
  id: number;
  source_uri: string;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
  source_uri: string | null;
  source_type?: string;
  frame_width?: number;
  frame_height?: number;
  metadata: Record<string, unknown>;
  effective_settings: Record<string, unknown>;
};

type StaticVideoApiItem = {
  source_uri: string;
  name: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const THRESHOLD_KEYS: Array<keyof TaskThresholds> = ["fire_confidence", "smoke_confidence", "plate_confidence", "plate_iou", "vehicle_confidence", "vehicle_iou", "face_human_confidence", "face_detection_confidence", "face_recognition_threshold"];

const firstString = (record: Record<string, unknown>, keys: string[]): string | undefined => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return undefined;
};

const firstNumber = (record: Record<string, unknown>, keys: string[]): number | undefined => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return undefined;
};

const extractList = (payload: unknown, preferredKeys: string[]): unknown[] => {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload)) return [];

  for (const key of [...preferredKeys, "items", "data", "results", "records"]) {
    const value = payload[key];
    if (Array.isArray(value)) return value;
  }

  return [];
};

const readJson = async (response: Response, fallbackMessage: string): Promise<unknown> => {
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (isRecord(payload) && typeof payload.detail === "string") throw new Error(payload.detail);
    throw new Error(fallbackMessage);
  }
  return payload;
};

const fetchPayload = async (url: string, fallbackMessage: string): Promise<unknown> => readJson(await authFetch(url, { cache: "no-store" }), fallbackMessage);

const parseCameraItems = (value: unknown): CameraApiItem[] =>
  extractList(value, ["cameras"]).flatMap((item) => {
    if (!isRecord(item)) return [];

    const cameraId = firstString(item, ["camera_id", "source_id", "id"]);
    const name = firstString(item, ["name", "camera_name", "title"]);
    if (!cameraId || !name) return [];

    const topLevelSettings: Record<string, unknown> = {};
    THRESHOLD_KEYS.forEach((key) => {
      if (typeof item[key] === "number") topLevelSettings[key] = item[key];
    });

    return [
      {
        camera_id: cameraId,
        name,
        source_uri: firstString(item, ["source_uri", "camera_url", "path", "file_path"]) ?? null,
        source_type: firstString(item, ["source_type", "camera_type", "type"]),
        enabled: typeof item.enabled === "boolean" ? item.enabled : undefined,
        tasks: Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : undefined,
        frame_width: firstNumber(item, ["frame_width", "width"]),
        frame_height: firstNumber(item, ["frame_height", "height"]),
        metadata: isRecord(item.metadata) ? item.metadata : {},
        effective_settings: isRecord(item.effective_settings) ? item.effective_settings : isRecord(item.effective) ? item.effective : topLevelSettings,
      },
    ];
  });

const parseSourceItems = (value: unknown): SourceApiItem[] =>
  extractList(value, ["sources"]).flatMap((item) => {
    if (!isRecord(item)) return [];

    const sourceId = firstString(item, ["source_id", "camera_id", "id"]);
    const name = firstString(item, ["name", "camera_name", "title"]);
    if (!sourceId || !name) return [];

    const tasks = Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : [];
    return [
      {
        source_id: sourceId,
        name,
        enabled: typeof item.enabled === "boolean" ? item.enabled : true,
        tasks,
        source_uri: firstString(item, ["source_uri", "camera_url", "path", "file_path"]) ?? null,
        source_type: firstString(item, ["source_type", "type"]),
        frame_width: firstNumber(item, ["frame_width", "width"]),
        frame_height: firstNumber(item, ["frame_height", "height"]),
        metadata: isRecord(item.metadata) ? item.metadata : {},
        effective_settings: Object.fromEntries(Object.entries(item).filter(([key, fieldValue]) => (key.endsWith("_confidence") || key.endsWith("_threshold") || key.endsWith("_iou") ? typeof fieldValue === "number" : false))),
      },
    ];
  });

const parseStaticVideoItems = (value: unknown): StaticVideoApiItem[] =>
  extractList(value, ["static_videos", "staticVideos", "videos"]).flatMap((item) => {
    if (!isRecord(item)) return [];

    const sourceUri = firstString(item, ["source_uri", "file_path", "path", "url", "source_id", "id"]);
    const name = firstString(item, ["name", "title", "filename", "file_name"]);
    if (!sourceUri || !name) return [];

    return [
      {
        source_uri: sourceUri,
        name,
        source_type: firstString(item, ["source_type", "type"]) ?? "static_video",
      },
    ];
  });

export const fetchProcessingSources = async (): Promise<ProcessingSource[]> => {
  const results = await Promise.allSettled([fetchPayload(URLs.fastapi.cameras, "خطا در دریافت دوربین‌ها"), fetchPayload(URLs.fastapi.sources, "خطا در دریافت منابع پردازشی"), fetchPayload(URLs.fastapi.staticVideos, "خطا در دریافت ویدئوهای استاتیک")]);

  const cameraPayload = results[0].status === "fulfilled" ? results[0].value : [];
  const sourcePayload = results[1].status === "fulfilled" ? results[1].value : [];
  const staticVideoPayload = results[2].status === "fulfilled" ? results[2].value : [];

  if (results.every((result) => result.status === "rejected")) {
    const messages = results.flatMap((result) => (result.status === "rejected" && result.reason instanceof Error ? [result.reason.message] : []));
    throw new Error(messages[0] ?? "دریافت دوربین‌ها و ویدئوها با خطا روبه‌رو شد.");
  }

  const cameras = parseCameraItems(cameraPayload);
  const sources = parseSourceItems(sourcePayload);
  const staticVideos = parseStaticVideoItems(staticVideoPayload);
  const cameraByUri = new Map(cameras.map((item) => [item.source_uri, item]));
  const staticByUri = new Map(staticVideos.map((item) => [item.source_uri, item]));
  const merged = new Map<string, ProcessingSource>();

  sources.forEach((source) => {
    const camera = cameraByUri.get(source.source_uri);
    const staticVideo = staticByUri.get(source.source_uri);
    const isStaticVideo = source.source_type === "static_video" || Boolean(staticVideo);
    const runtimeSourceUri = camera?.source_id ?? source.source_uri;
    merged.set(runtimeSourceUri, {
      id: String(source.id),
      name: staticVideo?.name ?? camera?.name ?? source.name,
      type: isStaticVideo ? "static-video" : "camera",
      enabled: source.enabled,
      tasks: source.tasks,
      sourceUri: runtimeSourceUri,
      frameWidth: camera?.frame_width ?? source.frame_width,
      frameHeight: camera?.frame_height ?? source.frame_height,
      metadata: { ...source.metadata, ...(camera?.metadata ?? {}) },
      effectiveSettings: { ...source.effective_settings, ...(camera?.settings_overrides ?? {}) },
    });
  });

  cameras.forEach((camera) => {
    const source = sourceById.get(camera.camera_id) ?? (camera.source_uri ? sourceById.get(camera.source_uri) : undefined);
    const staticVideo = staticById.get(camera.camera_id) ?? (camera.source_uri ? staticById.get(camera.source_uri) : undefined);
    const sourceType = camera.source_type?.toLocaleLowerCase();
    const isStaticVideo = sourceType === "static_video" || sourceType === "static-video" || Boolean(staticVideo);

    merged.set(camera.camera_id, {
      id: camera.camera_id,
      name: staticVideo?.name ?? camera.name,
      type: isStaticVideo ? "static-video" : "camera",
      enabled: source?.enabled ?? camera.enabled ?? true,
      tasks: source?.tasks ?? camera.tasks ?? [],
      sourceUri: camera.source_uri ?? source?.source_uri ?? staticVideo?.source_uri ?? null,
      frameWidth: camera.frame_width ?? source?.frame_width,
      frameHeight: camera.frame_height ?? source?.frame_height,
      metadata: { ...(source?.metadata ?? {}), ...(camera.metadata ?? {}) },
      effectiveSettings: camera.effective_settings ?? {},
    });
  });

  staticVideos.forEach((video) => {
    const existing = merged.get(video.source_uri);
    if (existing) {
      merged.set(video.source_uri, { ...existing, name: video.name, type: "static-video", sourceUri: video.source_uri });
      return;
    }

    const source = sourceById.get(video.source_uri);
    merged.set(video.source_uri, {
      id: video.source_uri,
      name: video.name,
      type: "static-video",
      enabled: true,
      tasks: [],
      sourceUri: video.source_uri,
      frameWidth: source?.frame_width,
      frameHeight: source?.frame_height,
      metadata: source?.metadata ?? {},
      effectiveSettings: {},
    });
  });

  sources.forEach((source) => {
    if (merged.has(source.source_id)) return;
    const sourceType = source.source_type?.toLocaleLowerCase();
    const isStaticVideo = sourceType === "static_video" || sourceType === "static-video" || staticById.has(source.source_id) || Boolean(source.source_uri && staticById.has(source.source_uri));

    merged.set(source.source_id, {
      id: source.source_id,
      name: source.name,
      type: isStaticVideo ? "static-video" : "camera",
      enabled: source.enabled,
      tasks: source.tasks,
      sourceUri: source.source_uri,
      frameWidth: source.frame_width,
      frameHeight: source.frame_height,
      metadata: source.metadata ?? {},
      effectiveSettings: {},
    });
  });

  return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name, "fa"));
};

export const assignProcessingTasks = async (sourceUri: string, processes: ProcessingType[]): Promise<void> => {
  const response = await authFetch(URLs.fastapi.sourceTaskAssignment, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_ids: [sourceUri],
      tasks: processes.map((process) => PROCESSING_TO_BACKEND_TASK[process]),
    }),
  });
  await readJson(response, "خطا در اعمال وظایف پردازشی");
};

export const updateCameraThresholds = async (sourceUri: string, processes: ProcessingType[], thresholds: TaskThresholds): Promise<void> => {
  const payload: Partial<TaskThresholds> = {};

  if (processes.includes("face")) {
    payload.face_human_confidence = thresholds.face_human_confidence;
    payload.face_detection_confidence = thresholds.face_detection_confidence;
    payload.face_recognition_threshold = thresholds.face_recognition_threshold;
  }
  if (processes.includes("plate")) {
    payload.vehicle_confidence = thresholds.vehicle_confidence;
    payload.vehicle_iou = thresholds.vehicle_iou;
    payload.plate_confidence = thresholds.plate_confidence;
    payload.plate_iou = thresholds.plate_iou;
  }
  if (processes.includes("fire")) {
    payload.fire_confidence = thresholds.fire_confidence;
    payload.smoke_confidence = thresholds.smoke_confidence;
  }
  if (Object.keys(payload).length === 0) return;

  const response = await authFetch(URLs.fastapi.cameraSettings(sourceUri), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  await readJson(response, "وظایف ذخیره شدند، اما آستانه‌های دوربین اعمال نشدند");
};

export const updateSourceDrawOptions = async (source: ProcessingSource, drawOptions: TaskDrawOptions): Promise<void> => {
  if (!source.sourceUri) throw new Error("شناسه منبع پردازشی معتبر نیست");
  const response = await authFetch(URLs.fastapi.sourceBySourceUri(source.sourceUri), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metadata: { ...source.metadata, ...drawOptions } }),
  });
  await readJson(response, "وظیفه ذخیره شد، اما گزینه‌های ترسیم منبع اعمال نشدند");
};
