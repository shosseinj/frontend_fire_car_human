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
  displaySourceUri: string;
  runtimeSourceUri: string;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
  sourceType: string;
  frameWidth?: number;
  frameHeight?: number;
  metadata: Record<string, unknown>;
  effectiveSettings: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

type PreviewSourceItem = {
  sourceUri: string;
  name: string;
};

type StaticVideoApiItem = {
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

const validationDetailMessage = (value: unknown): string | undefined => {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (Array.isArray(value)) {
    const messages = value.flatMap((item) => {
      if (!isRecord(item)) return [];
      const message = typeof item.msg === "string" ? item.msg : undefined;
      const location = Array.isArray(item.loc)
        ? item.loc.filter((part) => typeof part === "string" || typeof part === "number").join(".")
        : "";
      return message ? [`${location ? `${location}: ` : ""}${message}`] : [];
    });
    return messages.length > 0 ? messages.join("، ") : undefined;
  }
  if (isRecord(value)) return JSON.stringify(value);
  return undefined;
};

const readJson = async (
  response: Response,
  fallbackMessage: string,
): Promise<unknown> => {
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = isRecord(payload)
      ? validationDetailMessage(payload.detail)
      : undefined;
    throw new Error(detail ?? fallbackMessage);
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
    return `${url.protocol}//${credentials}${url.host}${url.pathname}${url.search}${url.hash}`;
  } catch {
    return normalized;
  }
};

const hasRedactedCredentials = (sourceUri: string): boolean =>
  /^rtsps?:\/\/\*\*\*:\*\*\*@/i.test(sourceUri.trim());

const normalizeSourceUriForMatching = (sourceUri: string): string => {
  const normalized = sourceUri.trim().replace(/\\/g, "/");
  if (!normalized) return "";

  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(normalized)) {
    return normalized.replace(/\/+$/, "");
  }

  try {
    const url = new URL(normalized);
    const credentials = url.username ? "***:***@" : "";
    const pathname = url.pathname.length > 1
      ? url.pathname.replace(/\/+$/, "")
      : url.pathname;
    return `${url.protocol.toLowerCase()}//${credentials}${url.host.toLowerCase()}${pathname}${url.search}${url.hash}`;
  } catch {
    return redactSourceUriForMatching(normalized).replace(/\/+$/, "");
  }
};

const sameSourceUri = (
  left: string | null | undefined,
  right: string | null | undefined,
): boolean =>
  Boolean(
    left
      && right
      && normalizeSourceUriForMatching(left) === normalizeSourceUriForMatching(right),
  );

const isValidSourceApiId = (value: string | null | undefined): value is string =>
  Boolean(value && /^[1-9]\d*$/.test(value.trim()));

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

const parseSourceItems = (
  value: unknown,
  previewItems: PreviewSourceItem[],
): SourceApiItem[] => {
  const usedPreviewIndexes = new Set<number>();

  return extractList(value, ["sources"]).flatMap((item) => {
    if (!isRecord(item)) return [];

    const apiId = firstIdentifier(item, ["id"]);
    const displaySourceUri = firstString(item, ["source_uri", "camera_url", "path"]);
    const name = firstString(item, ["name", "camera_name", "title"]);
    if (!apiId || !displaySourceUri || !name) return [];

    const exactIndex = previewItems.findIndex((candidate, index) =>
      !usedPreviewIndexes.has(index) && sameSourceUri(candidate.sourceUri, displaySourceUri),
    );
    const previewIndex = exactIndex >= 0
      ? exactIndex
      : previewItems.findIndex((candidate, index) =>
        !usedPreviewIndexes.has(index) && Boolean(candidate.name) && candidate.name === name,
      );
    const preview = previewIndex >= 0 ? previewItems[previewIndex] : undefined;
    if (previewIndex >= 0) usedPreviewIndexes.add(previewIndex);

    const realSourceUri = preview?.sourceUri
      ?? (hasRedactedCredentials(displaySourceUri) ? "" : displaySourceUri);

    return [{
      apiId,
      sourceUri: realSourceUri,
      displaySourceUri,
      runtimeSourceUri: realSourceUri,
      name,
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
      tasks: Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : [],
      sourceType: firstString(item, ["source_type", "type"]) ?? "rtsp",
      frameWidth: firstNumber(item, ["frame_width", "width"]),
      frameHeight: firstNumber(item, ["frame_height", "height", "high"]),
      metadata: extractMetadata(item),
      effectiveSettings: extractEffectiveSettings(item),
      createdAt: firstString(item, ["created_at_utc", "created_at"]),
      updatedAt: firstString(item, ["updated_at_utc", "updated_at"]),
    }];
  });
};

/**
 * Build Task Management choices exclusively from the camera and static-video
 * CRUD endpoints. The generic sources endpoint only attaches the processing
 * source database id, tasks and settings; it never adds selector rows.
 *
 * Camera `url` is intentionally retained as the real runtime `sourceUri`, so
 * RTSP credentials are never replaced by the public source response's
 * credential-safe `***:***` value.
 */
export const fetchProcessingSources = async (): Promise<ProcessingSource[]> => {
  const [cameraPayload, sourcePayload, staticVideoPayload] = await Promise.all([
    fetchPayload(
      buildUrl(URLs.fastapi.cameras, { skip: 0, limit: 1000 }),
      "خطا در دریافت دوربین‌ها",
    ),
    fetchPayload(URLs.fastapi.sources, "خطا در دریافت منابع پردازشی"),
    fetchPayload(URLs.fastapi.staticVideos, "خطا در دریافت ویدئوهای استاتیک"),
  ]);

  let previewPayload: unknown = [];
  try {
    previewPayload = await fetchPayload(
      URLs.fastapi.sourcePreviewConfig,
      "خطا در دریافت آدرس واقعی منابع ویدیویی",
    );
  } catch {
    // Optional here: /cams already provides the real RTSP URL and credentials.
  }

  const sources = parseSourceItems(
    sourcePayload,
    parsePreviewSources(previewPayload),
  );
  const cameras = parseCameraItems(cameraPayload);
  const staticVideos = parseStaticVideoItems(staticVideoPayload);

  const findMappedSource = (
    sourceUri: string,
    name: string,
    sourceType: "camera" | "static-video",
  ): SourceApiItem | undefined => {
    const uriMatch = sources.find((source) =>
      sameSourceUri(source.displaySourceUri, sourceUri)
      || sameSourceUri(source.runtimeSourceUri, sourceUri),
    );
    if (uriMatch) return uriMatch;

    const expectedBackendType = sourceType === "static-video" ? "static_video" : "rtsp";
    const normalizedName = name.trim().toLocaleLowerCase("fa");
    const nameMatches = sources.filter((source) =>
      source.name.trim().toLocaleLowerCase("fa") === normalizedName
      && source.sourceType === expectedBackendType,
    );
    return nameMatches.length === 1 ? nameMatches[0] : undefined;
  };

  const cameraSources = cameras.map((camera): ProcessingSource => {
    const source = findMappedSource(camera.sourceUri, camera.name, "camera");
    return {
      id: `camera:${camera.id}`,
      cameraApiId: camera.id,
      sourceApiId: source?.apiId,
      runtimeSourceId: camera.sourceUri,
      name: camera.name,
      type: "camera",
      enabled: source?.enabled ?? true,
      tasks: source?.tasks ?? [],
      sourceUri: camera.sourceUri,
      displaySourceUri: source?.displaySourceUri
        ?? redactSourceUriForMatching(camera.sourceUri),
      frameWidth: camera.frameWidth ?? source?.frameWidth,
      frameHeight: camera.frameHeight ?? source?.frameHeight,
      metadata: source?.metadata ?? {},
      effectiveSettings: source?.effectiveSettings ?? {},
      createdAt: source?.createdAt,
      updatedAt: source?.updatedAt,
    };
  });

  const staticVideoSources = staticVideos.map((video): ProcessingSource => {
    const source = findMappedSource(video.sourceUri, video.name, "static-video");
    return {
      id: `static:${video.sourceUri}`,
      sourceApiId: source?.apiId,
      runtimeSourceId: video.sourceUri,
      name: video.name,
      type: "static-video",
      enabled: source?.enabled ?? true,
      tasks: source?.tasks ?? [],
      sourceUri: video.sourceUri,
      displaySourceUri: source?.displaySourceUri ?? video.sourceUri,
      frameWidth: source?.frameWidth,
      frameHeight: source?.frameHeight,
      metadata: source?.metadata ?? {},
      effectiveSettings: source?.effectiveSettings ?? {},
      createdAt: source?.createdAt,
      updatedAt: source?.updatedAt,
    };
  });

  return [...cameraSources, ...staticVideoSources].sort((left, right) =>
    left.name.localeCompare(right.name, "fa"),
  );
};

const parseSingleSource = (
  value: unknown,
  currentSource: ProcessingSource,
): SourceApiItem | null => {
  const realSourceUri = currentSource.runtimeSourceId ?? currentSource.sourceUri ?? "";
  const parsed = parseSourceItems(
    [value],
    realSourceUri ? [{ sourceUri: realSourceUri, name: currentSource.name }] : [],
  );
  return parsed[0] ?? null;
};

const mergePatchedSource = (
  source: ProcessingSource,
  updated: SourceApiItem,
): ProcessingSource => ({
  ...source,
  sourceApiId: updated.apiId,
  runtimeSourceId: source.runtimeSourceId ?? updated.runtimeSourceUri,
  enabled: updated.enabled,
  tasks: updated.tasks,
  frameWidth: source.frameWidth ?? updated.frameWidth,
  frameHeight: source.frameHeight ?? updated.frameHeight,
  metadata: updated.metadata,
  effectiveSettings: updated.effectiveSettings,
  createdAt: updated.createdAt ?? source.createdAt,
  updatedAt: updated.updatedAt ?? source.updatedAt,
});

const requireSourceApiId = (source: ProcessingSource): string => {
  const id = source.sourceApiId?.trim();
  if (!isValidSourceApiId(id)) {
    throw new Error("شناسه معتبر منبع پردازشی برای ذخیره پیدا نشد");
  }
  return id;
};

const loadSourceRegistryItems = async (): Promise<SourceApiItem[]> => {
  const sourcePayload = await fetchPayload(
    URLs.fastapi.sources,
    "خطا در دریافت منابع پردازشی",
  );

  let previewPayload: unknown = [];
  try {
    previewPayload = await fetchPayload(
      URLs.fastapi.sourcePreviewConfig,
      "خطا در دریافت آدرس واقعی منابع ویدیویی",
    );
  } catch {
    // Matching can still use the camera's clear URL against the redacted list URI.
  }

  return parseSourceItems(sourcePayload, parsePreviewSources(previewPayload));
};

const findSourceForProcessingItem = (
  items: SourceApiItem[],
  source: ProcessingSource,
): SourceApiItem | undefined => {
  const runtimeUri = source.runtimeSourceId ?? source.sourceUri ?? "";
  const uriMatch = items.find((item) =>
    sameSourceUri(item.runtimeSourceUri, runtimeUri)
    || sameSourceUri(item.displaySourceUri, runtimeUri),
  );
  if (uriMatch) return uriMatch;

  const expectedBackendType = source.type === "static-video" ? "static_video" : "rtsp";
  const normalizedName = source.name.trim().toLocaleLowerCase("fa");
  const nameMatches = items.filter((item) =>
    item.name.trim().toLocaleLowerCase("fa") === normalizedName
    && item.sourceType === expectedBackendType,
  );
  return nameMatches.length === 1 ? nameMatches[0] : undefined;
};

const registerProcessingSource = async (
  source: ProcessingSource,
): Promise<SourceApiItem> => {
  const sourceUri = (source.runtimeSourceId ?? source.sourceUri ?? "").trim();
  if (!sourceUri || hasRedactedCredentials(sourceUri)) {
    throw new Error("آدرس واقعی و بدون ماسک منبع برای ثبت پردازش پیدا نشد");
  }

  const response = await authFetch(URLs.fastapi.sources, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_uri: sourceUri,
      name: source.name,
      enabled: source.enabled,
      tasks: source.tasks,
      frame_width: source.frameWidth ?? 640,
      frame_height: source.frameHeight ?? 640,
      source_type: source.type === "static-video" ? "static_video" : "rtsp",
      metadata: source.metadata,
    }),
  });

  if (response.status === 409) {
    const refreshedItems = await loadSourceRegistryItems();
    const existing = findSourceForProcessingItem(refreshedItems, source);
    if (existing && isValidSourceApiId(existing.apiId)) return existing;
  }

  const payload = await readJson(response, "خطا در ثبت منبع پردازشی");
  const created = parseSingleSource(payload, source);
  if (!created || !isValidSourceApiId(created.apiId)) {
    throw new Error("منبع پردازشی ثبت شد اما شناسه عددی معتبر دریافت نشد");
  }
  return created;
};

const ensureSourceForMutation = async (
  source: ProcessingSource,
): Promise<ProcessingSource> => {
  if (isValidSourceApiId(source.sourceApiId)) return source;

  const registryItems = await loadSourceRegistryItems();
  const matched = findSourceForProcessingItem(registryItems, source);
  if (matched && isValidSourceApiId(matched.apiId)) {
    return mergePatchedSource(source, matched);
  }

  const created = await registerProcessingSource(source);
  return mergePatchedSource(source, created);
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

const patchProcessingSource = async (
  source: ProcessingSource,
  body: Record<string, unknown>,
): Promise<ProcessingSource> => {
  const resolvedSource = await ensureSourceForMutation(source);
  const sourceApiId = requireSourceApiId(resolvedSource);
  const response = await authFetch(URLs.fastapi.sourceById(sourceApiId), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await readJson(response, "خطا در به‌روزرسانی منبع پردازشی");
  const updated = parseSingleSource(payload, resolvedSource);
  if (!updated) throw new Error("پاسخ به‌روزرسانی منبع پردازشی معتبر نیست");
  return mergePatchedSource(resolvedSource, updated);
};

export const assignProcessingTasks = async (
  source: ProcessingSource,
  processes: ProcessingType[],
  enabled?: boolean,
): Promise<ProcessingSource> =>
  patchProcessingSource(source, {
    tasks: processes.map((process) => PROCESSING_TO_BACKEND_TASK[process]),
    ...(typeof enabled === "boolean" ? { enabled } : {}),
  });

export const updateProcessingSourceTaskConfig = async (
  source: ProcessingSource,
  processes: ProcessingType[],
  thresholds: TaskThresholds,
  drawOptions: TaskDrawOptions,
  enabled = true,
  taskTitle?: string,
): Promise<ProcessingSource> =>
  patchProcessingSource(source, {
    tasks: processes.map((process) => PROCESSING_TO_BACKEND_TASK[process]),
    enabled,
    ...buildThresholdPayload(processes, thresholds),
    draw_human: drawOptions.draw_human,
    draw_fire: drawOptions.draw_fire,
    draw_smoke: drawOptions.draw_smoke,
    draw_vehicle: drawOptions.draw_vehicle,
    draw_plate: drawOptions.draw_plate,
    metadata: {
      ...source.metadata,
      ...drawOptions,
      task_managed: true,
      task_title: taskTitle?.trim() || source.name,
    },
  });

export const deleteProcessingTaskConfig = async (
  source: ProcessingSource,
): Promise<ProcessingSource> => {
  const metadata = { ...source.metadata };
  delete metadata.task_title;
  metadata.task_managed = false;

  return patchProcessingSource(source, {
    tasks: [],
    enabled: false,
    metadata,
  });
};
