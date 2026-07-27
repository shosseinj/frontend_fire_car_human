import type { CameraOption } from "../types/vehicleManagement";

/** Numeric camera records are the only stable unique identity in camera selectors. */
export function cameraLogValue(camera: Pick<CameraOption, "id">): string {
  return String(camera.id);
}

/** Backend log APIs store the runtime source key, not the numeric camera row ID. */
export function cameraLogSourceKey(
  camera: Pick<CameraOption, "source_id" | "source_uri">,
): string {
  return camera.source_id.trim() || camera.source_uri.trim();
}

/**
 * Resolves both new numeric log values and legacy source-URI values.
 * Legacy values can be ambiguous when multiple records share one URI, so the
 * first matching record is used only for edit/display compatibility.
 */
export function resolveCameraRecordId(
  cameras: CameraOption[],
  logCameraId: string | number | null | undefined,
): number | null {
  if (logCameraId === null || logCameraId === undefined) return null;
  const normalized = String(logCameraId).trim();
  if (!normalized) return null;

  const numericId = Number(normalized);
  if (Number.isInteger(numericId) && numericId > 0) {
    const numericMatch = cameras.find((camera) => camera.id === numericId);
    if (numericMatch) return numericMatch.id;
  }

  return cameras.find(
    (camera) => camera.source_id === normalized || camera.source_uri === normalized,
  )?.id ?? null;
}

/** Lookup supports numeric IDs for new logs and source URIs for legacy logs. */
export function buildCameraLogLookup(cameras: CameraOption[]): Map<string, CameraOption> {
  const lookup = new Map<string, CameraOption>();
  cameras.forEach((camera) => {
    lookup.set(cameraLogValue(camera), camera);
    if (!lookup.has(camera.source_id)) lookup.set(camera.source_id, camera);
    if (!lookup.has(camera.source_uri)) lookup.set(camera.source_uri, camera);
  });
  return lookup;
}
