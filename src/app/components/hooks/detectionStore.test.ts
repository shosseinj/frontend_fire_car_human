import { beforeEach, describe, expect, it } from "vitest";
import {
  beginDetectionMutation,
  completeDetectionMutation,
  getDetectionSnapshot,
  mergeRecentDetections,
  replaceRecentDetections,
  resetDetectionStoreForTests,
  rollbackDetectionMutation,
  type Detection,
} from "./detectionStore";

const detection = (overrides: Partial<Detection> = {}): Detection => ({
  id: 7,
  person: "person-1",
  full_name: "Person One",
  area: "Room A",
  confidence: 0.5,
  detection_time: "2026-07-29T10:00:00Z",
  face_image_base64: "old-image",
  classification: "unsure",
  ...overrides,
});

describe("detection store synchronization", () => {
  beforeEach(() => resetDetectionStoreForTests());

  it("replaces an authoritative full snapshot and removes absent rows", () => {
    replaceRecentDetections([
      detection({ id: 1, detection_time: "2026-07-29T09:00:00Z" }),
      detection({ id: 2, detection_time: "2026-07-29T10:00:00Z" }),
    ]);
    replaceRecentDetections([
      detection({ id: 3, detection_time: "2026-07-29T11:00:00Z" }),
    ]);

    expect(getDetectionSnapshot().map((item) => item.id)).toEqual([3]);
  });

  it("merges a log_updated event without removing unrelated cards", () => {
    replaceRecentDetections([
      detection({ id: 7 }),
      detection({ id: 8, person: "person-8" }),
    ]);

    mergeRecentDetections(
      [
        detection({
          id: 7,
          person: "person-2",
          full_name: "Person Two",
          confidence: 1,
          classification: "known",
          face_image_base64: "fresh-person-2-image",
        }),
      ],
      { mutationRefreshLogId: 7 },
    );

    expect(getDetectionSnapshot()).toHaveLength(2);
    expect(getDetectionSnapshot().find((item) => item.id === 7)).toMatchObject({
      person: "person-2",
      classification: "known",
      face_image_base64: "fresh-person-2-image",
    });
    expect(getDetectionSnapshot().find((item) => item.id === 8)?.person).toBe("person-8");
  });

  it("deduplicates repeated rows by numeric log id", () => {
    replaceRecentDetections([
      detection({ id: 7, full_name: "Old" }),
      detection({ id: 7, full_name: "Newest" }),
    ]);
    mergeRecentDetections(
      [detection({ id: 7, full_name: "Realtime" })],
      { mutationRefreshLogId: 7 },
    );

    expect(getDetectionSnapshot()).toHaveLength(1);
    expect(getDetectionSnapshot()[0].full_name).toBe("Realtime");
  });

  it("moves a known card to unknown immediately and keeps one copy", () => {
    replaceRecentDetections([
      detection({ person: "001", confidence: 1, classification: "known" }),
    ]);

    const token = beginDetectionMutation(7, {
      person: "unknown",
      full_name: undefined,
      personnel_id: null,
      confidence: 0,
      classification: "unknown",
    });
    completeDetectionMutation(token, {
      person: "unknown",
      full_name: undefined,
      personnel_id: null,
      confidence: 0,
      classification: "unknown",
    });

    expect(getDetectionSnapshot()).toHaveLength(1);
    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "unknown",
      confidence: 0,
      classification: "unknown",
      personnel_id: null,
    });
  });

  it("moves an unknown card to known immediately and updates identity", () => {
    replaceRecentDetections([
      detection({
        person: "unknown",
        full_name: undefined,
        confidence: 0,
        classification: "unknown",
      }),
    ]);

    const token = beginDetectionMutation(7, {
      person: "002",
      full_name: "Person Two",
      personnel_id: 2,
      confidence: 1,
      classification: "known",
    });
    completeDetectionMutation(token, {
      person: "002",
      full_name: "Person Two",
      personnel_id: 2,
      confidence: 1,
      classification: "known",
      ref_img_id: "22",
    });

    expect(getDetectionSnapshot()).toHaveLength(1);
    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "002",
      full_name: "Person Two",
      personnel_id: 2,
      confidence: 1,
      classification: "known",
      ref_img_id: "22",
    });
  });

  it("preserves a WebSocket image that arrives before PATCH completion", () => {
    replaceRecentDetections([detection()]);
    const token = beginDetectionMutation(7, {
      person: "person-2",
      confidence: 1,
      classification: "known",
    });

    mergeRecentDetections(
      [
        detection({
          person: "person-2",
          confidence: 1,
          classification: "known",
          face_image_base64: "fresh-before-patch",
        }),
      ],
      { mutationRefreshLogId: 7 },
    );
    completeDetectionMutation(token, {
      person: "person-2",
      confidence: 1,
      classification: "known",
      face_image_base64: null,
      updated_at_utc: "2026-07-29T10:01:00Z",
    });

    expect(getDetectionSnapshot()[0].face_image_base64).toBe("fresh-before-patch");
  });

  it("accepts a matching WebSocket image that arrives after PATCH completion", () => {
    replaceRecentDetections([detection()]);
    const token = beginDetectionMutation(7, {
      person: "person-2",
      confidence: 1,
      classification: "known",
    });
    completeDetectionMutation(token, {
      person: "person-2",
      confidence: 1,
      classification: "known",
      updated_at_utc: "2026-07-29T10:01:00Z",
    });

    mergeRecentDetections(
      [
        detection({
          person: "person-2",
          confidence: 1,
          classification: "known",
          face_image_base64: "fresh-after-patch",
        }),
      ],
      { mutationRefreshLogId: 7 },
    );

    expect(getDetectionSnapshot()[0].face_image_base64).toBe("fresh-after-patch");
  });

  it("does not let a stale full snapshot revert a completed local mutation", () => {
    replaceRecentDetections([detection()]);
    const token = beginDetectionMutation(7, {
      person: "person-2",
      confidence: 1,
      classification: "known",
    });
    completeDetectionMutation(token, {
      person: "person-2",
      confidence: 1,
      classification: "known",
    });

    replaceRecentDetections([detection({ person: "person-1", confidence: 0.5 })]);

    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "person-2",
      confidence: 1,
      classification: "known",
    });
  });

  it("rolls an optimistic move back when PATCH fails", () => {
    replaceRecentDetections([detection()]);
    const token = beginDetectionMutation(7, {
      person: "person-2",
      confidence: 1,
      classification: "known",
    });

    rollbackDetectionMutation(token);

    expect(getDetectionSnapshot()[0]).toMatchObject({
      person: "person-1",
      confidence: 0.5,
      classification: "unsure",
      face_image_base64: "old-image",
    });
  });
});
