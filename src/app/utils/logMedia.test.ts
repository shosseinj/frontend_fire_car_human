import { describe, expect, it } from "vitest";
import { withMediaVersion } from "./logMedia";

describe("withMediaVersion", () => {
  it("adds a deterministic version to HTTP media URLs", () => {
    expect(withMediaVersion("https://example.test/image.jpg", "2026-07-14T10:00:00Z")).toBe(
      "https://example.test/image.jpg?v=2026-07-14T10%3A00%3A00Z",
    );
  });

  it("preserves existing query strings and ignores data URLs", () => {
    expect(withMediaVersion("/image.jpg?size=small", 42)).toBe("/image.jpg?size=small&v=42");
    expect(withMediaVersion("data:image/jpeg;base64,abc", 42)).toBe(
      "data:image/jpeg;base64,abc",
    );
  });
});
