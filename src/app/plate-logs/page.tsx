"use client";

import { ClipboardList, ExternalLink, Plus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import ComboBox from "../components/ui/ComboBox";
import DateTime24Input from "../components/ui/DateTime24Input";
import { TableActionButton, TableActionGroup } from "../components/ui/TableActionButton";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import styles from "../components/management/management.module.css";
import { cameraOptionsApi, carPlatesApi, plateLogsApi } from "../services/vehicleManagementApi";
import type { CameraOption, CarPlate, PlateLog, PlateLogDirection, PlateLogPayload, PlateLogSourceType } from "../types/vehicleManagement";
import { useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { adminOnlyMessage, canCreatePlateLogs, canManagePlateLogs, superuserOnlyMessage } from "../utils/permissions";
import { alertSuccess, showAppAlert, toastApiError, toastError, toastSuccess } from "../utils/alerts";
import { buildEditModalTitle } from "../utils/editModalTitle";
import { resolveMediaPath } from "../utils/logMedia";
import { buildCameraLogLookup, cameraLogSourceKey, resolveCameraRecordId } from "../utils/cameraLogSelection";
import {
  getPlateLogNumber,
  normalizeIranianPlateSearch,
  parseIranianPlate,
  toPersianPlateDigits,
} from "../utils/plateLog";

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

const PLATE_LOG_PAGE_SIZE = 20;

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

type IranianPlateProps = {
  value?: string | null;
  compact?: boolean;
};

const IranianPlate = ({ value, compact = false }: IranianPlateProps) => {
  const parsed = parseIranianPlate(value);
  const accessibleValue = String(value ?? "").trim();

  if (!parsed) {
    return (
      <span
        dir="ltr"
        title={accessibleValue || undefined}
        style={{
          display: "inline-flex",
          minWidth: compact ? 132 : 150,
          minHeight: compact ? 26 : 30,
          alignItems: "center",
          justifyContent: "center",
          padding: "2px 10px",
          border: "2px solid #202020",
          borderRadius: 5,
          background: "#fff",
          color: "#111",
          fontFamily: "Vazirmatn, IRANSans, Tahoma, sans-serif",
          fontSize: compact ? 13 : 16,
          fontWeight: 900,
          letterSpacing: "0.04em",
          boxSizing: "border-box",
        }}
      >
        {accessibleValue ? toPersianPlateDigits(accessibleValue) : "—"}
      </span>
    );
  }

  const numberStyle: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    color: "#111",
    fontFamily: "Vazirmatn, IRANSans, Tahoma, sans-serif",
    fontSize: compact ? 14 : 18,
    fontWeight: 950,
    lineHeight: 1,
    whiteSpace: "nowrap" as const,
  };

  return (
    <span
      dir="ltr"
      role="img"
      aria-label={`پلاک ایران ${accessibleValue}`}
      title={accessibleValue}
      style={{
        display: "inline-flex",
        width: compact ? 174 : 238,
        height: compact ? 28 : 34,
        alignItems: "stretch",
        overflow: "hidden",
        border: "2px solid #171717",
        borderRadius: 5,
        background: "#fff",
        boxShadow: "0 1px 2px rgba(0, 0, 0, 0.18), inset 0 0 0 1px rgba(0, 0, 0, 0.08)",
        boxSizing: "border-box",
        userSelect: "none",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: "relative",
          display: "inline-flex",
          width: compact ? 23 : 29,
          flex: compact ? "0 0 23px" : "0 0 29px",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-end",
          paddingBottom: compact ? 2 : 3,
          background: "#1555a3",
          color: "#fff",
          fontFamily: "Arial, sans-serif",
          fontSize: compact ? 6 : 8,
          fontWeight: 800,
          lineHeight: 1,
          boxSizing: "border-box",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: compact ? 3 : 4,
            left: compact ? 5 : 7,
            width: compact ? 12 : 15,
            height: compact ? 7 : 8,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.7)",
            background: "#fff",
            boxSizing: "border-box",
          }}
        >
          <span style={{ display: "block", height: "33.33%", background: "#239f40" }} />
          <span style={{ display: "block", height: "33.33%", background: "#fff" }} />
          <span style={{ display: "block", height: "33.33%", background: "#da0000" }} />
        </span>
        IR
      </span>

      <span style={{ ...numberStyle, width: compact ? 34 : 47, flex: compact ? "0 0 34px" : "0 0 47px" }}>{toPersianPlateDigits(parsed.left)}</span>
      <span style={{ ...numberStyle, width: compact ? 24 : 31, flex: compact ? "0 0 24px" : "0 0 31px", fontSize: compact ? 13 : 17 }}>{parsed.letter}</span>
      <span style={{ ...numberStyle, width: compact ? 48 : 68, flex: compact ? "0 0 48px" : "0 0 68px" }}>{toPersianPlateDigits(parsed.middle)}</span>

      <span
        aria-hidden="true"
        style={{
          display: "inline-flex",
          minWidth: compact ? 43 : 59,
          flex: compact ? "1 1 43px" : "1 1 59px",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          borderLeft: "2px solid #202020",
          color: "#111",
          fontFamily: "Vazirmatn, IRANSans, Tahoma, sans-serif",
          boxSizing: "border-box",
        }}
      >
        <span style={{ marginBottom: 1, fontSize: compact ? 6 : 8, fontWeight: 800, lineHeight: 1 }}>ایران</span>
        <span style={{ fontSize: compact ? 12 : 16, fontWeight: 950, lineHeight: 1 }}>{toPersianPlateDigits(parsed.region)}</span>
      </span>
    </span>
  );
};

export default function PlateLogsPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canCreate = canCreatePlateLogs(user);
  const canManage = canManagePlateLogs(user);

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
  const optionsLoadStartedRef = useRef(false);
  const optionsAbortRef = useRef<AbortController | null>(null);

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

  const startOptionLoad = useCallback(() => {
    if (optionsLoadStartedRef.current) return;
    optionsLoadStartedRef.current = true;
    const controller = new AbortController();
    optionsAbortRef.current = controller;
    void loadOptions(controller.signal);
  }, [loadOptions]);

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
      const normalizedRows = page.items;
      if (!isDerivedRequest) {
        setRows(normalizedRows);
        setTotalRows(page.total);
        // Let the first visible Plate Logs block win the network/JSON parsing
        // race. Auxiliary plate/camera option lists are only needed for labels
        // and the edit/create form, so start them after the first grid response.
        window.setTimeout(startOptionLoad, 0);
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
  }, [startOptionLoad]);

  const refreshRows = useCallback(async () => {
    // Refreshing the log table must stay lightweight. Camera/registered-plate
    // option lists are auxiliary data and do not need to be re-fetched on
    // every table refresh.
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => () => {
    optionsAbortRef.current?.abort();
    optionsAbortRef.current = null;
  }, []);

  const plateById = useMemo(() => new Map(plates.map((plate) => [plate.id, plate])), [plates]);
  const cameraById = useMemo(() => buildCameraLogLookup(cameras), [cameras]);

  const openCreate = () => {
    if (!canCreate) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    startOptionLoad();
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
      if (!canManage) {
        toastError(superuserOnlyMessage, "دسترسی محدود");
        return;
      }
      setEditing(row);
      setSelectedPlateId(row.plate_id ? String(row.plate_id) : "");
      setPlateNumber(getPlateLogNumber(row));
      setSelectedCameraId(resolveCameraRecordId(cameras, row.camera_id));
      setDirection(row.direction);
      setSourceType(row.source_type);
      setModalOpen(true);
    },
    [cameras, canManage],
  );

  const handleDelete = useCallback(
    async (row: PlateLog) => {
      if (!canManage) {
        toastError(superuserOnlyMessage, "دسترسی محدود");
        return;
      }
      const confirmed = await showAppAlert({
        type: "warning",
        title: "حذف لاگ تشخیص پلاک",
        message: `لاگ پلاک «${getPlateLogNumber(row) || "—"}» با شناسه ${row.id} حذف شود؟`,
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
    [canManage, refreshRows],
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
        width: 270,
        minWidth: 260,
        valueGetter: ({ data }) => normalizeIranianPlateSearch(getPlateLogNumber(data)),
        cellRenderer: ({ data, value }) => (
          <IranianPlate value={data ? getPlateLogNumber(data) : String(value ?? "")} />
        ),
        filterParams: {
          textFormatter: normalizeIranianPlateSearch,
          cellRenderer: ({ value }: { value?: unknown }) => (
            <IranianPlate value={String(value ?? "")} compact />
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
        minWidth: 200,
        valueGetter: ({ data }) => (data?.plate_id ? (plateById.get(data.plate_id)?.formatted_plate ?? `شناسه ${data.plate_id}`) : "ثبت‌نشده"),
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
        // Backend stores confidence in the canonical 0..1 range while users see
        // percentages in this column. Filter on the same 0..100 value that is
        // displayed so entering 90 means 90%, not the impossible raw value 90.
        valueGetter: ({ data }) =>
          typeof data?.confidence === "number" ? data.confidence * 100 : null,
        valueFormatter: ({ value }) =>
          typeof value === "number"
            ? `${value.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪`
            : "—",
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
              <TableActionButton action="edit" label="ویرایش و تأیید" onClick={() => openEdit(data)} disabled={!canManage} title={canManage ? "ویرایش و تأیید" : superuserOnlyMessage} />
              <TableActionButton action="delete" onClick={() => void handleDelete(data)} disabled={!canManage} title={canManage ? "حذف" : superuserOnlyMessage} />
            </TableActionGroup>
          ) : null,
      },
    ],
    [cameraById, canManage, handleDelete, mediaRenderer, openEdit, plateById],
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
    if (editing ? !canManage : !canCreate) {
      toastError(editing ? superuserOnlyMessage : adminOnlyMessage, "دسترسی محدود");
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
            <button type="button" className={styles.primaryButton} onClick={openCreate} disabled={!canCreate} title={canCreate ? "ثبت لاگ دستی" : adminOnlyMessage}>
              <Plus size={17} /> ثبت لاگ دستی
            </button>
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
            pageSize={PLATE_LOG_PAGE_SIZE}
            rowModelType="serverSide"
            serverSideFetch={fetchRows}
            serverSideOptions={{
              pageSize: PLATE_LOG_PAGE_SIZE,
              maxPageSize: 500,
              derivedPageSize: 500,
              setFilterValuesMode: "loaded",
              gridOperationsMode: "complete",
            }}
            serverSideRefreshKey={serverSideRefreshKey}
            estimatedRowCount={totalRows}
            cacheBlockSize={PLATE_LOG_PAGE_SIZE}
            maxBlocksInCache={3}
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
            rowHeight={48}
            headerHeight={36}
            getRowId={(row) => row.id}
            onRowClick={(row) => setSelectedLogDetail(row)}
            storageKey="plate-logs-grid-v3"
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
          title={editing ? buildEditModalTitle("لاگ تشخیص پلاک", [getPlateLogNumber(editing), editing.plate_id ? plateById.get(editing.plate_id)?.formatted_plate : null], editing.id) : "ثبت دستی لاگ پلاک"}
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