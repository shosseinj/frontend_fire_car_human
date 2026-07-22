import { describe, expect, it } from "vitest";
import {
  getCameraBasicErrors,
  getCameraSettingsErrors,
  isCameraBasicValid,
} from "./cameraFormValidation";

const validBasic = {
  cameraName: "ورودی اصلی",
  cameraUrl: "rtsp://192.168.1.10/stream",
  cameraType: "rtsp",
  fps: 30,
};

const validSettings = {
  marginLevel: 1,
  faceDetScore: 0.4,
  faceRecScore: 0.4,
  humanDetScore: 0.4,
  confirmationThreshold: 0.6,
};

describe("camera basic tab validation", () => {
  it("unlocks settings for valid required basic data", () => {
    expect(isCameraBasicValid(validBasic)).toBe(true);
    expect(getCameraBasicErrors(validBasic)).toEqual({});
  });

  it("keeps settings locked for missing or invalid basic data", () => {
    const errors = getCameraBasicErrors({
      ...validBasic,
      cameraName: " ",
      cameraUrl: "192.168.1.10",
      fps: 200,
    });

    expect(errors.cameraName).toBeTruthy();
    expect(errors.cameraUrl).toBeTruthy();
    expect(errors.fps).toBeTruthy();
    expect(isCameraBasicValid({ ...validBasic, cameraName: "" })).toBe(false);
  });

  it("accepts all backend-supported URL protocols", () => {
    expect(isCameraBasicValid({ ...validBasic, cameraUrl: "http://camera/live" })).toBe(true);
    expect(isCameraBasicValid({ ...validBasic, cameraUrl: "https://camera/live" })).toBe(true);
    expect(isCameraBasicValid({ ...validBasic, cameraUrl: "RTSP://camera/live" })).toBe(true);
  });
});

describe("camera settings tab validation", () => {
  it("accepts valid camera-specific settings", () => {
    expect(getCameraSettingsErrors(validSettings, false)).toEqual({});
  });

  it("rejects a confirmation threshold below face recognition score", () => {
    const errors = getCameraSettingsErrors(
      { ...validSettings, faceRecScore: 0.75, confirmationThreshold: 0.6 },
      false,
    );

    expect(errors.confirmationThreshold).toBeTruthy();
  });

  it("does not block global settings mode with local values", () => {
    expect(
      getCameraSettingsErrors(
        { ...validSettings, marginLevel: 9, faceRecScore: 1, confirmationThreshold: 0 },
        true,
      ),
    ).toEqual({});
  });
});
