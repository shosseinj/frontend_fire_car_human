import { describe, expect, it } from "vitest";
import { normalizeApiError } from "./alerts";

describe("normalizeApiError", () => {
  it("prioritizes errors[].message over generic detail", () => {
    const result = normalizeApiError({
      detail: "خطای اعتبارسنجی ورودی",
      errors: [
        {
          field: "new_password",
          message:
            "خطای اعتبار سنجی رمز عبور!: رمز عبور شامل الگوی ضعیف 'admin' است",
          type: "value_error",
        },
      ],
    });

    expect(result.message).toContain("الگوی ضعیف 'admin'");
    expect(result.details).toHaveLength(1);
    expect(result.details[0].fieldLabel).toBe("رمز عبور جدید");
  });

  it("supports a string detail", () => {
    expect(normalizeApiError({ detail: "درخواست نامعتبر است" }).message).toBe(
      "درخواست نامعتبر است",
    );
  });

  it("supports FastAPI detail arrays", () => {
    const result = normalizeApiError({
      detail: [
        { loc: ["body", "username"], msg: "نام کاربری الزامی است" },
        { loc: ["body", "email"], msg: "ایمیل معتبر نیست" },
      ],
    });

    expect(result.details).toHaveLength(2);
    expect(result.message).toContain("نام کاربری الزامی است");
    expect(result.message).toContain("ایمیل معتبر نیست");
  });

  it("returns a Persian message for network errors", () => {
    const result = normalizeApiError({
      code: "ERR_NETWORK",
      message: "Network Error",
    });
    expect(result.message).toContain("ارتباط با سرور برقرار نشد");
  });

  it("supports project errors arrays and Persian field labels", () => {
    const result = normalizeApiError({
      errors: [{ field: "owner_phone", message: "شماره تلفن نامعتبر است" }],
    });
    expect(result.details).toHaveLength(1);
    expect(result.details[0].fieldLabel).toBe("شماره تماس مالک");
    expect(result.message).toBe("شماره تلفن نامعتبر است");
  });

  it("returns a Persian timeout message", () => {
    const result = normalizeApiError({ code: "ECONNABORTED", message: "timeout" });
    expect(result.message).toContain("زمان پاسخ‌گویی سرور");
  });

  it("returns a clean fallback for unknown values", () => {
    expect(normalizeApiError(null).message).toBe(
      "خطایی رخ داد. لطفاً دوباره تلاش کنید.",
    );
  });
});
