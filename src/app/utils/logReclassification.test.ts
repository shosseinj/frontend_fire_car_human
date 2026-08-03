import { describe, expect, it } from "vitest";
import type { Detection } from "../components/hooks/detectionStore";
import {
  buildDetectionPatchFromLogResponse,
  buildLogCategoryUpdatePayload,
  buildOptimisticDetectionPatch,
} from "./logReclassification";

const fallback: Detection = {
  id: 9,
  person: "001",
  full_name: "Old Person",
  area: "Old Room",
  confidence: 0.5,
  detection_time: "old-time",
  face_image_base64: "current-composed-image",
  classification: "unsure",
};

describe("buildDetectionPatchFromLogResponse", () => {
  it("maps the authoritative response without clearing the current WebSocket image", () => {
    const patch = buildDetectionPatchFromLogResponse(
      {
        id: 9,
        person: "002",
        personnel_id: 2,
        full_name: "New Person",
        confidence: 1,
        ref_img_id: "42",
        face_image_url: "/api/v1/logs/9/face",
        face_thumbnail: "data:image/jpeg;base64,new-thumbnail",
        room_name: "New Room",
        updated_at: "2026-07-29T10:00:00Z",
      },
      {
        fallback,
        personnelId: 99,
      },
    );

    expect(patch).toMatchObject({
      person: "002",
      full_name: "New Person",
      personnel_id: 2,
      confidence: 1,
      ref_img_id: "42",
      area: "New Room",
      face_image_url: "/api/v1/logs/9/face",
      updated_at: "2026-07-29T10:00:00Z",
    });
    expect(patch).not.toHaveProperty("face_image_base64");
  });

  it("clears the old full name when the backend reclassifies a log as unknown", () => {
    const patch = buildDetectionPatchFromLogResponse(
      {
        person: "Unknown",
        full_name: null,
        personnel_id: null,
        confidence: 0,
      },
      {
        fallback,
        personnelId: null,
      },
    );

    expect(Object.prototype.hasOwnProperty.call(patch, "full_name")).toBe(true);
    expect(patch.full_name).toBeUndefined();
    expect(patch.personnel_id).toBeNull();
  });
});

describe("buildOptimisticDetectionPatch", () => {
  it("moves an existing card to unknown without dropping its media", () => {
    const patch = buildOptimisticDetectionPatch({
      fallback,
      classification: "unknown",
    });

    expect(patch).toEqual({
      person: "unknown",
      full_name: undefined,
      personnel_id: null,
      access_granted: false,
    });
    expect(patch).not.toHaveProperty("face_image_base64");
    expect(patch).not.toHaveProperty("confidence");
    expect(patch).not.toHaveProperty("classification");
  });

  it("uses selected personnel values for an immediate known-card move", () => {
    const patch = buildOptimisticDetectionPatch({
      fallback,
      classification: "known",
      nationalCode: " 002 ",
      personnelId: 2,
      fullName: " Person Two ",
    });

    expect(patch).toMatchObject({
      person: "002",
      full_name: "Person Two",
      personnel_id: 2,
    });
    expect(patch).not.toHaveProperty("confidence");
    expect(patch).not.toHaveProperty("classification");
  });
});

describe("buildLogCategoryUpdatePayload", () => {
  it("sends only the selected national code for a known-person move", () => {
    expect(buildLogCategoryUpdatePayload("known", " 0012345678 ")).toEqual({
      person: "0012345678",
    });
  });

  it("sends the exact unknown marker for an unknown-person move", () => {
    expect(buildLogCategoryUpdatePayload("unknown")).toEqual({
      person: "unknown",
    });
  });

  it("rejects manual moves to the unsure section", () => {
    expect(() => buildLogCategoryUpdatePayload("unsure")).toThrow(
      "بخش نامطمئن فقط به‌صورت خودکار تعیین می‌شود.",
    );
  });

  it("requires a national code for known-person moves", () => {
    expect(() => buildLogCategoryUpdatePayload("known", "  ")).toThrow(
      "برای انتقال به بخش شناخته‌شده انتخاب پرسنل الزامی است.",
    );
  });
});
