import { describe, expect, it } from "vitest";
import { extractApiErrorMessage } from "./apiError";

describe("upload progress error compatibility", () => {
  it("keeps Persian FastAPI validation messages", () => {
    expect(
      extractApiErrorMessage({
        detail: [{ loc: ["body", "file"], msg: "فایل انتخاب‌شده معتبر نیست" }],
      }),
    ).toBe("فایل انتخاب‌شده معتبر نیست");
  });
});
