import { describe, expect, it } from "vitest";
import { normalizeTime24Value, sanitizeTime24Draft } from "./Time24Input";

describe("Time24Input value handling", () => {
  it("normalizes valid values without changing their meaning", () => {
    expect(normalizeTime24Value("0:00")).toBe("00:00");
    expect(normalizeTime24Value("9:05")).toBe("09:05");
    expect(normalizeTime24Value("13:45")).toBe("13:45");
    expect(normalizeTime24Value("23:59:00")).toBe("23:59");
  });

  it("rejects values outside the 24-hour clock", () => {
    expect(normalizeTime24Value("24:00")).toBeNull();
    expect(normalizeTime24Value("12:60")).toBeNull();
    expect(normalizeTime24Value("PM 1:30")).toBeNull();
  });

  it("accepts Persian and Arabic digits and keeps a HH:mm draft", () => {
    expect(sanitizeTime24Draft("۱۳۳۰")).toBe("13:30");
    expect(sanitizeTime24Draft("٩:٠٥")).toBe("9:05");
    expect(sanitizeTime24Draft("23:5912")).toBe("23:59");
  });
});
