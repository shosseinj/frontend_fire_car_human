import { describe, expect, it } from "vitest";
import type { CameraOption } from "../types/vehicleManagement";
import { buildCameraLogLookup, cameraLogSourceKey, cameraLogValue, resolveCameraRecordId } from "./cameraLogSelection";

const cameras: CameraOption[] = [
  { id: 4, source_uri: "rtsp://same", source_id: "rtsp://same", camera_name: "دوربین 10" },
  { id: 3, source_uri: "rtsp://same", source_id: "rtsp://same", camera_name: "Camera 1" },
  { id: 2, source_uri: "rtsp://other", source_id: "rtsp://other", camera_name: "ر" },
  { id: 1, source_uri: "rtsp://same", source_id: "rtsp://same", camera_name: "asd" },
];

describe("camera log selection identity", () => {
  it("uses unique database IDs even when source URIs are duplicated", () => {
    expect(cameras.map(cameraLogValue)).toEqual(["4", "3", "2", "1"]);
    expect(new Set(cameras.map(cameraLogValue)).size).toBe(4);
  });

  it("resolves numeric IDs exactly while submitting the backend source key", () => {
    expect(resolveCameraRecordId(cameras, "3")).toBe(3);
    expect(resolveCameraRecordId(cameras, "1")).toBe(1);
    expect(cameraLogSourceKey(cameras[2])).toBe("rtsp://other");
  });

  it("keeps legacy source URI lookup compatible", () => {
    expect(resolveCameraRecordId(cameras, "rtsp://other")).toBe(2);
    expect(buildCameraLogLookup(cameras).get("rtsp://other")?.id).toBe(2);
  });
});
