import { describe, expect, it } from "vitest";
import { maskSensitiveValue, maskUrlCredentials } from "./sensitive";

describe("sensitive data masking", () => {
  it("masks nested secrets, tokens and personal identifiers", () => {
    expect(maskSensitiveValue({
      password: "secret",
      headers: { Authorization: "Bearer abc" },
      national_code: "0012345678",
      safe: "visible",
    })).toEqual({ password: "***", headers: { Authorization: "***" }, national_code: "***", safe: "visible" });
  });

  it("masks credentials embedded in RTSP and HTTP URLs", () => {
    expect(maskUrlCredentials("rtsp://admin:secret@192.168.1.2/stream")).toBe("rtsp://***:***@192.168.1.2/stream");
    expect(maskSensitiveValue("https://user:pass@example.com/path")).toBe("https://***:***@example.com/path");
  });
});
