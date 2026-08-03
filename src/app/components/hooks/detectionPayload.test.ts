import { describe, expect, it } from "vitest";
import {
  normalizeDetectionPayload,
  normalizeDetectionPayloadList,
} from "./detectionPayload";

describe("detection payload normalization", () => {
  it("accepts a minimal payload and applies safe defaults", () => {
    expect(normalizeDetectionPayload({ id: "42" })).toMatchObject({
      id: 42,
      person: "Unknown",
      area: "بدون ناحیه",
      confidence: 0,
      detection_time: "",
      classification: "unknown",
    });
  });

  it("preserves WebSocket image aliases and image metadata", () => {
    expect(
      normalizeDetectionPayload({
        id: 7,
        person: "0012345678",
        area: "Room A",
        confidence: "0.95",
        detection_time: "2026-08-01T08:00:00Z",
        body_image_64: "legacy-body",
        body_image_base64: "composed-body",
        face_image_base64: "face",
        image_kind: "body",
      }),
    ).toMatchObject({
      id: 7,
      confidence: 0.95,
      body_image_64: "legacy-body",
      body_image_base64: "composed-body",
      face_image_base64: "face",
      image_kind: "body",
    });
  });

  it("ignores legacy side and confidence when classification is missing", () => {
    expect(
      normalizeDetectionPayload({
        id: 10,
        confidence: 0.99,
        side: "left",
      }),
    ).toMatchObject({
      id: 10,
      confidence: 0.99,
      classification: "unknown",
    });
  });

  it("normalizes detection arrays and drops invalid rows", () => {
    const result = normalizeDetectionPayloadList({
      detections: [
        { id: "8", person: "known", classification: "known" },
        { id: 0, person: "invalid" },
        { log_id: 9, person: "unknown", classification: "unknown" },
      ],
    });

    expect(result.map((item) => item.id)).toEqual([8, 9]);
  });
});
