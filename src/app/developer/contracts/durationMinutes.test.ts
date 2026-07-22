import { describe, expect, it } from "vitest";
import {
  formatMinuteDuration,
  normalizeMinuteDuration,
} from "../../attendance-reports/utils/durationMinutes";

describe("attendance minute duration formatting", () => {
  it("formats backend minute values as HH:MM", () => {
    expect(formatMinuteDuration(30)).toBe("00:30");
    expect(formatMinuteDuration(495)).toBe("08:15");
  });

  it("accepts an already formatted backend duration", () => {
    expect(normalizeMinuteDuration("08:15")).toBe(495);
    expect(formatMinuteDuration("08:15:30")).toBe("08:16");
  });

  it("uses 00:00 for null, missing, invalid, or negative values", () => {
    expect(formatMinuteDuration(null)).toBe("00:00");
    expect(formatMinuteDuration(undefined)).toBe("00:00");
    expect(formatMinuteDuration("invalid")).toBe("00:00");
    expect(formatMinuteDuration(-10)).toBe("00:00");
  });

  it("normalizes Persian digits", () => {
    expect(formatMinuteDuration("۴۹۵")).toBe("08:15");
  });
});
