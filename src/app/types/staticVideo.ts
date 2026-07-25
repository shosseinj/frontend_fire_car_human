export interface StaticVideoResponse {
  source_uri: string;
  name: string;
  source_type: "static_video";
  file_size_bytes?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parseStaticVideoResponse = (value: unknown): StaticVideoResponse | null => {
  if (!isRecord(value)) return null;
  if (
    typeof value.source_uri !== "string" ||
    typeof value.name !== "string" ||
    value.source_type !== "static_video"
  ) {
    return null;
  }

  return {
    source_uri: value.source_uri,
    name: value.name,
    source_type: "static_video",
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
