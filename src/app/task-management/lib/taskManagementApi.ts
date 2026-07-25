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
  frame_width?: number;
  frame_height?: number;
  metadata?: Record<string, unknown>;
  effective_settings?: Record<string, unknown>;
};

type SourceApiItem = {
  source_id: string;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
  source_uri: string | null;
  frame_width?: number;
  frame_height?: number;
  metadata?: Record<string, unknown>;
};

type StaticVideoApiItem = {
  source_uri: string;
  name: string;
  source_type?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readJson = async (response: Response, fallbackMessage: string): Promise<unknown> => {
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (isRecord(payload) && typeof payload.detail === "string") throw new Error(payload.detail);
    throw new Error(fallbackMessage);
  }
  return payload;
};

const parseCameraItems = (value: unknown): CameraApiItem[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.camera_id !== "string" || typeof item.name !== "string") return [];
    return [{
      camera_id: item.camera_id,
      name: item.name,
      source_uri: typeof item.source_uri === "string" ? item.source_uri : null,
      source_type: typeof item.source_type === "string" ? item.source_type : undefined,
      frame_width: typeof item.frame_width === "number" ? item.frame_width : undefined,
      frame_height: typeof item.frame_height === "number" ? item.frame_height : undefined,
      metadata: isRecord(item.metadata) ? item.metadata : {},
      effective_settings: isRecord(item.effective_settings) ? item.effective_settings : {},
    }];
  });
};

const parseSourceItems = (value: unknown): SourceApiItem[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.source_id !== "string" || typeof item.name !== "string") return [];
    const tasks = Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : [];
    return [{
      source_id: item.source_id,
      name: item.name,
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
      tasks,
      source_uri: typeof item.source_uri === "string" ? item.source_uri : null,
      frame_width: typeof item.frame_width === "number" ? item.frame_width : undefined,
      frame_height: typeof item.frame_height === "number" ? item.frame_height : undefined,
      metadata: isRecord(item.metadata) ? item.metadata : {},
    }];
  });
};

const parseStaticVideoItems = (value: unknown): StaticVideoApiItem[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.source_uri !== "string" || typeof item.name !== "string") return [];
    return [{ source_uri: item.source_uri, name: item.name, source_type: "static_video" }];
  });
};

export const fetchProcessingSources = async (): Promise<ProcessingSource[]> => {
  const [cameraResponse, sourceResponse, staticVideoResponse] = await Promise.all([
    authFetch(URLs.fastapi.cameras, { cache: "no-store" }),
    authFetch(URLs.fastapi.sources, { cache: "no-store" }),
    authFetch(URLs.fastapi.staticVideos, { cache: "no-store" }),
  ]);

  const [cameraPayload, sourcePayload, staticVideoPayload] = await Promise.all([
    readJson(cameraResponse, "خطا در دریافت دوربین‌ها"),
    readJson(sourceResponse, "خطا در دریافت منابع پردازشی"),
    readJson(staticVideoResponse, "خطا در دریافت ویدئوهای استاتیک"),
  ]);

  const cameras = parseCameraItems(cameraPayload);
  const sources = parseSourceItems(sourcePayload);
  const staticVideos = parseStaticVideoItems(staticVideoPayload);
  const sourceById = new Map(sources.map((item) => [item.source_id, item]));
  const staticById = new Map(staticVideos.map((item) => [item.source_uri, item]));
  const merged = new Map<string, ProcessingSource>();

  cameras.forEach((camera) => {
    const source = sourceById.get(camera.camera_id);
    const staticVideo = staticById.get(camera.camera_id);
    const isStaticVideo = camera.source_type === "static_video" || Boolean(staticVideo);
    merged.set(camera.camera_id, {
      id: camera.camera_id,
      name: staticVideo?.name ?? camera.name,
      type: isStaticVideo ? "static-video" : "camera",
      enabled: source?.enabled ?? true,
      tasks: source?.tasks ?? [],
      sourceUri: camera.source_uri ?? source?.source_uri ?? (isStaticVideo ? camera.camera_id : null),
      frameWidth: camera.frame_width ?? source?.frame_width,
      frameHeight: camera.frame_height ?? source?.frame_height,
      metadata: { ...(source?.metadata ?? {}), ...(camera.metadata ?? {}) },
      effectiveSettings: camera.effective_settings ?? {},
    });
  });

  staticVideos.forEach((video) => {
    if (merged.has(video.source_uri)) return;
    const source = sourceById.get(video.source_uri);
    merged.set(video.source_uri, {
      id: video.source_uri,
      name: video.name,
      type: "static-video",
      enabled: source?.enabled ?? true,
      tasks: source?.tasks ?? [],
      sourceUri: video.source_uri,
      frameWidth: source?.frame_width,
      frameHeight: source?.frame_height,
      metadata: source?.metadata ?? {},
      effectiveSettings: {},
    });
  });

  sources.forEach((source) => {
    if (merged.has(source.source_id)) return;
    const isStaticVideo = staticById.has(source.source_id);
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

export const updateCameraThresholds = async (
  sourceId: string,
  processes: ProcessingType[],
  thresholds: TaskThresholds,
): Promise<void> => {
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

  const response = await authFetch(URLs.fastapi.cameraSettings(sourceId), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  await readJson(response, "وظایف ذخیره شدند، اما آستانه‌های دوربین اعمال نشدند");
};

export const updateSourceDrawOptions = async (
  source: ProcessingSource,
  drawOptions: TaskDrawOptions,
): Promise<void> => {
  const response = await authFetch(`${URLs.fastapi.sources}/${encodeURIComponent(source.id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metadata: { ...source.metadata, ...drawOptions } }),
  });
  await readJson(response, "وظیفه ذخیره شد، اما گزینه‌های ترسیم منبع اعمال نشدند");
};
