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

type SourceRecord = Record<string, unknown>;

type PreviewSource = {
  sourceUri: string;
  name: string;
  sourceType?: string;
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
  redactRtspCredentials(sourceUri).replace(/\/+$/, "").toLocaleLowerCase("en-US");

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
  Object.assign(settings, overrides);

  if (typeof overrides.face_rec_score === "number") {
    settings.face_recognition_threshold = overrides.face_rec_score;
  }
  if (typeof overrides.confirmation_threshold === "number") {
    settings.confirmation_threshold = overrides.confirmation_threshold;
  }
  return settings;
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
    runtimeSourceId: sourceUri ?? displaySourceUri,
    name,
    type: sourceType === "static_video" ? "static-video" : "camera",
    enabled: typeof value.enabled === "boolean" ? value.enabled : true,
    tasks: Array.isArray(value.tasks) ? value.tasks.filter(isCameraTask) : [],
    sourceUri,
    displaySourceUri,
    frameWidth: asNumber(value.frame_width),
    frameHeight: asNumber(value.frame_height),
    metadata,
    effectiveSettings: parseEffectiveSettings(value, metadata),
    createdAt: asString(value.created_at_utc),
    updatedAt: asString(value.updated_at_utc),
  };
};

const fetchPreviewSources = async (): Promise<PreviewSource[]> => {
  try {
    const response = await authFetch(URLs.fastapi.sourcePreviewConfig, { cache: "no-store" });
    const payload = await readJson(response, "خطا در دریافت آدرس واقعی منابع");
    return parsePreviewSources(payload);
  } catch {
    // The sources endpoint is still usable when preview is disabled or unavailable.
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

export const assignProcessingTasks = async (
  source: ProcessingSource,
  processes: ProcessingType[],
  enabled?: boolean,
): Promise<ProcessingSource> =>
  patchProcessingSource(source, {
    tasks: processes.map((process) => PROCESSING_TO_BACKEND_TASK[process]),
    enabled,
  });

export const updateProcessingSourceTaskConfig = async (
  source: ProcessingSource,
  processes: ProcessingType[],
  thresholds: TaskThresholds,
  drawOptions: TaskDrawOptions,
  enabled = true,
  title?: string,
): Promise<ProcessingSource> => {
  const currentOverrides = isRecord(source.metadata._settings_overrides)
    ? source.metadata._settings_overrides
    : {};

  return patchProcessingSource(source, {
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
      task_title: title?.trim() || source.name,
      _settings_overrides: {
        ...currentOverrides,
        face_rec_score: thresholds.face_recognition_threshold,
        confirmation_threshold: thresholds.confirmation_threshold,
      },
    },
  });
};

/** Remove only the processing configuration. The camera/video source itself remains registered. */
export const deleteProcessingTaskConfig = async (
  source: ProcessingSource,
): Promise<ProcessingSource> => {
  const currentOverrides = isRecord(source.metadata._settings_overrides)
    ? source.metadata._settings_overrides
    : {};

  return patchProcessingSource(source, {
    tasks: [],
    metadata: {
      ...source.metadata,
      task_managed: false,
      task_title: "",
      _settings_overrides: currentOverrides,
    },
  });
};
