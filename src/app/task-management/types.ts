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
  /** Face model match threshold used by the recognition processor. */
  face_recognition_threshold: number;
  /** Lower presentation/classification boundary used by recent-detection cards. */
  face_rec_score: number;
  /** Upper presentation/classification boundary used by recent-detection cards. */
  confirmation_threshold: number;
};

export type TaskThresholdKey = keyof TaskThresholds;

export type TaskDrawOptions = {
  /** General source-level zone overlay; independent from enabled AI tasks. */
  draw_zone: boolean;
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
  /** Stable source-card identity. */
  id: string;
  /** Numeric camera record identifier when this source belongs to a camera. */
  cameraApiId?: string;
  /** Numeric static-video record identifier when this source belongs to an uploaded video. */
  staticVideoApiId?: string;
  /** Numeric source table identifier used by PATCH /api/v1/sources/{id}. */
  sourceApiId?: string;
  /** Runtime source key returned by the source registry. */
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
  roomId?: number | null;
  fps?: number | null;
  loop?: boolean;
  countsForAttendance?: boolean;
  metadata: Record<string, unknown>;
  effectiveSettings: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

/** Camera/video record that can receive a source configuration. */
export type TaskSourceCandidate = {
  id: string;
  mediaId: string;
  type: TaskSourceType;
  name: string;
  sourceUri: string;
  displaySourceUri: string;
  frameWidth: number;
  frameHeight: number;
  sourceType: "rtsp" | "static_video";
  loop?: boolean;
  cameraApiId?: string;
  staticVideoApiId?: string;
  metadata: Record<string, unknown>;
  /** Existing source row, if the media has already been registered. */
  source?: ProcessingSource;
  /** Sources with active tasks cannot be selected for a second source card. */
  locked: boolean;
  lockedReason?: string;
};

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
  face_rec_score: 0.4,
  confirmation_threshold: 0.6,
};

export const DEFAULT_DRAW_OPTIONS: TaskDrawOptions = {
  draw_zone: true,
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

export const getProcessingSourceIdentifier = (source: ProcessingSource): string =>
  source.id || (source.sourceApiId ? `source:${source.sourceApiId}` : source.runtimeSourceId ?? source.sourceUri ?? "");

/** Every source row is represented by exactly one card on the task page. */
export const processingSourceToTaskItem = (source: ProcessingSource): TaskItem => {
  const enabledProcesses = source.tasks
    .map((task) => BACKEND_TASK_TO_PROCESSING[task])
    .filter((process): process is ProcessingType => Boolean(process));

  const thresholds: TaskThresholds = { ...DEFAULT_THRESHOLDS };
  (Object.keys(thresholds) as TaskThresholdKey[]).forEach((key) => {
    const value = source.effectiveSettings[key];
    if (typeof value === "number") thresholds[key] = clampThreshold(value);
  });

  const now = new Date().toISOString();
  return {
    id: `task:${source.sourceApiId ?? source.id}`,
    title: typeof source.metadata.task_title === "string" && source.metadata.task_title.trim()
      ? source.metadata.task_title.trim()
      : source.name,
    sourceType: source.type,
    sourceId: getProcessingSourceIdentifier(source),
    sourceName: source.name,
    enabledProcesses,
    thresholds,
    drawOptions: readDrawOptionsFromMetadata(source.metadata),
    createdAt: source.createdAt ?? now,
    updatedAt: source.updatedAt ?? source.createdAt ?? now,
  };
};
