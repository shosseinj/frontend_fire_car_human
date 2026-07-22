import { describe, expect, it } from "vitest";
import { toImportSummary } from "./importResults";

const file = {
  type: "zip" as const,
  fileName: "personnel.zip",
  fileSize: 1024,
};

describe("ZIP import result normalization", () => {
  it("does not classify successful ZIP detail rows as errors", () => {
    const result = toImportSummary({
      ...file,
      rawResult: {
        success: true,
        summary: {
          total_processed: 3,
          total_errors: 0,
          total_persons: 2,
          total_images_saved: 3,
          skipped_folders: 0,
        },
        details: [
          {
            national_code: "0012345678",
            status: "success",
            processed: 2,
            errors: 0,
            error_details: null,
          },
          {
            national_code: "0098765432",
            status: "success",
            processed: 1,
            errors: 0,
            error_details: [],
          },
        ],
        skipped_folders: null,
      },
    });

    expect(result.totalCount).toBe(2);
    expect(result.successCount).toBe(2);
    expect(result.warningCount).toBe(0);
    expect(result.failedCount).toBe(0);
    expect(result.items.map((item) => item.status)).toEqual([
      "success",
      "success",
    ]);
  });

  it("distinguishes success, warning, skipped, and error folders", () => {
    const result = toImportSummary({
      ...file,
      rawResult: {
        success: true,
        details: [
          {
            national_code: "0012345678",
            status: "success",
            processed: 2,
            errors: 0,
          },
          {
            national_code: "0098765432",
            status: "success",
            processed: 1,
            errors: 1,
            error_details: [
              { file: "bad.jpg", error: "هیچ چهره‌ای شناسایی نشد" },
            ],
          },
          {
            national_code: "0077777777",
            status: "warning",
            message: "هیچ تصویری در پوشه یافت نشد",
          },
          {
            national_code: "0066666666",
            status: "error",
            processed: 0,
            errors: 1,
            error_details: [{ file: "x.jpg", error: "خواندن تصویر ناموفق بود" }],
          },
        ],
        skipped_folders: [
          { folder: "invalid-folder", reason: "فرمت کد ملی نامعتبر است" },
        ],
      },
    });

    expect(result.totalCount).toBe(5);
    expect(result.successCount).toBe(1);
    expect(result.warningCount).toBe(2);
    expect(result.skippedCount).toBe(1);
    expect(result.failedCount).toBe(1);
    expect(result.items.map((item) => item.status)).toEqual([
      "success",
      "warning",
      "warning",
      "error",
      "skipped",
    ]);
  });

  it("does not treat empty error values as failures", () => {
    const result = toImportSummary({
      ...file,
      rawResult: {
        success: true,
        details: [
          {
            national_code: "0012345678",
            status: "successful",
            processed: 1,
            errors: 0,
            error: "",
            error_details: {},
            warning_details: [],
          },
        ],
      },
    });

    expect(result.successCount).toBe(1);
    expect(result.warningCount).toBe(0);
    expect(result.failedCount).toBe(0);
  });

  it("supports the normalized report response when legacy details are absent", () => {
    const result = toImportSummary({
      ...file,
      rawResult: {
        report: {
          status: "completed_with_warnings",
          summary: {
            total_items: 3,
            successful_items: 1,
            failed_items: 0,
            warning_items: 1,
            skipped_items: 1,
          },
          warnings: [{ message: "کیفیت تصویر پایین است" }],
          errors: [],
          skipped: [{ message: "پوشه تکراری بود" }],
        },
      },
    });

    expect(result.totalCount).toBe(3);
    expect(result.successCount).toBe(1);
    expect(result.warningCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(result.failedCount).toBe(0);
  });
});

describe("Excel import result normalization", () => {
  it("keeps successful, skipped, and failed Excel rows separate", () => {
    const result = toImportSummary({
      type: "excel",
      fileName: "personnel.xlsx",
      fileSize: 2048,
      rawResult: {
        success: true,
        summary: {
          total_rows: 3,
          successful: 1,
          failed: 1,
          skipped: 1,
          created: 1,
          updated: 0,
        },
        successful_rows: [
          { row: 2, action: "created", national_code: "0012345678" },
        ],
        failed_rows: [{ row: 3, error: "کد ملی نامعتبر است" }],
        skipped_rows: [
          { row: 4, reason: "کد ملی تکراری است", national_code: "0098765432" },
        ],
      },
    });

    expect(result.totalCount).toBe(3);
    expect(result.successCount).toBe(1);
    expect(result.warningCount).toBe(0);
    expect(result.skippedCount).toBe(1);
    expect(result.failedCount).toBe(1);
    expect(result.createdCount).toBe(1);
  });
});
