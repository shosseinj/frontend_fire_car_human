import { beforeEach, describe, expect, it } from "vitest";
import {
  addNewDetection,
  getDetectionSnapshot,
  mergeRecentDetections,
  resetDetectionStoreForTests,
  updateDetectionAfterMutation,
  type Detection,
} from "./detectionStore";

const detection = (overrides: Partial<Detection> = {}): Detection => ({
  id: 7,
  person: "person-1",
  full_name: "Person One",
  area: "Room A",
  confidence: 0.5,
  detection_time: "1405/04/23 12:00:00",
  face_image_base64: "old-image",
  classification: "unsure",
  ...overrides,
});

describe("detection store synchronization", () => {
  beforeEach(() => resetDetectionStoreForTests());

  it("removes stale composed media immediately after an authoritative mutation", () => {
    addNewDetection(detection());

    updateDetectionAfterMutation(7, {
      person: "person-2",
      full_name: "Person Two",
      confidence: 1,
      classification: "known",
      ref_img_id: 22,
      face_image_base64: null,
      face_image_url: "/api/v1/logs/7/face",
      updated_at_utc: "2026-07-14T10:00:00Z",
    });

    expect(getDetectionSnapshot()).toHaveLength(1);
    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "person-2",
      full_name: "Person Two",
      classification: "known",
      ref_img_id: 22,
      face_image_base64: null,
    });
  });

  it("rejects a delayed stale recent-detection row while a mutation refresh is pending", () => {
    addNewDetection(detection());
    updateDetectionAfterMutation(7, {
      person: "person-2",
      confidence: 1,
      classification: "known",
      face_image_base64: null,
    });

    mergeRecentDetections([detection({ face_image_base64: "stale-image" })]);

    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "person-2",
      confidence: 1,
      face_image_base64: null,
    });
  });

  it("accepts the matching backend mutation refresh and replaces the image", () => {
    addNewDetection(detection());
    updateDetectionAfterMutation(7, {
      person: "person-2",
      confidence: 1,
      classification: "known",
      face_image_base64: null,
    });

    mergeRecentDetections(
      [
        detection({
          person: "person-2",
          full_name: "Person Two",
          confidence: 1,
          classification: "known",
          face_image_base64: "fresh-person-2-image",
        }),
      ],
      { mutationRefreshLogId: 7 },
    );

    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "person-2",
      full_name: "Person Two",
      classification: "known",
      face_image_base64: "fresh-person-2-image",
    });
  });

  it("preserves a refresh that arrives just before the PATCH response", () => {
    addNewDetection(
      detection({
        person: "person-2",
        confidence: 1,
        face_image_base64: "already-refreshed-image",
      }),
    );

    updateDetectionAfterMutation(7, {
      person: "person-2",
      confidence: 1,
      face_image_base64: null,
      updated_at_utc: "2026-07-14T10:00:00Z",
    });

    expect(getDetectionSnapshot()[0].face_image_base64).toBe("already-refreshed-image");
  });

  it("keeps the latest mutation when refresh messages arrive out of order", () => {
    addNewDetection(detection());
    updateDetectionAfterMutation(7, {
      person: "person-2",
      confidence: 1,
      face_image_base64: null,
    });
    updateDetectionAfterMutation(7, {
      person: "person-3",
      confidence: 1,
      face_image_base64: null,
    });

    mergeRecentDetections(
      [detection({ person: "person-2", confidence: 1, face_image_base64: "person-2-image" })],
      { mutationRefreshLogId: 7 },
    );
    expect(getDetectionSnapshot()[0].person).toBe("person-3");
    expect(getDetectionSnapshot()[0].face_image_base64).toBeNull();

    mergeRecentDetections(
      [detection({ person: "person-3", confidence: 1, face_image_base64: "person-3-image" })],
      { mutationRefreshLogId: 7 },
    );
    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "person-3",
      face_image_base64: "person-3-image",
    });

    // Another socket can deliver the older refresh after the matching refresh.
    mergeRecentDetections(
      [detection({ person: "person-2", confidence: 1, face_image_base64: "late-person-2-image" })],
      { mutationRefreshLogId: 7 },
    );
    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "person-3",
      face_image_base64: "person-3-image",
    });
  });
});
