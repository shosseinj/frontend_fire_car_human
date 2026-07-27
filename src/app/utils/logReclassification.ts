import type { Detection } from "../components/hooks/detectionStore";
import { URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import type { LogConfidenceGroup } from "./logConfidence";

export type LogPersonUpdatePayload = {
  person?: string;
  confidence?: number;
  personnel_id?: number;
};


export function confidenceForLogGroup(
  classification: LogConfidenceGroup,
  thresholds: { lowLevel: number; highLevel: number },
): number {
  const low = Math.min(1, Math.max(0, Number(thresholds.lowLevel) || 0));
  const high = Math.min(1, Math.max(low, Number(thresholds.highLevel) || low));

  if (classification === "known") return high;
  if (classification === "unknown") return Math.max(0, low - 0.01);
  if (high > low) return low + (high - low) / 2;
  return Math.min(1, low + 0.01);
}

export function buildLogCategoryUpdatePayload(
  log: Pick<Detection, "person" | "personnel_id">,
  classification: LogConfidenceGroup,
  thresholds: { lowLevel: number; highLevel: number },
  personnelId?: number | null,
): LogPersonUpdatePayload {
  const confidence = confidenceForLogGroup(classification, thresholds);

  if (classification === "known") {
    if (!personnelId) throw new Error("برای انتقال به بخش شناخته‌شده انتخاب پرسنل الزامی است.");
    return { personnel_id: personnelId, confidence };
  }

  if (classification === "unknown") {
    return { person: "Unknown", confidence };
  }

  const existingPersonnelId = Number(log.personnel_id);
  if (Number.isInteger(existingPersonnelId) && existingPersonnelId > 0) {
    return { personnel_id: existingPersonnelId, confidence };
  }

  return { person: log.person?.trim() || "Unknown", confidence };
}

export type BuildDetectionPatchOptions = {
  fallback: Detection;
  classification: LogConfidenceGroup;
  personnelId?: number | null;
  fullNameFallback?: string;
  mutationCompletedAt?: number;
};

const hasOwn = (value: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);

const nullableString = (value: unknown): string | null | undefined => {
  if (value === null) return null;
  return typeof value === "string" ? value : undefined;
};

const nullableNumber = (value: unknown): number | null | undefined => {
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const nullableBoolean = (value: unknown): boolean | null | undefined => {
  if (value === null) return null;
  return typeof value === "boolean" ? value : undefined;
};

export function buildDetectionPatchFromLogResponse(
  response: Record<string, unknown>,
  options: BuildDetectionPatchOptions,
): Partial<Detection> {
  const { fallback } = options;
  const responsePerson = nullableString(response.person);
  const responseConfidence = nullableNumber(response.confidence);
  const responseFullName = nullableString(response.full_name);
  const updatedAtUtc = nullableString(response.updated_at_utc);
  const updatedAt = nullableString(response.updated_at);
  const refImageId = nullableNumber(response.ref_img_id);
  const mutationVersion =
    updatedAtUtc ??
    updatedAt ??
    refImageId ??
    options.mutationCompletedAt ??
    Date.now();

  const patch: Partial<Detection> = {
    person: responsePerson ?? fallback.person,
    confidence: responseConfidence ?? fallback.confidence,
    classification: options.classification,
    personnel_id: options.personnelId ?? null,
    // WebSocket images are composed from the face crop and current reference image.
    // The PATCH response does not contain that composed payload, so discard the old
    // base64 immediately and let the backend refresh message replace it.
    face_image_base64: null,
    media_version: mutationVersion,
  };

  if (hasOwn(response, "full_name")) {
    patch.full_name = responseFullName?.trim()
      ? responseFullName
      : options.fullNameFallback?.trim() || undefined;
  } else if (options.fullNameFallback !== undefined) {
    patch.full_name = options.fullNameFallback.trim() || undefined;
  }

  const roomName = nullableString(response.room_name);
  const cameraName = nullableString(response.camera_name);
  if (roomName?.trim()) patch.area = roomName;
  else if (cameraName?.trim()) patch.area = cameraName;

  const detectionTimeJalali = nullableString(response.detection_time_jalali);
  if (detectionTimeJalali?.trim()) patch.detection_time = detectionTimeJalali;

  const stringFields: Array<keyof Detection> = [
    "face_image_url",
    "face_thumbnail",
    "body_image_url",
    "body_thumbnail",
    "snapshot_image_url",
    "snapshot_thumbnail",
    "video_url",
    "face_video_url",
    "unknown_faces_url",
    "unknown_faces_path",
    "room_name",
    "camera_name",
    "section_name",
    "building_name",
    "log_type",
    "created_at",
    "created_at_utc",
    "created_at_local",
    "created_at_jalali",
    "updated_at",
    "updated_at_utc",
    "updated_at_local",
    "updated_at_jalali",
  ];

  stringFields.forEach((field) => {
    if (!hasOwn(response, field)) return;
    const value = nullableString(response[field]);
    if (value !== undefined) {
      (patch as Record<string, unknown>)[field] = value;
    }
  });

  const numberFields: Array<keyof Detection> = ["ref_img_id", "room_id"];
  numberFields.forEach((field) => {
    if (!hasOwn(response, field)) return;
    const value = nullableNumber(response[field]);
    if (value !== undefined) {
      (patch as Record<string, unknown>)[field] = value;
    }
  });

  if (hasOwn(response, "camera_id")) {
    const cameraId = response.camera_id;
    if (cameraId === null || typeof cameraId === "string" || typeof cameraId === "number") {
      patch.camera_id = cameraId;
    }
  }

  if (hasOwn(response, "access_granted")) {
    const value = nullableBoolean(response.access_granted);
    if (value !== undefined) patch.access_granted = value;
  }

  return patch;
}

export async function updateLogPerson(
  logId: number,
  payload: LogPersonUpdatePayload,
): Promise<Record<string, unknown>> {
  const response = await authFetch(`${URLs.fastapi.logs}/${logId}/person`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let detail = `خطا در به‌روزرسانی لاگ (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      // Preserve the status-based message when the response is not JSON.
    }
    throw new Error(detail);
  }

  return (await response.json()) as Record<string, unknown>;
}
