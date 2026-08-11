"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import type { ICellRendererParams, ValueGetterParams } from "ag-grid-community";
import AGGridTable from "../ui/ag-grid-table";
import type { AGGridColumn } from "../ui/ag-grid-table/types";
import ComboBox from "../ui/ComboBox";
import PersianDatePicker from "../ui/PersianDatePicker";
import styles from "./AppModal.module.css";
import { authFetch } from "@/app/providers/AuthProvider";
import { useTheme } from "@/app/providers/ThemeProvider";
import { buildUrl, URLs } from "@/app/config/urls";
import { toastError, toastSuccess } from "@/app/utils/alerts";

type BulkShiftAssignmentModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onAssigned?: () => Promise<void> | void;
};

type ShiftOption = {
  id: number;
  shift_name: string;
  start_time?: string | null;
  end_time?: string | null;
};

type SectionOption = {
  id: number;
  section_name: string;
  section_full_name?: string | null;
  building_name?: string | null;
};

type PersonnelOption = {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
  employee_type?: string | null;
  department_name?: string | null;
  shift_name?: string | null;
  degree?: string | null;
  department_id?: number | null;
  selected?: boolean;
};

type BulkShiftAssignmentFailedRecord = {
  personnel_id?: number | null;
  national_code?: string | null;
  reason: string;
};

type BulkShiftAssignmentResponse = {
  shift_id: number;
  start_date: string;
  end_date: string;
  skip_failed_records: boolean;
  assigned_count: number;
  failed_count: number;
  assignments: Array<{
    id: number;
    personnel_id: number;
    shift_id: number;
    start_date: string;
    end_date: string;
  }>;
  failed_records: BulkShiftAssignmentFailedRecord[];
};

type BulkShiftAssignmentResultRow = BulkShiftAssignmentFailedRecord & {
  rowNumber: number;
  fullName: string;
};

const PAGE_SIZE = 1000;
const ALL_SECTIONS_VALUE = 0;

const normalizeJalaliDate = (value: string): string =>
  value.trim().replace(/\//g, "-");

const formatClock = (value: string | null | undefined): string => {
  if (!value) return "—";
  return value.slice(0, 5);
};

const formatEmployeeType = (
  value: string | null | undefined,
): string => {
  const normalized = value?.trim().toLocaleLowerCase("en-US");
  if (!normalized) return "—";

  const labels: Record<string, string> = {
    employee: "کارکنان",
    contractor: "پیمانکار",
    customer: "مشتری",
    guest: "مهمان",
    unknown: "ناشناس",
  };

  return labels[normalized] ?? (value?.trim() || "—");
};

const formatFailureReason = (reason: string): string => {
  switch (reason) {
    case "personnel_not_found":
      return "پرسنل یافت نشد";
    case "date_overlap":
      return "بازه تاریخ با شیفت ثبت‌شده دیگری هم‌پوشانی دارد";
    default:
      return reason.trim() || "خطای نامشخص";
  }
};

const readApiError = async (
  response: Response,
  fallback: string,
): Promise<string> => {
  const payload: unknown = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object") return fallback;

  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string" && detail.trim()) return detail.trim();
  if (Array.isArray(detail)) {
    const messages = detail.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const message = (item as { msg?: unknown }).msg;
      return typeof message === "string" && message.trim()
        ? [message.trim()]
        : [];
    });
    if (messages.length > 0) return messages.join("، ");
  }

  return fallback;
};

const isPersonnelOption = (value: unknown): value is PersonnelOption =>
  Boolean(
    value &&
      typeof value === "object" &&
      typeof (value as PersonnelOption).id === "number" &&
      typeof (value as PersonnelOption).fname === "string" &&
      typeof (value as PersonnelOption).lname === "string" &&
      typeof (value as PersonnelOption).national_code === "string",
  );

export default function BulkShiftAssignmentModal({
  isOpen,
  onClose,
  onAssigned,
}: BulkShiftAssignmentModalProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [allPersonnel, setAllPersonnel] = useState<PersonnelOption[]>([]);
  const [sectionPersonnel, setSectionPersonnel] = useState<
    Record<number, PersonnelOption[]>
  >({});

  const [shiftId, setShiftId] = useState<number | null>(null);
  const [sectionId, setSectionId] = useState<number>(ALL_SECTIONS_VALUE);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [skipFailedRecords, setSkipFailedRecords] = useState(false);
  const [selectedPersonnelIds, setSelectedPersonnelIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [assignmentResult, setAssignmentResult] =
    useState<BulkShiftAssignmentResponse | null>(null);

  const [loadingInitialData, setLoadingInitialData] = useState(false);
  const [loadingSectionPersonnel, setLoadingSectionPersonnel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const fetchPersonnel = useCallback(
    async (requestedSectionId?: number): Promise<PersonnelOption[]> => {
      const items: PersonnelOption[] = [];
      let skip = 0;

      while (true) {
        const response = await authFetch(
          buildUrl(`${URLs.fastapi.personnel}/`, {
            skip,
            limit: PAGE_SIZE,
            section_id: requestedSectionId,
          }),
          {
            method: "GET",
            cache: "no-store",
            headers: { Accept: "application/json" },
          },
        );

        if (!response.ok) {
          throw new Error(
            await readApiError(response, "خطا در دریافت فهرست پرسنل"),
          );
        }

        const payload: unknown = await response.json();
        const pageItems = Array.isArray(payload)
          ? payload.filter(isPersonnelOption).map((person) => ({
              ...person,
              department_id: requestedSectionId ?? person.department_id ?? null,
            }))
          : [];

        items.push(...pageItems);
        if (pageItems.length < PAGE_SIZE) break;
        skip += PAGE_SIZE;
      }

      const unique = new Map<number, PersonnelOption>();
      items.forEach((person) => unique.set(person.id, person));
      return [...unique.values()].sort((first, second) => {
        const firstName = `${first.fname} ${first.lname}`.trim();
        const secondName = `${second.fname} ${second.lname}`.trim();
        return firstName.localeCompare(secondName, "fa");
      });
    },
    [],
  );

  const fetchInitialData = useCallback(async () => {
    setLoadingInitialData(true);
    setError("");

    try {
      const [shiftResponse, sectionResponse, personnel] = await Promise.all([
        authFetch(`${URLs.fastapi.shifts}/`, {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),
        authFetch(
          buildUrl(`${URLs.fastapi.sections}/`, {
            skip: 0,
            limit: PAGE_SIZE,
            active_only: true,
          }),
          {
            method: "GET",
            cache: "no-store",
            headers: { Accept: "application/json" },
          },
        ),
        fetchPersonnel(),
      ]);

      if (!shiftResponse.ok) {
        throw new Error(
          await readApiError(shiftResponse, "خطا در دریافت فهرست شیفت‌ها"),
        );
      }
      if (!sectionResponse.ok) {
        throw new Error(
          await readApiError(sectionResponse, "خطا در دریافت فهرست بخش‌ها"),
        );
      }

      const shiftPayload: unknown = await shiftResponse.json();
      const sectionPayload: unknown = await sectionResponse.json();

      setShifts(
        Array.isArray(shiftPayload)
          ? shiftPayload.filter(
              (item): item is ShiftOption =>
                Boolean(
                  item &&
                    typeof item === "object" &&
                    typeof (item as ShiftOption).id === "number" &&
                    typeof (item as ShiftOption).shift_name === "string",
                ),
            )
          : [],
      );

      setSections(
        Array.isArray(sectionPayload)
          ? sectionPayload.filter(
              (item): item is SectionOption =>
                Boolean(
                  item &&
                    typeof item === "object" &&
                    typeof (item as SectionOption).id === "number" &&
                    typeof (item as SectionOption).section_name === "string",
                ),
            )
          : [],
      );
      setAllPersonnel(personnel);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "خطا در دریافت اطلاعات تخصیص گروهی";
      setError(message);
      setShifts([]);
      setSections([]);
      setAllPersonnel([]);
    } finally {
      setLoadingInitialData(false);
    }
  }, [fetchPersonnel]);

  useEffect(() => {
    if (!isOpen) return;

    setShiftId(null);
    setSectionId(ALL_SECTIONS_VALUE);
    setStartDate("");
    setEndDate("");
    setSearchTerm("");
    setSkipFailedRecords(false);
    setSelectedPersonnelIds(new Set());
    setAssignmentResult(null);
    setSectionPersonnel({});
    setError("");
    void fetchInitialData();
  }, [fetchInitialData, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (sectionId === ALL_SECTIONS_VALUE || sectionPersonnel[sectionId]) {
      setLoadingSectionPersonnel(false);
      return;
    }

    let cancelled = false;
    setLoadingSectionPersonnel(true);
    setError("");

    void fetchPersonnel(sectionId)
      .then((personnel) => {
        if (cancelled) return;
        setSectionPersonnel((current) => ({
          ...current,
          [sectionId]: personnel,
        }));
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "خطا در دریافت پرسنل بخش انتخاب‌شده",
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingSectionPersonnel(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchPersonnel, isOpen, sectionId, sectionPersonnel]);

  const shiftOptions = useMemo(
    () =>
      shifts.map((shift) => ({
        value: shift.id,
        label: `${shift.shift_name} (${formatClock(shift.start_time)} تا ${formatClock(shift.end_time)})`,
      })),
    [shifts],
  );

  const sectionOptions = useMemo(
    () => [
      { value: ALL_SECTIONS_VALUE, label: "همه بخش‌ها" },
      ...sections.map((section) => ({
        value: section.id,
        label:
          section.section_full_name?.trim() ||
          (section.building_name
            ? `${section.section_name} - ${section.building_name}`
            : section.section_name),
      })),
    ],
    [sections],
  );

  const basePersonnel = useMemo(
    () =>
      sectionId === ALL_SECTIONS_VALUE
        ? allPersonnel
        : sectionPersonnel[sectionId] ?? [],
    [allPersonnel, sectionId, sectionPersonnel],
  );

  const visiblePersonnel = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase("fa-IR");
    if (!normalizedSearch) return basePersonnel;

    return basePersonnel.filter((person) => {
      const fullName = `${person.fname} ${person.lname}`.trim();
      return [
        fullName,
        person.national_code,
        person.department_name ?? "",
        person.employee_type ?? "",
        formatEmployeeType(person.employee_type),
        person.shift_name ?? "",
      ].some((value) =>
        value.toLocaleLowerCase("fa-IR").includes(normalizedSearch),
      );
    });
  }, [basePersonnel, searchTerm]);

  const gridPersonnel = useMemo(
    () =>
      visiblePersonnel.map((person) => ({
        ...person,
        selected: selectedPersonnelIds.has(person.id),
      })),
    [selectedPersonnelIds, visiblePersonnel],
  );

  const togglePersonnel = useCallback((personnelId: number) => {
    setSelectedPersonnelIds((current) => {
      const next = new Set(current);
      if (next.has(personnelId)) next.delete(personnelId);
      else next.add(personnelId);
      return next;
    });
  }, []);

  const addVisiblePersonnel = useCallback(() => {
    setSelectedPersonnelIds((current) => {
      const next = new Set(current);
      visiblePersonnel.forEach((person) => next.add(person.id));
      return next;
    });
  }, [visiblePersonnel]);

  const removeVisiblePersonnel = useCallback(() => {
    setSelectedPersonnelIds((current) => {
      const next = new Set(current);
      visiblePersonnel.forEach((person) => next.delete(person.id));
      return next;
    });
  }, [visiblePersonnel]);

  const selectAllPersonnel = useCallback(() => {
    setSelectedPersonnelIds(new Set(allPersonnel.map((person) => person.id)));
  }, [allPersonnel]);

  const allVisibleSelected =
    visiblePersonnel.length > 0 &&
    visiblePersonnel.every((person) => selectedPersonnelIds.has(person.id));

  const toggleVisiblePersonnel = useCallback(() => {
    if (allVisibleSelected) {
      removeVisiblePersonnel();
    } else {
      addVisiblePersonnel();
    }
  }, [addVisiblePersonnel, allVisibleSelected, removeVisiblePersonnel]);

  const columns = useMemo<AGGridColumn<PersonnelOption>[]>(
    () => [
      {
        field: "selected",
        headerName: "انتخاب",
        width: 116,
        minWidth: 116,
        maxWidth: 116,
        pinned: "right",
        filter: false,
        sortable: false,
        headerComponent: () => (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              toggleVisiblePersonnel();
            }}
            disabled={submitting || visiblePersonnel.length === 0}
            title={
              allVisibleSelected
                ? "لغو انتخاب سطرهای نمایش داده‌شده"
                : "انتخاب سطرهای نمایش داده‌شده"
            }
            aria-label={
              allVisibleSelected
                ? "لغو انتخاب سطرهای نمایش داده‌شده"
                : "انتخاب سطرهای نمایش داده‌شده"
            }
            style={{
              width: "100%",
              minHeight: "30px",
              padding: "4px 8px",
              border: "1px solid var(--modal-border)",
              borderRadius: "8px",
              background: "var(--modal-surface)",
              color: "var(--text-primary)",
              font: "inherit",
              fontSize: "var(--app-font-size-xs)",
              fontWeight: 700,
              cursor:
                submitting || visiblePersonnel.length === 0
                  ? "not-allowed"
                  : "pointer",
              opacity:
                submitting || visiblePersonnel.length === 0 ? 0.55 : 1,
              whiteSpace: "nowrap",
            }}
          >
            {allVisibleSelected ? "لغو سطرها" : "انتخاب سطرها"}
          </button>
        ),
        cellRenderer: (params: ICellRendererParams<PersonnelOption>) => {
          const person = params.data;
          if (!person) return null;
          const checked = Boolean(person.selected);
          const fullName = `${person.fname} ${person.lname}`.trim();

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
              <input
                type="checkbox"
                checked={checked}
                disabled={submitting}
                aria-label={`انتخاب ${fullName}`}
                onClick={(event) => event.stopPropagation()}
                onChange={() => togglePersonnel(person.id)}
                style={{
                  width: "18px",
                  height: "18px",
                  cursor: submitting ? "not-allowed" : "pointer",
                  accentColor: "var(--accent)",
                }}
              />
            </div>
          );
        },
      },
      {
        field: "full_name",
        headerName: "نام و نام خانوادگی",
        minWidth: 210,
        flex: 1,
        filter: false,
        sortable: true,
        valueGetter: (params: ValueGetterParams<PersonnelOption>) =>
          `${params.data?.fname ?? ""} ${params.data?.lname ?? ""}`.trim() || "—",
      },
      {
        field: "national_code",
        headerName: "کد ملی",
        width: 150,
        minWidth: 140,
        filter: false,
        sortable: true,
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "department_name",
        headerName: "بخش",
        minWidth: 180,
        flex: 1,
        filter: false,
        sortable: true,
        valueFormatter: (params) => params.value || "بدون بخش",
      },
      {
        field: "employee_type",
        headerName: "نوع همکاری",
        width: 145,
        filter: false,
        sortable: true,
        valueFormatter: (params) =>
          formatEmployeeType(
            typeof params.value === "string" ? params.value : null,
          ),
      },
      {
        field: "shift_name",
        headerName: "شیفت فعلی",
        minWidth: 160,
        flex: 1,
        filter: false,
        sortable: true,
        valueFormatter: (params) => params.value || "بدون شیفت",
      },
    ],
    [
      allVisibleSelected,
      submitting,
      togglePersonnel,
      toggleVisiblePersonnel,
      visiblePersonnel.length,
    ],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const normalizedStartDate = normalizeJalaliDate(startDate);
    const normalizedEndDate = normalizeJalaliDate(endDate);

    if (!shiftId) {
      setError("انتخاب شیفت الزامی است");
      return;
    }
    if (!normalizedStartDate || !normalizedEndDate) {
      setError("تاریخ شروع و پایان تخصیص الزامی است");
      return;
    }
    if (normalizedEndDate.localeCompare(normalizedStartDate) < 0) {
      setError("تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد");
      return;
    }
    if (selectedPersonnelIds.size === 0) {
      setError("حداقل یک پرسنل را انتخاب کنید");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await authFetch(URLs.fastapi.bulkAssignPersonnelShifts, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          shift_id: shiftId,
          start_date: normalizedStartDate,
          end_date: normalizedEndDate,
          personnel_ids: [...selectedPersonnelIds],
          skip_failed_records: skipFailedRecords,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readApiError(response, "خطا در تخصیص گروهی شیفت"),
        );
      }

      const payload = (await response.json()) as BulkShiftAssignmentResponse;
      const assignedCount = Number(payload.assigned_count) || 0;
      const failedCount = Number(payload.failed_count) || 0;

      if (assignedCount > 0) {
        toastSuccess(
          `شیفت برای ${assignedCount.toLocaleString("fa-IR")} پرسنل ثبت شد`,
        );
        await onAssigned?.();
      }

      if (failedCount > 0) {
        toastError(
          `${failedCount.toLocaleString("fa-IR")} مورد به‌دلیل خطا ثبت نشد`,
          "نتیجه تخصیص گروهی",
        );
      }

      setAssignmentResult({
        ...payload,
        assigned_count: assignedCount,
        failed_count: failedCount,
        failed_records: Array.isArray(payload.failed_records)
          ? payload.failed_records
          : [],
      });
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "خطا در تخصیص گروهی شیفت";
      setError(message);
      toastError(message, "خطا");
    } finally {
      setSubmitting(false);
    }
  };

  const resultRows = useMemo<BulkShiftAssignmentResultRow[]>(() => {
    if (!assignmentResult) return [];

    const personnelById = new Map(
      allPersonnel.map((person) => [person.id, person] as const),
    );
    const personnelByNationalCode = new Map(
      allPersonnel.map((person) => [person.national_code, person] as const),
    );

    return assignmentResult.failed_records.map((failedRecord, index) => {
      const person =
        (typeof failedRecord.personnel_id === "number"
          ? personnelById.get(failedRecord.personnel_id)
          : undefined) ??
        (failedRecord.national_code
          ? personnelByNationalCode.get(failedRecord.national_code)
          : undefined);

      return {
        ...failedRecord,
        rowNumber: index + 1,
        fullName: person
          ? `${person.fname} ${person.lname}`.trim()
          : "—",
      };
    });
  }, [allPersonnel, assignmentResult]);

  if (!isOpen) return null;

  if (assignmentResult) {
    const selectedCount =
      assignmentResult.assigned_count + assignmentResult.failed_count;

    return (
      <div
        className={styles.overlay}
        role="presentation"
        onMouseDown={onClose}
        style={{ padding: "clamp(8px, 1.2vw, 18px)" }}
      >
        <section
          className={`${styles.modalCard} ${styles.modalExtraLarge} app-modal-card`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-shift-assignment-result-title"
          onMouseDown={(event) => event.stopPropagation()}
          style={{
            width: "min(96vw, 1120px)",
            maxWidth: "96vw",
            maxHeight: "92dvh",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <header className={styles.header} style={{ flex: "0 0 auto" }}>
            <div className={styles.headerCopy}>
              <span className={styles.eyebrow}>نتیجه عملیات</span>
              <h2
                id="bulk-shift-assignment-result-title"
                className={styles.title}
              >
                نتیجه تخصیص گروهی شیفت
              </h2>
              <p className={styles.description}>
                نتیجه ثبت شیفت برای پرسنل انتخاب‌شده و جزئیات موارد ناموفق را بررسی کنید.
              </p>
            </div>

            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              aria-label="بستن"
            >
              ×
            </button>
          </header>

          <div
            className={styles.body}
            style={{
              flex: "1 1 auto",
              minHeight: 0,
              overflow: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              padding: "clamp(14px, 1.7vw, 24px)",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                gap: "12px",
              }}
            >
              {[
                ["تعداد انتخاب‌شده", selectedCount],
                ["ثبت موفق", assignmentResult.assigned_count],
                ["ثبت ناموفق", assignmentResult.failed_count],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  style={{
                    padding: "14px 16px",
                    border: "1px solid var(--modal-border)",
                    borderRadius: "14px",
                    background: "var(--modal-panel)",
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      color: "var(--text-secondary)",
                      fontSize: "var(--app-font-size-sm)",
                      marginBottom: "6px",
                    }}
                  >
                    {label}
                  </span>
                  <strong
                    style={{
                      color: "var(--text-primary)",
                      fontSize: "var(--app-font-size-xl)",
                    }}
                  >
                    {Number(value).toLocaleString("fa-IR")}
                  </strong>
                </div>
              ))}
            </div>

            <section
              style={{
                border: "1px solid var(--modal-border)",
                borderRadius: "16px",
                background: "var(--modal-panel)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "14px 16px",
                  borderBottom: "1px solid var(--modal-border)",
                }}
              >
                <strong style={{ color: "var(--text-primary)" }}>
                  جزئیات خطاها
                </strong>
                <span
                  style={{
                    display: "block",
                    marginTop: "4px",
                    color: "var(--text-secondary)",
                    fontSize: "var(--app-font-size-sm)",
                  }}
                >
                  {resultRows.length > 0
                    ? `${resultRows.length.toLocaleString("fa-IR")} رکورد ثبت نشد`
                    : "همه تخصیص‌ها با موفقیت ثبت شدند"}
                </span>
              </div>

              {resultRows.length > 0 ? (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      minWidth: "760px",
                      borderCollapse: "collapse",
                      color: "var(--text-primary)",
                    }}
                  >
                    <thead>
                      <tr style={{ background: "var(--modal-surface)" }}>
                        {["ردیف", "نام پرسنل", "کد ملی", "شناسه پرسنل", "علت خطا"].map(
                          (title) => (
                            <th
                              key={title}
                              style={{
                                padding: "12px 14px",
                                borderBottom: "1px solid var(--modal-border)",
                                textAlign: "right",
                                fontWeight: 700,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {title}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {resultRows.map((row) => (
                        <tr
                          key={`${row.personnel_id ?? "none"}-${row.national_code ?? "none"}-${row.rowNumber}`}
                        >
                          <td style={{ padding: "12px 14px", borderBottom: "1px solid var(--modal-border)" }}>
                            {row.rowNumber.toLocaleString("fa-IR")}
                          </td>
                          <td style={{ padding: "12px 14px", borderBottom: "1px solid var(--modal-border)" }}>
                            {row.fullName}
                          </td>
                          <td
                            style={{
                              padding: "12px 14px",
                              borderBottom: "1px solid var(--modal-border)",
                              direction: "ltr",
                              textAlign: "center",
                            }}
                          >
                            {row.national_code || "—"}
                          </td>
                          <td
                            style={{
                              padding: "12px 14px",
                              borderBottom: "1px solid var(--modal-border)",
                              direction: "ltr",
                              textAlign: "center",
                            }}
                          >
                            {typeof row.personnel_id === "number"
                              ? row.personnel_id.toLocaleString("fa-IR")
                              : "—"}
                          </td>
                          <td style={{ padding: "12px 14px", borderBottom: "1px solid var(--modal-border)" }}>
                            {formatFailureReason(row.reason)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div
                  style={{
                    padding: "28px 18px",
                    textAlign: "center",
                    color: "var(--text-secondary)",
                  }}
                >
                  خطایی برای نمایش وجود ندارد.
                </div>
              )}
            </section>
          </div>

          <footer className={styles.footer} style={{ flex: "0 0 auto" }}>
            <button
              type="button"
              className={styles.primaryAction}
              onClick={onClose}
            >
              بستن
            </button>
          </footer>
        </section>
      </div>
    );
  }

  const isLoadingPersonnel = loadingInitialData || loadingSectionPersonnel;
  return (
    <div
      className={styles.overlay}
      role="presentation"
      onMouseDown={() => {
        if (!submitting) onClose();
      }}
      style={{ padding: "clamp(8px, 1.2vw, 18px)" }}
    >
      <form
        className={`${styles.modalCard} ${styles.modalExtraLarge} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-shift-assignment-title"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={handleSubmit}
        style={{
          width: "min(98vw, 1500px)",
          maxWidth: "98vw",
          height: "min(96dvh, 1080px)",
          maxHeight: "96dvh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <header className={styles.header} style={{ flex: "0 0 auto" }}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت شیفت‌ها</span>
            <h2 id="bulk-shift-assignment-title" className={styles.title}>
              تخصیص گروهی شیفت به پرسنل
            </h2>
            <p className={styles.description}>
              یک شیفت و بازه زمانی انتخاب کنید؛ سپس پرسنل چند بخش مختلف یا همه پرسنل را به‌صورت هم‌زمان اضافه کنید.
            </p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={submitting}
            aria-label="بستن"
          >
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
            className={styles.fieldGrid}
            style={{ flex: "0 0 auto", gap: "14px" }}
          >
            <div className={styles.field}>
              <span className={styles.label}>شیفت کاری *</span>
              <ComboBox
                options={shiftOptions}
                value={shiftId}
                onChange={setShiftId}
                placeholder={loadingInitialData ? "در حال بارگذاری..." : "انتخاب شیفت"}
                loading={loadingInitialData}
                disabled={loadingInitialData || submitting}
                searchable
              />
            </div>

            <div className={styles.field}>
              <span className={styles.label}>فیلتر بخش</span>
              <ComboBox
                options={sectionOptions}
                value={sectionId}
                onChange={setSectionId}
                placeholder="همه بخش‌ها"
                loading={loadingInitialData}
                disabled={loadingInitialData || submitting}
                searchable
              />
            </div>

            <div className={styles.field}>
              <PersianDatePicker
                label="تاریخ شروع تخصیص *"
                value={startDate}
                onChange={setStartDate}
                disabled={submitting}
                placeholder="مثال: ۱۴۰۵/۰۵/۰۱"
              />
            </div>

            <div className={styles.field}>
              <PersianDatePicker
                label="تاریخ پایان تخصیص *"
                value={endDate}
                onChange={setEndDate}
                disabled={submitting}
                placeholder="مثال: ۱۴۰۵/۱۲/۲۹"
              />
            </div>
          </div>

          <label
            style={{
              flex: "0 0 auto",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              padding: "12px 14px",
              border: "1px solid var(--modal-border)",
              borderRadius: "14px",
              background: "var(--modal-panel)",
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={skipFailedRecords}
              disabled={submitting}
              onChange={(event) => setSkipFailedRecords(event.target.checked)}
              style={{
                width: "18px",
                height: "18px",
                marginTop: "2px",
                flex: "0 0 auto",
                accentColor: "var(--accent)",
                cursor: submitting ? "not-allowed" : "pointer",
              }}
            />
            <span>
              <strong
                style={{
                  display: "block",
                  color: "var(--text-primary)",
                  fontSize: "var(--app-font-size-md)",
                  marginBottom: "3px",
                }}
              >
                ادامه عملیات با نادیده گرفتن رکوردهای خطادار
              </strong>
              <span
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "var(--app-font-size-sm)",
                  lineHeight: 1.7,
                }}
              >
                در صورت فعال بودن، تخصیص برای پرسنل معتبر انجام می‌شود و موارد ناموفق در جدول نتیجه نمایش داده می‌شوند. در حالت غیرفعال، وجود یک خطا کل عملیات را متوقف می‌کند.
              </span>
            </span>
          </label>

          {error && (
            <div
              className={styles.errorState}
              role="alert"
              style={{ flex: "0 0 auto", padding: "12px 16px" }}
            >
              {error}
            </div>
          )}

          <section
            style={{
              flex: "1 1 0",
              minHeight: 0,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              padding: "14px",
              border: "1px solid var(--modal-border)",
              borderRadius: "18px",
              background: "var(--modal-panel)",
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
              <div>
                <strong
                  style={{
                    display: "block",
                    color: "var(--text-primary)",
                    fontSize: "var(--app-font-size-md)",
                  }}
                >
                  انتخاب پرسنل
                </strong>
                <span
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: "var(--app-font-size-sm)",
                  }}
                >
                  {selectedPersonnelIds.size.toLocaleString("fa-IR")} نفر انتخاب شده از {allPersonnel.length.toLocaleString("fa-IR")} پرسنل
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  className={styles.secondaryAction}
                  onClick={selectAllPersonnel}
                  disabled={
                    submitting ||
                    allPersonnel.length === 0 ||
                    selectedPersonnelIds.size === allPersonnel.length
                  }
                  style={{ minHeight: "38px", padding: "7px 12px" }}
                >
                  انتخاب همه سطرها
                </button>
                <button
                  type="button"
                  className={styles.secondaryAction}
                  onClick={allVisibleSelected ? removeVisiblePersonnel : addVisiblePersonnel}
                  disabled={submitting || visiblePersonnel.length === 0}
                  style={{ minHeight: "38px", padding: "7px 12px" }}
                >
                  {allVisibleSelected
                    ? "لغو انتخاب سطرهای فعلی"
                    : "انتخاب سطرهای فعلی"}
                </button>
                <button
                  type="button"
                  className={styles.secondaryAction}
                  onClick={() => setSelectedPersonnelIds(new Set())}
                  disabled={submitting || selectedPersonnelIds.size === 0}
                  style={{ minHeight: "38px", padding: "7px 12px" }}
                >
                  پاک کردن انتخاب‌ها
                </button>
              </div>
            </div>

            <input
              type="search"
              className={styles.searchInput}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="جستجو در نام، کد ملی، بخش یا شیفت فعلی..."
              disabled={submitting}
              style={{ flex: "0 0 auto", minHeight: "44px" }}
            />

            <style>{`
              .bulk-shift-grid-scroll .ag-grid-table-root,
              .bulk-shift-grid-scroll .ag-grid-table-shell,
              .bulk-shift-grid-scroll .ag-theme-alpine,
              .bulk-shift-grid-scroll .ag-root-wrapper,
              .bulk-shift-grid-scroll .ag-root-wrapper-body,
              .bulk-shift-grid-scroll .ag-root,
              .bulk-shift-grid-scroll .ag-body {
                height: 100% !important;
                min-height: 0 !important;
              }

              .bulk-shift-grid-scroll .ag-body-viewport,
              .bulk-shift-grid-scroll .ag-center-cols-viewport {
                overflow-y: auto !important;
                scrollbar-width: thin;
              }

              .bulk-shift-grid-scroll .ag-body-vertical-scroll {
                display: block !important;
              }
            `}</style>

            <div
              className="bulk-shift-grid-scroll"
              style={{
                flex: "1 1 0",
                minHeight: 0,
                height: "100%",
                overflow: "hidden",
                borderRadius: "12px",
                position: "relative",
              }}
            >
              <AGGridTable<PersonnelOption>
                data={gridPersonnel}
                columns={columns}
                getRowId={(row) => row.id}
                title=""
                loading={isLoadingPersonnel}
                lang="fa"
                withPagination
                pageSize={20}
                pageSizeOptions={[10, 20, 50, 100]}
                withSearch={false}
                withExcelExport={false}
                withCsvExport={false}
                withRefresh={false}
                withColumnFit={false}
                withSidebar={false}
                withGrouping={false}
                withPivot={false}
                withSavedViews={false}
                withSelection={false}
                withStats={false}
                rowHeight={46}
                headerHeight={42}
                minGridHeight="100%"
                className="h-full min-h-0 w-full"
                storageKey="bulk-shift-assignment-personnel-list-v1"
                autoPersistColumnState={false}
                autoRestoreColumnState={false}
                persistQuickFilter={false}
                themeMode={isDark ? "dark" : "light"}
                visualDensity="compact"
                designVariant="minimal"
              />
            </div>
          </section>
        </div>

        <footer className={styles.footer} style={{ flex: "0 0 auto" }}>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={onClose}
            disabled={submitting}
          >
            انصراف
          </button>
          <button
            type="submit"
            className={styles.primaryAction}
            disabled={
              submitting ||
              loadingInitialData ||
              !shiftId ||
              !startDate ||
              !endDate ||
              selectedPersonnelIds.size === 0
            }
          >
            {submitting
              ? "در حال ثبت تخصیص‌ها..."
              : `ثبت برای ${selectedPersonnelIds.size.toLocaleString("fa-IR")} پرسنل`}
          </button>
        </footer>
      </form>
    </div>
  );
}