import { describe, expect, it } from "vitest";
import {
  getImportProgressLabel,
  normalizeImportProgress,
} from "./importProgress";

describe("import progress normalization", () => {
  it("normalizes the current FastAPI import-progress contract", () => {
    const progress = normalizeImportProgress({
      id: 27,
      import_type: "personnel_zip",
      source_filename: "personnel.zip",
      total_rows: 10,
      imported_rows: 3,
      skipped_rows: 1,
      failed_rows: 1,
      processed_rows: 5,
      progress_percent: 50,
      status: "running",
      error_message: null,
      result: null,
    });

    expect(progress).toEqual({
      version: "2.0",
      progressId: "27",
      importType: "personnel_zip",
      sourceFilename: "personnel.zip",
      status: "running",
      phase: "processing_images",
      percent: 50,
      message: "",
      currentItem: null,
      processedItems: 5,
      totalItems: 10,
      successfulItems: 3,
      failedItems: 1,
      warningItems: 0,
      skippedItems: 1,
      isTerminal: false,
      error: null,
      result: null,
    });
    expect(getImportProgressLabel(progress)).toContain("۵ از ۱۰");
  });

  it("supports completed_with_errors and the backend result payload", () => {
    const progress = normalizeImportProgress({
      id: 28,
      import_type: "personnel_zip",
      total_rows: 4,
      imported_rows: 2,
      failed_rows: 2,
      skipped_rows: 0,
      status: "completed_with_errors",
      progress_percent: 100,
      result: { success: false, message: "دو تصویر ناموفق بود." },
    });

    expect(progress?.percent).toBe(100);
    expect(progress?.processedItems).toBe(4);
    expect(progress?.isTerminal).toBe(true);
    expect(progress?.result?.message).toBe("دو تصویر ناموفق بود.");
    expect(getImportProgressLabel(progress)).toContain("بعضی موارد");
  });

  it("keeps compatibility with the older frontend contract", () => {
    const progress = normalizeImportProgress({
      progress_id: "legacy-id",
      status: "completed",
      phase: "completed",
      percent: 140,
      processed_items: -3,
      total_items: "4",
    });

    expect(progress?.progressId).toBe("legacy-id");
    expect(progress?.percent).toBe(100);
    expect(progress?.processedItems).toBe(0);
    expect(progress?.totalItems).toBe(4);
    expect(progress?.isTerminal).toBe(true);
  });

  it("rejects responses without a progress id", () => {
    expect(normalizeImportProgress({ status: "running", percent: 30 })).toBeNull();
    expect(normalizeImportProgress(null)).toBeNull();
  });
});
