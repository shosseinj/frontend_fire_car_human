export type CameraTask =
  | "plate_recognition"
  | "fire_smoke"
  | "face_recognition";

export type CameraSourceType = "rtsp" | "static_video";

export interface CameraMetadata extends Record<string, unknown> {
  section_id?: number;
}

export interface CameraResponse {
  camera_id: string;
  name: string;
  source_uri: string | null;
  frame_width: number;
  frame_height: number;
  source_type: CameraSourceType;
  metadata: CameraMetadata;
  created_at_utc: string;
  updated_at_utc: string;
  settings_overrides: Record<string, unknown>;
  effective_settings: Record<string, unknown>;
  /** Compatibility defaults for pages that still consume the old source-state shape. */
  enabled: boolean;
  /** Compatibility defaults for pages that still consume the old source-state shape. */
  tasks: CameraTask[];
}

export interface CameraCreateRequest {
  camera_id: string;
  name: string;
  source_uri?: string | null;
  frame_width?: number;
  frame_height?: number;
  source_type?: CameraSourceType;
  metadata?: CameraMetadata;
}

export interface CameraUpdateRequest {
  name?: string;
  source_uri?: string | null;
  frame_width?: number;
  frame_height?: number;
  source_type?: CameraSourceType;
  metadata?: CameraMetadata;
}


export interface CameraHealthCheckResponse {
  status: string;
  message: string;
  snapshot: string | null;
}

export const parseCameraHealthCheckResponse = (value: unknown): CameraHealthCheckResponse | null => {
  if (!isRecord(value) || typeof value.status !== "string" || typeof value.message !== "string") {
    return null;
  }
  if (!(value.snapshot === null || typeof value.snapshot === "string" || value.snapshot === undefined)) {
    return null;
  }
  const snapshot =
    typeof value.snapshot === "string" && value.snapshot.startsWith("data:image/jpeg;base64,")
      ? value.snapshot
      : null;
  return { status: value.status, message: value.message, snapshot };
};

export interface CameraSectionAssignmentResponse {
  assigned: true;
  camera_id: string;
  section_id: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isCameraTask = (value: unknown): value is CameraTask =>
  value === "plate_recognition" ||
  value === "fire_smoke" ||
  value === "face_recognition";

export const isCameraSourceType = (value: unknown): value is CameraSourceType =>
  value === "rtsp" || value === "static_video";

export const parseCameraResponse = (value: unknown): CameraResponse | null => {
  if (!isRecord(value)) return null;
  if (
    typeof value.camera_id !== "string" ||
    typeof value.name !== "string" ||
    !(value.source_uri === null || typeof value.source_uri === "string") ||
    typeof value.frame_width !== "number" ||
    typeof value.frame_height !== "number" ||
    !isRecord(value.metadata) ||
    typeof value.created_at_utc !== "string" ||
    typeof value.updated_at_utc !== "string"
  ) {
    return null;
  }

  return {
    camera_id: value.camera_id,
    name: value.name,
    source_uri: value.source_uri,
    frame_width: value.frame_width,
    frame_height: value.frame_height,
    source_type: isCameraSourceType(value.source_type) ? value.source_type : "rtsp",
    metadata: value.metadata,
    created_at_utc: value.created_at_utc,
    updated_at_utc: value.updated_at_utc,
    settings_overrides: isRecord(value.settings_overrides) ? value.settings_overrides : {},
    effective_settings: isRecord(value.effective_settings) ? value.effective_settings : {},
    enabled: typeof value.enabled === "boolean" ? value.enabled : true,
    tasks: Array.isArray(value.tasks) ? value.tasks.filter(isCameraTask) : [],
  };
};

export const isCameraResponse = (value: unknown): value is CameraResponse =>
  parseCameraResponse(value) !== null;

export const parseCameraResponseList = (value: unknown): CameraResponse[] =>
  Array.isArray(value)
    ? value.flatMap((item) => {
        const camera = parseCameraResponse(item);
        return camera ? [camera] : [];
      })
    : [];

export const getCameraSectionId = (
  camera: Pick<CameraResponse, "metadata"> | null | undefined,
): number | null => {
  const value = camera?.metadata?.section_id;
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null;
};
