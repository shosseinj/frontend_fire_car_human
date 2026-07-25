export type CameraTask =
  | "plate_recognition"
  | "fire_smoke"
  | "face_recognition";

export type CameraSourceType = "rtsp" | "static_video";

export interface CameraMetadata extends Record<string, unknown> {
  section_id?: number;
}

export interface CameraResponse {
  id: number;
  name: string;
  source_uri: string;
  /** Runtime/WebSocket key resolved from the preview-source contract. */
  source_id: string;
  frame_width: number;
  frame_height: number;
  source_type: CameraSourceType;
  room_id: number | null;
  metadata: CameraMetadata;
  created_at_utc: string;
  updated_at_utc: string;
  settings_overrides: Record<string, unknown>;
  effective_settings: Record<string, unknown>;
  /** Defaults for pages that combine the camera endpoint with source-state data. */
  enabled: boolean;
  /** Defaults for pages that combine the camera endpoint with source-state data. */
  tasks: CameraTask[];
}

export interface CameraCreateRequest {
  name: string;
  source_uri: string;
  frame_width?: number;
  frame_height?: number;
  source_type?: CameraSourceType;
  room_id?: number | null;
  metadata?: CameraMetadata;
}

export interface CameraUpdateRequest {
  name?: string;
  source_uri?: string | null;
  frame_width?: number;
  frame_height?: number;
  source_type?: CameraSourceType;
  room_id?: number | null;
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
    typeof value.id !== "number" ||
    !Number.isInteger(value.id) ||
    value.id <= 0 ||
    typeof value.name !== "string" ||
    typeof value.source_uri !== "string" ||
    !value.source_uri.trim() ||
    typeof value.frame_width !== "number" ||
    typeof value.frame_height !== "number" ||
    !isRecord(value.metadata) ||
    typeof value.created_at_utc !== "string" ||
    typeof value.updated_at_utc !== "string"
  ) {
    return null;
  }

  const roomId = value.room_id;
  if (!(roomId === null || roomId === undefined || (typeof roomId === "number" && Number.isInteger(roomId) && roomId > 0))) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    source_uri: value.source_uri,
    source_id: value.source_uri,
    frame_width: value.frame_width,
    frame_height: value.frame_height,
    source_type: isCameraSourceType(value.source_type) ? value.source_type : "rtsp",
    room_id: typeof roomId === "number" ? roomId : null,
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

type CameraPreviewSource = {
  source_uri: string;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
};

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

const parseCameraPreviewSources = (value: unknown): CameraPreviewSource[] => {
  if (!isRecord(value) || !Array.isArray(value.sources)) return [];
  return value.sources.flatMap((item) => {
    if (!isRecord(item) || typeof item.source_uri !== "string" || !item.source_uri.trim()) return [];
    return [{
      source_uri: item.source_uri,
      name: typeof item.name === "string" ? item.name : "",
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
      tasks: Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : [],
    }];
  });
};

/**
 * Camera list responses redact RTSP credentials, while REST mutations and
 * broadcast frames are keyed by the registry's original source URI. The
 * preview-source contract supplies that runtime key without changing the
 * numeric camera record `id` used by selectors, routes, and row identity.
 */
export const mergeCameraSourceState = (
  cameras: CameraResponse[],
  previewPayload: unknown,
): CameraResponse[] => {
  const previewSources = parseCameraPreviewSources(previewPayload);
  if (previewSources.length === 0) return cameras;

  const used = new Set<number>();
  return cameras.map((camera) => {
    const redactedCameraUri = redactSourceUriForMatching(camera.source_uri);
    const matchIndex = previewSources.findIndex((source, index) => {
      if (used.has(index)) return false;
      const sameUri = source.source_uri === camera.source_uri || redactSourceUriForMatching(source.source_uri) === redactedCameraUri;
      return sameUri && (!source.name || source.name === camera.name);
    });
    const fallbackIndex = matchIndex >= 0
      ? matchIndex
      : previewSources.findIndex((source, index) => !used.has(index) && source.name === camera.name);
    if (fallbackIndex < 0) return camera;

    used.add(fallbackIndex);
    const source = previewSources[fallbackIndex];
    return {
      ...camera,
      source_id: source.source_uri,
      enabled: source.enabled,
      tasks: source.tasks,
    };
  });
};

export const getCameraSectionId = (
  camera: Pick<CameraResponse, "metadata"> | null | undefined,
): number | null => {
  const value = camera?.metadata?.section_id;
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null;
};

/**
 * The backend uses the numeric `id` as the camera record identifier, while
 * video frames and camera mutation routes are still keyed by `source_uri`.
 */
export const getCameraSourceId = (
  camera: Pick<CameraResponse, "source_id"> | null | undefined,
): string => camera?.source_id.trim() ?? "";
