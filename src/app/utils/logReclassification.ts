import type { Detection } from "../components/hooks/detectionStore";
import { URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import type { LogConfidenceGroup } from "./logConfidence";

export type LogPersonUpdatePayload = {
  person: string;
};

export function buildLogCategoryUpdatePayload(
  classification: LogConfidenceGroup,
  nationalCode?: string | null,
): LogPersonUpdatePayload {
  if (classification === "unknown") {
    return { person: "unknown" };
  }

  if (classification === "unsure") {
    throw new Error("بخش نامطمئن فقط به‌صورت خودکار تعیین می‌شود.");
  }

  const normalizedNationalCode = nationalCode?.trim();
  if (!normalizedNationalCode) {
    throw new Error("برای انتقال به بخش شناخته‌شده انتخاب پرسنل الزامی است.");
  }

  return { person: normalizedNationalCode };
}

export type BuildOptimisticDetectionPatchOptions = {
  fallback: Detection;
  classification: Exclude<LogConfidenceGroup, "unsure">;
  nationalCode?: string | null;
  personnelId?: number | null;
  fullName?: string;
};

export function buildOptimisticDetectionPatch(
  options: BuildOptimisticDetectionPatchOptions,
): Partial<Detection> {
  if (options.classification === "unknown") {
    return {
      person: "unknown",
      full_name: undefined,
      personnel_id: null,
      confidence: 0,
      classification: "unknown",
      access_granted: false,
    };
  }

  const nationalCode = options.nationalCode?.trim();
  if (!nationalCode) {
    throw new Error("برای انتقال به بخش شناخته‌شده انتخاب پرسنل الزامی است.");
  }

  return {
    person: nationalCode,
    full_name: options.fullName?.trim() || options.fallback.full_name,
    personnel_id: options.personnelId ?? null,
    confidence: 1,
    classification: "known",
  };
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
  const responsePersonnelId = nullableNumber(response.personnel_id);
  const updatedAtUtc = nullableString(response.updated_at_utc);
  const updatedAt = nullableString(response.updated_at);
  const responseRefImageId = response.ref_img_id;
  const mutationVersion =
    updatedAtUtc ??
    updatedAt ??
    (typeof responseRefImageId === "string" ||
    (typeof responseRefImageId === "number" && Number.isFinite(responseRefImageId))
      ? responseRefImageId
      : null) ??
    options.mutationCompletedAt ??
    Date.now();

  const patch: Partial<Detection> = {
    person: responsePerson ?? fallback.person,
    confidence: responseConfidence ?? fallback.confidence,
    classification: options.classification,
    personnel_id:
      responsePersonnelId !== undefined
        ? responsePersonnelId
        : options.personnelId ?? fallback.personnel_id ?? null,
    // Keep the currently visible image until the matching WebSocket refresh supplies
    // the newly composed face/reference thumbnail.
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

  const detectionTime =
    nullableString(response.detection_time) ??
    nullableString(response.detection_time_jalali);
  if (detectionTime?.trim()) patch.detection_time = detectionTime;

  const stringFields: Array<keyof Detection> = [
    "face_image_url",
    "face_thumbnail",
    "body_image_url",
    "body_thumbnail",
    "snapshot_image_url",
    "video_url",
    "video_status",
    "face_video_url",
    "face_video_status",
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
    "media_finalized_at",
  ];

  stringFields.forEach((field) => {
    if (!hasOwn(response, field)) return;
    const value = nullableString(response[field]);
    if (value !== undefined) {
      (patch as Record<string, unknown>)[field] = value;
    }
  });

  if (hasOwn(response, "ref_img_id")) {
    const value = response.ref_img_id;
    if (
      value === null ||
      typeof value === "string" ||
      (typeof value === "number" && Number.isFinite(value))
    ) {
      patch.ref_img_id = value;
    }
  }

  const numericIdFields: Array<"room_id" | "section_id" | "building_id"> = [
    "room_id",
    "section_id",
    "building_id",
  ];
  numericIdFields.forEach((field) => {
    if (!hasOwn(response, field)) return;
    const value = nullableNumber(response[field]);
    if (value !== undefined) patch[field] = value;
  });

  if (hasOwn(response, "camera_id")) {
    const cameraId = response.camera_id;
    if (
      cameraId === null ||
      typeof cameraId === "string" ||
      (typeof cameraId === "number" && Number.isFinite(cameraId))
    ) {
      patch.camera_id = cameraId;
    }
  }

  if (hasOwn(response, "access_granted")) {
    const value = nullableBoolean(response.access_granted);
    if (value !== undefined) patch.access_granted = value;
  }
  if (hasOwn(response, "counts_for_attendance")) {
    const value = nullableBoolean(response.counts_for_attendance);
    if (value !== undefined) patch.counts_for_attendance = value;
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
    cache: "no-store",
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
