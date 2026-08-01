import { describe, expect, it } from "vitest";
import {
  hasPersonnelImageResult,
  normalizePersonnelImageResult,
} from "./personnelImageResults";

describe("normalizePersonnelImageResult", () => {
  it("normalizes partial upload responses", () => {
    const result = normalizePersonnelImageResult(
      {
        total_success: 1,
        total_failed: 1,
        results: [
          { success: true, image: { id: 1 } },
          {
            success: false,
            failure_code: "no_face_detected",
            failure_message: "چهره‌ای پیدا نشد",
          },
        ],
      },
      { expectedTotal: 2, fileNames: ["one.jpg", "two.jpg"] },
    );

    expect(result).toMatchObject({
      status: "partial",
      totalCount: 2,
      successCount: 1,
      failedCount: 1,
    });
    expect(result?.items[1]).toMatchObject({
      fileName: "two.jpg",
      success: false,
      failureCode: "no_face_detected",
    });
  });

  it("reads all-failed details from an API error payload", () => {
    const payload = {
      detail: {
        total_success: 0,
        total_failed: 2,
        results: [
          { success: false, failure_message: "تصویر تار است" },
          { success: false, failure_message: "چند چهره پیدا شد" },
        ],
      },
    };

    expect(hasPersonnelImageResult(payload)).toBe(true);
    expect(
      normalizePersonnelImageResult(payload, { expectedTotal: 2 })?.status,
    ).toBe("failed");
  });

  it("infers failures when create-with-images only returns successful images", () => {
    const result = normalizePersonnelImageResult(
      { images: [{ id: 1 }] },
      { expectedTotal: 3, fileNames: ["a.jpg", "b.jpg", "c.jpg"] },
    );

    expect(result).toMatchObject({
      status: "partial",
      totalCount: 3,
      successCount: 1,
      failedCount: 2,
    });
    expect(result?.items.filter((item) => !item.success)).toHaveLength(2);
  });
});
