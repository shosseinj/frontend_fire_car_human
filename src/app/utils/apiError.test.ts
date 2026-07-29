import { describe, expect, it } from "vitest";
import {
  collectApiValidationIssues,
  extractApiErrorMessage,
  readApiResponseError,
} from "./apiError";

describe("apiError", () => {
  it("extracts all Persian FastAPI validation messages", async () => {
    const response = new Response(
      JSON.stringify({
        detail: [
          { loc: ["body", "owner_phone"], msg: "شماره تلفن نامعتبر است", type: "value_error" },
          { loc: ["body", "owner_name"], message: "نام مالک الزامی است" },
        ],
      }),
      { status: 422, headers: { "Content-Type": "application/json" } },
    );

    const error = await readApiResponseError(response, "خطا در ثبت پلاک");
    expect(error.message).toContain("شماره تلفن نامعتبر است");
    expect(error.message).toContain("نام مالک الزامی است");
    expect(collectApiValidationIssues(error.payload)).toHaveLength(2);
  });

  it("supports project errors arrays", () => {
    expect(
      extractApiErrorMessage({
        errors: [{ field: "owner_phone", message: "شماره تماس صحیح نیست" }],
      }),
    ).toBe("شماره تماس صحیح نیست");
  });

  it("extracts Persian face-detection failures from personnel image results", async () => {
    const response = new Response(
      JSON.stringify({
        detail: {
          total_success: 0,
          total_failed: 2,
          results: [
            {
              success: false,
              failure_code: "no_face_detected",
              failure_message:
                "هیچ چهره‌ای در تصویر شناسایی نشد؛ تصویر واضح، با نور کافی و شامل یک چهره روبه‌دوربین ارسال کنید.",
            },
            {
              success: false,
              failure_code: "no_face_detected",
              failure_message:
                "هیچ چهره‌ای در تصویر شناسایی نشد؛ تصویر واضح، با نور کافی و شامل یک چهره روبه‌دوربین ارسال کنید.",
            },
          ],
        },
      }),
      { status: 422, headers: { "Content-Type": "application/json" } },
    );

    const error = await readApiResponseError(response, "خطا در ثبت تصاویر");
    expect(error.message).toBe(
      "هیچ چهره‌ای در تصویر شناسایی نشد؛ تصویر واضح، با نور کافی و شامل یک چهره روبه‌دوربین ارسال کنید.",
    );
  });

  it("uses a Persian status fallback when no body is available", async () => {
    const error = await readApiResponseError(new Response(null, { status: 409 }), "خطا");
    expect(error.message).toContain("تداخل");
  });
});
