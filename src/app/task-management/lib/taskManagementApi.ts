import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { fetchCameraRecords } from "../../services/cameraApi";
import { isCameraTask, type CameraResponse } from "../../types/camera";
import { parseStaticVideoResponseList, type StaticVideoResponse } from "../../types/staticVideo";
import {
  PROCESSING_TO_BACKEND_TASK,
  type ProcessingSource,
  type ProcessingType,
  type TaskDrawOptions,
  type TaskSourceCandidate,
  type TaskThresholds,
} from "../types";

type SourceRecord = Record<string, unknown>;

type PreviewSource = {
  sourceUri: string;
  name: string;
  sourceType?: string;
};

export type TaskManagementWorkspace = {
  sources: ProcessingSource[];
  candidates: TaskSourceCandidate[];
};

export type ProcessingSourceMediaPatch = {
  sourceUri: string;
  name: string;
  frameWidth: number;
  frameHeight: number;
  sourceType: "rtsp" | "static_video";
  loop?: boolean;
  cameraApiId?: string;
  staticVideoApiId?: string;
  metadata?: Record<string, unknown>;
};

const THRESHOLD_KEYS: Array<keyof Omit<TaskThresholds, "confirmation_threshold">> = [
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

const TOP_LEVEL_DRAW_KEYS = [
  "draw_zone",
  "draw_human",
  "draw_fire",
  "draw_smoke",
  "draw_vehicle",
  "draw_plate",
] as const;

const isRecord = (value: unknown): value is SourceRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asString = (value: unknown): string | undefined => {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
};

const asNumber = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const extractList = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload)) return [];
  for (const key of ["data", "items", "results", "sources", "records"]) {
    if (Array.isArray(payload[key])) return payload[key] as unknown[];
  }
  return [];
};

const readJson = async (response: Response, fallbackMessage: string): Promise<unknown> => {
  const payload = await response.json().catch(() => null);
  if (response.ok) return payload;

  let detail: string | undefined;
  if (isRecord(payload)) {
    if (typeof payload.detail === "string") detail = payload.detail;
    else if (Array.isArray(payload.detail)) {
      detail = payload.detail
        .flatMap((item) => isRecord(item) && typeof item.msg === "string" ? [item.msg] : [])
        .join("، ");
    }
  }
  throw new Error(detail || fallbackMessage);
};

const redactRtspCredentials = (sourceUri: string): string => {
  const value = sourceUri.trim();
  if (!/^rtsps?:\/\//i.test(value)) return value;
  try {
    const url = new URL(value);
    const credentials = url.username || url.password ? "***:***@" : "";
    return `${url.protocol}//${credentials}${url.host}${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value;
  }
};

const normalizedComparableUri = (sourceUri: string): string =>
  redactRtspCredentials(sourceUri)
    .replace(/\\/g, "/")
    .replace(/\/+$/, "")
    .toLocaleLowerCase("en-US");

const parsePreviewSources = (payload: unknown): PreviewSource[] =>
  extractList(payload).flatMap((item) => {
    if (!isRecord(item)) return [];
    const sourceUri = asString(item.source_uri);
    if (!sourceUri) return [];
    return [{
      sourceUri,
      name: asString(item.name) ?? "",
      sourceType: asString(item.source_type),
    }];
  });

const resolvePreviewSource = (
  record: SourceRecord,
  previews: PreviewSource[],
): PreviewSource | undefined => {
  const displayUri = asString(record.source_uri) ?? "";
  const name = asString(record.name) ?? "";
  const sourceType = asString(record.source_type) ?? "";
  const comparable = normalizedComparableUri(displayUri);

  return previews.find((item) => normalizedComparableUri(item.sourceUri) === comparable)
    ?? (() => {
      const matches = previews.filter((item) =>
        item.name === name && (!item.sourceType || item.sourceType === sourceType),
      );
      return matches.length === 1 ? matches[0] : undefined;
    })();
};

const parseMetadata = (record: SourceRecord): Record<string, unknown> => {
  const metadata = isRecord(record.metadata) ? { ...record.metadata } : {};
  TOP_LEVEL_DRAW_KEYS.forEach((key) => {
    if (typeof record[key] === "boolean") metadata[key] = record[key];
  });
  return metadata;
};

const parseEffectiveSettings = (
  record: SourceRecord,
  metadata: Record<string, unknown>,
): Record<string, unknown> => {
  const settings: Record<string, unknown> = {};
  THRESHOLD_KEYS.forEach((key) => {
    const value = asNumber(record[key]);
    if (value !== undefined) settings[key] = value;
  });

  const overrides = isRecord(metadata._settings_overrides)
    ? metadata._settings_overrides
    : {};
  // Source-owned thresholds come from the top-level /sources response.
  // Only the two presentation-classification thresholds remain legacy
  // metadata overrides in this backend.
  if (typeof overrides.face_rec_score === "number") {
    settings.face_rec_score = overrides.face_rec_score;
  }
  if (typeof overrides.confirmation_threshold === "number") {
    settings.confirmation_threshold = overrides.confirmation_threshold;
  }
  return settings;
};

const readCameraApiId = (metadata: Record<string, unknown>): string | undefined => {
  const value = metadata.camera_api_id ?? metadata.camera_id;
  const normalized = asString(value);
  return normalized && /^[1-9]\d*$/.test(normalized) ? normalized : undefined;
};

const readPositiveIntegerId = (value: unknown): string | undefined => {
  const normalized = asString(value);
  return normalized && /^[1-9]\d*$/.test(normalized) ? normalized : undefined;
};

const parseSource = (
  value: unknown,
  previews: PreviewSource[],
  current?: ProcessingSource,
): ProcessingSource | null => {
  if (!isRecord(value)) return null;

  const sourceApiId = asString(value.id);
  const displaySourceUri = asString(value.source_uri);
  const name = asString(value.name);
  if (!sourceApiId || !displaySourceUri || !name) return null;

  const preview = resolvePreviewSource(value, previews);
  const sourceUri = preview?.sourceUri
    ?? current?.sourceUri
    ?? (displaySourceUri.includes("***:***") ? null : displaySourceUri);
  const sourceType = asString(value.source_type) ?? "rtsp";
  const metadata = parseMetadata(value);

  return {
    id: `source:${sourceApiId}`,
    sourceApiId,
    cameraApiId: readCameraApiId(metadata) ?? current?.cameraApiId,
    staticVideoApiId: readPositiveIntegerId(value.static_video_id) ?? current?.staticVideoApiId,
    runtimeSourceId: sourceUri ?? displaySourceUri,
    name,
    type: sourceType === "static_video" ? "static-video" : "camera",
    enabled: typeof value.enabled === "boolean" ? value.enabled : true,
    tasks: Array.isArray(value.tasks) ? value.tasks.filter(isCameraTask) : [],
    sourceUri,
    displaySourceUri,
    frameWidth: asNumber(value.frame_width),
    frameHeight: asNumber(value.frame_height),
    roomId: asNumber(value.room_id) ?? null,
    fps: asNumber(value.fps) ?? null,
    loop: typeof value.loop === "boolean" ? value.loop : true,
    countsForAttendance: typeof value.counts_for_attendance === "boolean" ? value.counts_for_attendance : true,
    metadata,
    effectiveSettings: parseEffectiveSettings(value, metadata),
    createdAt: asString(value.created_at_jalali),
    updatedAt: asString(value.updated_at_jalali),
  };
};

const fetchPreviewSources = async (): Promise<PreviewSource[]> => {
  try {
    const response = await authFetch(URLs.fastapi.sourcePreviewConfig, { cache: "no-store" });
    const payload = await readJson(response, "خطا در دریافت آدرس واقعی منابع");
    return parsePreviewSources(payload);
  } catch {
    // Source CRUD still works when the optional preview service is unavailable.
    return [];
  }
};

export const fetchProcessingSources = async (): Promise<ProcessingSource[]> => {
  const [response, previews] = await Promise.all([
    authFetch(URLs.fastapi.sources, { cache: "no-store" }),
    fetchPreviewSources(),
  ]);
  const payload = await readJson(response, "خطا در دریافت منابع پردازشی");

  return extractList(payload)
    .flatMap((item) => {
      const parsed = parseSource(item, previews);
      return parsed ? [parsed] : [];
    })
    .sort((left, right) => left.name.localeCompare(right.name, "fa"));
};

const sourceHasAssignedTasks = (source: ProcessingSource): boolean =>
  source.tasks.length > 0 || source.metadata.task_managed === true;

const findCameraSource = (
  camera: CameraResponse,
  sources: ProcessingSource[],
  usedSourceIds: Set<string>,
): ProcessingSource | undefined => {
  const exactByCameraId = sources.find((source) =>
    source.type === "camera"
    && source.cameraApiId === String(camera.id)
    && !usedSourceIds.has(source.id),
  );
  if (exactByCameraId) return exactByCameraId;

  const comparableUri = normalizedComparableUri(camera.url);
  const uriAndNameMatches = sources.filter((source) =>
    source.type === "camera"
    && !usedSourceIds.has(source.id)
    && source.name === camera.camera_name
    && Boolean(source.sourceUri ?? source.displaySourceUri)
    && normalizedComparableUri(source.sourceUri ?? source.displaySourceUri ?? "") === comparableUri,
  );
  if (uriAndNameMatches.length === 1) return uriAndNameMatches[0];

  const nameMatches = sources.filter((source) =>
    source.type === "camera"
    && !usedSourceIds.has(source.id)
    && source.name === camera.camera_name,
  );
  return nameMatches.length === 1 ? nameMatches[0] : undefined;
};

const findStaticVideoSource = (
  video: StaticVideoResponse,
  sources: ProcessingSource[],
  usedSourceIds: Set<string>,
): ProcessingSource | undefined => {
  const videoId = String(video.id);
  const idMatch = sources.find((source) =>
    source.type === "static-video"
    && !usedSourceIds.has(source.id)
    && source.staticVideoApiId === videoId,
  );
  if (idMatch) return idMatch;

  const comparableUri = normalizedComparableUri(video.source_uri);
  const exactMatches = sources.filter((source) =>
    source.type === "static-video"
    && !usedSourceIds.has(source.id)
    && Boolean(source.sourceUri ?? source.displaySourceUri)
    && normalizedComparableUri(source.sourceUri ?? source.displaySourceUri ?? "") === comparableUri,
  );
  if (exactMatches.length === 1) return exactMatches[0];

  const nameMatches = sources.filter((source) =>
    source.type === "static-video"
    && !usedSourceIds.has(source.id)
    && source.name === video.name,
  );
  return nameMatches.length === 1 ? nameMatches[0] : undefined;
};

export const buildTaskSourceCandidates = (
  cameras: CameraResponse[],
  staticVideos: StaticVideoResponse[],
  sources: ProcessingSource[],
): TaskSourceCandidate[] => {
  const usedSourceIds = new Set<string>();

  const cameraCandidates = cameras.map((camera): TaskSourceCandidate => {
    const source = findCameraSource(camera, sources, usedSourceIds);
    if (source) usedSourceIds.add(source.id);

    const comparableCameraUri = normalizedComparableUri(camera.url);
    const conflictingSource = !source
      ? sources.find((item) =>
          item.type === "camera"
          && Boolean(item.sourceUri ?? item.displaySourceUri)
          && normalizedComparableUri(item.sourceUri ?? item.displaySourceUri ?? "") === comparableCameraUri,
        )
      : undefined;
    const lockedByTask = Boolean(source && sourceHasAssignedTasks(source));
    const lockedByDuplicateUri = Boolean(conflictingSource);
    const locked = lockedByTask || lockedByDuplicateUri;
    return {
      id: `camera:${camera.id}`,
      mediaId: String(camera.id),
      type: "camera",
      name: camera.camera_name,
      sourceUri: camera.url,
      displaySourceUri: redactRtspCredentials(camera.url),
      frameWidth: camera.width,
      frameHeight: camera.high,
      sourceType: "rtsp",
      loop: true,
      cameraApiId: String(camera.id),
      metadata: {
        camera_api_id: camera.id,
        section_id: camera.section_id,
      },
      source,
      locked,
      lockedReason: lockedByTask
        ? "این دوربین قبلاً وظیفه پردازشی دارد"
        : lockedByDuplicateUri
          ? "آدرس این دوربین قبلاً به یک source دیگر اختصاص داده شده است"
          : undefined,
    };
  });

  const videoCandidates = staticVideos.map((video): TaskSourceCandidate => {
    const source = findStaticVideoSource(video, sources, usedSourceIds);
    if (source) usedSourceIds.add(source.id);
    const locked = Boolean(source && sourceHasAssignedTasks(source));
    return {
      id: `static-video:${video.source_uri}`,
      mediaId: video.source_uri,
      type: "static-video",
      name: video.name,
      sourceUri: video.source_uri,
      displaySourceUri: video.source_uri,
      frameWidth: source?.frameWidth ?? 640,
      frameHeight: source?.frameHeight ?? 640,
      sourceType: "static_video",
      loop: video.loop,
      staticVideoApiId: String(video.id),
      metadata: {
        ...(source?.metadata ?? {}),
        static_video_source_uri: video.source_uri,
      },
      source,
      locked,
      lockedReason: locked ? "این ویدئو قبلاً وظیفه پردازشی دارد" : undefined,
    };
  });

  return [...cameraCandidates, ...videoCandidates]
    .sort((left, right) => left.name.localeCompare(right.name, "fa"));
};

export const fetchTaskManagementWorkspace = async (): Promise<TaskManagementWorkspace> => {
  const [sources, cameras, staticVideoResponse] = await Promise.all([
    fetchProcessingSources(),
    fetchCameraRecords(),
    authFetch(URLs.fastapi.staticVideos, { cache: "no-store" }),
  ]);
  const staticVideoPayload = await readJson(staticVideoResponse, "خطا در دریافت ویدئوهای استاتیک");
  const staticVideos = parseStaticVideoResponseList(staticVideoPayload);
  return {
    sources,
    candidates: buildTaskSourceCandidates(cameras, staticVideos, sources),
  };
};

const requireSourceApiId = (source: ProcessingSource): string => {
  const value = source.sourceApiId?.trim();
  if (!value || !/^[1-9]\d*$/.test(value)) {
    throw new Error("شناسه عددی معتبر منبع پردازشی پیدا نشد");
  }
  return value;
};

const compactPayload = (value: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined));

const patchProcessingSource = async (
  source: ProcessingSource,
  body: Record<string, unknown>,
): Promise<ProcessingSource> => {
  const sourceApiId = requireSourceApiId(source);
  const response = await authFetch(URLs.fastapi.sourceById(sourceApiId), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(compactPayload(body)),
  });
  const payload = await readJson(response, "خطا در به‌روزرسانی منبع پردازشی");
  const updated = parseSource(payload, [], source);
  if (!updated) throw new Error("پاسخ به‌روزرسانی منبع پردازشی معتبر نیست");
  return updated;
};

const buildThresholdPayload = (
  processes: ProcessingType[],
  thresholds: TaskThresholds,
): Record<string, number> => {
  const payload: Record<string, number> = {};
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

const buildTaskConfigPayload = (
  baseMetadata: Record<string, unknown>,
  processes: ProcessingType[],
  thresholds: TaskThresholds,
  drawOptions: TaskDrawOptions,
  enabled: boolean,
  title?: string,
  mediaPatch?: ProcessingSourceMediaPatch,
): Record<string, unknown> => {
  const currentOverrides = isRecord(baseMetadata._settings_overrides)
    ? baseMetadata._settings_overrides
    : {};
  const metadata = {
    ...baseMetadata,
    ...(mediaPatch?.metadata ?? {}),
    ...(mediaPatch?.cameraApiId ? { camera_api_id: Number(mediaPatch.cameraApiId) } : {}),
    ...drawOptions,
    task_managed: processes.length > 0,
    task_title: title?.trim() || mediaPatch?.name || "",
    _settings_overrides: {
      ...currentOverrides,
      face_rec_score: thresholds.face_rec_score,
      confirmation_threshold: thresholds.confirmation_threshold,
    },
  };

  return compactPayload({
    tasks: processes.map((process) => PROCESSING_TO_BACKEND_TASK[process]),
    enabled,
    ...buildThresholdPayload(processes, thresholds),
    draw_zone: drawOptions.draw_zone,
    draw_human: drawOptions.draw_human,
    draw_fire: drawOptions.draw_fire,
    draw_smoke: drawOptions.draw_smoke,
    draw_vehicle: drawOptions.draw_vehicle,
    draw_plate: drawOptions.draw_plate,
    source_uri: mediaPatch?.sourceUri,
    name: mediaPatch?.name,
    frame_width: mediaPatch?.frameWidth,
    frame_height: mediaPatch?.frameHeight,
    source_type: mediaPatch?.sourceType,
    loop: mediaPatch?.loop,
    metadata,
  });
};

export const updateProcessingSourceTaskConfig = async (
  source: ProcessingSource,
  processes: ProcessingType[],
  thresholds: TaskThresholds,
  drawOptions: TaskDrawOptions,
  enabled = true,
  title?: string,
  mediaPatch?: ProcessingSourceMediaPatch,
): Promise<ProcessingSource> =>
  patchProcessingSource(
    source,
    buildTaskConfigPayload(
      source.metadata,
      processes,
      thresholds,
      drawOptions,
      enabled,
      title,
      mediaPatch,
    ),
  );

export const createProcessingSourceTaskConfig = async (
  candidate: TaskSourceCandidate,
  processes: ProcessingType[],
  thresholds: TaskThresholds,
  drawOptions: TaskDrawOptions,
  enabled = true,
  title?: string,
): Promise<ProcessingSource> => {
  if (candidate.source) {
    return updateProcessingSourceTaskConfig(
      candidate.source,
      processes,
      thresholds,
      drawOptions,
      enabled,
      title,
      {
        sourceUri: candidate.sourceUri,
        name: candidate.name,
        frameWidth: candidate.frameWidth,
        frameHeight: candidate.frameHeight,
        sourceType: candidate.sourceType,
        loop: candidate.loop,
        cameraApiId: candidate.cameraApiId,
        metadata: candidate.metadata,
      },
    );
  }

  const mediaPatch: ProcessingSourceMediaPatch = {
    sourceUri: candidate.sourceUri,
    name: candidate.name,
    frameWidth: candidate.frameWidth,
    frameHeight: candidate.frameHeight,
    sourceType: candidate.sourceType,
    loop: candidate.loop,
    cameraApiId: candidate.cameraApiId,
    staticVideoApiId: candidate.staticVideoApiId,
    metadata: candidate.metadata,
  };
  const body: Record<string, unknown> = {
    name: candidate.name,
    frame_width: candidate.frameWidth,
    frame_height: candidate.frameHeight,
    source_type: candidate.sourceType,
    loop: candidate.loop ?? (candidate.sourceType === "static_video" ? false : true),
    ...buildTaskConfigPayload(
      candidate.metadata,
      processes,
      thresholds,
      drawOptions,
      enabled,
      title,
      mediaPatch,
    ),
  };
  if (candidate.type === "static-video" && candidate.staticVideoApiId) {
    body.static_video_id = Number(candidate.staticVideoApiId);
    delete body.source_uri;
  } else {
    body.source_uri = candidate.sourceUri;
  }

  const response = await authFetch(URLs.fastapi.sources, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(compactPayload(body)),
  });
  const payload = await readJson(response, "خطا در ایجاد منبع پردازشی");
  const fallback: ProcessingSource = {
    id: candidate.id,
    cameraApiId: candidate.cameraApiId,
    name: candidate.name,
    type: candidate.type,
    enabled,
    tasks: [],
    sourceUri: candidate.sourceUri,
    runtimeSourceId: candidate.sourceUri,
    displaySourceUri: candidate.displaySourceUri,
    frameWidth: candidate.frameWidth,
    frameHeight: candidate.frameHeight,
    loop: candidate.loop,
    metadata: candidate.metadata,
    effectiveSettings: {},
  };
  const created = parseSource(payload, [], fallback);
  if (!created) throw new Error("پاسخ ایجاد منبع پردازشی معتبر نیست");
  return created;
};

/** Enable or disable a source through the dedicated backend lifecycle endpoint. */
export const setProcessingSourceEnabled = async (
  source: ProcessingSource,
  enabled: boolean,
): Promise<ProcessingSource> => {
  const sourceApiId = requireSourceApiId(source);
  const endpoint = enabled
    ? URLs.fastapi.enableSourceById(sourceApiId)
    : URLs.fastapi.disableSourceById(sourceApiId);
  const response = await authFetch(endpoint, { method: "POST" });
  const payload = await readJson(
    response,
    enabled ? "خطا در فعال‌سازی منبع پردازشی" : "خطا در غیرفعال‌سازی منبع پردازشی",
  );
  const updated = parseSource(payload, [], source);
  if (!updated) throw new Error("پاسخ تغییر وضعیت منبع پردازشی معتبر نیست");
  return updated;
};

/** Delete the source row itself through DELETE /api/v1/sources/{id}. */
export const deleteProcessingSource = async (
  source: ProcessingSource,
): Promise<void> => {
  const sourceApiId = requireSourceApiId(source);
  const response = await authFetch(URLs.fastapi.sourceById(sourceApiId), {
    method: "DELETE",
  });
  if (response.ok) return;
  await readJson(response, "خطا در حذف منبع پردازشی");
};
