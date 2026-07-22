import { describe, expect, it } from "vitest";
import {
  canOpenCameraSettingsTab,
  inheritedBooleanState,
  inheritedBooleanValue,
  isCameraBasicTabValid,
  isCameraUrlValid,
} from "./cameraModalUtils";

describe("Camera modal workflow helpers", () => {
  it("keeps nullable boolean states distinct", () => {
    expect(inheritedBooleanState(null)).toBe("inherit");
    expect(inheritedBooleanState(true)).toBe("enabled");
    expect(inheritedBooleanState(false)).toBe("disabled");
    expect(inheritedBooleanValue("inherit")).toBe("use_global");
    expect(inheritedBooleanValue("enabled")).toBe("true");
    expect(inheritedBooleanValue("disabled")).toBe("false");
  });

  it("accepts only supported camera URL schemes", () => {
    expect(isCameraUrlValid("rtsp://camera/live")).toBe(true);
    expect(isCameraUrlValid(" HTTPS://camera/live ")).toBe(true);
    expect(isCameraUrlValid("ftp://camera/live")).toBe(false);
    expect(isCameraUrlValid("camera/live")).toBe(false);
  });

  it("keeps the settings tab open in edit mode and gates it in create mode", () => {
    expect(canOpenCameraSettingsTab("edit", false)).toBe(true);
    expect(canOpenCameraSettingsTab("create", false)).toBe(false);
    expect(canOpenCameraSettingsTab("create", true)).toBe(true);
  });

  it("unlocks the settings tab only for valid basic fields", () => {
    expect(isCameraBasicTabValid({ cameraName: "دوربین ورودی", cameraUrl: "rtsp://camera/live", fps: null })).toBe(true);
    expect(isCameraBasicTabValid({ cameraName: "", cameraUrl: "rtsp://camera/live", fps: null })).toBe(false);
    expect(isCameraBasicTabValid({ cameraName: "دوربین", cameraUrl: "invalid", fps: null })).toBe(false);
    expect(isCameraBasicTabValid({ cameraName: "دوربین", cameraUrl: "http://camera/live", fps: 0 })).toBe(false);
    expect(isCameraBasicTabValid({ cameraName: "دوربین", cameraUrl: "http://camera/live", fps: 121 })).toBe(false);
    expect(isCameraBasicTabValid({ cameraName: "دوربین", cameraUrl: "http://camera/live", fps: 30 })).toBe(true);
  });
});
