export type CameraBasicFormValues = {
  cameraName: string;
  cameraUrl: string;
  cameraType: string;
  fps: number | null;
};

export type CameraBasicField = "cameraName" | "cameraUrl" | "cameraType" | "fps";
export type CameraBasicErrors = Partial<Record<CameraBasicField, string>>;

export type CameraSettingsFormValues = {
  marginLevel: number;
  faceDetScore: number;
  faceRecScore: number;
  humanDetScore: number;
  confirmationThreshold: number;
};

export type CameraSettingsField =
  | "marginLevel"
  | "faceDetScore"
  | "faceRecScore"
  | "humanDetScore"
  | "confirmationThreshold";
export type CameraSettingsErrors = Partial<Record<CameraSettingsField, string>>;

const CAMERA_URL_PATTERN = /^(rtsp|https?):\/\//i;
const ALLOWED_CAMERA_TYPES = new Set(["rtsp", "usb", "wireless", "ip", "other"]);

export function getCameraBasicErrors(values: CameraBasicFormValues): CameraBasicErrors {
  const errors: CameraBasicErrors = {};

  if (!values.cameraName.trim()) {
    errors.cameraName = "نام دوربین الزامی است";
  }

  const cameraUrl = values.cameraUrl.trim();
  if (!cameraUrl) {
    errors.cameraUrl = "آدرس دوربین الزامی است";
  } else if (!CAMERA_URL_PATTERN.test(cameraUrl)) {
    errors.cameraUrl = "آدرس باید با rtsp://، http:// یا https:// شروع شود";
  }

  if (!ALLOWED_CAMERA_TYPES.has(values.cameraType)) {
    errors.cameraType = "نوع دوربین معتبر نیست";
  }

  if (
    values.fps !== null &&
    (!Number.isFinite(values.fps) || values.fps < 1 || values.fps > 120)
  ) {
    errors.fps = "FPS باید بین ۱ تا ۱۲۰ باشد";
  }

  return errors;
}

export function isCameraBasicValid(values: CameraBasicFormValues): boolean {
  return Object.keys(getCameraBasicErrors(values)).length === 0;
}

export function getCameraSettingsErrors(
  values: CameraSettingsFormValues,
  useGlobalProcessing: boolean,
): CameraSettingsErrors {
  if (useGlobalProcessing) return {};

  const errors: CameraSettingsErrors = {};

  if (!Number.isFinite(values.marginLevel) || values.marginLevel < 1 || values.marginLevel > 5) {
    errors.marginLevel = "سطح حاشیه باید بین ۱ تا ۵ باشد";
  }

  const scoreFields: Array<
    [keyof Omit<CameraSettingsFormValues, "marginLevel">, string]
  > = [
    ["faceDetScore", "امتیاز تشخیص چهره"],
    ["faceRecScore", "آستانه تشخیص چهره"],
    ["humanDetScore", "امتیاز تشخیص انسان"],
    ["confirmationThreshold", "آستانه تأیید هویت"],
  ];

  scoreFields.forEach(([field, label]) => {
    const value = values[field];
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      errors[field] = `${label} باید بین ۰ تا ۱ باشد`;
    }
  });

  if (
    !errors.faceRecScore &&
    !errors.confirmationThreshold &&
    values.faceRecScore > values.confirmationThreshold
  ) {
    errors.confirmationThreshold =
      "آستانه تأیید هویت باید بزرگ‌تر یا مساوی آستانه تشخیص چهره باشد";
  }

  return errors;
}
