export type CameraTask =
  | "plate_recognition"
  | "fire_smoke"
  | "face_recognition";

export interface CameraMetadata extends Record<string, unknown> {
  section_id?: number;
}

export interface CameraResponse {
  camera_id: string;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
  source_uri: string | null;
  frame_width: number;
  frame_height: number;
  metadata: CameraMetadata;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface CameraCreateRequest {
  camera_id: string;
  name: string;
  enabled?: boolean;
  tasks?: CameraTask[];
  source_uri?: string | null;
  frame_width?: number;
  frame_height?: number;
  metadata?: CameraMetadata;
}

export interface CameraUpdateRequest {
  name?: string;
  enabled?: boolean;
  tasks?: CameraTask[];
  source_uri?: string | null;
  frame_width?: number;
  frame_height?: number;
  metadata?: CameraMetadata;
}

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

export const isCameraResponse = (value: unknown): value is CameraResponse => {
  if (!isRecord(value)) return false;

  return (
    typeof value.camera_id === "string" &&
    typeof value.name === "string" &&
    typeof value.enabled === "boolean" &&
    Array.isArray(value.tasks) &&
    value.tasks.every(isCameraTask) &&
    (value.source_uri === null || typeof value.source_uri === "string") &&
    typeof value.frame_width === "number" &&
    typeof value.frame_height === "number" &&
    isRecord(value.metadata) &&
    typeof value.created_at_utc === "string" &&
    typeof value.updated_at_utc === "string"
  );
};

export const parseCameraResponseList = (value: unknown): CameraResponse[] =>
  Array.isArray(value) ? value.filter(isCameraResponse) : [];

export const getCameraSectionId = (
  camera: Pick<CameraResponse, "metadata"> | null | undefined,
): number | null => {
  const value = camera?.metadata?.section_id;
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null;
};
