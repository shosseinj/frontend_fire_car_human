import type { CameraTask } from "../types/camera";

export type ProcessingType = "face" | "plate" | "fire";
export type TaskSourceType = "camera" | "static-video";

export type TaskThresholds = {
  fire_confidence: number;
  smoke_confidence: number;
  plate_confidence: number;
  plate_iou: number;
  vehicle_confidence: number;
  vehicle_iou: number;
  face_human_confidence: number;
  face_detection_confidence: number;
  face_recognition_threshold: number;
};

export type TaskThresholdKey = keyof TaskThresholds;

export type TaskDrawOptions = {
  draw_fire: boolean;
  draw_smoke: boolean;
  draw_human: boolean;
  draw_face: boolean;
  draw_skeleton: boolean;
  draw_vehicle: boolean;
  draw_plate: boolean;
};

export type TaskDrawOptionKey = keyof TaskDrawOptions;

export type TaskItem = {
  id: string;
  title?: string;
  sourceType: TaskSourceType | null;
  sourceId: string | null;
  sourceName?: string;
  enabledProcesses: ProcessingType[];
  thresholds: TaskThresholds;
  drawOptions: TaskDrawOptions;
  createdAt: string;
  updatedAt: string;
};

export type TaskDraft = Pick<
  TaskItem,
  "title" | "sourceType" | "sourceId" | "sourceName" | "enabledProcesses" | "thresholds" | "drawOptions"
>;

export type ProcessingSource = {
  /** Stable UI identity; camera API `id` when available. */
  id: string;
  /** Numeric camera record identifier when the camera list supplied one. */
  cameraApiId?: string;
  /** Identifier used by source mutation endpoints. */
  sourceApiId?: string;
  /** Runtime source key returned by the sources API. */
  runtimeSourceId?: string;
  name: string;
  type: TaskSourceType;
  enabled: boolean;
  tasks: CameraTask[];
  /** Real unredacted URI used only for runtime playback. */
  sourceUri: string | null;
  /** Credential-safe URI shown in the interface. */
  displaySourceUri?: string;
  frameWidth?: number;
  frameHeight?: number;
  metadata: Record<string, unknown>;
  effectiveSettings: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

export const getProcessingSourceIdentifier = (source: ProcessingSource): string =>
  source.sourceApiId?.trim() || source.id;

export const matchesProcessingSourceIdentifier = (
  source: ProcessingSource,
  identifier: string | null | undefined,
): boolean =>
  Boolean(
    identifier
      && (
        source.id === identifier
        || source.cameraApiId === identifier
        || (source.cameraApiId && `camera:${source.cameraApiId}` === identifier)
        || source.sourceApiId === identifier
        || (source.sourceApiId && `source:${source.sourceApiId}` === identifier)
        || source.sourceUri === identifier
        || source.runtimeSourceId === identifier
      ),
  );

export const DEFAULT_THRESHOLDS: TaskThresholds = {
  fire_confidence: 0.3,
  smoke_confidence: 0.3,
  plate_confidence: 0.3,
  plate_iou: 0.45,
  vehicle_confidence: 0.35,
  vehicle_iou: 0.45,
  face_human_confidence: 0.4,
  face_detection_confidence: 0.5,
  face_recognition_threshold: 0.45,
};

export const DEFAULT_DRAW_OPTIONS: TaskDrawOptions = {
  draw_fire: true,
  draw_smoke: true,
  draw_human: true,
  draw_face: true,
  draw_skeleton: false,
  draw_vehicle: true,
  draw_plate: true,
};

export const DRAW_OPTION_KEYS = Object.keys(DEFAULT_DRAW_OPTIONS) as TaskDrawOptionKey[];

export const PROCESSING_TO_BACKEND_TASK: Record<ProcessingType, CameraTask> = {
  face: "face_recognition",
  plate: "plate_recognition",
  fire: "fire_smoke",
};

export const BACKEND_TASK_TO_PROCESSING: Partial<Record<CameraTask, ProcessingType>> = {
  face_recognition: "face",
  plate_recognition: "plate",
  fire_smoke: "fire",
};

export const clampThreshold = (value: number): number => {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100));
};

export const readDrawOptionsFromMetadata = (
  metadata: Record<string, unknown>,
  fallback: TaskDrawOptions = DEFAULT_DRAW_OPTIONS,
): TaskDrawOptions => {
  const next = { ...fallback };
  DRAW_OPTION_KEYS.forEach((key) => {
    if (typeof metadata[key] === "boolean") next[key] = metadata[key] as boolean;
  });
  return next;
};

const readSourceThresholds = (source: ProcessingSource): TaskThresholds => {
  const thresholds = { ...DEFAULT_THRESHOLDS };
  (Object.keys(thresholds) as TaskThresholdKey[]).forEach((key) => {
    const value = source.effectiveSettings[key];
    if (typeof value === "number") thresholds[key] = clampThreshold(value);
  });
  return thresholds;
};

export const isRegisteredProcessingTask = (source: ProcessingSource): boolean =>
  source.tasks.length > 0 || source.metadata.task_managed === true;

export const processingSourceToTaskItem = (
  source: ProcessingSource,
): TaskItem | null => {
  if (!isRegisteredProcessingTask(source)) return null;

  const sourceId = getProcessingSourceIdentifier(source);
  const createdAt = source.createdAt ?? new Date().toISOString();
  const updatedAt = source.updatedAt ?? createdAt;
  const storedTitle = typeof source.metadata.task_title === "string"
    ? source.metadata.task_title.trim()
    : "";

  return {
    id: `source-task:${sourceId}`,
    title: storedTitle || source.name,
    sourceType: source.type,
    sourceId,
    sourceName: source.name,
    enabledProcesses: source.tasks
      .map((task) => BACKEND_TASK_TO_PROCESSING[task])
      .filter((process): process is ProcessingType => Boolean(process)),
    thresholds: readSourceThresholds(source),
    drawOptions: readDrawOptionsFromMetadata(source.metadata),
    createdAt,
    updatedAt,
  };
};
