import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { isCameraTask, type CameraTask } from "../../types/camera";
import {
  PROCESSING_TO_BACKEND_TASK,
  type ProcessingSource,
  type ProcessingType,
  type TaskDrawOptions,
  type TaskThresholds,
} from "../types";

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
  source_id: string;
  api_id?: string;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
  source_uri: string | null;
  source_type?: string;
  frame_width?: number;
  frame_height?: number;
  metadata?: Record<string, unknown>;
  effective_settings?: Record<string, unknown>;
};

type StaticVideoApiItem = {
  source_uri: string;
  name: string;
  source_type?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const THRESHOLD_KEYS: Array<keyof TaskThresholds> = [
  "fire_confidence",
  "smoke_confidence",
  "plate_confidence",
  "plate_iou",
  "vehicle_confidence",
  "vehicle_iou",
  "face_human_confidence",
  "face_detection_confidence",
  "face_recognition_threshold",
];

const firstString = (record: Record<string, unknown>, keys: string[]): string | undefined => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return undefined;
};

// API identifiers may be numeric (`id: 1`) or string-based (`source_id: "..."`).
// The task workspace keeps IDs as strings so selection, persistence, and Set/Map
// comparisons stay stable across both response formats.
const firstIdentifier = (record: Record<string, unknown>, keys: string[]): string | undefined => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return undefined;
};

const extractEffectiveSettings = (record: Record<string, unknown>): Record<string, unknown> => {
  const topLevelSettings: Record<string, unknown> = {};
  THRESHOLD_KEYS.forEach((key) => {
    if (typeof record[key] === "number") topLevelSettings[key] = record[key];
  });

  const overrides = isRecord(record.settings_overrides) ? record.settings_overrides : {};
  const effective = isRecord(record.effective_settings)
    ? record.effective_settings
    : isRecord(record.effective)
      ? record.effective
      : {};

  return { ...topLevelSettings, ...overrides, ...effective };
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

const fetchPayload = async (url: string, fallbackMessage: string): Promise<unknown> =>
  readJson(await authFetch(url, { cache: "no-store" }), fallbackMessage);

const parseCameraItems = (value: unknown): CameraApiItem[] =>
  extractList(value, ["cameras"]).flatMap((item) => {
    if (!isRecord(item)) return [];

    const cameraId = firstIdentifier(item, ["id", "camera_id", "source_id"]);
    const name = firstString(item, ["name", "camera_name", "title"]);
    if (!cameraId || !name) return [];

    return [{
      camera_id: cameraId,
      name,
      source_uri: firstString(item, ["source_uri", "camera_url", "path", "file_path"]) ?? null,
      source_type: firstString(item, ["source_type", "camera_type", "type"]),
      enabled: typeof item.enabled === "boolean" ? item.enabled : undefined,
      tasks: Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : undefined,
      frame_width: firstNumber(item, ["frame_width", "width"]),
      frame_height: firstNumber(item, ["frame_height", "height"]),
      metadata: isRecord(item.metadata) ? item.metadata : {},
      effective_settings: extractEffectiveSettings(item),
    }];
  });

const parseSourceItems = (value: unknown): SourceApiItem[] =>
  extractList(value, ["sources"]).flatMap((item) => {
    if (!isRecord(item)) return [];

    const sourceId = firstIdentifier(item, ["source_id", "source_uri", "id", "camera_id"]);
    const apiId = firstIdentifier(item, ["id"]);
    const name = firstString(item, ["name", "camera_name", "title"]);
    if (!sourceId || !name) return [];

    const tasks = Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : [];
    return [{
      source_id: sourceId,
      api_id: apiId,
      name,
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
      tasks,
      source_uri: firstString(item, ["source_uri", "camera_url", "path", "file_path"]) ?? null,
      source_type: firstString(item, ["source_type", "type"]),
      frame_width: firstNumber(item, ["frame_width", "width"]),
      frame_height: firstNumber(item, ["frame_height", "height"]),
      metadata: isRecord(item.metadata) ? item.metadata : {},
      effective_settings: extractEffectiveSettings(item),
    }];
  });

const parseStaticVideoItems = (value: unknown): StaticVideoApiItem[] =>
  extractList(value, ["static_videos", "staticVideos", "videos"]).flatMap((item) => {
    if (!isRecord(item)) return [];

    const sourceUri = firstString(item, ["source_uri", "file_path", "path", "url", "source_id", "id"]);
    const name = firstString(item, ["name", "title", "filename", "file_name"]);
    if (!sourceUri || !name) return [];

    return [{
      source_uri: sourceUri,
      name,
      source_type: firstString(item, ["source_type", "type"]) ?? "static_video",
    }];
  });

export const fetchProcessingSources = async (): Promise<ProcessingSource[]> => {
  const results = await Promise.allSettled([
    fetchPayload(URLs.fastapi.cameras, "خطا در دریافت دوربین‌ها"),
    fetchPayload(URLs.fastapi.sources, "خطا در دریافت منابع پردازشی"),
    fetchPayload(URLs.fastapi.staticVideos, "خطا در دریافت ویدئوهای استاتیک"),
  ]);

  const cameraPayload = results[0].status === "fulfilled" ? results[0].value : [];
  const sourcePayload = results[1].status === "fulfilled" ? results[1].value : [];
  const staticVideoPayload = results[2].status === "fulfilled" ? results[2].value : [];

  if (results.every((result) => result.status === "rejected")) {
    const messages = results.flatMap((result) =>
      result.status === "rejected" && result.reason instanceof Error ? [result.reason.message] : [],
    );
    throw new Error(messages[0] ?? "دریافت دوربین‌ها و ویدئوها با خطا روبه‌رو شد.");
  }

  const cameras = parseCameraItems(cameraPayload);
  const sources = parseSourceItems(sourcePayload);
  const staticVideos = parseStaticVideoItems(staticVideoPayload);
  const sourceById = new Map(sources.map((item) => [item.source_id, item]));
  const staticById = new Map(staticVideos.map((item) => [item.source_uri, item]));
  const merged = new Map<string, ProcessingSource>();

  cameras.forEach((camera) => {
    const source = sourceById.get(camera.camera_id)
      ?? (camera.source_uri ? sourceById.get(camera.source_uri) : undefined);
    const staticVideo = staticById.get(camera.camera_id)
      ?? (camera.source_uri ? staticById.get(camera.source_uri) : undefined);
    const sourceType = camera.source_type?.toLocaleLowerCase();
    const isStaticVideo = sourceType === "static_video"
      || sourceType === "static-video"
      || Boolean(staticVideo);

    merged.set(camera.camera_id, {
      id: camera.camera_id,
      cameraApiId: camera.camera_id,
      sourceApiId: source?.api_id,
      runtimeSourceId: source?.source_id,
      name: staticVideo?.name ?? camera.name,
      type: isStaticVideo ? "static-video" : "camera",
      enabled: source?.enabled ?? camera.enabled ?? true,
      tasks: source?.tasks ?? camera.tasks ?? [],
      sourceUri: camera.source_uri ?? source?.source_uri ?? staticVideo?.source_uri ?? null,
      frameWidth: camera.frame_width ?? source?.frame_width,
      frameHeight: camera.frame_height ?? source?.frame_height,
      metadata: { ...(source?.metadata ?? {}), ...(camera.metadata ?? {}) },
      effectiveSettings: {
        ...(source?.effective_settings ?? {}),
        ...(camera.effective_settings ?? {}),
      },
    });
  });

  staticVideos.forEach((video) => {
    const existingEntry = [...merged.entries()].find(([, item]) =>
      item.sourceUri === video.source_uri || item.runtimeSourceId === video.source_uri,
    );
    if (existingEntry) {
      const [existingKey, existing] = existingEntry;
      merged.set(existingKey, { ...existing, name: video.name, type: "static-video", sourceUri: video.source_uri });
      return;
    }

    const source = sourceById.get(video.source_uri);
    merged.set(video.source_uri, {
      id: video.source_uri,
      sourceApiId: source?.api_id,
      runtimeSourceId: source?.source_id,
      name: video.name,
      type: "static-video",
      enabled: source?.enabled ?? true,
      tasks: source?.tasks ?? [],
      sourceUri: video.source_uri,
      frameWidth: source?.frame_width,
      frameHeight: source?.frame_height,
      metadata: source?.metadata ?? {},
      effectiveSettings: source?.effective_settings ?? {},
    });
  });

  sources.forEach((source) => {
    const stableId = source.api_id ?? source.source_id;
    if (merged.has(stableId)) return;
    const alreadyMerged = [...merged.values()].some((item) =>
      item.sourceApiId === source.api_id
      || item.runtimeSourceId === source.source_id
      || (source.source_uri !== null && item.sourceUri === source.source_uri),
    );
    if (alreadyMerged) return;

    const sourceType = source.source_type?.toLocaleLowerCase();
    const isStaticVideo = sourceType === "static_video"
      || sourceType === "static-video"
      || staticById.has(source.source_id)
      || Boolean(source.source_uri && staticById.has(source.source_uri));

    merged.set(stableId, {
      id: stableId,
      cameraApiId: source.api_id,
      sourceApiId: source.api_id,
      runtimeSourceId: source.source_id,
      name: source.name,
      type: isStaticVideo ? "static-video" : "camera",
      enabled: source.enabled,
      tasks: source.tasks,
      sourceUri: source.source_uri,
      frameWidth: source.frame_width,
      frameHeight: source.frame_height,
      metadata: source.metadata ?? {},
      effectiveSettings: source.effective_settings ?? {},
    });
  });

  return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name, "fa"));
};

export const assignProcessingTasks = async (
  sourceId: string,
  processes: ProcessingType[],
): Promise<void> => {
  const response = await authFetch(URLs.fastapi.sourceTaskAssignment, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_ids: [sourceId],
      tasks: processes.map((process) => PROCESSING_TO_BACKEND_TASK[process]),
    }),
  });
  await readJson(response, "خطا در اعمال وظایف پردازشی");
};

const buildThresholdPayload = (
  processes: ProcessingType[],
  thresholds: TaskThresholds,
): Partial<TaskThresholds> => {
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

  return payload;
};

/**
 * The bulk task-assignment contract is keyed by source URI, while the current
 * single-source PATCH contract is keyed by the numeric source record `id`.
 * Persist draw metadata and confidence thresholds together so saving one task
 * produces one source mutation instead of two invalid URI-based requests.
 */
export const updateProcessingSourceSettings = async (
  source: ProcessingSource,
  processes: ProcessingType[],
  thresholds: TaskThresholds,
  drawOptions: TaskDrawOptions,
): Promise<void> => {
  const sourceRecordId = source.sourceApiId ?? source.cameraApiId ?? source.id;
  const payload = {
    ...buildThresholdPayload(processes, thresholds),
    metadata: { ...source.metadata, ...drawOptions },
  };

  const response = await authFetch(
    `${URLs.fastapi.sources}/${encodeURIComponent(sourceRecordId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  await readJson(response, "وظیفه ذخیره شد، اما تنظیمات منبع پردازشی اعمال نشدند");
};

