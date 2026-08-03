export type StaticVideoProcessingStatus = "uploaded" | "queued" | "processing" | "completed" | "failed";

export interface StaticVideoResponse {
  id: number;
  source_uri: string;
  name: string;
  source_type: "static_video";
  loop: boolean;
  processing_status: StaticVideoProcessingStatus;
  is_processed: boolean;
  processing_error: string | null;
  processing_started_at: string | null;
  processing_completed_at: string | null;
  processing_attempts: number;
  file_size_bytes?: number;
}

const STATIC_VIDEO_PROCESSING_STATUSES = new Set<StaticVideoProcessingStatus>([
  "uploaded",
  "queued",
  "processing",
  "completed",
  "failed",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readBoolean = (value: unknown, fallback = false): boolean => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) return true;
    if (["false", "0", "no", "off"].includes(normalized)) return false;
  }
  return fallback;
};

const readNullableString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value : null;

const readProcessingStatus = (value: unknown): StaticVideoProcessingStatus =>
  typeof value === "string"
    && STATIC_VIDEO_PROCESSING_STATUSES.has(value as StaticVideoProcessingStatus)
    ? value as StaticVideoProcessingStatus
    : "uploaded";

export const parseStaticVideoResponse = (value: unknown): StaticVideoResponse | null => {
  if (!isRecord(value)) return null;
  const id = Number(value.id);
  if (
    !Number.isInteger(id) || id <= 0 ||
    typeof value.source_uri !== "string" ||
    typeof value.name !== "string" ||
    value.source_type !== "static_video"
  ) {
    return null;
  }

  const attempts = Number(value.processing_attempts);

  return {
    id,
    source_uri: value.source_uri,
    name: value.name,
    source_type: "static_video",
    loop: readBoolean(value.loop),
    processing_status: readProcessingStatus(value.processing_status),
    is_processed: readBoolean(value.is_processed),
    processing_error: readNullableString(value.processing_error),
    processing_started_at: readNullableString(value.processing_started_at),
    processing_completed_at: readNullableString(value.processing_completed_at),
    processing_attempts: Number.isFinite(attempts) && attempts >= 0 ? Math.trunc(attempts) : 0,
    ...(typeof value.file_size_bytes === "number"
      ? { file_size_bytes: value.file_size_bytes }
      : {}),
  };
};

export const parseStaticVideoResponseList = (value: unknown): StaticVideoResponse[] =>
  Array.isArray(value)
    ? value.flatMap((item) => {
        const video = parseStaticVideoResponse(item);
        return video ? [video] : [];
      })
    : [];

export const staticVideoFilename = (sourceUri: string): string => {
  const normalized = sourceUri.replace(/\\/g, "/");
  const filename = normalized.split("/").filter(Boolean).at(-1);
  return filename || sourceUri;
};

const encodeMediaPath = (value: string): string =>
  value
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");

/**
 * Static videos are stored below saved_media/static_videos and the backend
 * exposes saved_media through its public /media mount.
 */
export const staticVideoMediaUrl = (sourceUri: string, backendBaseUrl: string): string => {
  const trimmed = sourceUri.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const normalized = trimmed.replace(/\\/g, "/");
  const lower = normalized.toLowerCase();
  const savedMediaMarker = "/saved_media/";
  const staticVideosMarker = "/static_videos/";

  let relativePath = "";
  const savedMediaIndex = lower.lastIndexOf(savedMediaMarker);
  if (savedMediaIndex >= 0) {
    relativePath = normalized.slice(savedMediaIndex + savedMediaMarker.length);
  } else {
    const staticVideosIndex = lower.lastIndexOf(staticVideosMarker);
    if (staticVideosIndex >= 0) {
      relativePath = `static_videos/${normalized.slice(staticVideosIndex + staticVideosMarker.length)}`;
    } else {
      relativePath = `static_videos/${staticVideoFilename(normalized)}`;
    }
  }

  const base = backendBaseUrl.replace(/\/+$/, "");
  return `${base}/media/${encodeMediaPath(relativePath)}`;
};
