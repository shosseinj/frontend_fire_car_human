import { describe, expect, it } from "vitest";
import {
  FIRE_HAZARD_LABELS,
  FIRE_SEVERITY_LABELS,
  jalaliLocalToTimezoneIso,
  normalizeFireLogMediaUrl,
  parseFireLogConfidence,
  toJalaliDateValue,
  toTehranTimeValue,
} from "./fireLogUtils";

describe("fire log utilities", () => {
  it("keeps backend enum values mapped to Persian labels", () => {
    expect(FIRE_HAZARD_LABELS.fire_and_smoke).toBe("حریق و دود");
    expect(FIRE_SEVERITY_LABELS.high).toBe("زیاد");
  });

  it("converts Jalali local Tehran time to a timezone-aware ISO instant", () => {
    expect(jalaliLocalToTimezoneIso("1403/01/01", "12:30")).toBe("2024-03-20T09:00:00.000Z");
  });

  it("rejects invalid local times", () => {
    expect(() => jalaliLocalToTimezoneIso("1403/01/01", "25:00")).toThrow("زمان واردشده معتبر نیست");
  });

  it("formats ISO values back to Tehran Jalali date and time controls", () => {
    const value = "2024-03-20T09:00:00.000Z";
    expect(toJalaliDateValue(value)).toBe("1403/01/01");
    expect(toTehranTimeValue(value)).toBe("12:30");
  });

  it("validates confidence without changing backend decimal semantics", () => {
    expect(parseFireLogConfidence("0.87")).toBe(0.87);
    expect(parseFireLogConfidence(0)).toBe(0);
    expect(parseFireLogConfidence("")).toBeNull();
    expect(() => parseFireLogConfidence("1.2")).toThrow("بین صفر و یک");
  });

  it("normalizes empty media fields to null", () => {
    expect(normalizeFireLogMediaUrl("  ")).toBeNull();
    expect(normalizeFireLogMediaUrl(" /media/fire.jpg ")).toBe("/media/fire.jpg");
  });
});
