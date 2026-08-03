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

type BulkShiftAssignmentResponse = {
  shift_id: number;
  start_date: string;
  end_date: string;
  assigned_count: number;
  assignments: Array<{
    id: number;
    personnel_id: number;
    shift_id: number;
    start_date: string;
    end_date: string;
  }>;
};

const PAGE_SIZE = 1000;
const ALL_SECTIONS_VALUE = 0;

const normalizeJalaliDate = (value: string): string =>
  value.trim().replace(/\//g, "-");

const formatClock = (value: string | null | undefined): string => {
  if (!value) return "—";
  return value.slice(0, 5);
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
  const [selectedPersonnelIds, setSelectedPersonnelIds] = useState<Set<number>>(
    () => new Set(),
  );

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
    setSelectedPersonnelIds(new Set());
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

  const columns = useMemo<AGGridColumn<PersonnelOption>[]>(
    () => [
      {
        field: "selected",
        headerName: "انتخاب",
        width: 90,
        minWidth: 90,
        maxWidth: 90,
        pinned: "right",
        filter: false,
        sortable: false,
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
        valueFormatter: (params) => params.value || "—",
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
    [submitting, togglePersonnel],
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
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readApiError(response, "خطا در تخصیص گروهی شیفت"),
        );
      }

      const payload = (await response.json()) as BulkShiftAssignmentResponse;
      const assignedCount = Number(payload.assigned_count) || selectedPersonnelIds.size;
      toastSuccess(
        `شیفت برای ${assignedCount.toLocaleString("fa-IR")} پرسنل ثبت شد`,
      );
      await onAssigned?.();
      onClose();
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

  if (!isOpen) return null;

  const isLoadingPersonnel = loadingInitialData || loadingSectionPersonnel;
  const allVisibleSelected =
    visiblePersonnel.length > 0 &&
    visiblePersonnel.every((person) => selectedPersonnelIds.has(person.id));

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
              flex: "1 1 auto",
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              padding: "14px",
              border: "1px solid var(--modal-border)",
              borderRadius: "18px",
              background: "var(--modal-panel)",
              overflow: "hidden",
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
                  disabled={submitting || allPersonnel.length === 0}
                  style={{ minHeight: "38px", padding: "7px 12px" }}
                >
                  انتخاب همه پرسنل
                </button>
                <button
                  type="button"
                  className={styles.secondaryAction}
                  onClick={allVisibleSelected ? removeVisiblePersonnel : addVisiblePersonnel}
                  disabled={submitting || visiblePersonnel.length === 0}
                  style={{ minHeight: "38px", padding: "7px 12px" }}
                >
                  {allVisibleSelected ? "لغو انتخاب فهرست فعلی" : "انتخاب فهرست فعلی"}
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

            <div
              style={{
                flex: "1 1 auto",
                minHeight: 0,
                overflow: "hidden",
                borderRadius: "12px",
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
                minGridHeight={390}
                className="h-full min-h-0"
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
