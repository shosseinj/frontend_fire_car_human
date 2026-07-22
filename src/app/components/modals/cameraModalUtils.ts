export type InheritedBooleanState = "inherit" | "enabled" | "disabled";

export const inheritedBooleanState = (
  value: boolean | null | undefined,
): InheritedBooleanState => {
  if (value === true) return "enabled";
  if (value === false) return "disabled";
  return "inherit";
};

export const inheritedBooleanValue = (
  value: InheritedBooleanState,
): "true" | "false" | "use_global" => {
  if (value === "enabled") return "true";
  if (value === "disabled") return "false";
  return "use_global";
};

export const isCameraUrlValid = (value: string): boolean => {
  const normalized = value.trim().toLowerCase();
  return (
    normalized.startsWith("rtsp://") ||
    normalized.startsWith("http://") ||
    normalized.startsWith("https://")
  );
};

export type CameraBasicFields = {
  cameraName: string;
  cameraUrl: string;
  fps: number | null;
};

export const isCameraBasicTabValid = ({
  cameraName,
  cameraUrl,
  fps,
}: CameraBasicFields): boolean =>
  cameraName.trim().length > 0 &&
  isCameraUrlValid(cameraUrl) &&
  (fps === null || (Number.isFinite(fps) && fps >= 1 && fps <= 120));

export const canOpenCameraSettingsTab = (
  mode: "create" | "edit",
  basicTabValid: boolean,
): boolean => mode === "edit" || basicTabValid;
