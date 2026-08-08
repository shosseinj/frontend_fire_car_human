import {
  DEFAULT_DRAW_OPTIONS,
  DEFAULT_THRESHOLDS,
  DRAW_OPTION_KEYS,
  clampThreshold,
  type ProcessingType,
  type TaskDrawOptions,
  type TaskItem,
  type TaskSourceType,
  type TaskThresholdKey,
} from "../types";

const STORAGE_KEY = "task_management_workspace_v1";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isSourceType = (value: unknown): value is TaskSourceType =>
  value === "camera" || value === "static-video";

const isProcessingType = (value: unknown): value is ProcessingType =>
  value === "face" || value === "plate" || value === "fire";

const readThreshold = (
  thresholds: Record<string, unknown>,
  key: TaskThresholdKey,
  legacyKey?: "face" | "plate" | "fire",
): number => {
  const direct = thresholds[key];
  if (typeof direct === "number") return clampThreshold(direct);
  const legacy = legacyKey ? thresholds[legacyKey] : undefined;
  if (typeof legacy === "number") return clampThreshold(legacy);
  return DEFAULT_THRESHOLDS[key];
};

const readDrawOptions = (value: unknown): TaskDrawOptions => {
  if (!isRecord(value)) return { ...DEFAULT_DRAW_OPTIONS };
  const result = { ...DEFAULT_DRAW_OPTIONS };
  DRAW_OPTION_KEYS.forEach((key) => {
    if (typeof value[key] === "boolean") result[key] = value[key] as boolean;
  });
  return result;
};

const parseTask = (value: unknown): TaskItem | null => {
  if (!isRecord(value) || typeof value.id !== "string") return null;

  const sourceType = value.sourceType === null || isSourceType(value.sourceType) ? value.sourceType : null;
  const sourceId = value.sourceId === null || typeof value.sourceId === "string" ? value.sourceId : null;
  const enabledProcesses = Array.isArray(value.enabledProcesses)
    ? value.enabledProcesses.filter(isProcessingType)
    : [];
  const thresholds = isRecord(value.thresholds) ? value.thresholds : {};
  const createdAt = typeof value.createdAt === "string" ? value.createdAt : new Date().toISOString();
  const updatedAt = typeof value.updatedAt === "string" ? value.updatedAt : createdAt;

  return {
    id: value.id,
    title: typeof value.title === "string" ? value.title : undefined,
    sourceType,
    sourceId,
    sourceName: typeof value.sourceName === "string" ? value.sourceName : undefined,
    enabledProcesses,
    thresholds: {
      fire_confidence: readThreshold(thresholds, "fire_confidence", "fire"),
      smoke_confidence: readThreshold(thresholds, "smoke_confidence", "fire"),
      plate_confidence: readThreshold(thresholds, "plate_confidence", "plate"),
      plate_iou: readThreshold(thresholds, "plate_iou"),
      vehicle_confidence: readThreshold(thresholds, "vehicle_confidence", "plate"),
      vehicle_iou: readThreshold(thresholds, "vehicle_iou"),
      face_human_confidence: readThreshold(thresholds, "face_human_confidence", "face"),
      face_detection_confidence: readThreshold(thresholds, "face_detection_confidence", "face"),
      face_recognition_threshold: readThreshold(thresholds, "face_recognition_threshold", "face"),
      face_rec_score: readThreshold(thresholds, "face_rec_score", "face"),
      confirmation_threshold: readThreshold(thresholds, "confirmation_threshold"),
    },
    drawOptions: readDrawOptions(value.drawOptions),
    createdAt,
    updatedAt,
  };
};

export const readTaskWorkspace = (): TaskItem[] => {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown;
    return Array.isArray(value) ? value.map(parseTask).filter((item): item is TaskItem => item !== null) : [];
  } catch {
    return [];
  }
};

export const writeTaskWorkspace = (tasks: TaskItem[]): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
};
