import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const sourceFiles = [
  "src/app/components/modals/CameraModal.tsx",
  "src/app/components/modals/ShiftModal.tsx",
  "src/app/components/modals/RequestModal.tsx",
  "src/app/components/modals/LogModal.tsx",
  "src/app/fire-logs/page.tsx",
  "src/app/attendance-reports/components/MiddleAttendanceRequestForm.tsx",
  "src/app/plate-logs/page.tsx",
];

describe("24-hour time input coverage", () => {
  it("does not leave locale-dependent native time controls in product forms", () => {
    const source = sourceFiles
      .map((sourceFile) => readFileSync(resolve(sourceFile), "utf8"))
      .join("\n");

    expect(source).not.toMatch(/type=["']time["']/);
    expect(source).not.toMatch(/type=["']datetime-local["']/);
    expect(source.match(/<Time24Input\b/g)).toHaveLength(10);
    expect(source.match(/<DateTime24Input\b/g)).toHaveLength(1);
  });

  it("keeps the component value in HH:mm and the datetime payload in YYYY-MM-DDTHH:mm", () => {
    const timeInput = readFileSync(resolve("src/app/components/ui/Time24Input.tsx"), "utf8");
    const dateTimeInput = readFileSync(resolve("src/app/components/ui/DateTime24Input.tsx"), "utf8");

    expect(timeInput).toContain('type="text"');
    expect(timeInput).toContain('pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]"');
    expect(timeInput).toContain('placeholder = "HH:mm"');
    expect(timeInput).toContain('aria-label="باز کردن انتخاب‌گر ساعت ۲۴ ساعته"');
    expect(timeInput).toContain('const QUICK_MINUTES = ["00", "15", "30", "45"]');
    expect(timeInput).toContain('className="app-time-picker-24-stepper"');
    expect(timeInput).toContain('className="app-time-picker-24-confirm"');
    expect(timeInput).not.toContain("<select");
    expect(dateTimeInput).toContain('type="hidden"');
    expect(dateTimeInput).toContain('`${date}T${time}`');
  });

  it("does not introduce 12-hour formatting or AM/PM", () => {
    const source = sourceFiles
      .map((sourceFile) => readFileSync(resolve(sourceFile), "utf8"))
      .join("\n");

    expect(source).not.toMatch(/\b(?:AM|PM)\b/);
    expect(source).not.toMatch(/hour12\s*:\s*true/);
    expect(source).not.toMatch(/(?:hh|h):mm(?::ss)?\s*[Aa]/);
  });
});
