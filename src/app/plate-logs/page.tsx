"use client";

import { ClipboardList, ExternalLink, Plus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import ComboBox from "../components/ui/ComboBox";
import DateTime24Input from "../components/ui/DateTime24Input";
import { TableActionButton, TableActionGroup } from "../components/ui/TableActionButton";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import styles from "../components/management/management.module.css";
import plateStyles from "../car-plates/CarPlatesPage.module.css";
import { cameraOptionsApi, carPlatesApi, plateLogsApi } from "../services/vehicleManagementApi";
import type { CameraOption, CarPlate, PlateLog, PlateLogDirection, PlateLogPayload, PlateLogSourceType } from "../types/vehicleManagement";
import { useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { adminOnlyMessage, canCreatePlateLogs, canDeletePlateLogs, canEditPlateLogs, superuserOnlyMessage } from "../utils/permissions";
import { alertSuccess, showAppAlert, toastApiError, toastError, toastSuccess } from "../utils/alerts";
import { buildEditModalTitle } from "../utils/editModalTitle";
import { resolveMediaPath } from "../utils/logMedia";
import { buildCameraLogLookup, cameraLogSourceKey, resolveCameraRecordId } from "../utils/cameraLogSelection";

const LogDetailModal = dynamic(() => import("../components/modals/LogDetailModal"), { ssr: false });
const ManagementModal = dynamic(() => import("../components/management/ManagementModal"), { ssr: false });

const directionLabels: Record<PlateLogDirection, string> = {
  entry: "ورود",
  exit: "خروج",
  unknown: "نامشخص",
};

const sourceLabels: Record<PlateLogSourceType, string> = {
  camera: "دوربین",
  manual: "ثبت دستی",
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Tehran",
  }).format(date);
};

const toDateTimeLocal = (value?: string | null) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
};

const fromTehranDateTimeLocal = (value: string) => {
  if (!value) return "";
  return new Date(`${value.length === 16 ? `${value}:00` : value}+03:30`).toISOString();
};

const getCameraLabel = (camera: CameraOption) => camera.camera_name?.trim() || camera.name?.trim() || `دوربین ${camera.id}`;

type PlateLogApiCompat = PlateLog & {
  plate_number?: string | null;
};

const getPlateNumber = (row?: PlateLog | null) => {
  const apiRow = row as PlateLogApiCompat | null | undefined;
  return apiRow?.plate_number?.trim() || apiRow?.plate_full_number?.trim() || "";
};

const normalizePlateLog = (row: PlateLog): PlateLog => {
  const plateNumber = getPlateNumber(row);
  if (!plateNumber || row.plate_full_number === plateNumber) return row;

  return {
    ...row,
    plate_full_number: plateNumber,
  };
};

const toEnglishDigits = (value: string) =>
  value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

const toPersianDigits = (value: string) => value.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const normalizeIranianPlateSearch = (value: unknown) => {
  const normalizedText = toEnglishDigits(String(value ?? ""))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ۀة]/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/[إأ]/g, "ا")
    .replace(/\u0640/g, "")
    .toLocaleLowerCase("fa-IR")
    .trim();

  // Support the common region-first form as well:
  // "ایران 67 12 ب 345" => "12ب34567"
  const regionFirst = normalizedText.match(
    /ایران[\s\-_/.,،٬]*(\d{2})[\s\-_/.,،٬]+(\d{2})[\s\-_/.,،٬]*([a-zآ-ی]{1,3})[\s\-_/.,،٬]*(\d{3})/i,
  );
  if (regionFirst) {
    return `${regionFirst[2]}${regionFirst[3]}${regionFirst[4]}${regionFirst[1]}`;
  }

  const withoutIran = normalizedText.replace(/ایران/g, " ");
  const canonical = withoutIran.match(
    /(?:^|[\s\-_/.,،٬])(\d{2})[\s\-_/.,،٬]*([a-zآ-ی]{1,3})[\s\-_/.,،٬]*(\d{3})[\s\-_/.,،٬]*(\d{2})(?:$|[\s\-_/.,،٬])/i,
  );
  if (canonical) {
    return `${canonical[1]}${canonical[2]}${canonical[3]}${canonical[4]}`;
  }

  // Partial mini-filter searches should also ignore separators and "ایران".
  return withoutIran
    .replace(/[\s\-_/.,،٬]+/g, "")
    .replace(/[^0-9a-zآ-ی]/gi, "");
};

const parseLocalizedPercentFilter = (value: string | null) => {
  const normalized = toEnglishDigits(String(value ?? ""))
    .replace(/[٪%]/g, "")
    .replace(/[٬,،]/g, "")
    .replace(/٫/g, ".")
    .trim();

  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

const parseIranianPlate = (value?: string | null) => {
  const normalized = toEnglishDigits(String(value ?? ""))
    .replace(/ایران/gi, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[^0-9A-Za-zآ-ی]/g, "");

  const match = normalized.match(/^(\d{2})([A-Za-zآ-ی]{1,3})(\d{3})(\d{2})$/);
  if (!match) return null;

  return {
    left: match[1],
    letter: match[2],
    middle: match[3],
    region: match[4],
    normalized,
  };
};

type IranianPlateProps = {
  value?: string | null;
  registeredPlate?: CarPlate | null;
};

const getPlateToneClass = (plate: CarPlate | null | undefined, alphabet: string) => {
  const usageType = plate?.usage_type ?? "personal";
  if (usageType === "taxi" || usageType === "public_transport" || usageType === "agricultural") return plateStyles.plateYellow;
  if (usageType === "government") return plateStyles.plateRed;
  if (usageType === "police") return plateStyles.plateGreen;
  if (usageType === "diplomatic") return plateStyles.plateDeepBlue;
  if (usageType === "temporary") return plateStyles.plateTemporary;
  if (usageType === "free_zone") return plateStyles.plateFreeZone;
  if (usageType === "historical") return plateStyles.plateHistorical;
  if (usageType === "military") {
    if (alphabet === "ث") return plateStyles.plateGreen;
    if (alphabet === "ش") return plateStyles.plateBrown;
    if (alphabet === "ز" || alphabet === "ف") return plateStyles.plateLightBlue;
  }
  return plateStyles.plateWhite;
};

const IranianPlate = ({ value, registeredPlate }: IranianPlateProps) => {
  const parsed = parseIranianPlate(value);
  const accessibleValue = String(value ?? "").trim();
  const parts = parsed ?? (registeredPlate ? {
    left: registeredPlate.left_digits,
    letter: registeredPlate.plate_alphabet,
    middle: registeredPlate.right_digits,
    region: registeredPlate.iran_code,
  } : null);

  if (!parts) {
    return (
      <span
        className={`${plateStyles.realPlate} ${plateStyles.tablePlate} ${plateStyles.plateWhite}`}
        role="img"
        aria-label={accessibleValue ? `پلاک ایران ${accessibleValue}` : "پلاک نامشخص"}
        title={accessibleValue || undefined}
      >
        <span className={plateStyles.plateBlueStrip} aria-hidden="true">
          <span className={plateStyles.plateFlag}><span /><span /><span /></span>
          <span className={plateStyles.plateCountryMark}><span>I.R.</span><span>IRAN</span></span>
        </span>
        <span className={plateStyles.plateMainValues} style={{ gridTemplateColumns: "1fr" }}>
          <strong className={plateStyles.plateValue}>{accessibleValue ? toPersianDigits(toEnglishDigits(accessibleValue)) : "—"}</strong>
        </span>
        <span className={plateStyles.plateIranBox} aria-hidden="true">
          <span className={plateStyles.plateIranLabel}>ایران</span>
          <strong className={plateStyles.plateIranValue}>—</strong>
        </span>
      </span>
    );
  }

  const toneClass = getPlateToneClass(registeredPlate, parts.letter);
  const title = accessibleValue || `${parts.left} ${parts.letter} ${parts.middle} ایران ${parts.region}`;

  return (
    <span
      className={`${plateStyles.realPlate} ${plateStyles.tablePlate} ${toneClass}`}
      role="img"
      aria-label={`پلاک ایران ${title}`}
      title={title}
    >
      <span className={plateStyles.plateBlueStrip} aria-hidden="true">
        <span className={plateStyles.plateFlag}><span /><span /><span /></span>
        <span className={plateStyles.plateCountryMark}><span>I.R.</span><span>IRAN</span></span>
      </span>
      <span className={plateStyles.plateMainValues}>
        <strong className={plateStyles.plateValue}>{toPersianDigits(parts.left)}</strong>
        <strong className={plateStyles.plateValue}>{parts.letter}</strong>
        <strong className={plateStyles.plateValue}>{toPersianDigits(parts.middle)}</strong>
      </span>
      <span className={plateStyles.plateIranBox} aria-hidden="true">
        <span className={plateStyles.plateIranLabel}>ایران</span>
        <strong className={plateStyles.plateIranValue}>{toPersianDigits(parts.region)}</strong>
      </span>
    </span>
  );
};


const IranianPlateFilterOption = ({ value }: { value?: unknown }) => (
  <span
    dir="ltr"
    style={{
      display: "inline-flex",
      width: 190,
      height: 34,
      alignItems: "center",
      justifyContent: "center",
      overflow: "visible",
    }}
  >
    <span
      style={{
        display: "inline-flex",
        transform: "scale(0.76)",
        transformOrigin: "center center",
      }}
    >
      <IranianPlate value={String(value ?? "")} />
    </span>
  </span>
);

export default function PlateLogsPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canCreate = canCreatePlateLogs(user);
  const canEdit = canEditPlateLogs(user);
  const canDelete = canDeletePlateLogs(user);

  const [rows, setRows] = useState<PlateLog[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [selectedLogDetail, setSelectedLogDetail] = useState<PlateLog | null>(null);
  const [plates, setPlates] = useState<CarPlate[]>([]);
  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlateLog | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPlateId, setSelectedPlateId] = useState<string>("");
  const [plateNumber, setPlateNumber] = useState("");
  const [selectedCameraId, setSelectedCameraId] = useState<number | null>(null);
  const [direction, setDirection] = useState<PlateLogDirection>("unknown");
  const [sourceType, setSourceType] = useState<PlateLogSourceType>("manual");

  const loadOptions = useCallback(async (signal?: AbortSignal) => {
    try {
      const [plateRows, cameraRows] = await Promise.all([
        carPlatesApi.list(signal),
        cameraOptionsApi.list(signal),
      ]);
      setPlates(plateRows);
      setCameras(cameraRows);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toastApiError(error, "خطا در دریافت اطلاعات کمکی لاگ‌های پلاک");
    }
  }, []);

  const fetchRows = useCallback<AGGridServerSideFetch<PlateLog>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    if (!isDerivedRequest) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const page = await plateLogsApi.listPage({
        skip: request.skip,
        limit: request.limit,
        search: request.quickFilter,
        signal: request.signal,
      });
      const normalizedRows = page.items.map(normalizePlateLog);
      if (!isDerivedRequest) {
        setRows(normalizedRows);
        setTotalRows(page.total);
      }
      return { rows: normalizedRows, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      const message = error instanceof Error ? error.message : "خطا در دریافت لاگ‌های پلاک";
      if (!isDerivedRequest) {
        setLoadError(message);
        toastError(message, "خطا");
      }
      throw error;
    } finally {
      if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
    }
  }, []);

  const refreshRows = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
    await loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    const controller = new AbortController();
    void loadOptions(controller.signal);
    return () => controller.abort();
  }, [loadOptions]);

  const plateById = useMemo(() => new Map(plates.map((plate) => [plate.id, plate])), [plates]);
  const cameraById = useMemo(() => buildCameraLogLookup(cameras), [cameras]);

  const openCreate = () => {
    if (!canCreate) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    setEditing(null);
    setSelectedPlateId("");
    setPlateNumber("");
    setSelectedCameraId(cameras[0]?.id ?? null);
    setDirection("unknown");
    setSourceType("manual");
    setModalOpen(true);
  };

  const openEdit = useCallback(
    (row: PlateLog) => {
      if (!canEdit) {
        toastError(adminOnlyMessage, "دسترسی محدود");
        return;
      }
      setEditing(row);
      setSelectedPlateId(row.plate_id ? String(row.plate_id) : "");
      setPlateNumber(getPlateNumber(row));
      setSelectedCameraId(resolveCameraRecordId(cameras, row.camera_id));
      setDirection(row.direction);
      setSourceType(row.source_type);
      setModalOpen(true);
    },
    [cameras, canEdit],
  );

  const handleDelete = useCallback(
    async (row: PlateLog) => {
      if (!canDelete) {
        toastError(superuserOnlyMessage, "دسترسی محدود");
        return;
      }
      const confirmed = await showAppAlert({
        type: "warning",
        title: "حذف لاگ تشخیص پلاک",
        message: `لاگ پلاک «${getPlateNumber(row) || "—"}» با شناسه ${row.id} حذف شود؟`,
        confirmText: "حذف",
        cancelText: "انصراف",
        showCancel: true,
      });
      if (!confirmed) return;

      try {
        await plateLogsApi.remove(row.id);
        await refreshRows();
        await alertSuccess("لاگ تشخیص پلاک با موفقیت حذف شد.", "حذف موفق");
      } catch (error) {
        toastApiError(error, "خطا در حذف لاگ پلاک");
      }
    },
    [canDelete, refreshRows],
  );

  const mediaRenderer = useCallback((value?: string | null, title = "مشاهده رسانه") => {
    const url = resolveMediaPath(value);
    if (!url) return <span>—</span>;
    return (
      <a className={styles.mediaLink} href={url} target="_blank" rel="noreferrer" title={title} aria-label={title}>
        <ExternalLink size={17} />
      </a>
    );
  }, []);

  const columns = useMemo<AGGridColumn<PlateLog>[]>(
    () => [
      {
        field: "plate_full_number",
        headerName: "شماره کامل پلاک",
        width: 292,
        minWidth: 282,
        filter: "agSetColumnFilter",
        valueGetter: ({ data }) => getPlateNumber(data),
        cellRenderer: ({ value, data }) => (
          <IranianPlate
            value={String(value ?? "")}
            registeredPlate={data?.plate_id ? (plateById.get(data.plate_id) ?? null) : null}
          />
        ),
        filterParams: {
          // The Set Filter keeps the canonical raw plate value for filtering,
          // but renders every option with the exact Iranian plate UI.
          textFormatter: normalizeIranianPlateSearch,
          cellRenderer: ({ value }: { value?: unknown }) => (
            <IranianPlateFilterOption value={value} />
          ),
        },
        cellStyle: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          direction: "ltr",
          paddingRight: 6,
          paddingLeft: 6,
        },
      },
      {
        field: "plate_id",
        headerName: "پلاک ثبت‌شده",
        width: 292,
        minWidth: 282,
        valueGetter: ({ data }) => (data?.plate_id ? (plateById.get(data.plate_id)?.formatted_plate ?? `شناسه ${data.plate_id}`) : "ثبت‌نشده"),
        cellRenderer: ({ data }) => {
          const registeredPlate = data?.plate_id ? plateById.get(data.plate_id) : undefined;
          if (!registeredPlate) return <span>ثبت‌نشده</span>;
          return <IranianPlate value={registeredPlate.formatted_plate} registeredPlate={registeredPlate} />;
        },
        cellStyle: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          direction: "ltr",
          paddingRight: 6,
          paddingLeft: 6,
        },
      },
      {
        field: "detection_time",
        headerName: "زمان تشخیص",
        minWidth: 190,
        fieldType: "jalaliDate",
        valueFormatter: ({ value }) => formatDateTime(String(value ?? "")),
      },
      {
        field: "camera_id",
        headerName: "دوربین",
        minWidth: 150,
        valueGetter: ({ data }) => (data ? (cameraById.get(data.camera_id) ? getCameraLabel(cameraById.get(data.camera_id)!) : `دوربین ${data.camera_id}`) : "—"),
      },
      {
        field: "confidence",
        headerName: "اطمینان",
        minWidth: 105,
        fieldType: "number",
        // Backend stores 0..1, while the table displays 0..100%.
        // Returning the displayed percentage here keeps the local number filter
        // aligned with what the user actually sees.
        valueGetter: ({ data }) =>
          typeof data?.confidence === "number"
            ? Math.round(data.confidence * 1000) / 10
            : null,
        valueFormatter: ({ value }) =>
          typeof value === "number"
            ? `${value.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪`
            : "—",
        filterParams: {
          numberParser: parseLocalizedPercentFilter,
        },
      },
      {
        field: "direction",
        headerName: "جهت تردد",
        minWidth: 110,
        cellRenderer: ({ value }) => {
          const direction = String(value) as PlateLogDirection;
          const className = direction === "entry" ? styles.badgeSuccess : direction === "exit" ? styles.badgeInfo : styles.badgeNeutral;
          return <span className={`${styles.badge} ${className}`}>{directionLabels[direction] ?? direction}</span>;
        },
      },
      {
        field: "source_type",
        headerName: "منبع ثبت",
        minWidth: 110,
        valueFormatter: ({ value }) => sourceLabels[value as PlateLogSourceType] ?? String(value ?? "—"),
      },
      {
        field: "is_verified",
        headerName: "تأیید",
        minWidth: 105,
        cellRenderer: ({ value }) => <span className={`${styles.badge} ${value ? styles.badgeSuccess : styles.badgeWarning}`}>{value ? "تأییدشده" : "تأییدنشده"}</span>,
      },
      {
        field: "plate_crop_path",
        headerName: "برش پلاک",
        width: 110,
        sortable: false,
        filter: false,
        cellRenderer: ({ value }) => mediaRenderer(String(value || ""), "مشاهده برش پلاک"),
      },
      { field: "notes", headerName: "یادداشت", minWidth: 180, tooltipField: "notes", valueFormatter: ({ value }) => String(value || "—") },
      {
        field: "actions",
        headerName: "عملیات",
        width: 112,
        pinned: "left",
        sortable: false,
        filter: false,
        enableRowGroup: false,
        cellRenderer: ({ data }) =>
          data ? (
            <TableActionGroup>
              {canEdit && <TableActionButton action="edit" label="ویرایش و تأیید" onClick={() => openEdit(data)} title="ویرایش و تأیید" />}
              {canDelete && <TableActionButton action="delete" onClick={() => void handleDelete(data)} title="حذف" />}
              {!canEdit && !canDelete && <span style={{ color: "var(--text-muted)", fontSize: "var(--app-font-size-sm)" }}>فقط مشاهده</span>}
            </TableActionGroup>
          ) : null,
      },
    ],
    [cameraById, canDelete, canEdit, handleDelete, mediaRenderer, openEdit, plateById],
  );

  const handlePlateSelection = (value: string) => {
    setSelectedPlateId(value);
    const id = Number(value);
    if (Number.isFinite(id) && plateById.has(id)) {
      setPlateNumber(plateById.get(id)?.normalized_plate ?? "");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editing ? !canEdit : !canCreate) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "").trim();
    const detectionLocal = read("detection_time");
    const confidenceRaw = read("confidence");
    const plateId = selectedPlateId ? Number(selectedPlateId) : null;

    if (!plateNumber.trim()) {
      toastError("شماره کامل پلاک الزامی است.", "اطلاعات ناقص");
      return;
    }
    if (!detectionLocal) {
      toastError("زمان تشخیص الزامی است.", "اطلاعات ناقص");
      return;
    }
    if (!selectedCameraId) {
      toastError("انتخاب دوربین الزامی است.", "اطلاعات ناقص");
      return;
    }
    const selectedCamera = cameras.find((camera) => camera.id === selectedCameraId) ?? null;
    if (!selectedCamera) {
      toastError("دوربین انتخاب‌شده در فهرست منابع فعال پیدا نشد.", "اطلاعات نامعتبر");
      return;
    }
    const confidence = confidenceRaw ? Number(confidenceRaw) : null;
    if (confidence !== null && (!Number.isFinite(confidence) || confidence < 0 || confidence > 1)) {
      toastError("میزان اطمینان باید عددی بین صفر و یک باشد.", "مقدار نامعتبر");
      return;
    }

    const payload: PlateLogPayload = {
      plate_id: plateId && Number.isFinite(plateId) ? plateId : null,
      plate_full_number: plateNumber.trim(),
      raw_plate_text: read("raw_plate_text") || null,
      detection_time: fromTehranDateTimeLocal(detectionLocal),
      camera_id: cameraLogSourceKey(selectedCamera),
      confidence,
      direction: read("direction") as PlateLogDirection,
      source_type: (editing?.source_type ?? read("source_type")) as PlateLogSourceType,
      snapshot_path: read("snapshot_path") || null,
      video_url: read("video_url") || null,
      plate_crop_path: read("plate_crop_path") || null,
      notes: read("notes") || null,
    };

    setSubmitting(true);
    try {
      if (editing) {
        await plateLogsApi.update(editing.id, {
          plate_id: payload.plate_id,
          plate_full_number: payload.plate_full_number,
          raw_plate_text: payload.raw_plate_text,
          detection_time: payload.detection_time,
          camera_id: payload.camera_id,
          confidence: payload.confidence,
          direction: payload.direction,
          snapshot_path: payload.snapshot_path,
          video_url: payload.video_url,
          plate_crop_path: payload.plate_crop_path,
          notes: payload.notes,
          is_verified: data.get("is_verified") === "on",
        });
        await refreshRows();
        toastSuccess("لاگ تشخیص پلاک با موفقیت ویرایش شد.", "ویرایش موفق");
      } else {
        await plateLogsApi.create(payload);
        await refreshRows();
        toastSuccess("لاگ تشخیص پلاک با موفقیت ثبت شد.", "ثبت موفق");
      }
      setModalOpen(false);
      setEditing(null);
    } catch (error) {
      toastApiError(error, "خطا در ذخیره لاگ پلاک");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title="لاگ‌های تشخیص پلاک" subtitle="مشاهده و مدیریت رویدادهای پلاک ثبت‌شده توسط دوربین‌ها">
      <div className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.heroIcon}>
              <ClipboardList size={23} />
            </span>
            <div>
              <h1>لاگ‌های تشخیص پلاک</h1>
              <p>نمایش زمان تشخیص، دوربین، میزان اطمینان، جهت تردد و تصاویر مرتبط</p>
            </div>
          </div>
          <div className={styles.heroActions}>
            <button type="button" className={styles.secondaryButton} onClick={() => void refreshRows()} disabled={loading}>
              <RefreshCw size={16} /> بروزرسانی
            </button>
            {canCreate && <button type="button" className={styles.primaryButton} onClick={openCreate} title="ثبت لاگ دستی">
              <Plus size={17} /> ثبت لاگ دستی
            </button>}
          </div>
        </section>

        <section className={styles.gridCard}>
          <AGGridTable<PlateLog>
            data={rows}
            columns={columns}
            loading={loading}
            error={loadError}
            title="لاگ‌های تشخیص پلاک"
            description={`${totalRows.toLocaleString("fa-IR")} رویداد — برای مشاهده جزئیات روی ردیف کلیک کنید`}
            lang="fa"
            withSearch
            withPagination
            pageSize={50}
            rowModelType="serverSide"
            serverSideFetch={fetchRows}
            serverSideOptions={{
              pageSize: 50,
              maxPageSize: 500,
              setFilterValuesMode: "loaded",
              gridOperationsMode: "loaded",
              quickFilterMode: "loaded",
            }}
            serverSideRefreshKey={serverSideRefreshKey}
            estimatedRowCount={totalRows}
            cacheBlockSize={50}
            maxBlocksInCache={2}
            pageSizeOptions={[10, 20, 50, 100]}
            withRefresh
            onRefresh={refreshRows}
            withColumnFit
            withSidebar
            withGrouping
            withExcelExport
            withCsvExport
            withStats={false}
            withSelection={false}
            minGridHeight={520}
            rowHeight={54}
            headerHeight={36}
            getRowId={(row) => row.id}
            onRowClick={(row) => setSelectedLogDetail(row)}
            storageKey="plate-logs-grid-v2"
            autoPersistColumnState
            autoRestoreColumnState
            themeMode={isDark ? "dark" : "light"}
            visualDensity="compact"
            designVariant="minimal"
            showGridWhenEmpty
          />
        </section>
      </div>

      {selectedLogDetail && <LogDetailModal isOpen log={selectedLogDetail} logKind="plate" onClose={() => setSelectedLogDetail(null)} title="جزئیات کامل لاگ پلاک" />}

      {modalOpen && (
        <ManagementModal
          key={editing?.id ?? "create"}
          open
          title={editing ? buildEditModalTitle("لاگ تشخیص پلاک", [getPlateNumber(editing), editing.plate_id ? plateById.get(editing.plate_id)?.formatted_plate : null], editing.id) : "ثبت دستی لاگ پلاک"}
          description={editing ? "اطلاعات رویداد و وضعیت تأیید را اصلاح کنید." : "این فرم یک رویداد دستی را با زمان محلی تهران ثبت می‌کند."}
          submitLabel={editing ? "ذخیره تغییرات" : "ثبت لاگ"}
          submitting={submitting}
          onClose={() => {
            if (submitting) return;
            setModalOpen(false);
            setEditing(null);
          }}
          onSubmit={handleSubmit}
          wide
        >
          <div className={`${styles.formGrid} ${styles.formGridThree}`}>
            <div className={styles.field}>
              <label>پلاک ثبت‌شده</label>
              <ComboBox<string>
                options={[{ value: "", label: "انتخاب پلاک" }, ...plates.map((plate) => ({ value: String(plate.id), label: `${plate.formatted_plate} — ${plate.owner_name}` }))]}
                value={selectedPlateId}
                onChange={handlePlateSelection}
                placeholder="انتخاب پلاک ثبت‌شده"
                ariaLabel="پلاک ثبت‌شده"
              />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>شماره کامل پلاک</label>
              <input name="plate_full_number" value={plateNumber} onChange={(event) => setPlateNumber(event.target.value)} maxLength={32} required dir="ltr" />
            </div>
            <div className={styles.field}>
              <label>متن خام تشخیص</label>
              <input name="raw_plate_text" maxLength={64} defaultValue={editing?.raw_plate_text ?? ""} dir="ltr" />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>زمان تشخیص</label>
              <DateTime24Input name="detection_time" defaultValue={toDateTimeLocal(editing?.detection_time)} required dateAriaLabel="تاریخ تشخیص" timeAriaLabel="ساعت تشخیص به فرمت ۲۴ ساعته" />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>دوربین</label>
              <ComboBox<number>
                options={cameras.map((camera) => ({ value: camera.id, label: getCameraLabel(camera) }))}
                value={selectedCameraId}
                onChange={setSelectedCameraId}
                placeholder="انتخاب دوربین"
                required
                ariaLabel="دوربین"
              />
            </div>
            <div className={styles.field}>
              <label>میزان اطمینان</label>
              <input name="confidence" type="number" min={0} max={1} step="0.01" defaultValue={editing?.confidence ?? ""} placeholder="0.95" />
              <small>مقدار بین صفر و یک؛ مثال: 0.95</small>
            </div>
            <div className={styles.field}>
              <label>جهت تردد</label>
              <ComboBox<PlateLogDirection>
                name="direction"
                options={Object.entries(directionLabels).map(([value, label]) => ({ value: value as PlateLogDirection, label }))}
                value={direction}
                onChange={setDirection}
                searchable={false}
                ariaLabel="جهت تردد"
              />
            </div>
            {!editing && (
              <div className={styles.field}>
                <label>نوع منبع</label>
                <ComboBox<PlateLogSourceType>
                  name="source_type"
                  options={Object.entries(sourceLabels).map(([value, label]) => ({ value: value as PlateLogSourceType, label }))}
                  value={sourceType}
                  onChange={setSourceType}
                  searchable={false}
                  ariaLabel="نوع منبع"
                />
              </div>
            )}
            <div className={styles.field}>
              <label>مسیر تصویر لحظه‌ای</label>
              <input name="snapshot_path" maxLength={512} defaultValue={editing?.snapshot_path ?? ""} dir="ltr" />
            </div>
            <div className={styles.field}>
              <label>مسیر تصویر برش پلاک</label>
              <input name="plate_crop_path" maxLength={512} defaultValue={editing?.plate_crop_path ?? ""} dir="ltr" />
            </div>
            <div className={styles.field}>
              <label>مسیر ویدیو</label>
              <input name="video_url" maxLength={512} defaultValue={editing?.video_url ?? ""} dir="ltr" />
            </div>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label>یادداشت</label>
              <textarea name="notes" defaultValue={editing?.notes ?? ""} />
            </div>
            {editing && (
              <label className={styles.checkboxCard}>
                <input name="is_verified" type="checkbox" defaultChecked={editing.is_verified} /> لاگ تأیید شده است
              </label>
            )}
          </div>
        </ManagementModal>
      )}
    </Layout>
  );
}