import { describe, expect, it } from "vitest";
import {
  EMPTY_CELL,
  GLOBAL_SETTING_LABEL,
  formatEffectiveSettings,
  formatInheritedBoolean,
  formatLocalDateTime,
  formatNullableText,
  formatScore,
  maskCameraUrl,
} from "./locationGrid";

describe("location grid formatters", () => {
  it("masks camera credentials without changing the remaining URL", () => {
    expect(
      maskCameraUrl("rtsp://admin:secret@192.168.1.20:554/Streaming/Channels/101"),
    ).toBe("rtsp://***:***@192.168.1.20:554/Streaming/Channels/101");
  });

  it("renders null inherited settings clearly", () => {
    expect(formatInheritedBoolean(null)).toBe(GLOBAL_SETTING_LABEL);
    expect(formatScore(undefined)).toBe(GLOBAL_SETTING_LABEL);
  });

  it("formats valid scores and empty text consistently", () => {
    expect(formatScore(0.4)).toBe("0.40");
    expect(formatNullableText(null)).toBe(EMPTY_CELL);
  });

  it("formats effective settings without exposing an object value", () => {
    const result = formatEffectiveSettings({
      enable_processing: true,
      process_fire: false,
      process_plate: true,
      margin_level: 2,
      draw_box: true,
      draw_face: true,
      draw_skeleton: false,
      draw_zones: true,
      face_rec_score: 0.4,
      face_det_score: 0.5,
      human_det_score: 0.6,
      confirmation_threshold: 0.7,
    });
    expect(result).toContain("پردازش: فعال");
    expect(result).toContain("تشخیص انسان: 0.60");
    expect(result).toContain("آستانه تأیید نهایی: 0.70");
    expect(result).not.toContain("[object Object]");
  });

  it("formats dates and rejects invalid values", () => {
    expect(formatLocalDateTime("not-a-date")).toBe(EMPTY_CELL);
    expect(formatLocalDateTime("2026-07-12T09:42:30.001722+03:30")).not.toBe(
      EMPTY_CELL,
    );
  });
});
