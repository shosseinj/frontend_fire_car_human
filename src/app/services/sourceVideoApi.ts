import { URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import { isCameraTask } from "../types/camera";
import type { SourceVideoRecord, SourceVideoType } from "../types/videoSource";

export interface FetchSourceVideoRecordsOptions {
  signal?: AbortSignal;
  cache?: RequestCache;
}

type PreviewSource = {
  sourceUri: string;
  name: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readNullableNumber = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const readNullablePositiveInteger = (value: unknown): number | null => {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
};

const extractList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return [];
  for (const key of ["sources", "items", "data", "results"]) {
    if (Array.isArray(value[key])) return value[key] as unknown[];
  }
  return [];
};

const redactRtspCredentials = (sourceUri: string): string => {
  const normalized = sourceUri.trim();
  if (!/^rtsps?:\/\//i.test(normalized)) return normalized;
  try {
    const url = new URL(normalized);
    const host = url.hostname.includes(":") && !url.hostname.startsWith("[")
      ? `[${url.hostname}]`
      : url.hostname;
    const port = url.port ? `:${url.port}` : "";
    const credentials = url.username ? "***:***@" : "";
    return `${url.protocol}//${credentials}${host}${port}${url.pathname}`;
  } catch {
    return normalized;
  }
};

const hasRedactedCredentials = (sourceUri: string): boolean =>
  /^rtsps?:\/\/\*\*\*:\*\*\*@/i.test(sourceUri.trim());

const parsePreviewSources = (value: unknown): PreviewSource[] => {
  if (!isRecord(value) || !Array.isArray(value.sources)) return [];
  return value.sources.flatMap((item) => {
    if (!isRecord(item) || typeof item.source_uri !== "string" || !item.source_uri.trim()) {
      return [];
    }
    return [{
      sourceUri: item.source_uri.trim(),
      name: typeof item.name === "string" ? item.name.trim() : "",
    }];
  });
};

const findPreviewSource = (
  displaySourceUri: string,
  name: string,
  previewSources: PreviewSource[],
  usedPreviewIndexes: Set<number>,
): PreviewSource | undefined => {
  const exactIndex = previewSources.findIndex((candidate, index) =>
    !usedPreviewIndexes.has(index)
    && (
      candidate.sourceUri === displaySourceUri
      || redactRtspCredentials(candidate.sourceUri) === displaySourceUri
    ),
  );
  const matchIndex = exactIndex >= 0
    ? exactIndex
    : previewSources.findIndex((candidate, index) =>
      !usedPreviewIndexes.has(index) && Boolean(name) && candidate.name === name,
    );
  if (matchIndex < 0) return undefined;
  usedPreviewIndexes.add(matchIndex);
  return previewSources[matchIndex];
};

const parseSourceVideoRecords = (
  sourcePayload: unknown,
  previewPayload: unknown,
): SourceVideoRecord[] => {
  const previewSources = parsePreviewSources(previewPayload);
  const usedPreviewIndexes = new Set<number>();

  return extractList(sourcePayload).flatMap((item) => {
    if (!isRecord(item)) return [];

    const id = Number(item.id);
    const displaySourceUri = typeof item.source_uri === "string" ? item.source_uri.trim() : "";
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const sourceType = item.source_type === "static_video" ? "static_video" : "rtsp";
    if (!Number.isInteger(id) || id <= 0 || !displaySourceUri || !name) return [];

    const preview = findPreviewSource(
      displaySourceUri,
      name,
      previewSources,
      usedPreviewIndexes,
    );
    const realSourceUri = preview?.sourceUri
      ?? (hasRedactedCredentials(displaySourceUri) ? "" : displaySourceUri);

    // Never pass a redacted RTSP URI to WebSocket/video playback. A missing real
    // URI means preview-config could not resolve this protected source, so omit it.
    if (!realSourceUri || hasRedactedCredentials(realSourceUri)) return [];

    return [{
      id,
      name,
      enabled: typeof item.enabled === "boolean" ? item.enabled : true,
      tasks: Array.isArray(item.tasks) ? item.tasks.filter(isCameraTask) : [],
      frame_width: typeof item.frame_width === "number" ? item.frame_width : 640,
      frame_height: typeof item.frame_height === "number" ? item.frame_height : 640,
      source_type: sourceType as SourceVideoType,
      static_video_id: readNullablePositiveInteger(item.static_video_id),
      room_id: readNullablePositiveInteger(item.room_id),
      fps: readNullableNumber(item.fps),
      loop: typeof item.loop === "boolean" ? item.loop : true,
      counts_for_attendance: typeof item.counts_for_attendance === "boolean" ? item.counts_for_attendance : true,
      draw_human: typeof item.draw_human === "boolean" ? item.draw_human : true,
      draw_zone: typeof item.draw_zone === "boolean" ? item.draw_zone : true,
      draw_fire: typeof item.draw_fire === "boolean" ? item.draw_fire : true,
      draw_smoke: typeof item.draw_smoke === "boolean" ? item.draw_smoke : true,
      draw_vehicle: typeof item.draw_vehicle === "boolean" ? item.draw_vehicle : true,
      draw_plate: typeof item.draw_plate === "boolean" ? item.draw_plate : true,
      fire_confidence: readNullableNumber(item.fire_confidence),
      smoke_confidence: readNullableNumber(item.smoke_confidence),
      plate_confidence: readNullableNumber(item.plate_confidence),
      plate_iou: readNullableNumber(item.plate_iou),
      vehicle_confidence: readNullableNumber(item.vehicle_confidence),
      vehicle_iou: readNullableNumber(item.vehicle_iou),
      face_human_confidence: readNullableNumber(item.face_human_confidence),
      face_detection_confidence: readNullableNumber(item.face_detection_confidence),
      face_recognition_threshold: readNullableNumber(item.face_recognition_threshold),
      metadata: isRecord(item.metadata) ? { ...item.metadata } : {},
      display_source_uri: displaySourceUri,
      source_uri: realSourceUri,
      source_id: realSourceUri,
    }];
  });
};

/**
 * Loads playable video entries exclusively from the source registry.
 * `/cams` and `/static-videos` are intentionally not used for selectors or players.
 * The public source response provides numeric ids/settings, while preview-config
 * restores the real RTSP URI so credentials are never replaced with `***:***` at runtime.
 */
export async function fetchSourceVideoRecords(
  options: FetchSourceVideoRecordsOptions = {},
): Promise<SourceVideoRecord[]> {
  const requestInit: RequestInit = {
    cache: options.cache ?? "no-store",
    signal: options.signal,
  };

  const [sourceResponse, previewResponse] = await Promise.all([
    authFetch(URLs.fastapi.sources, requestInit),
    authFetch(URLs.fastapi.sourcePreviewConfig, requestInit),
  ]);

  if (!sourceResponse.ok) {
    throw new Error(`Source request failed with status ${sourceResponse.status}`);
  }
  if (!previewResponse.ok) {
    throw new Error(`Source preview request failed with status ${previewResponse.status}`);
  }

  const [sourcePayload, previewPayload] = await Promise.all([
    sourceResponse.json() as Promise<unknown>,
    previewResponse.json() as Promise<unknown>,
  ]);

  return parseSourceVideoRecords(sourcePayload, previewPayload)
    .sort((left, right) => left.name.localeCompare(right.name, "fa"));
}
