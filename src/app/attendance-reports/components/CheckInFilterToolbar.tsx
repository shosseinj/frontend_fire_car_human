"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  Check,
  FileSpreadsheet,
  Filter,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import ComboBox, {
  type ComboBoxOption,
} from "../../components/ui/ComboBox";
import PersianDatePicker from "../../components/ui/PersianDatePicker";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { fetchCameraRecords } from "../../services/cameraApi";
import { isCheckInFilterSurfacePath } from "../utils/checkInFilterOverlay";
import {
  countActiveCheckInFilters,
  normalizeCheckInFilters,
  validateCheckInFilters,
  type CheckInFilters,
  type CheckInLogType,
  type CheckInPeriod,
} from "../utils/checkInFilters";
import styles from "./CheckInFilterToolbar.module.css";

type PersonnelRecord = {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
};

type BuildingRecord = { id: number; name: string };
type SectionRecord = {
  id: number;
  section_name: string;
  building_id: number;
  building_name?: string | null;
};
type CameraRecord = {
  id: number;
  source_uri: string;
  source_id: string;
  name?: string | null;
  camera_name?: string | null;
  camera_full_name?: string | null;
  section_name?: string | null;
  metadata?: { section_id?: number | null } | null;
};
type RoomRecord = {
  id: number;
  room_name?: string | null;
  room_number?: string | null;
  room_full_name?: string | null;
  camera_id?: number | string | null;
  camera_name?: string | null;
};

type FilterOptions = {
  personnel: PersonnelRecord[];
  buildings: BuildingRecord[];
  sections: SectionRecord[];
  cameras: CameraRecord[];
  rooms: RoomRecord[];
};

type FilterKey = keyof CheckInFilters;

type Chip = {
  key: FilterKey;
  label: string;
};

type PanelPosition = {
  top: number;
  left: number;
  width: number;
  mobile: boolean;
};

type CheckInFilterToolbarProps = {
  appliedFilters: CheckInFilters;
  onApply: (filters: CheckInFilters) => void;
  onReset: () => void;
  onRefresh: () => void | Promise<void>;
  onCreate?: () => void;
  onImport?: () => void;
  loading?: boolean;
};

const EMPTY_OPTIONS: FilterOptions = {
  personnel: [],
  buildings: [],
  sections: [],
  cameras: [],
  rooms: [],
};

const PERIOD_OPTIONS: ComboBoxOption<string>[] = [
  { value: "", label: "همه تاریخ‌ها" },
  { value: "today", label: "امروز" },
  { value: "last_week", label: "هفته گذشته" },
  { value: "last_month", label: "ماه گذشته" },
  { value: "custom", label: "بازه سفارشی" },
];

const BOOLEAN_OPTIONS: ComboBoxOption<string>[] = [
  { value: "", label: "همه" },
  { value: "true", label: "بله" },
  { value: "false", label: "خیر" },
];

const ATTENDANCE_OPTIONS: ComboBoxOption<string>[] = [
  { value: "", label: "همه" },
  { value: "true", label: "لحاظ می‌شود" },
  { value: "false", label: "لحاظ نمی‌شود" },
];

const LOG_TYPE_OPTIONS: ComboBoxOption<string>[] = [
  { value: "", label: "همه انواع" },
  { value: "camera", label: "دوربین" },
  { value: "manual", label: "دستی" },
  { value: "excel_import", label: "ورود اکسل" },
];

const toPersianNumber = (value: number | string): string =>
  typeof value === "number" ? value.toLocaleString("fa-IR") : value;

const boolToComboValue = (value: boolean | undefined): string =>
  value === undefined ? "" : String(value);

const comboValueToBool = (value: string): boolean | undefined => {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

const parseOptionalNumber = (value: string): number | undefined => {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const requestList = async <T,>(
  url: string,
  signal?: AbortSignal,
): Promise<T[]> => {
  const response = await authFetch(url, { signal, cache: "no-store" });
  if (!response.ok) {
    throw new Error(`دریافت گزینه‌ها با کد ${response.status} ناموفق بود.`);
  }
  const body: unknown = await response.json();
  return Array.isArray(body) ? (body as T[]) : [];
};


const FILTER_OPTIONS_TTL_MS = 5 * 60_000;
let filterOptionsCache: { value: FilterOptions; updatedAt: number } | null = null;
let filterOptionsInflight: Promise<{ value: FilterOptions; failureCount: number }> | null = null;

const fetchFilterOptions = async (): Promise<{ value: FilterOptions; failureCount: number }> => {
  if (filterOptionsCache && Date.now() - filterOptionsCache.updatedAt < FILTER_OPTIONS_TTL_MS) {
    return { value: filterOptionsCache.value, failureCount: 0 };
  }
  if (filterOptionsInflight) return filterOptionsInflight;

  filterOptionsInflight = (async () => {
    const requests = await Promise.allSettled([
      requestList<PersonnelRecord>(buildUrl(`${URLs.fastapi.personnel}/`, { skip: 0, limit: 1000 })),
      requestList<BuildingRecord>(buildUrl(`${URLs.fastapi.buildings}/`, { active_only: false, skip: 0, limit: 1000 })),
      requestList<SectionRecord>(buildUrl(`${URLs.fastapi.sections}/`, { active_only: false, skip: 0, limit: 1000 })),
      fetchCameraRecords(),
      requestList<RoomRecord>(buildUrl(`${URLs.fastapi.rooms}/`, { active_only: false, skip: 0, limit: 1000 })),
    ]);
    const value: FilterOptions = {
      personnel: requests[0].status === "fulfilled" ? requests[0].value : [],
      buildings: requests[1].status === "fulfilled" ? requests[1].value : [],
      sections: requests[2].status === "fulfilled" ? requests[2].value : [],
      cameras: requests[3].status === "fulfilled" ? requests[3].value : [],
      rooms: requests[4].status === "fulfilled" ? requests[4].value : [],
    };
    const failureCount = requests.filter((result) => result.status === "rejected").length;
    if (failureCount === 0) filterOptionsCache = { value, updatedAt: Date.now() };
    return { value, failureCount };
  })().finally(() => { filterOptionsInflight = null; });

  return filterOptionsInflight;
};

const labelForPeriod = (filters: CheckInFilters): string => {
  switch (filters.period) {
    case "today":
      return "امروز";
    case "last_week":
      return "هفته گذشته";
    case "last_month":
      return "ماه گذشته";
    case "custom": {
      const from = filters.fromDateJalali?.replace(/-/g, "/") || "؟";
      const to = filters.toDateJalali?.replace(/-/g, "/") || "؟";
      return `${from} تا ${to}`;
    }
    default:
      return "همه تاریخ‌ها";
  }
};


const labelForLogType = (value: CheckInLogType): string =>
  value === "manual"
    ? "دستی"
    : value === "excel_import"
      ? "ورود اکسل"
      : "دوربین";

const optionLabel = <T extends number | string>(
  options: ComboBoxOption<T>[],
  value: T | undefined,
  fallback: string,
): string =>
  options.find((option) => option.value === value)?.label ??
  (value ? `${fallback} ${toPersianNumber(value)}` : fallback);

export default function CheckInFilterToolbar({
  appliedFilters,
  onApply,
  onReset,
  onRefresh,
  onCreate,
  onImport,
  loading = false,
}: CheckInFilterToolbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<CheckInFilters>(appliedFilters);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [options, setOptions] = useState<FilterOptions>(filterOptionsCache?.value ?? EMPTY_OPTIONS);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [panelPosition, setPanelPosition] = useState<PanelPosition | null>(null);
  const optionsLoadedRef = useRef(Boolean(filterOptionsCache));
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const personnelOptions = useMemo<ComboBoxOption<number>[]>(
    () => [
      { value: 0, label: "همه پرسنل" },
      ...options.personnel.map((person) => ({
        value: person.id,
        label:
          `${person.fname || ""} ${person.lname || ""}`.trim() +
          ` — ${person.national_code}`,
      })),
    ],
    [options.personnel],
  );

  const buildingOptions = useMemo<ComboBoxOption<number>[]>(
    () => [
      { value: 0, label: "همه ساختمان‌ها" },
      ...options.buildings.map((building) => ({
        value: building.id,
        label: building.name,
      })),
    ],
    [options.buildings],
  );

  const visibleSections = useMemo(
    () =>
      draftFilters.buildingId
        ? options.sections.filter(
            (section) => section.building_id === draftFilters.buildingId,
          )
        : options.sections,
    [draftFilters.buildingId, options.sections],
  );

  const sectionOptions = useMemo<ComboBoxOption<number>[]>(
    () => [
      { value: 0, label: "همه بخش‌ها" },
      ...visibleSections.map((section) => ({
        value: section.id,
        label: section.building_name
          ? `${section.section_name} — ${section.building_name}`
          : section.section_name,
      })),
    ],
    [visibleSections],
  );

  const visibleCameras = useMemo(
    () =>
      draftFilters.sectionId
        ? options.cameras.filter(
            (camera) => Number(camera.metadata?.section_id) === draftFilters.sectionId,
          )
        : options.cameras,
    [draftFilters.sectionId, options.cameras],
  );

  const cameraOptions = useMemo<ComboBoxOption<string>[]>(
    () => [
      { value: "", label: "همه دوربین‌ها" },
      ...visibleCameras.map((camera) => ({
        value: camera.source_id,
        label:
          camera.camera_full_name ||
          [camera.name || camera.camera_name, camera.section_name].filter(Boolean).join(" — ") ||
          `دوربین ${toPersianNumber(camera.id)}`,
      })),
    ],
    [visibleCameras],
  );

  const visibleRooms = useMemo(() => {
    if (!draftFilters.cameraId) return options.rooms;
    const selectedCamera = options.cameras.find(
      (camera) => camera.source_id === draftFilters.cameraId,
    );
    if (!selectedCamera) return [];
    return options.rooms.filter(
      (room) => Number(room.camera_id) === selectedCamera.id,
    );
  }, [draftFilters.cameraId, options.cameras, options.rooms]);

  const roomOptions = useMemo<ComboBoxOption<number>[]>(
    () => [
      { value: 0, label: "همه اتاق‌ها" },
      ...visibleRooms.map((room) => ({
        value: room.id,
        label:
          room.room_full_name ||
          [room.room_name || room.room_number, room.camera_name]
            .filter(Boolean)
            .join(" — ") ||
          `اتاق ${toPersianNumber(room.id)}`,
      })),
    ],
    [visibleRooms],
  );

  const loadOptions = useCallback(async (force = false) => {
    if (optionsLoadedRef.current || optionsLoading) return;
    if (force) filterOptionsCache = null;
    setOptionsLoading(true);
    setOptionsError(null);
    try {
      const result = await fetchFilterOptions();
      setOptions(result.value);
      optionsLoadedRef.current = result.failureCount === 0;
      if (result.failureCount > 0) {
        setOptionsError(
          result.failureCount === 5
            ? "بارگذاری گزینه‌های فیلتر ناموفق بود. دوباره تلاش کنید."
            : "بخشی از گزینه‌های فیلتر در دسترس نیست.",
        );
      }
    } finally {
      setOptionsLoading(false);
    }
  }, [optionsLoading]);

  const updatePanelPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const mobile = window.innerWidth < 760;
    const viewportPadding = mobile ? 8 : 12;
    const width = mobile
      ? window.innerWidth - viewportPadding * 2
      : Math.min(780, window.innerWidth - viewportPadding * 2);
    const left = mobile
      ? viewportPadding
      : Math.max(
          viewportPadding,
          Math.min(rect.right - width, window.innerWidth - width - viewportPadding),
        );
    const top = mobile
      ? Math.max(8, window.innerHeight - Math.min(660, window.innerHeight - 16))
      : Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - 540));
    setPanelPosition({ top, left, width, mobile });
  }, []);

  const closePanel = useCallback(() => {
    setIsOpen(false);
    setValidationError(null);
    setDraftFilters(appliedFilters);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, [appliedFilters]);

  const openPanel = useCallback(() => {
    setDraftFilters(appliedFilters);
    setValidationError(null);
    setIsOpen(true);
    void loadOptions();
  }, [appliedFilters, loadOptions]);

  useEffect(() => {
    if (!isOpen) return undefined;
    updatePanelPosition();
    const frame = window.requestAnimationFrame(() => {
      const focusable = panelRef.current?.querySelector<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex="0"]',
      );
      focusable?.focus();
    });
    const handleViewportChange = () => updatePanelPosition();
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [isOpen, updatePanelPosition]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = (event: MouseEvent) => {
      const isInsideFilterSurface = isCheckInFilterSurfacePath(
        event.composedPath(),
        panelRef.current,
        triggerRef.current,
      );

      if (!isInsideFilterSurface) closePanel();
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [closePanel, isOpen]);

  const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closePanel();
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex="0"]',
      ) ?? [],
    ).filter((element) => element.offsetParent !== null);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const applyDraft = () => {
    const error = validateCheckInFilters(draftFilters);
    if (error) {
      setValidationError(error);
      return;
    }
    onApply(normalizeCheckInFilters(draftFilters));
    setIsOpen(false);
    setValidationError(null);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const clearDraft = () => {
    setDraftFilters({});
    setValidationError(null);
  };

  const removeAppliedFilter = (key: FilterKey) => {
    const next = { ...appliedFilters };
    if (key === "period") {
      delete next.period;
      delete next.fromDateJalali;
      delete next.toDateJalali;
    } else {
      delete next[key];
    }
    onApply(next);
  };

  const chips = useMemo<Chip[]>(() => {
    const result: Chip[] = [];
    if (appliedFilters.period && appliedFilters.period !== "today") {
      result.push({ key: "period", label: `تاریخ: ${labelForPeriod(appliedFilters)}` });
    }
    if (appliedFilters.personnelId) {
      result.push({
        key: "personnelId",
        label: `پرسنل: ${optionLabel(personnelOptions, appliedFilters.personnelId, "شناسه")}`,
      });
    }
    if (appliedFilters.buildingId) {
      result.push({
        key: "buildingId",
        label: `ساختمان: ${optionLabel(buildingOptions, appliedFilters.buildingId, "شناسه")}`,
      });
    }
    if (appliedFilters.sectionId) {
      result.push({
        key: "sectionId",
        label: `بخش: ${optionLabel(sectionOptions, appliedFilters.sectionId, "شناسه")}`,
      });
    }
    if (appliedFilters.cameraId) {
      result.push({
        key: "cameraId",
        label: `دوربین: ${optionLabel(cameraOptions, appliedFilters.cameraId, "شناسه")}`,
      });
    }
    if (appliedFilters.roomId) {
      result.push({
        key: "roomId",
        label: `اتاق: ${optionLabel(roomOptions, appliedFilters.roomId, "شناسه")}`,
      });
    }
    if (appliedFilters.accessGranted !== undefined) {
      result.push({
        key: "accessGranted",
        label: `دسترسی: ${appliedFilters.accessGranted ? "مجاز" : "ممنوع"}`,
      });
    }
    if (appliedFilters.countsForAttendance !== undefined) {
      result.push({
        key: "countsForAttendance",
        label: `حضور و غیاب: ${appliedFilters.countsForAttendance ? "لحاظ می‌شود" : "لحاظ نمی‌شود"}`,
      });
    }
    if (appliedFilters.logType) {
      result.push({
        key: "logType",
        label: `نوع: ${labelForLogType(appliedFilters.logType)}`,
      });
    }
    if (appliedFilters.minConfidence !== undefined) {
      result.push({
        key: "minConfidence",
        label: `حداقل اطمینان: ${appliedFilters.minConfidence}`,
      });
    }
    if (appliedFilters.maxConfidence !== undefined) {
      result.push({
        key: "maxConfidence",
        label: `حداکثر اطمینان: ${appliedFilters.maxConfidence}`,
      });
    }
    return result;
  }, [
    appliedFilters,
    buildingOptions,
    cameraOptions,
    personnelOptions,
    roomOptions,
    sectionOptions,
  ]);

  const activeCount = countActiveCheckInFilters(appliedFilters);

  const fieldStyle: CSSProperties = { minWidth: 0 };

  const panel =
    isOpen && panelPosition && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="false"
            aria-label="فیلترهای ثبت تردد"
            data-checkin-filter-overlay="true"
            className={`${styles.panel} ${panelPosition.mobile ? styles.panelMobile : ""}`}
            style={{
              top: panelPosition.top,
              left: panelPosition.left,
              width: panelPosition.width,
            }}
            onKeyDown={handlePanelKeyDown}
          >
            <div className={styles.panelHeader}>
              <div>
                <strong>فیلترهای ثبت تردد</strong>
                <span>پارامترهای این پنل مستقیماً به endpoint فیلتر لاگ ارسال می‌شوند.</span>
              </div>
              <button
                type="button"
                className={styles.iconButton}
                onClick={closePanel}
                aria-label="بستن پنل فیلترها"
                title="بستن"
              >
                <X size={17} />
              </button>
            </div>

            <div className={styles.panelBody}>
              <div className={styles.field} style={fieldStyle}>
                <span>بازه زمانی</span>
                <ComboBox<string>
                  options={PERIOD_OPTIONS}
                  value={draftFilters.period ?? ""}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      period: (value || undefined) as CheckInPeriod | undefined,
                    }))
                  }
                  placeholder="همه تاریخ‌ها"
                  ariaLabel="انتخاب بازه زمانی"
                  dropdownPreferredWidth={300}
                />
              </div>

              {draftFilters.period === "custom" && (
                <>
                  <div className={styles.field} style={fieldStyle}>
                    <span>از تاریخ</span>
                    <PersianDatePicker
                      value={draftFilters.fromDateJalali ?? ""}
                      onChange={(value) =>
                        setDraftFilters((current) => ({
                          ...current,
                          fromDateJalali: value,
                        }))
                      }
                      placeholder="تاریخ شروع"
                    />
                  </div>
                  <div className={styles.field} style={fieldStyle}>
                    <span>تا تاریخ</span>
                    <PersianDatePicker
                      value={draftFilters.toDateJalali ?? ""}
                      onChange={(value) =>
                        setDraftFilters((current) => ({
                          ...current,
                          toDateJalali: value,
                        }))
                      }
                      placeholder="تاریخ پایان"
                    />
                  </div>
                </>
              )}

              <div className={styles.field} style={fieldStyle}>
                <span>پرسنل</span>
                <ComboBox<number>
                  options={personnelOptions}
                  value={draftFilters.personnelId ?? 0}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      personnelId: value || undefined,
                    }))
                  }
                  loading={optionsLoading}
                  disabled={optionsLoading || personnelOptions.length <= 1}
                  placeholder="همه پرسنل"
                  emptyMessage="پرسنلی یافت نشد"
                  ariaLabel="فیلتر پرسنل"
                  dropdownPreferredWidth={480}
                  wrapOptionText
                />
              </div>

              <div className={styles.field} style={fieldStyle}>
                <span>ساختمان</span>
                <ComboBox<number>
                  options={buildingOptions}
                  value={draftFilters.buildingId ?? 0}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      buildingId: value || undefined,
                      sectionId: undefined,
                      cameraId: undefined,
                      roomId: undefined,
                    }))
                  }
                  loading={optionsLoading}
                  disabled={optionsLoading || buildingOptions.length <= 1}
                  placeholder="همه ساختمان‌ها"
                  ariaLabel="فیلتر ساختمان"
                  dropdownPreferredWidth={360}
                  wrapOptionText
                />
              </div>

              <div className={styles.field} style={fieldStyle}>
                <span>بخش</span>
                <ComboBox<number>
                  options={sectionOptions}
                  value={draftFilters.sectionId ?? 0}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      sectionId: value || undefined,
                      cameraId: undefined,
                      roomId: undefined,
                    }))
                  }
                  loading={optionsLoading}
                  disabled={optionsLoading || sectionOptions.length <= 1}
                  placeholder="همه بخش‌ها"
                  ariaLabel="فیلتر بخش"
                  dropdownPreferredWidth={420}
                  wrapOptionText
                />
              </div>

              <div className={styles.field} style={fieldStyle}>
                <span>دوربین</span>
                <ComboBox<string>
                  options={cameraOptions}
                  value={draftFilters.cameraId ?? ""}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      cameraId: value || undefined,
                      roomId: undefined,
                    }))
                  }
                  loading={optionsLoading}
                  disabled={optionsLoading || cameraOptions.length <= 1}
                  placeholder="همه دوربین‌ها"
                  ariaLabel="فیلتر دوربین"
                  dropdownPreferredWidth={420}
                  wrapOptionText
                />
              </div>

              <div className={styles.field} style={fieldStyle}>
                <span>اتاق</span>
                <ComboBox<number>
                  options={roomOptions}
                  value={draftFilters.roomId ?? 0}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      roomId: value || undefined,
                    }))
                  }
                  loading={optionsLoading}
                  disabled={optionsLoading || roomOptions.length <= 1}
                  placeholder="همه اتاق‌ها"
                  ariaLabel="فیلتر اتاق"
                  dropdownPreferredWidth={420}
                  wrapOptionText
                />
              </div>

              <div className={styles.field} style={fieldStyle}>
                <span>وضعیت دسترسی</span>
                <ComboBox<string>
                  options={BOOLEAN_OPTIONS}
                  value={boolToComboValue(draftFilters.accessGranted)}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      accessGranted: comboValueToBool(value),
                    }))
                  }
                  placeholder="همه"
                  ariaLabel="فیلتر وضعیت دسترسی"
                  dropdownPreferredWidth={280}
                />
              </div>

              <div className={styles.field} style={fieldStyle}>
                <span>محاسبه حضور و غیاب</span>
                <ComboBox<string>
                  options={ATTENDANCE_OPTIONS}
                  value={boolToComboValue(draftFilters.countsForAttendance)}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      countsForAttendance: comboValueToBool(value),
                    }))
                  }
                  placeholder="همه"
                  ariaLabel="فیلتر محاسبه حضور و غیاب"
                  dropdownPreferredWidth={300}
                />
              </div>

              <div className={styles.field} style={fieldStyle}>
                <span>نوع لاگ</span>
                <ComboBox<string>
                  options={LOG_TYPE_OPTIONS}
                  value={draftFilters.logType ?? ""}
                  onChange={(value) =>
                    setDraftFilters((current) => ({
                      ...current,
                      logType: (value || undefined) as CheckInLogType | undefined,
                    }))
                  }
                  placeholder="همه انواع"
                  ariaLabel="فیلتر نوع لاگ"
                  dropdownPreferredWidth={280}
                />
              </div>

              <label className={styles.field}>
                <span>حداقل اطمینان</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={1}
                  step={0.01}
                  value={draftFilters.minConfidence ?? ""}
                  onChange={(event) =>
                    setDraftFilters((current) => ({
                      ...current,
                      minConfidence: parseOptionalNumber(event.target.value),
                    }))
                  }
                  placeholder="۰ تا ۱"
                />
              </label>

              <label className={styles.field}>
                <span>حداکثر اطمینان</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={1}
                  step={0.01}
                  value={draftFilters.maxConfidence ?? ""}
                  onChange={(event) =>
                    setDraftFilters((current) => ({
                      ...current,
                      maxConfidence: parseOptionalNumber(event.target.value),
                    }))
                  }
                  placeholder="۰ تا ۱"
                />
              </label>
            </div>

            {(validationError || optionsError) && (
              <div className={styles.panelMessage} role="alert">
                {validationError || optionsError}
                {optionsError && (
                  <button
                    type="button"
                    onClick={() => {
                      optionsLoadedRef.current = false;
                      void loadOptions(true);
                    }}
                  >
                    تلاش مجدد
                  </button>
                )}
              </div>
            )}

            <div className={styles.panelFooter}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={clearDraft}
              >
                <RotateCcw size={17} />
                پاک کردن پنل
              </button>
              <div>
                <button
                  type="button"
                  className={styles.ghostButton}
                  onClick={closePanel}
                >
                  انصراف
                </button>
                <button
                  type="button"
                  className={styles.applyButton}
                  onClick={applyDraft}
                >
                  <Check size={16} />
                  اعمال فیلترها
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div className={styles.toolbar} dir="rtl">
        <button
          ref={triggerRef}
          type="button"
          className={`${styles.filterButton} ${isOpen ? styles.activeButton : ""}`}
          onClick={() => (isOpen ? closePanel() : openPanel())}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
        >
          <Filter size={16} />
          <span>فیلترها</span>
          {activeCount > 0 && (
            <b aria-label={`${activeCount} فیلتر فعال`}>
              {toPersianNumber(activeCount)}
            </b>
          )}
        </button>

        {activeCount > 0 && (
          <button
            type="button"
            className={styles.resetButton}
            onClick={onReset}
            title="حذف همه فیلترها"
            aria-label="حذف همه فیلترها"
          >
            <RotateCcw size={16} />
          </button>
        )}

        {chips.length > 0 && (
          <div className={styles.chips} aria-label="فیلترهای فعال">
            {chips.map((chip) => (
              <button
                type="button"
                key={`${chip.key}-${chip.label}`}
                className={styles.chip}
                onClick={() => removeAppliedFilter(chip.key)}
                title={`${chip.label} — حذف فیلتر`}
              >
                <span>{chip.label}</span>
                <X size={14} />
              </button>
            ))}
          </div>
        )}

        <span className={styles.separator} aria-hidden="true" />

        <button
          type="button"
          className={styles.iconButton}
          onClick={() => void onRefresh()}
          disabled={loading}
          aria-label="بروزرسانی لاگ‌ها"
          title="بروزرسانی"
        >
          <RefreshCw size={16} className={loading ? styles.spinning : ""} />
        </button>

        {onImport && (
          <button
            type="button"
            className={styles.importButton}
            onClick={onImport}
            disabled={loading}
          >
            <FileSpreadsheet size={16} />
            ورود اکسل
          </button>
        )}

        {onCreate && (
          <button
            type="button"
            className={styles.createButton}
            onClick={onCreate}
          >
            <Plus size={16} />
            ایجاد لاگ
          </button>
        )}
      </div>
      {panel}
    </>
  );
}
