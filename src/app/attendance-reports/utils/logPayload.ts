export type DetectionLogCreatePayload = {
  personnel_id: number;
  person: string;
  log_type: "manual";
  counts_for_attendance: boolean;
  confidence?: number;
  detection_time?: string;
  room_id?: number;
  camera_id?: string;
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
  const personnelId = readOptionalPositiveInteger(formData, "personnel_id");
  const confidence = readOptionalNumber(formData, "confidence");
  const detectionTime = readString(formData, "detection_time");
  const roomId = readOptionalPositiveInteger(formData, "room_id");
  const cameraId = readString(formData, "camera_id") || undefined;

  if (personnelId === undefined) {
    throw new Error("شناسه پرسنل برای ثبت لاگ الزامی است.");
  }

  return {
    personnel_id: personnelId,
    person: readString(formData, "person"),
    log_type: "manual",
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
