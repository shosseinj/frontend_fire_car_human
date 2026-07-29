import { URLs } from "../config/urls";
import { safeMediaUrl, isSafeImageDataUrl } from "./safeMediaUrl";

export type LogMediaLike = {
  id?: number | string | null;
  logId?: number | string | null;
  face_image_url?: string | null;
  face_image_path?: string | null;
  face_thumbnail?: string | null;
  face_image_base64?: string | null;
  face_image?: string | null;
  face_crop_url?: string | null;
  detected_face_url?: string | null;
  body_image_url?: string | null;
  body_image_path?: string | null;
  body_thumbnail?: string | null;
  body_image?: string | null;
  body_image_64?: string | null;
  body_image_base64?: string | null;
  person_image?: string | null;
  person_image_url?: string | null;
  snapshot_image_url?: string | null;
  snapshot_url?: string | null;
  snapshot_path?: string | null;
  snapshot_thumbnail?: string | null;
  snapshot_image?: string | null;
  plate_crop_path?: string | null;
  reference_image?: string | null;
  reference_image_base64?: string | null;
  reference_image_url?: string | null;
  reference_face_url?: string | null;
  ref_image_url?: string | null;
  ref_img_url?: string | null;
  full_frame_url?: string | null;
  full_frame_path?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  unknown_faces_url?: string | null;
  unknown_faces_path?: string | null;
  video_url?: string | null;
  video_path?: string | null;
  video_status?: string | null;
  face_video_url?: string | null;
  face_video_status?: string | null;
};


export const withMediaVersion = (
  url: string,
  version?: string | number | null,
): string => {
  if (!url || version === null || version === undefined || version === "") return url;
  if (url.startsWith("data:") || url.startsWith("blob:")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${encodeURIComponent(String(version))}`;
};

const looksLikeLocalFileSystemPath = (value: string) =>
  /^[a-zA-Z]:[\\/]/.test(value) || value.startsWith("/home/") || value.startsWith("/mnt/") || value.startsWith("/var/");

export const getLogId = (log: LogMediaLike): number | null => {
  const raw = log.id ?? log.logId;
  if (raw === null || raw === undefined || raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

const INVALID_MEDIA_VALUES = new Set(["", "null", "undefined", "none", "nan"]);

export const base64ToDataUrl = (value?: string | null, mimeType = "image/jpeg"): string | null => {
  const clean = typeof value === "string" ? value.trim() : "";
  if (!clean || INVALID_MEDIA_VALUES.has(clean.toLowerCase())) return null;
  if (clean.startsWith("data:")) return isSafeImageDataUrl(clean) ? clean : null;
  if (clean.startsWith("blob:") || /^https?:/i.test(clean)) return safeMediaUrl(clean);
  const dataUrl = `data:${mimeType};base64,${clean}`;
  return isSafeImageDataUrl(dataUrl) ? dataUrl : null;
};

const protectedMediaProxyUrl = (target: URL): string =>
  `/api/protected-media?url=${encodeURIComponent(`${target.pathname}${target.search}`)}`;

export const resolveMediaPath = (value?: string | null): string | null => {
  if (!value) return null;
  const clean = String(value).trim();
  if (!clean || INVALID_MEDIA_VALUES.has(clean.toLowerCase())) return null;
  if (looksLikeLocalFileSystemPath(clean)) return null;
  if (clean.startsWith("data:") || clean.startsWith("blob:")) {
    return safeMediaUrl(clean);
  }
  if (clean.startsWith("/api/protected-media?")) return clean;

  const safe = safeMediaUrl(clean, { fallbackBaseUrl: URLs.fastapi.base });
  if (!safe) return null;
  try {
    const target = new URL(safe);
    const backend = new URL(URLs.fastapi.base);
    return target.origin === backend.origin ? protectedMediaProxyUrl(target) : safe;
  } catch {
    return null;
  }
};

export const logFaceUrl = (log: LogMediaLike): string | null => {
  const explicit =
    base64ToDataUrl(log.face_image_base64) ||
    resolveMediaPath(log.face_image) ||
    resolveMediaPath(log.face_crop_url) ||
    resolveMediaPath(log.detected_face_url) ||
    resolveMediaPath(log.face_image_url) ||
    resolveMediaPath(log.face_thumbnail) ||
    resolveMediaPath(log.face_image_path);
  if (explicit) return explicit;
  const id = getLogId(log);
  return id ? resolveMediaPath(`${URLs.fastapi.logs}/${id}/face`) : null;
};

export const resolveDetectedFaceImage = logFaceUrl;

export const logBodyUrl = (log: LogMediaLike): string | null => {
  const explicit =
    base64ToDataUrl(log.body_image_64) ||
    base64ToDataUrl(log.body_image_base64) ||
    resolveMediaPath(log.body_image) ||
    resolveMediaPath(log.person_image) ||
    resolveMediaPath(log.person_image_url) ||
    resolveMediaPath(log.body_thumbnail) ||
    resolveMediaPath(log.body_image_url) ||
    resolveMediaPath(log.body_image_path);
  if (explicit) return explicit;
  const id = getLogId(log);
  return id ? resolveMediaPath(`${URLs.fastapi.logs}/${id}/body`) : null;
};

export const resolveBodyImage = logBodyUrl;

export const logVideoUrl = (log: LogMediaLike): string | null => {
  const explicit = resolveMediaPath(log.video_url) || resolveMediaPath(log.video_path);
  if (explicit) return explicit;
  const id = getLogId(log);
  return id ? resolveMediaPath(`${URLs.fastapi.logs}/${id}/video`) : null;
};

export const logUnknownFacesUrl = (log: LogMediaLike): string | null => {
  const explicit =
    resolveMediaPath(log.unknown_faces_url) ||
    resolveMediaPath(log.unknown_faces_path) ||
    resolveMediaPath(log.face_video_url);
  if (explicit) return explicit;
  const id = getLogId(log);
  return id ? resolveMediaPath(`${URLs.fastapi.logs}/${id}/face-video`) : null;
};

export const logSnapshotUrl = (log: LogMediaLike): string | null => {
  const explicit =
    resolveMediaPath(log.snapshot_image) ||
    resolveMediaPath(log.snapshot_thumbnail) ||
    resolveMediaPath(log.snapshot_image_url) ||
    resolveMediaPath(log.snapshot_url) ||
    resolveMediaPath(log.snapshot_path) ||
    resolveMediaPath(log.full_frame_url) ||
    resolveMediaPath(log.full_frame_path) ||
    resolveMediaPath(log.image_url) ||
    resolveMediaPath(log.image_path);
  if (explicit) return explicit;
  const id = getLogId(log);
  return id ? resolveMediaPath(`${URLs.fastapi.logs}/${id}/snapshot`) : null;
};

export const resolveSnapshotImage = logSnapshotUrl;

export const logReferenceUrl = (log: LogMediaLike): string | null =>
  base64ToDataUrl(log.reference_image_base64) ||
  resolveMediaPath(log.reference_image) ||
  resolveMediaPath(log.reference_image_url) ||
  resolveMediaPath(log.reference_face_url) ||
  resolveMediaPath(log.ref_image_url) ||
  resolveMediaPath(log.ref_img_url);

export const resolveReferenceImage = logReferenceUrl;

export const resolveDashboardThumbnail = (
  log: LogMediaLike,
): { src: string | null; kind: "face" | "body" | "snapshot" | "fallback" } => {
  const face = resolveDetectedFaceImage(log);
  if (face) return { src: face, kind: "face" };
  const body = resolveBodyImage(log);
  if (body) return { src: body, kind: "body" };
  const snapshot = resolveSnapshotImage(log);
  if (snapshot) return { src: snapshot, kind: "snapshot" };
  return { src: null, kind: "fallback" };
};

export const logFaceVideoUrl = (log: LogMediaLike): string | null => {
  const explicit =
    resolveMediaPath(log.face_video_url) ||
    resolveMediaPath(log.unknown_faces_path) ||
    resolveMediaPath(log.unknown_faces_url);
  if (explicit) return explicit;
  const id = getLogId(log);
  return id ? resolveMediaPath(`${URLs.fastapi.logs}/${id}/face-video`) : null;
};

export type HumanLogMediaStatus = "ready" | "writing" | "missing";

export const normalizeHumanLogMediaStatus = (
  value?: string | null,
): HumanLogMediaStatus => {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "ready") return "ready";
  if (normalized === "writing") return "writing";
  return "missing";
};

const hasCanonicalValue = (...values: Array<string | null | undefined>) =>
  values.some((value) => {
    const clean = String(value ?? "").trim();
    return Boolean(clean) && !INVALID_MEDIA_VALUES.has(clean.toLowerCase());
  });

/** Human-log images must be advertised by the current backend response. */
export const humanLogFaceUrl = (log: LogMediaLike): string | null =>
  hasCanonicalValue(
    log.face_image_base64,
    log.face_image_url,
    log.face_thumbnail,
  )
    ? logFaceUrl({
        id: log.id,
        logId: log.logId,
        face_image_base64: log.face_image_base64,
        face_image_url: log.face_image_url,
        face_thumbnail: log.face_thumbnail,
      })
    : null;

export const humanLogBodyUrl = (log: LogMediaLike): string | null =>
  hasCanonicalValue(
    log.body_image_64,
    log.body_image_base64,
    log.body_image_url,
    log.body_thumbnail,
  )
    ? logBodyUrl({
        id: log.id,
        logId: log.logId,
        body_image_64: log.body_image_64,
        body_image_base64: log.body_image_base64,
        body_image_url: log.body_image_url,
        body_thumbnail: log.body_thumbnail,
      })
    : null;

export const humanLogSnapshotUrl = (log: LogMediaLike): string | null =>
  hasCanonicalValue(log.snapshot_image_url)
    ? logSnapshotUrl({
        id: log.id,
        logId: log.logId,
        snapshot_image_url: log.snapshot_image_url,
      })
    : null;

export const humanLogEventVideo = (
  log: LogMediaLike,
): { status: HumanLogMediaStatus; src: string | null } => {
  const status = normalizeHumanLogMediaStatus(log.video_status);
  return {
    status,
    src: status === "ready" ? logVideoUrl(log) : null,
  };
};

export const humanLogFaceVideo = (
  log: LogMediaLike,
): { status: HumanLogMediaStatus; src: string | null } => {
  const status = normalizeHumanLogMediaStatus(log.face_video_status);
  return {
    status,
    src: status === "ready" ? logFaceVideoUrl(log) : null,
  };
};

