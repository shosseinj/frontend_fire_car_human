import type { CameraResponse, CameraTask } from "./camera";
import type { StaticVideoResponse } from "./staticVideo";

export type PlayableSourceType = "camera" | "static-video";

interface PlayableSourceBase {
  /** Namespaced UI identity. Never use the database id alone in mixed lists. */
  key: string;
  type: PlayableSourceType;
  name: string;
  runtimeSourceId: string;
  sourceUri: string;
  enabled: boolean;
  tasks: CameraTask[];
  frameWidth: number;
  frameHeight: number;
}

export interface PlayableCameraSource extends PlayableSourceBase {
  type: "camera";
  recordId: number;
  camera: CameraResponse;
}

export interface PlayableStaticVideoSource extends PlayableSourceBase {
  type: "static-video";
  recordId: string;
  staticVideo: StaticVideoResponse;
}

export type PlayableSource = PlayableCameraSource | PlayableStaticVideoSource;

export const cameraPlayableSourceKey = (cameraId: number): string =>
  `camera:${cameraId}`;

export const staticVideoPlayableSourceKey = (sourceUri: string): string =>
  `static-video:${encodeURIComponent(sourceUri.trim())}`;

export const playableSourceTypeLabel = (type: PlayableSourceType): string =>
  type === "camera" ? "دوربین" : "ویدئوی ثابت";

/**
 * Resolves new namespaced keys and legacy camera selections persisted as a
 * numeric id or runtime source URI.
 */
export const findPlayableSourceByReference = (
  sources: PlayableSource[],
  reference: string | null | undefined,
): PlayableSource | null => {
  const normalizedReference = reference?.trim();
  if (!normalizedReference) return null;

  return (
    sources.find((source) => source.key === normalizedReference) ??
    sources.find((source) => source.runtimeSourceId === normalizedReference) ??
    sources.find((source) => source.sourceUri === normalizedReference) ??
    sources.find(
      (source) =>
        source.type === "camera" && String(source.recordId) === normalizedReference,
    ) ??
    null
  );
};
