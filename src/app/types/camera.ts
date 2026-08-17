export type CameraTask =
  | "plate_recognition"
  | "fire_smoke"
  | "face_recognition";

/** Camera source types accepted by the app(9) `/api/v1/cams` contract. */
export type CamSourceType = "usb" | "rtsp" | "other";
/** Runtime sources may additionally represent uploaded static videos. */
export type CameraSourceType = CamSourceType | "static_video";

/**
 * Compatibility metadata used only by source/task flows. Camera CRUD no longer
 * exposes or submits a user-editable metadata object.
 */
export interface CameraMetadata extends Record<string, unknown> {
  section_id?: number;
}

/**
 * Normalized camera record. Canonical app(9) fields are kept alongside the
 * established aliases used by selectors, players, and location screens.
 */
export interface CameraResponse {
  id: number;
  camera_name: string;
  camera_number: number;
  width: number;
  high: number;
  source_type: CamSourceType;
  section_id: number;
  url: string;
  created_at_jalali: string;
  updated_at_jalali: string | null;

  /** Existing frontend aliases normalized from the canonical camera fields. */
  name: string;
  source_uri: string;
  /** Runtime/WebSocket key resolved from the source preview contract. */
  source_id: string;
  frame_width: number;
  frame_height: number;
  room_id: number | null;
  metadata: CameraMetadata;
  settings_overrides: Record<string, unknown>;
  effective_settings: Record<string, unknown>;
  enabled: boolean;
  tasks: CameraTask[];
}

export interface CameraCreateRequest {
  camera_name: string;
  camera_number: number;
  width: number;
  high: number;
  source_type: CamSourceType;
  section_id: number;
  url: string;
}

export type CameraUpdateRequest = Partial<CameraCreateRequest>;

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

export const isCamSourceType = (value: unknown): value is CamSourceType =>
  value === "usb" || value === "rtsp" || value === "other";

export const isCameraSourceType = (value: unknown): value is CameraSourceType =>
  isCamSourceType(value) || value === "static_video";

export const parseCameraResponse = (value: unknown): CameraResponse | null => {
  if (!isRecord(value)) return null;

  const id = Number(value.id);
  const cameraNumber = Number(value.camera_number);
  const width = Number(value.width);
  const high = Number(value.high);
  const sectionId = Number(value.section_id);
  const cameraName = typeof value.camera_name === "string" ? value.camera_name.trim() : "";
  const url = typeof value.url === "string" ? value.url.trim() : "";

  if (
    !Number.isInteger(id) || id <= 0 ||
    !cameraName ||
    !Number.isInteger(cameraNumber) || cameraNumber <= 0 ||
    !Number.isInteger(width) || width <= 0 ||
    !Number.isInteger(high) || high <= 0 ||
    !isCamSourceType(value.source_type) ||
    !Number.isInteger(sectionId) || sectionId <= 0 ||
    !url ||
    typeof value.created_at_jalali !== "string" ||
    !(value.updated_at_jalali === null || typeof value.updated_at_jalali === "string")
  ) {
    return null;
  }

  return {
    id,
    camera_name: cameraName,
    camera_number: cameraNumber,
    width,
    high,
    source_type: value.source_type,
    section_id: sectionId,
    url,
    created_at_jalali: value.created_at_jalali,
    updated_at_jalali: value.updated_at_jalali,

    name: cameraName,
    source_uri: url,
    source_id: url,
    frame_width: width,
    frame_height: high,
    room_id: null,
    metadata: { section_id: sectionId },
    settings_overrides: {},
    effective_settings: {},
    enabled: true,
    tasks: [],
  };
};

export const isCameraResponse = (value: unknown): value is CameraResponse =>
  parseCameraResponse(value) !== null;

export const parseCameraResponseList = (value: unknown): CameraResponse[] => {
  const items = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.items)
      ? value.items
      : [];

  return items.flatMap((item) => {
    const camera = parseCameraResponse(item);
    return camera ? [camera] : [];
  });
};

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
 * Camera CRUD uses numeric `id`; stream frames and task APIs continue to use
 * the source URI. Preview config restores the unredacted runtime URI when one
 * can be matched to the camera record.
 */
export const mergeCameraSourceState = (
  cameras: CameraResponse[],
  previewPayload: unknown,
): CameraResponse[] => {
  const previewSources = parseCameraPreviewSources(previewPayload);
  if (previewSources.length === 0) return cameras;

  const used = new Set<number>();
  return cameras.map((camera) => {
    const redactedCameraUri = redactSourceUriForMatching(camera.url);
    const matchIndex = previewSources.findIndex((source, index) => {
      if (used.has(index)) return false;
      const sameUri = source.source_uri === camera.url || redactSourceUriForMatching(source.source_uri) === redactedCameraUri;
      return sameUri && (!source.name || source.name === camera.camera_name);
    });
    const fallbackIndex = matchIndex >= 0
      ? matchIndex
      : previewSources.findIndex((source, index) => !used.has(index) && source.name === camera.camera_name);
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
  camera: Pick<CameraResponse, "section_id"> | null | undefined,
): number | null => {
  const value = camera?.section_id;
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null;
};

/** Numeric `id` identifies the camera record; `source_id` routes video frames. */
export const getCameraSourceId = (
  camera: Pick<CameraResponse, "source_id"> | null | undefined,
): string => camera?.source_id.trim() ?? "";
