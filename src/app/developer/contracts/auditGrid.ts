import type { AuditIssue } from "./types";

/**
 * Prepares audit findings for AG Grid.
 *
 * AG Grid relies on stable, unique row ids. Older local-history entries and
 * concurrent CRUD callbacks may contain empty or duplicated ids. Normalising
 * only at the presentation boundary prevents AG Grid from replacing rows with
 * the same id while leaving the stored audit report unchanged.
 */
export const normalizeAuditRowsForGrid = (rows: AuditIssue[]): AuditIssue[] => {
  const occurrences = new Map<string, number>();

  return rows.map((row, index) => {
    const sourceId = String(
      row.id ||
        `${row.moduleKey}-${row.category}-${row.phase}-${row.field ?? "general"}`,
    );
    const occurrence = occurrences.get(sourceId) ?? 0;
    occurrences.set(sourceId, occurrence + 1);

    return {
      ...row,
      id:
        occurrence === 0
          ? sourceId
          : `${sourceId}--${occurrence}-${index}`,
      moduleTitle: row.moduleTitle || row.moduleKey || "—",
      frontendRoute: row.frontendRoute || "—",
      phase: row.phase || "—",
      message: row.message || "نتیجه‌ای بدون پیام ثبت شده است.",
    };
  });
};
