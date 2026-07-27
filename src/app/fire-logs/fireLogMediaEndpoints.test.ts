import { describe, expect, it } from "vitest";
import { URLs } from "../config/urls";

describe("fire log media endpoints", () => {
  it("builds the authenticated snapshot endpoint from the log id", () => {
    expect(URLs.fastapi.fireLogSnapshot(1)).toMatch(/\/api\/v1\/fire-logs\/1\/snapshot$/);
  });

  it("builds the authenticated video endpoint from the log id", () => {
    expect(URLs.fastapi.fireLogVideo(1)).toMatch(/\/api\/v1\/fire-logs\/1\/video$/);
  });

  it("encodes unsafe log identifiers", () => {
    expect(URLs.fastapi.fireLogSnapshot("1/2")).toMatch(/\/fire-logs\/1%2F2\/snapshot$/);
    expect(URLs.fastapi.fireLogVideo("1/2")).toMatch(/\/fire-logs\/1%2F2\/video$/);
  });
});
