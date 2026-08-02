import { describe, expect, it } from "vitest";
import { buildDetectionLogCreatePayload } from "../../attendance-reports/utils/logPayload";

const createBaseFormData = () => {
  const formData = new FormData();
  formData.set("personnel_id", "25");
  formData.set("person", "0012345678");
  formData.set("confidence", "0.85");
  formData.set("log_type", "camera");
  formData.set("detection_time", "2026-07-19T08:30:00.000Z");
  formData.set("room_id", "4");
  formData.set("camera_id", "2");
  formData.set("access_granted", "true");
  return formData;
};

describe("detection log create payload", () => {
  it("sends an explicit true attendance flag as a boolean", () => {
    const formData = createBaseFormData();
    formData.set("counts_for_attendance", "true");

    const payload = buildDetectionLogCreatePayload(formData);

    expect(payload.counts_for_attendance).toBe(true);
    expect(typeof payload.counts_for_attendance).toBe("boolean");
  });

  it("preserves an explicit false attendance flag in the payload", () => {
    const formData = createBaseFormData();
    formData.set("counts_for_attendance", "false");

    const payload = buildDetectionLogCreatePayload(formData);

    expect(payload.counts_for_attendance).toBe(false);
    expect(typeof payload.counts_for_attendance).toBe("boolean");
  });

  it("uses the backend default when the attendance field is absent", () => {
    const payload = buildDetectionLogCreatePayload(createBaseFormData());

    expect(payload.counts_for_attendance).toBe(true);
  });

  it("always marks a manually created record as manual", () => {
    const payload = buildDetectionLogCreatePayload(createBaseFormData());

    expect(payload.log_type).toBe("manual");
  });

  it("omits optional empty fields instead of sending placeholder values", () => {
    const formData = new FormData();
    formData.set("personnel_id", "25");
    formData.set("person", "0012345678");

    expect(buildDetectionLogCreatePayload(formData)).toEqual({
      personnel_id: 25,
      person: "0012345678",
      log_type: "manual",
      counts_for_attendance: true,
    });
  });

  it("never sends confidence because the backend assigns it automatically", () => {
    const payload = buildDetectionLogCreatePayload(createBaseFormData());

    expect(payload).not.toHaveProperty("confidence");
  });

  it("never forwards media or resource fields from the form", () => {
    const formData = createBaseFormData();
    formData.set("ref_img_id", "11");
    formData.set("face_image_path", "/tmp/face.jpg");
    formData.set("body_image_path", "/tmp/body.jpg");
    formData.set("snapshot_image_path", "/tmp/snapshot.jpg");
    formData.set("unknown_faces_path", "/tmp/unknown.mp4");

    const payload = buildDetectionLogCreatePayload(formData);

    expect(payload).not.toHaveProperty("ref_img_id");
    expect(payload).not.toHaveProperty("face_image_path");
    expect(payload).not.toHaveProperty("body_image_path");
    expect(payload).not.toHaveProperty("snapshot_image_path");
    expect(payload).not.toHaveProperty("unknown_faces_path");
  });
});
