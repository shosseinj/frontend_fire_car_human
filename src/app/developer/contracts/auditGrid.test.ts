import { describe, expect, it } from "vitest";
import { normalizeAuditRowsForGrid } from "./auditGrid";
import type { AuditIssue } from "./types";

const makeIssue = (overrides: Partial<AuditIssue> = {}): AuditIssue => ({
  id: "issue-1",
  severity: "warning",
  category: "table-coverage",
  moduleKey: "rooms",
  moduleTitle: "اتاق‌ها",
  frontendRoute: "/rooms",
  phase: "list-response",
  result: "failed",
  message: "فیلد در جدول نمایش داده نمی‌شود.",
  createdAt: "2026-07-12T00:00:00.000Z",
  ...overrides,
});

describe("normalizeAuditRowsForGrid", () => {
  it("preserves rows while making duplicate ids unique", () => {
    const rows = normalizeAuditRowsForGrid([
      makeIssue(),
      makeIssue({ message: "دومین نتیجه" }),
    ]);

    expect(rows).toHaveLength(2);
    expect(rows[0].id).toBe("issue-1");
    expect(rows[1].id).not.toBe("issue-1");
    expect(new Set(rows.map((row) => row.id)).size).toBe(2);
  });

  it("creates a deterministic fallback id and display-safe text", () => {
    const rows = normalizeAuditRowsForGrid([
      makeIssue({
        id: "",
        moduleTitle: "",
        frontendRoute: "",
        phase: "",
        message: "",
        field: "description",
      }),
    ]);

    expect(rows[0].id).toContain("rooms-table-coverage");
    expect(rows[0].moduleTitle).toBe("rooms");
    expect(rows[0].frontendRoute).toBe("—");
    expect(rows[0].phase).toBe("—");
    expect(rows[0].message).toContain("بدون پیام");
  });
});
