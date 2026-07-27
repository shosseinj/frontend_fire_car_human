import type { Detection } from "./detectionStore";
import {
  categoryToConfidenceGroup,
  type LogConfidenceGroup,
} from "../../utils/logConfidence";

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const asNullableString = (value: unknown): string | null | undefined => {
  if (value === null) return null;
  return typeof value === "string" ? value : undefined;
};

const asNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const asNullableNumber = (value: unknown): number | null | undefined => {
  if (value === null) return null;
  const parsed = asNumber(value);
  return parsed === null ? undefined : parsed;
};

const asNullableBoolean = (value: unknown): boolean | null | undefined => {
  if (value === null) return null;
  return typeof value === "boolean" ? value : undefined;
};

const normalizeClassification = (
  record: UnknownRecord,
): LogConfidenceGroup | undefined => {
  if (
    record.classification === "known" ||
    record.classification === "unsure" ||
    record.classification === "unknown"
  ) {
    return record.classification;
  }
  if (
    record.side === "left" ||
    record.side === "middle" ||
    record.side === "right"
  ) {
    return categoryToConfidenceGroup(record.side);
  }
  return undefined;
};

const copyNullableString = (
  source: UnknownRecord,
  target: Detection,
  key: keyof Detection,
) => {
  const parsed = asNullableString(source[key as string]);
  if (parsed !== undefined) {
    (target as unknown as UnknownRecord)[key as string] = parsed;
  }
};

const copyNullableNumber = (
  source: UnknownRecord,
  target: Detection,
  key: keyof Detection,
) => {
  const parsed = asNullableNumber(source[key as string]);
  if (parsed !== undefined) {
    (target as unknown as UnknownRecord)[key as string] = parsed;
  }
};

export const normalizeDetectionPayload = (value: unknown): Detection | null => {
  if (!isRecord(value)) return null;

  const id = asNumber(value.id ?? value.log_id);
  const confidence = asNumber(value.confidence) ?? 0;
  if (id === null || !Number.isInteger(id) || id <= 0) return null;

  const fullName = asNullableString(value.full_name);
  const person = asString(value.full_name) || asString(value.person) || "Unknown";
  const detectionTime =
    asString(value.detection_time_jalali) ||
    asString(value.detection_time_local) ||
    asString(value.detection_time_utc) ||
    asString(value.detection_time) ||
    "";
  const area =
    asString(value.area) ||
    asString(value.room_name) ||
    asString(value.camera_name) ||
    "بدون ناحیه";

  const detection: Detection = {
    id,
    person,
    full_name: fullName ?? undefined,
    area,
    confidence,
    detection_time: detectionTime,
  };
  const classification = normalizeClassification(value);
  if (classification) detection.classification = classification;

  const stringFields: Array<keyof Detection> = [
    "face_image_base64",
    "body_image_base64",
    "face_image_url",
    "face_image_path",
    "face_thumbnail",
    "body_image_url",
    "body_image_path",
    "body_thumbnail",
    "snapshot_image_url",
    "snapshot_thumbnail",
    "full_frame_url",
    "full_frame_path",
    "image_url",
    "image_path",
    "video_url",
    "video_path",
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
  stringFields.forEach((field) => copyNullableString(value, detection, field));

  // The full REST response uses these aliases instead of the card-oriented names.
  if (!detection.face_image_url) {
    detection.face_image_url =
      asNullableString(value.face_image) ??
      asNullableString(value.face_thumbnail) ??
      null;
  }
  if (!detection.body_image_url) {
    detection.body_image_url =
      asNullableString(value.body_image) ??
      asNullableString(value.body_thumbnail) ??
      null;
  }
  if (!detection.snapshot_image_url) {
    detection.snapshot_image_url =
      asNullableString(value.snapshot_image) ??
      asNullableString(value.snapshot_thumbnail) ??
      null;
  }

  const numberFields: Array<keyof Detection> = [
    "personnel_id",
    "room_id",
    "ref_img_id",
  ];
  numberFields.forEach((field) => copyNullableNumber(value, detection, field));

  const cameraId = value.camera_id;
  if (
    cameraId === null ||
    typeof cameraId === "string" ||
    (typeof cameraId === "number" && Number.isFinite(cameraId))
  ) {
    detection.camera_id = cameraId;
  }

  const accessGranted = asNullableBoolean(value.access_granted);
  if (accessGranted !== undefined) detection.access_granted = accessGranted;
  const countsForAttendance = asNullableBoolean(value.counts_for_attendance);
  if (countsForAttendance !== undefined) {
    detection.counts_for_attendance = countsForAttendance;
  }

  detection.media_version =
    detection.updated_at_utc ??
    detection.updated_at ??
    detection.ref_img_id ??
    (value.media_version as string | number | null | undefined);

  return detection;
};

const detectionArrayFromPayload = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return [];
  for (const key of ["items", "logs", "results", "detections"] as const) {
    if (Array.isArray(value[key])) return value[key];
  }
  return [];
};

export const normalizeDetectionPayloadList = (value: unknown): Detection[] =>
  detectionArrayFromPayload(value).flatMap((item) => {
    const detection = normalizeDetectionPayload(item);
    return detection ? [detection] : [];
  });
