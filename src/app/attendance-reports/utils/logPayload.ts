export type DetectionLogCreatePayload = {
  person: string;
  log_type: "manual";
  access_granted: boolean;
  counts_for_attendance: boolean;
  confidence?: number;
  detection_time?: string;
  room_id?: number;
  camera_id?: number;
};

const readString = (formData: FormData, key: string): string => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

const readOptionalNumber = (
  formData: FormData,
  key: string,
): number | undefined => {
  const raw = readString(formData, key);
  if (!raw) return undefined;

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const readOptionalPositiveInteger = (
  formData: FormData,
  key: string,
): number | undefined => {
  const parsed = readOptionalNumber(formData, key);
  if (parsed === undefined || !Number.isInteger(parsed) || parsed <= 0) {
    return undefined;
  }
  return parsed;
};

const readBoolean = (
  formData: FormData,
  key: string,
  defaultValue: boolean,
): boolean => {
  const value = formData.get(key);
  if (value === null) return defaultValue;
  return String(value).toLowerCase() === "true";
};

export const buildDetectionLogCreatePayload = (
  formData: FormData,
): DetectionLogCreatePayload => {
  const confidence = readOptionalNumber(formData, "confidence");
  const detectionTime = readString(formData, "detection_time");
  const roomId = readOptionalPositiveInteger(formData, "room_id");
  const cameraId = readOptionalPositiveInteger(formData, "camera_id");

  return {
    person: readString(formData, "person"),
    log_type: "manual",
    access_granted: readBoolean(formData, "access_granted", true),
    counts_for_attendance: readBoolean(
      formData,
      "counts_for_attendance",
      true,
    ),
    ...(confidence === undefined ? {} : { confidence }),
    ...(detectionTime ? { detection_time: detectionTime } : {}),
    ...(roomId === undefined ? {} : { room_id: roomId }),
    ...(cameraId === undefined ? {} : { camera_id: cameraId }),
  };
};
