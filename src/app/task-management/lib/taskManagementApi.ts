import { buildUrl, URLs } from "../../config/urls";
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
  id: string;
  name: string;
  sourceUri: string;
  frameWidth?: number;
  frameHeight?: number;
};

type SourceApiItem = {
  apiId: string;
  sourceUri: string;
  runtimeSourceUri: string;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
  sourceType: string;
  frameWidth?: number;
  frameHeight?: number;
  metadata: Record<string, unknown>;
  effectiveSettings: Record<string, unknown>;
};

type StaticVideoApiItem = {
  sourceUri: string;
  name: string;
};

type PreviewSourceItem = {
  sourceUri: string;
  name: string;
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

const SOURCE_DRAW_KEYS = [
  "draw_human",
  "draw_fire",
  "draw_smoke",
  "draw_vehicle",
  "draw_plate",
] as const;

const firstString = (
  record: Record<string, unknown>,
  keys: string[],
): string | undefined => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
};

const firstIdentifier = (
  record: Record<string, unknown>,
  keys: string[],
): string | undefined => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return undefined;
};

const firstNumber = (
  record: Record<string, unknown>,
  keys: string[],
): number | undefined => {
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
    if (Array.isArray(payload[key])) return payload[key] as unknown[];
  }
  return [];
};

const extractEffectiveSettings = (
  record: Record<string, unknown>,
): Record<string, unknown> => {
  const topLevel: Record<string, unknown> = {};
  THRESHOLD_KEYS.forEach((key) => {
    if (typeof record[key] === "number") topLevel[key] = record[key];
  });

  const overrides = isRecord(record.settings_overrides)
    ? record.settings_overrides
    : {};
  const effective = isRecord(record.effective_settings)
    ? record.effective_settings
    : isRecord(record.effective)
      ? record.effective
      : {};

  return { ...topLevel, ...overrides, ...effective };
};

const extractMetadata = (
  record: Record<string, unknown>,
): Record<string, unknown> => {
  const metadata = isRecord(record.metadata) ? { ...record.metadata } : {};
  SOURCE_DRAW_KEYS.forEach((key) => {
    if (typeof record[key] === "boolean") metadata[key] = record[key];
  });
  return metadata;
};

const readJson = async (
  response: Response,
  fallbackMessage: string,
): Promise<unknown> => {
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (isRecord(payload)) {
      if (typeof payload.detail === "string") throw new Error(payload.detail);
      if (isRecord(payload.detail)) throw new Error(JSON.stringify(payload.detail));
    }
    throw new Error(fallbackMessage);
  }
  return payload;
};

const fetchPayload = async (
  url: string,
  fallbackMessage: string,
): Promise<unknown> =>
  readJson(await authFetch(url, { cache: "no-store" }), fallbackMessage);

const redactSourceUriForMatching = (sourceUri: string): string => {
  const normalized = sourceUri.trim();
  if (!/^rtsps?:\/\//i.test(normalized)) return normalized;
  try {
    const url = new URL(normalized);
    const credentials = url.username ? "***:***@" : "";
    const port = url.port ? `:${url.port}` : "";
    return `${url.protocol}//${credentials}${url.hostname}${port}${url.pathname}`;
  } catch {
    return normalized;
  }
};

const sameSourceUri = (
  left: string | null | undefined,
  right: string | null | undefined,
): boolean =>
  Boolean(
    left &&
      right &&
      (left === right ||
        redactSourceUriForMatching(left) === redactSourceUriForMatching(right)),
  );

const parseCameraItems = (value: unknown): CameraApiItem[] =>
  extractList(value, ["cameras"]).flatMap((item) => {
    if (!isRecord(item)) return [];
    const id = firstIdentifier(item, ["id", "camera_id"]);
    const name = firstString(item, ["camera_name", "name", "title"]);
    const sourceUri = firstString(item, ["url", "source_uri", "camera_url"]);
    if (!id || !name || !sourceUri) return [];

    return [{
      id,
      name,
      sourceUri,
      frameWidth: firstNumber(item, ["width", "frame_width"]),
      frameHeight: firstNumber(item, ["high", "height", "frame_height"]),
    }];
  });

const parsePreviewSources = (value: unknown): PreviewSourceItem[] =>
  extractList(value, ["sources"]).flatMap((item) => {
    if (!isRecord(item)) return [];
    const sourceUri = firstString(item, ["source_uri"]);
    if (!sourceUri) return [];
    return [{
      sourceUri,
      name: firstString(item, ["name", "camera_name"]) ?? "",
    }];
  });

const parseSourceItems = (
  value: unknown,
  previewItems: PreviewSourceItem[],
): SourceApiItem[] =>
  extractList(value, ["sources"]).flatMap((item) => {
    if (!isRecord(item)) return [];

    const apiId = firstIdentifier(item, ["id"]);
    const sourceUri = firstString(item, ["source_uri", "camera_url", "path"]);
    const name = firstString(item, ["name", "camera_name", "title"]);
    if (!apiId || !sourceUri || !name) return [];

    const preview = previewItems.find((candidate) =>
      sameSourceUri(candidate.sourceUri, sourceUri) ||
      (candidate.name && candidate.name === name),
    );

    return [{
      apiId,
      sourceUri,
      runtimeSourceUri: preview?.sourceUri ?? sourceUri,
      name,
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
      tasks: Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : [],
      sourceType: firstString(item, ["source_type", "type"]) ?? "rtsp",
      frameWidth: firstNumber(item, ["frame_width", "width"]),
      frameHeight: firstNumber(item, ["frame_height", "height", "high"]),
      metadata: extractMetadata(item),
      effectiveSettings: extractEffectiveSettings(item),
    }];
  });

const parseStaticVideoItems = (value: unknown): StaticVideoApiItem[] =>
  extractList(value, ["static_videos", "staticVideos", "videos"]).flatMap(
    (item) => {
      if (!isRecord(item)) return [];
      const sourceUri = firstString(item, [
        "source_uri",
        "file_path",
        "path",
        "url",
      ]);
      const name = firstString(item, ["name", "title", "filename", "file_name"]);
      if (!sourceUri || !name) return [];
      return [{ sourceUri, name }];
    },
  );

const sourceTypeToUiType = (
  sourceType: string,
  metadata: Record<string, unknown> = {},
): ProcessingSource["type"] => {
  const normalized = sourceType.trim().toLowerCase().replaceAll("-", "_");
  const metadataKind = typeof metadata.kind === "string"
    ? metadata.kind.trim().toLowerCase().replaceAll("-", "_")
    : "";
  return normalized === "static_video" || metadataKind === "video_file"
    ? "static-video"
    : "camera";
};

export const fetchProcessingSources = async (): Promise<ProcessingSource[]> => {
  const [cameraResult, sourceResult, staticVideoResult, previewResult] =
    await Promise.allSettled([
      fetchPayload(
        buildUrl(URLs.fastapi.cameras, { skip: 0, limit: 1000 }),
        "خطا در دریافت دوربین‌ها",
      ),
      fetchPayload(URLs.fastapi.sources, "خطا در دریافت منابع پردازشی"),
      fetchPayload(URLs.fastapi.staticVideos, "خطا در دریافت ویدئوهای استاتیک"),
      fetchPayload(URLs.fastapi.sourcePreviewConfig, "خطا در دریافت تنظیمات پیش‌نمایش"),
    ]);

  if (
    cameraResult.status === "rejected" &&
    sourceResult.status === "rejected" &&
    staticVideoResult.status === "rejected"
  ) {
    const firstError = [cameraResult, sourceResult, staticVideoResult].find(
      (result) => result.status === "rejected" && result.reason instanceof Error,
    );
    throw new Error(
      firstError?.status === "rejected" && firstError.reason instanceof Error
        ? firstError.reason.message
        : "دریافت دوربین‌ها و ویدئوها با خطا روبه‌رو شد.",
    );
  }

  const previewItems = parsePreviewSources(
    previewResult.status === "fulfilled" ? previewResult.value : [],
  );
  const cameras = parseCameraItems(
    cameraResult.status === "fulfilled" ? cameraResult.value : [],
  );
  const sources = parseSourceItems(
    sourceResult.status === "fulfilled" ? sourceResult.value : [],
    previewItems,
  );
  const staticVideos = parseStaticVideoItems(
    staticVideoResult.status === "fulfilled" ? staticVideoResult.value : [],
  );

  const merged = new Map<string, ProcessingSource>();

  sources.forEach((source) => {
    const matchingCamera = cameras.find((camera) =>
      sameSourceUri(camera.sourceUri, source.sourceUri),
    );
    const matchingStaticVideo = staticVideos.find((video) =>
      sameSourceUri(video.sourceUri, source.sourceUri),
    );
    const type = matchingStaticVideo
      ? "static-video"
      : sourceTypeToUiType(source.sourceType, source.metadata);

    merged.set(`source:${source.apiId}`, {
      id: `source:${source.apiId}`,
      cameraApiId: matchingCamera?.id,
      sourceApiId: source.apiId,
      runtimeSourceId: source.runtimeSourceUri,
      name: matchingStaticVideo?.name ?? matchingCamera?.name ?? source.name,
      type,
      enabled: source.enabled,
      tasks: source.tasks,
      sourceUri: matchingCamera?.sourceUri ?? matchingStaticVideo?.sourceUri ?? source.sourceUri,
      frameWidth: matchingCamera?.frameWidth ?? source.frameWidth,
      frameHeight: matchingCamera?.frameHeight ?? source.frameHeight,
      metadata: source.metadata,
      effectiveSettings: source.effectiveSettings,
    });
  });

  cameras.forEach((camera) => {
    const existing = [...merged.values()].find((source) =>
      sameSourceUri(source.sourceUri, camera.sourceUri),
    );
    if (existing) return;

    merged.set(`camera:${camera.id}`, {
      id: `camera:${camera.id}`,
      cameraApiId: camera.id,
      name: camera.name,
      type: "camera",
      enabled: true,
      tasks: [],
      sourceUri: camera.sourceUri,
      runtimeSourceId: camera.sourceUri,
      frameWidth: camera.frameWidth,
      frameHeight: camera.frameHeight,
      metadata: {},
      effectiveSettings: {},
    });
  });

  staticVideos.forEach((video) => {
    const existing = [...merged.values()].find((source) =>
      sameSourceUri(source.sourceUri, video.sourceUri),
    );
    if (existing) return;

    merged.set(`static:${video.sourceUri}`, {
      id: `static:${video.sourceUri}`,
      name: video.name,
      type: "static-video",
      enabled: true,
      tasks: [],
      sourceUri: video.sourceUri,
      runtimeSourceId: video.sourceUri,
      metadata: {},
      effectiveSettings: {},
    });
  });

  return [...merged.values()].sort((left, right) =>
    left.name.localeCompare(right.name, "fa"),
  );
};

const parseSingleSource = (value: unknown): SourceApiItem | null => {
  const parsed = parseSourceItems([value], []);
  return parsed[0] ?? null;
};

export const ensureProcessingSource = async (
  source: ProcessingSource,
): Promise<ProcessingSource> => {
  if (source.sourceApiId) return source;
  if (!source.sourceUri) throw new Error("آدرس منبع انتخاب‌شده موجود نیست");

  const response = await authFetch(URLs.fastapi.sources, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_uri: source.sourceUri,
      name: source.name,
      enabled: source.enabled,
      tasks: source.tasks,
      frame_width: source.frameWidth ?? 640,
      frame_height: source.frameHeight ?? 640,
      source_type: source.type === "static-video" ? "static_video" : "rtsp",
      metadata: source.metadata,
    }),
  });

  const payload = await readJson(response, "ثبت منبع پردازشی با خطا روبه‌رو شد");
  const created = parseSingleSource(payload);
  if (!created) throw new Error("پاسخ ثبت منبع پردازشی معتبر نیست");

  return {
    ...source,
    id: `source:${created.apiId}`,
    sourceApiId: created.apiId,
    runtimeSourceId: source.runtimeSourceId ?? source.sourceUri ?? created.runtimeSourceUri,
    enabled: created.enabled,
    tasks: created.tasks,
    sourceUri: source.sourceUri,
    metadata: created.metadata,
    effectiveSettings: created.effectiveSettings,
  };
};

const sourceMutationId = (source: ProcessingSource): string =>
  source.sourceApiId ?? source.runtimeSourceId ?? source.sourceUri ?? source.id;

export const assignProcessingTasks = async (
  source: ProcessingSource,
  processes: ProcessingType[],
  enabled?: boolean,
): Promise<void> => {
  const response = await authFetch(URLs.fastapi.sourceTaskAssignment, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_ids: [sourceMutationId(source)],
      tasks: processes.map((process) => PROCESSING_TO_BACKEND_TASK[process]),
      ...(typeof enabled === "boolean" ? { enabled } : {}),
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

export const updateProcessingSourceSettings = async (
  source: ProcessingSource,
  processes: ProcessingType[],
  thresholds: TaskThresholds,
  drawOptions: TaskDrawOptions,
): Promise<void> => {
  if (!source.sourceApiId) throw new Error("شناسه منبع پردازشی موجود نیست");

  const response = await authFetch(
    `${URLs.fastapi.sources}/${encodeURIComponent(source.sourceApiId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...buildThresholdPayload(processes, thresholds),
        draw_human: drawOptions.draw_human,
        draw_fire: drawOptions.draw_fire,
        draw_smoke: drawOptions.draw_smoke,
        draw_vehicle: drawOptions.draw_vehicle,
        draw_plate: drawOptions.draw_plate,
        metadata: { ...source.metadata, ...drawOptions },
      }),
    },
  );
  await readJson(
    response,
    "وظیفه ذخیره شد، اما تنظیمات منبع پردازشی اعمال نشدند",
  );
};
