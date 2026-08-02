import { URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";

export type OriginalShiftAssignment = {
  assignmentId: number;
  shiftId: number;
  startDate: string;
  endDate: string;
};

type SyncShiftAssignmentInput = {
  personnelId: number;
  shiftId: number | null;
  startDate: string;
  endDate: string;
  originalAssignment: OriginalShiftAssignment | null;
};

const normalizeJalaliDate = (value: string): string =>
  value.trim().replace(/\//g, "-");

const parsePositiveInteger = (value: FormDataEntryValue | null): number | null => {
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const readApiError = async (response: Response, fallback: string): Promise<string> => {
  const payload: unknown = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object") return fallback;

  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string" && detail.trim()) return detail.trim();
  if (Array.isArray(detail)) {
    const messages = detail.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const message = (item as { msg?: unknown }).msg;
      return typeof message === "string" && message.trim() ? [message.trim()] : [];
    });
    if (messages.length) return messages.join("، ");
  }

  return fallback;
};

export const readOriginalShiftAssignment = (
  formData: FormData,
): OriginalShiftAssignment | null => {
  const assignmentId = parsePositiveInteger(
    formData.get("_original_shift_assignment_id"),
  );
  const shiftId = parsePositiveInteger(formData.get("_original_shift_id"));
  const startDate = normalizeJalaliDate(
    String(formData.get("_original_shift_start_date") ?? ""),
  );
  const endDate = normalizeJalaliDate(
    String(formData.get("_original_shift_end_date") ?? ""),
  );

  if (assignmentId === null || shiftId === null || !startDate || !endDate) {
    return null;
  }

  return { assignmentId, shiftId, startDate, endDate };
};

export const syncPersonnelShiftAssignment = async ({
  personnelId,
  shiftId,
  startDate,
  endDate,
  originalAssignment,
}: SyncShiftAssignmentInput): Promise<boolean> => {
  const normalizedStartDate = normalizeJalaliDate(startDate);
  const normalizedEndDate = normalizeJalaliDate(endDate);
  if (shiftId !== null && (!normalizedStartDate || !normalizedEndDate)) {
    throw new Error("تاریخ شروع و پایان تخصیص شیفت الزامی است");
  }
  if (
    shiftId !== null &&
    normalizedEndDate.localeCompare(normalizedStartDate) < 0
  ) {
    throw new Error("تاریخ پایان شیفت نمی‌تواند قبل از تاریخ شروع باشد");
  }

  const changed = originalAssignment
    ? shiftId !== originalAssignment.shiftId ||
      normalizedStartDate !== originalAssignment.startDate ||
      normalizedEndDate !== originalAssignment.endDate
    : shiftId !== null;

  if (!changed) return false;

  let originalDeleted = false;
  try {
    if (originalAssignment) {
      const deleteResponse = await authFetch(
        `${URLs.fastapi.shifts}/${originalAssignment.shiftId}/assignments/${originalAssignment.assignmentId}`,
        { method: "DELETE" },
      );
      if (!deleteResponse.ok) {
        throw new Error(
          await readApiError(deleteResponse, "خطا در حذف تخصیص قبلی شیفت"),
        );
      }
      originalDeleted = true;
    }

    if (shiftId !== null) {
      const assignResponse = await authFetch(
        `${URLs.fastapi.shifts}/${shiftId}/assign/${personnelId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            start_date: normalizedStartDate,
            end_date: normalizedEndDate,
          }),
        },
      );
      if (!assignResponse.ok) {
        throw new Error(
          await readApiError(assignResponse, "خطا در ثبت تخصیص جدید شیفت"),
        );
      }
    }

    return true;
  } catch (error) {
    if (originalDeleted && originalAssignment) {
      const rollbackResponse = await authFetch(
        `${URLs.fastapi.shifts}/${originalAssignment.shiftId}/assign/${personnelId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            start_date: originalAssignment.startDate,
            end_date: originalAssignment.endDate,
          }),
        },
      ).catch(() => null);

      if (!rollbackResponse?.ok) {
        const originalMessage =
          error instanceof Error ? error.message : "خطا در تغییر تخصیص شیفت";
        throw new Error(
          `${originalMessage}؛ بازگردانی تخصیص قبلی نیز ناموفق بود. اطلاعات شیفت را دوباره بررسی کنید.`,
        );
      }
    }
    throw error;
  }
};
