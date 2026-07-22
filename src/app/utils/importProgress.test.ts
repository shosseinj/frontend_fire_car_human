import { describe, expect, it } from "vitest";
import {
  getImportProgressLabel,
  normalizeImportProgress,
} from "./importProgress";

describe("import progress normalization", () => {
  it("normalizes the backend progress contract", () => {
    const progress = normalizeImportProgress({
      version: "1.0",
      progress_id: "dd5af28b-c5c4-4793-b708-89998ff32125",
      import_type: "personnel_excel",
      source_filename: "personnel.xlsx",
      status: "running",
      phase: "processing_rows",
      percent: 53.5,
      message: "Processing personnel row 5 of 10",
      current_item: "row:6",
      processed_items: 5,
      total_items: 10,
      successful_items: 3,
      failed_items: 1,
      warning_items: 1,
      skipped_items: 1,
      is_terminal: false,
      error: null,
    });

    expect(progress).toEqual({
      version: "1.0",
      progressId: "dd5af28b-c5c4-4793-b708-89998ff32125",
      importType: "personnel_excel",
      sourceFilename: "personnel.xlsx",
      status: "running",
      phase: "processing_rows",
      percent: 53.5,
      message: "Processing personnel row 5 of 10",
      currentItem: "row:6",
      processedItems: 5,
      totalItems: 10,
      successfulItems: 3,
      failedItems: 1,
      warningItems: 1,
      skippedItems: 1,
      isTerminal: false,
      error: null,
    });
    expect(getImportProgressLabel(progress)).toContain("۵ از ۱۰");
  });

  it("clamps invalid numeric values and infers terminal state", () => {
    const progress = normalizeImportProgress({
      progress_id: "dd5af28b-c5c4-4793-b708-89998ff32125",
      status: "completed",
      phase: "completed",
      percent: 140,
      processed_items: -3,
      total_items: "4",
    });

    expect(progress?.percent).toBe(100);
    expect(progress?.processedItems).toBe(0);
    expect(progress?.totalItems).toBe(4);
    expect(progress?.isTerminal).toBe(true);
  });

  it("rejects responses without a progress id", () => {
    expect(
      normalizeImportProgress({ status: "running", percent: 30 }),
    ).toBeNull();
    expect(normalizeImportProgress(null)).toBeNull();
  });
});
