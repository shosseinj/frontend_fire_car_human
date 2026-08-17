"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { GridReadyEvent, ICellRendererParams, ValueFormatterParams, ValueGetterParams } from "ag-grid-community";
import AGGridTable from "../ui/ag-grid-table";
import type { AGGridColumn } from "../ui/ag-grid-table/types";
import ComboBox from "../ui/ComboBox";
import PersianDatePicker from "../ui/PersianDatePicker";
import styles from "./AppModal.module.css";
import { authFetch } from "@/app/providers/AuthProvider";
import { useTheme } from "@/app/providers/ThemeProvider";
import { URLs } from "@/app/config/urls";
import { showAppAlert, toastError, toastSuccess } from "@/app/utils/alerts";
import { formatBrowserLocalDateTime } from "@/app/utils/dateUtils";

type PersonnelShiftAssignmentsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  personnel: {
    id: number;
    fname: string;
    lname: string;
    national_code: string;
  };
};

type ShiftInfo = {
  id: number;
  shift_name: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  timezone_name?: string;
  monday?: boolean;
  tuesday?: boolean;
  wednesday?: boolean;
  thursday?: boolean;
  friday?: boolean;
  saturday?: boolean;
  sunday?: boolean;
};

type PersonnelShiftAssignment = {
  id: number;
  personnel_id: number;
  shift_id: number;
  start_date: string;
  end_date: string;
  start_date_gregorian?: string;
  end_date_gregorian?: string;
  created_at_jalali?: string;
  updated_at_jalali?: string;
  shift: ShiftInfo | null;
};

type ShiftOption = ShiftInfo;

const SHIFT_TYPE_LABELS: Record<string, string> = {
  morning: "صبح",
  evening: "عصر",
  night: "شب",
  remote: "دورکاری",
  flexible: "شناور",
  rotating: "چرخشی",
};

const WEEKDAYS: Array<{ key: keyof ShiftInfo; label: string }> = [
  { key: "saturday", label: "ش" },
  { key: "sunday", label: "ی" },
  { key: "monday", label: "د" },
  { key: "tuesday", label: "س" },
  { key: "wednesday", label: "چ" },
  { key: "thursday", label: "پ" },
  { key: "friday", label: "ج" },
];

const normalizeJalaliDate = (value: string): string => value.trim().replace(/\//g, "-");

const formatClock = (value: string | null | undefined): string => {
  if (!value) return "—";
  return value.slice(0, 5);
};

const formatShiftDays = (shift: ShiftInfo | null): string => {
  if (!shift) return "—";
  const selectedDays = WEEKDAYS.filter(({ key }) => Boolean(shift[key])).map(({ label }) => label);
  return selectedDays.length > 0 ? selectedDays.join("، ") : "—";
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
    if (messages.length > 0) return messages.join("، ");
  }

  return fallback;
};

export default function PersonnelShiftAssignmentsModal({ isOpen, onClose, personnel }: PersonnelShiftAssignmentsModalProps) {
  const { theme } = useTheme();
  const [assignments, setAssignments] = useState<PersonnelShiftAssignment[]>([]);
  const [availableShifts, setAvailableShifts] = useState<ShiftOption[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [loadingShifts, setLoadingShifts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingAssignmentId, setDeletingAssignmentId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [shiftId, setShiftId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fullName = `${personnel.fname || ""} ${personnel.lname || ""}`.trim();
  const isBusy = submitting || deletingAssignmentId !== null;

  const resetCreateForm = useCallback(() => {
    setShiftId(null);
    setStartDate("");
    setEndDate("");
    setError("");
  }, []);

  const fetchAssignments = useCallback(async () => {
    setLoadingAssignments(true);
    setError("");

    try {
      const response = await authFetch(URLs.fastapi.personnelShiftAssignments(personnel.id), {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(await readApiError(response, "خطا در دریافت جزئیات شیفت‌های پرسنل"));
      }

      const payload: unknown = await response.json();
      const normalized = Array.isArray(payload)
        ? payload.filter((item): item is PersonnelShiftAssignment =>
            Boolean(
              item &&
              typeof item === "object" &&
              typeof (item as PersonnelShiftAssignment).id === "number" &&
              typeof (item as PersonnelShiftAssignment).shift_id === "number" &&
              typeof (item as PersonnelShiftAssignment).start_date === "string" &&
              typeof (item as PersonnelShiftAssignment).end_date === "string",
            ),
          )
        : [];

      setAssignments([...normalized].sort((first, second) => second.start_date.localeCompare(first.start_date)));
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "خطا در دریافت جزئیات شیفت‌های پرسنل";
      setAssignments([]);
      setError(message);
    } finally {
      setLoadingAssignments(false);
    }
  }, [personnel.id]);

  const fetchAvailableShifts = useCallback(async () => {
    setLoadingShifts(true);

    try {
      const response = await authFetch(`${URLs.fastapi.shifts}/`, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(await readApiError(response, "خطا در دریافت فهرست شیفت‌ها"));
      }

      const payload: unknown = await response.json();
      setAvailableShifts(Array.isArray(payload) ? payload.filter((item): item is ShiftOption => Boolean(item && typeof item === "object" && typeof (item as ShiftOption).id === "number" && typeof (item as ShiftOption).shift_name === "string")) : []);
    } catch (requestError) {
      setAvailableShifts([]);
      toastError(requestError instanceof Error ? requestError.message : "خطا در دریافت فهرست شیفت‌ها", "خطا");
    } finally {
      setLoadingShifts(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    resetCreateForm();
    setShowCreateForm(false);
    void Promise.all([fetchAssignments(), fetchAvailableShifts()]);
  }, [fetchAssignments, fetchAvailableShifts, isOpen, resetCreateForm]);

  const shiftOptions = useMemo(
    () =>
      availableShifts.map((shift) => ({
        value: shift.id,
        label: `${shift.shift_name} (${formatClock(shift.start_time)} تا ${formatClock(shift.end_time)})`,
      })),
    [availableShifts],
  );

  const handleDeleteAssignment = useCallback(
    async (assignment: PersonnelShiftAssignment) => {
      if (submitting || deletingAssignmentId !== null) return;

      const shiftName = assignment.shift?.shift_name || `شیفت ${assignment.shift_id}`;
      const confirmed = await showAppAlert({
        type: "warning",
        title: "حذف تخصیص شیفت",
        message: `آیا از حذف تخصیص «${shiftName}» برای ${fullName || "این پرسنل"} از ${assignment.start_date} تا ${assignment.end_date} مطمئن هستید؟`,
        confirmText: "حذف تخصیص",
        cancelText: "انصراف",
        showCancel: true,
      });
      if (!confirmed) return;

      setDeletingAssignmentId(assignment.id);
      setError("");

      try {
        const response = await authFetch(URLs.fastapi.deletePersonnelShiftAssignment(assignment.shift_id, assignment.id), { method: "DELETE" });
        if (!response.ok) {
          throw new Error(await readApiError(response, "خطا در حذف تخصیص شیفت"));
        }

        setAssignments((current) => current.filter((item) => item.id !== assignment.id));
        toastSuccess("تخصیص شیفت با موفقیت حذف شد");
        await fetchAssignments();
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : "خطا در حذف تخصیص شیفت";
        setError(message);
        toastError(message, "خطا");
      } finally {
        setDeletingAssignmentId(null);
      }
    },
    [deletingAssignmentId, fetchAssignments, fullName, submitting],
  );

  const columns = useMemo<AGGridColumn<PersonnelShiftAssignment>[]>(
    () => [
      {
        field: "shift_name",
        headerName: "نام شیفت",
        minWidth: 190,
        flex: 1,
        filter: true,
        sortable: true,
        valueGetter: (params: ValueGetterParams<PersonnelShiftAssignment>) => params.data?.shift?.shift_name || `شیفت ${params.data?.shift_id ?? ""}`,
      },
      {
        field: "shift_type",
        headerName: "نوع شیفت",
        width: 125,
        filter: true,
        sortable: true,
        valueGetter: (params: ValueGetterParams<PersonnelShiftAssignment>) => {
          const type = params.data?.shift?.shift_type || "";
          return SHIFT_TYPE_LABELS[type] || type || "—";
        },
      },
      {
        field: "shift_hours",
        headerName: "ساعت کاری",
        width: 145,
        filter: false,
        sortable: false,
        valueGetter: (params: ValueGetterParams<PersonnelShiftAssignment>) => {
          const shift = params.data?.shift;
          return shift ? `${formatClock(shift.start_time)} تا ${formatClock(shift.end_time)}` : "—";
        },
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "shift_days",
        headerName: "روزهای کاری",
        width: 145,
        filter: false,
        sortable: false,
        valueGetter: (params: ValueGetterParams<PersonnelShiftAssignment>) => formatShiftDays(params.data?.shift ?? null),
      },
      {
        field: "start_date",
        headerName: "شروع تخصیص",
        width: 135,
        filter: true,
        sortable: true,
        // fieldType: "jalaliDate",
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "end_date",
        headerName: "پایان تخصیص",
        width: 135,
        filter: true,
        sortable: true,
        // fieldType: "jalaliDate",
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "created_at_jalali",
        headerName: "زمان ثبت",
        width: 165,
        filter: true,
        sortable: true,
        fieldType: "date",
        valueFormatter: (params: ValueFormatterParams<PersonnelShiftAssignment, string>) => formatBrowserLocalDateTime(params.value, { placeholder: "—" }),
      },
      {
        field: "actions",
        headerName: "عملیات",
        width: 125,
        minWidth: 125,
        maxWidth: 125,
        pinned: "left",
        filter: false,
        sortable: false,
        suppressHeaderMenuButton: true,
        cellRenderer: (params: ICellRendererParams<PersonnelShiftAssignment>) => {
          const assignment = params.data;
          if (!assignment) return null;
          const isDeleting = deletingAssignmentId === assignment.id;

          return (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  void handleDeleteAssignment(assignment);
                }}
                disabled={isBusy}
                aria-label={`حذف تخصیص شیفت ${assignment.shift?.shift_name || assignment.shift_id}`}
                style={{
                  minWidth: 92,
                  minHeight: 32,
                  border: "1px solid rgba(239, 68, 68, 0.34)",
                  borderRadius: 8,
                  padding: "5px 9px",
                  background: isDeleting ? "rgba(148, 163, 184, 0.22)" : "rgba(239, 68, 68, 0.12)",
                  color: isDeleting ? "var(--text-secondary)" : "#ef4444",
                  cursor: isBusy ? "not-allowed" : "pointer",
                  fontFamily: "inherit",
                  fontSize: "var(--app-font-size-xs)",
                  fontWeight: 900,
                  whiteSpace: "nowrap",
                  opacity: isBusy && !isDeleting ? 0.62 : 1,
                }}
              >
                {isDeleting ? "در حال حذف..." : "🗑 حذف"}
              </button>
            </div>
          );
        },
      },
    ],
    [deletingAssignmentId, handleDeleteAssignment, isBusy],
  );

  const handleGridReady = useCallback((event: GridReadyEvent<PersonnelShiftAssignment>) => {
    window.setTimeout(() => event.api.sizeColumnsToFit(), 100);
  }, []);

  const handleAssignShift = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    const normalizedStartDate = normalizeJalaliDate(startDate);
    const normalizedEndDate = normalizeJalaliDate(endDate);

    if (shiftId === null) {
      setError("لطفاً شیفت موردنظر را انتخاب کنید");
      return;
    }
    if (!normalizedStartDate || !normalizedEndDate) {
      setError("تاریخ شروع و پایان تخصیص شیفت الزامی است");
      return;
    }
    if (normalizedEndDate.localeCompare(normalizedStartDate) < 0) {
      setError("تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await authFetch(URLs.fastapi.assignPersonnelShift(shiftId, personnel.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          start_date: normalizedStartDate,
          end_date: normalizedEndDate,
        }),
      });
      if (!response.ok) {
        throw new Error(await readApiError(response, "خطا در تخصیص شیفت به پرسنل"));
      }

      toastSuccess(`شیفت جدید برای ${fullName || "پرسنل"} ثبت شد`);
      resetCreateForm();
      setShowCreateForm(false);
      await fetchAssignments();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "خطا در تخصیص شیفت به پرسنل";
      setError(message);
      toastError(message, "خطا");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className={styles.overlay}
      role="presentation"
      onMouseDown={() => {
        if (!isBusy) onClose();
      }}
      style={{ padding: "clamp(8px, 1.4vw, 20px)" }}
    >
      <section
        className={`${styles.modalCard} ${styles.modalExtraLarge} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="personnel-shift-assignments-title"
        onMouseDown={(event) => event.stopPropagation()}
        style={{
          width: "min(98vw, 1450px)",
          maxWidth: "98vw",
          height: "min(96dvh, 1040px)",
          maxHeight: "96dvh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <header className={styles.header} style={{ flex: "0 0 auto" }}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت شیفت‌های پرسنل</span>
            <h2 id="personnel-shift-assignments-title" className={styles.title}>
              {fullName || `پرسنل شماره ${personnel.id}`}
            </h2>
            <p className={styles.description}>کد ملی: {personnel.national_code || "—"} — همه تخصیص‌های زمانی شیفت این پرسنل در جدول زیر نمایش داده می‌شود.</p>
          </div>

          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن" disabled={isBusy}>
            ×
          </button>
        </header>

        <div
          className={styles.body}
          style={{
            flex: "1 1 auto",
            minHeight: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            padding: "clamp(14px, 1.7vw, 24px)",
          }}
        >
          <div
            style={{
              flex: "0 0 auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ color: "var(--text-secondary)", fontWeight: 800 }}>تعداد تخصیص‌ها: {assignments.length}</div>
            <button
              type="button"
              className={showCreateForm ? styles.secondaryAction : styles.primaryAction}
              onClick={() => {
                setShowCreateForm((current) => !current);
                resetCreateForm();
              }}
              disabled={loadingShifts || isBusy}
            >
              {showCreateForm ? "بستن فرم افزودن" : "＋ افزودن شیفت جدید"}
            </button>
          </div>

          {showCreateForm && (
            <form
              onSubmit={handleAssignShift}
              style={{
                flex: "0 0 auto",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "14px",
                alignItems: "end",
                padding: "clamp(14px, 1.8vw, 22px)",
                border: "1px solid var(--modal-border)",
                borderRadius: "18px",
                background: "var(--modal-panel)",
              }}
            >
              <div className={styles.fieldGroup}>
                <ComboBox<number>
                  options={shiftOptions}
                  value={shiftId}
                  onChange={setShiftId}
                  label="شیفت کاری"
                  placeholder={loadingShifts ? "در حال بارگذاری..." : "انتخاب شیفت"}
                  loading={loadingShifts}
                  disabled={loadingShifts || isBusy}
                  required
                  emptyMessage="هیچ شیفتی ثبت نشده است"
                />
              </div>

              <div className={styles.fieldGroup}>
                <PersianDatePicker value={startDate} onChange={setStartDate} label="تاریخ شروع تخصیص" placeholder="انتخاب تاریخ شروع" disabled={isBusy} />
              </div>

              <div className={styles.fieldGroup}>
                <PersianDatePicker value={endDate} onChange={setEndDate} label="تاریخ پایان تخصیص" placeholder="انتخاب تاریخ پایان" disabled={isBusy} />
              </div>

              <button type="submit" className={styles.primaryAction} disabled={isBusy || loadingShifts || availableShifts.length === 0} style={{ minHeight: "50px" }}>
                {submitting ? "در حال ثبت..." : "ثبت تخصیص شیفت"}
              </button>
            </form>
          )}

          {error && (
            <div className={styles.errorState} role="alert" style={{ flex: "0 0 auto", padding: "14px 18px" }}>
              {error}
            </div>
          )}

          <div
            style={{
              flex: "1 1 auto",
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <AGGridTable<PersonnelShiftAssignment>
              data={assignments}
              columns={columns}
              title=""
              loading={loadingAssignments}
              lang="fa"
              withPagination
              pageSize={20}
              pageSizeOptions={[10, 20, 50, 100]}
              withSearch
              withExcelExport={false}
              withCsvExport={false}
              withRefresh
              withColumnFit={false}
              withSidebar={false}
              withGrouping={false}
              withPivot={false}
              withSavedViews={false}
              withSelection={false}
              withStats={false}
              rowHeight={48}
              headerHeight={42}
              minGridHeight={360}
              className="h-full min-h-0"
              onGridReady={handleGridReady}
              onRefresh={fetchAssignments}
              storageKey={`personnel-${personnel.id}-shift-assignments`}
              autoPersistColumnState={false}
              autoRestoreColumnState={false}
              persistQuickFilter={false}
              themeMode={theme === "dark" ? "dark" : "light"}
              visualDensity="compact"
              designVariant="minimal"
              getRowId={(row) => row.id}
              showGridWhenEmpty
              emptyState={<div style={{ padding: "28px", textAlign: "center", color: "var(--text-secondary)" }}>هنوز هیچ شیفتی برای این پرسنل تخصیص داده نشده است.</div>}
            />
          </div>
        </div>

        <footer className={styles.footer} style={{ flex: "0 0 auto" }}>
          <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={isBusy}>
            بستن
          </button>
        </footer>
      </section>
    </div>
  );
}
