"use client";

import { useEffect, useMemo, useState } from "react";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { alertSuccess, toastError } from "../../utils/alerts";

export type MiddleAttendanceRequestInterval = {
  rowNumber: number;
  startTime: string;
  endTime: string;
  isValid: boolean;
  statusDisplay: string;
};

type RequestType =
  | "earned_leave"
  | "sick_leave"
  | "unpaid_leave"
  | "mission"
  | "overtime";

type DraftInterval = MiddleAttendanceRequestInterval & {
  requestType: RequestType;
  description: string;
};

type Props = {
  isDark: boolean;
  nationalCode: string;
  dateJalali: string;
  selectedIntervals: MiddleAttendanceRequestInterval[];
  onCreated: (count: number) => void | Promise<void>;
};

const REQUEST_TYPES: Array<{ value: RequestType; label: string }> = [
  { value: "earned_leave", label: "مرخصی استحقاقی" },
  { value: "sick_leave", label: "مرخصی استعلاجی" },
  { value: "unpaid_leave", label: "مرخصی بدون حقوق" },
  { value: "mission", label: "ماموریت" },
  { value: "overtime", label: "اضافه‌کاری" },
];

const normalizeDate = (value: string) => value.trim().replace(/\//g, "-");
const isClockTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const toMinutes = (value: string) => {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
};

const readApiError = async (response: Response, fallback: string) => {
  const payload: unknown = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object") return fallback;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const message = (item as { msg?: unknown }).msg;
        return typeof message === "string" ? message : null;
      })
      .filter((item): item is string => Boolean(item));
    if (messages.length) return messages.join("، ");
  }
  return fallback;
};

export default function MiddleAttendanceRequestForm({
  isDark,
  nationalCode,
  dateJalali,
  selectedIntervals,
  onCreated,
}: Props) {
  const [generalRequestType, setGeneralRequestType] = useState<RequestType>("earned_leave");
  const [drafts, setDrafts] = useState<DraftInterval[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setDrafts((current) =>
      selectedIntervals.map((interval) => {
        const existing = current.find((item) => item.rowNumber === interval.rowNumber);
        return existing
          ? {
              ...interval,
              startTime: existing.startTime,
              endTime: existing.endTime,
              requestType: existing.requestType,
              description: existing.description,
            }
          : {
              ...interval,
              requestType: generalRequestType,
              description: "",
            };
      }),
    );
  }, [generalRequestType, selectedIntervals]);

  const validDraftCount = useMemo(
    () => drafts.filter((item) => item.isValid).length,
    [drafts],
  );

  const validationError = useMemo(() => {
    if (!drafts.length) return "حداقل یک بازه معتبر را از جدول انتخاب کنید.";
    if (drafts.length > 200) return "در هر درخواست حداکثر ۲۰۰ بازه قابل ثبت است.";
    if (drafts.some((item) => !item.isValid)) return "بازه‌های ناقص یا نامعتبر قابل ارسال نیستند.";
    for (const item of drafts) {
      if (!isClockTime(item.startTime) || !isClockTime(item.endTime)) {
        return `فرمت ساعت در ردیف ${item.rowNumber} باید HH:MM باشد.`;
      }
      if (toMinutes(item.endTime) <= toMinutes(item.startTime)) {
        return `ساعت پایان در ردیف ${item.rowNumber} باید بعد از ساعت شروع باشد.`;
      }
    }
    return "";
  }, [drafts]);

  const applyGeneralRequestType = (value: RequestType) => {
    setGeneralRequestType(value);
    setDrafts((current) => current.map((item) => ({ ...item, requestType: value })));
  };

  const updateTime = (
    rowNumber: number,
    field: "startTime" | "endTime",
    value: string,
  ) => {
    setDrafts((current) =>
      current.map((item) => (item.rowNumber === rowNumber ? { ...item, [field]: value } : item)),
    );
  };

  const updateRequestType = (rowNumber: number, value: RequestType) => {
    setDrafts((current) =>
      current.map((item) =>
        item.rowNumber === rowNumber ? { ...item, requestType: value } : item,
      ),
    );
  };

  const updateDescription = (rowNumber: number, value: string) => {
    setDrafts((current) =>
      current.map((item) =>
        item.rowNumber === rowNumber ? { ...item, description: value } : item,
      ),
    );
  };

  const submit = async () => {
    if (submitting) return;
    if (validationError) {
      toastError(validationError, "خطای اعتبارسنجی");
      return;
    }
    if (!nationalCode.trim()) {
      toastError("کد ملی پرسنل برای ثبت درخواست در دسترس نیست.", "خطا");
      return;
    }

    setSubmitting(true);
    try {
      const personnelResponse = await authFetch(
        URLs.fastapi.personnelSearchByNationalCode(nationalCode.trim()),
        { cache: "no-store" },
      );
      if (!personnelResponse.ok) {
        throw new Error(await readApiError(personnelResponse, "پرسنل موردنظر یافت نشد."));
      }
      const personnel = (await personnelResponse.json()) as { id?: unknown } | null;
      const personnelId = Number(personnel?.id);
      if (!Number.isInteger(personnelId) || personnelId <= 0) {
        throw new Error("شناسه معتبر پرسنل از سرور دریافت نشد.");
      }

      const date = normalizeDate(dateJalali);
      const payload = {
        personnel_id: personnelId,
        requests: drafts.map((item) => ({
          request_type: item.requestType,
          duration_type: "hourly" as const,
          start_date: date,
          end_date: date,
          start_time: item.startTime,
          end_time: item.endTime,
          description: item.description.trim() || null,
        })),
      };

      const response = await authFetch(URLs.fastapi.personnelRequestsBulk, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(await readApiError(response, "خطا در ثبت گروهی درخواست‌ها"));
      }

      const result = (await response.json()) as { count?: unknown };
      const count = Number(result.count ?? drafts.length);
      await alertSuccess(
        `${Number.isFinite(count) ? count : drafts.length} درخواست با موفقیت ثبت شد.`,
        "ثبت موفق",
      );
      setDrafts([]);
      await onCreated(Number.isFinite(count) ? count : drafts.length);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ثبت درخواست‌ها", "خطا");
    } finally {
      setSubmitting(false);
    }
  };

  const border = isDark ? "rgba(148, 163, 184, 0.18)" : "rgba(15, 23, 42, 0.1)";
  const surface = isDark ? "rgba(30, 41, 59, 0.72)" : "rgba(248, 250, 252, 0.96)";
  const inputSurface = isDark ? "#111827" : "#ffffff";
  const muted = isDark ? "#94a3b8" : "#64748b";

  const fieldLabelStyle = {
    fontSize: "var(--app-font-size-xs)",
    fontWeight: 800,
  } as const;

  const controlStyle = {
    width: "100%",
    minWidth: 0,
    height: 38,
    border: `1px solid ${border}`,
    borderRadius: 9,
    padding: "0 10px",
    background: inputSurface,
    color: "inherit",
    fontFamily: "inherit",
  } as const;

  return (
    <section
      style={{
        marginTop: 16,
        padding: 14,
        border: `1px solid ${border}`,
        borderRadius: 12,
        background: surface,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <strong style={{ display: "block", fontSize: "0.9rem" }}>ثبت درخواست برای بازه‌های انتخاب‌شده</strong>
          <span style={{ color: muted, fontSize: "var(--app-font-size-xs)" }}>
            {drafts.length} بازه انتخاب شده و {validDraftCount} بازه معتبر است. نوع درخواست، ساعت و توضیحات هر ردیف را می‌توانید جداگانه تغییر دهید.
          </span>
        </div>
        <label style={{ display: "grid", gap: 5, minWidth: 240 }}>
          <span style={fieldLabelStyle}>نوع درخواست عمومی (اعمال برای همه ردیف‌ها)</span>
          <select
            value={generalRequestType}
            onChange={(event) => applyGeneralRequestType(event.target.value as RequestType)}
            disabled={submitting}
            style={controlStyle}
          >
            {REQUEST_TYPES.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
          <small style={{ color: muted, lineHeight: 1.6 }}>
            با تغییر این گزینه، نوع درخواست همه ردیف‌ها یکسان می‌شود؛ سپس می‌توانید هر ردیف را جداگانه اصلاح کنید.
          </small>
        </label>
      </div>

      {drafts.length > 0 && (
        <div style={{ display: "grid", gap: 10, marginTop: 12, maxHeight: 380, overflowY: "auto", paddingInlineEnd: 2 }}>
          {drafts.map((item) => (
            <div
              key={item.rowNumber}
              style={{
                display: "grid",
                gap: 10,
                padding: 11,
                border: `1px solid ${border}`,
                borderRadius: 10,
                background: inputSurface,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <strong>ردیف {item.rowNumber}</strong>
                <span style={{ color: item.isValid ? (isDark ? "#86efac" : "#15803d") : (isDark ? "#fca5a5" : "#b91c1c"), fontSize: "var(--app-font-size-xs)", fontWeight: 800 }}>
                  {item.statusDisplay}
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 9, alignItems: "end" }}>
                <label style={{ display: "grid", gap: 5 }}>
                  <span style={fieldLabelStyle}>نوع درخواست این ردیف</span>
                  <select
                    value={item.requestType}
                    onChange={(event) => updateRequestType(item.rowNumber, event.target.value as RequestType)}
                    disabled={submitting}
                    style={controlStyle}
                    aria-label={`نوع درخواست ردیف ${item.rowNumber}`}
                  >
                    {REQUEST_TYPES.map((requestType) => (
                      <option key={requestType.value} value={requestType.value}>{requestType.label}</option>
                    ))}
                  </select>
                </label>

                <label style={{ display: "grid", gap: 5 }}>
                  <span style={fieldLabelStyle}>زمان شروع</span>
                  <input
                    type="time"
                    value={item.startTime}
                    onChange={(event) => updateTime(item.rowNumber, "startTime", event.target.value)}
                    disabled={submitting}
                    dir="ltr"
                    aria-label={`زمان شروع ردیف ${item.rowNumber}`}
                    style={controlStyle}
                  />
                </label>

                <label style={{ display: "grid", gap: 5 }}>
                  <span style={fieldLabelStyle}>زمان پایان</span>
                  <input
                    type="time"
                    value={item.endTime}
                    onChange={(event) => updateTime(item.rowNumber, "endTime", event.target.value)}
                    disabled={submitting}
                    dir="ltr"
                    aria-label={`زمان پایان ردیف ${item.rowNumber}`}
                    style={controlStyle}
                  />
                </label>

                <label style={{ display: "grid", gap: 5, gridColumn: "1 / -1" }}>
                  <span style={fieldLabelStyle}>توضیحات این ردیف (اختیاری)</span>
                  <textarea
                    value={item.description}
                    onChange={(event) => updateDescription(item.rowNumber, event.target.value)}
                    disabled={submitting}
                    rows={2}
                    placeholder={`توضیح درخواست ردیف ${item.rowNumber}`}
                    aria-label={`توضیحات ردیف ${item.rowNumber}`}
                    style={{
                      resize: "vertical",
                      minHeight: 58,
                      border: `1px solid ${border}`,
                      borderRadius: 9,
                      padding: 10,
                      background: inputSurface,
                      color: "inherit",
                      fontFamily: "inherit",
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {validationError && drafts.length > 0 && (
        <div role="alert" style={{ marginTop: 10, color: isDark ? "#fca5a5" : "#b91c1c", fontSize: "var(--app-font-size-xs)", fontWeight: 800 }}>
          {validationError}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={submitting || Boolean(validationError)}
          style={{
            minWidth: 220,
            height: 40,
            border: 0,
            borderRadius: 9,
            background: submitting || validationError ? "#94a3b8" : "var(--accent)",
            color: "#fff",
            cursor: submitting || validationError ? "not-allowed" : "pointer",
            fontFamily: "inherit",
            fontWeight: 900,
          }}
        >
          {submitting ? "در حال ثبت درخواست‌ها..." : "ثبت درخواست برای بازه‌های انتخاب‌شده"}
        </button>
      </div>
    </section>
  );
}
