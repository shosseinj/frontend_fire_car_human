"use client";

import { ExternalLink, Flame, LoaderCircle, Plus, RefreshCw, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import ComboBox from "../components/ui/ComboBox";
import PersianDatePicker from "../components/ui/PersianDatePicker";
import { TableActionButton, TableActionGroup } from "../components/ui/TableActionButton";
import styles from "../components/management/management.module.css";
import { cameraOptionsApi, fireLogsApi } from "../services/vehicleManagementApi";
import type { CameraOption, FireLog, FireLogHazardType, FireLogListFilters, FireLogPayload, FireLogSeverity } from "../types/vehicleManagement";
import { useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { alertSuccess, showAppAlert, toastApiError, toastError, toastSuccess } from "../utils/alerts";
import { adminOnlyMessage, canCreateFireLogs, canManageFireLogs, superuserOnlyMessage } from "../utils/permissions";
import { resolveMediaPath } from "../utils/logMedia";
import { buildCameraLogLookup, cameraLogSourceKey, resolveCameraRecordId } from "../utils/cameraLogSelection";
import { FIRE_HAZARD_LABELS, FIRE_SEVERITY_LABELS, formatFireLogDate, formatFireLogDateTime, formatFireLogTime, jalaliLocalToTimezoneIso, normalizeFireLogMediaUrl, parseFireLogConfidence, toJalaliDateValue, toTehranTimeValue } from "./fireLogUtils";

const LogDetailModal = dynamic(() => import("../components/modals/LogDetailModal"), { ssr: false });
const ManagementModal = dynamic(() => import("../components/management/ManagementModal"), { ssr: false });

const getCameraLabel = (camera: CameraOption) => camera.camera_name?.trim() || camera.name?.trim() || `دوربین ${camera.id}`;

export default function FireLogsPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const canCreate = canCreateFireLogs(user);
  const canManage = canManageFireLogs(user);
  const isDark = theme === "dark";

  const [rows, setRows] = useState<FireLog[]>([]);
  const [selectedLogDetail, setSelectedLogDetail] = useState<FireLog | null>(null);
  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<FireLogListFilters>({ limit: 500 });
  const hazardOptions = (Object.entries(FIRE_HAZARD_LABELS) as [FireLogHazardType, string][]).map(([value, label]) => ({ value, label }));
  const severityOptions = (Object.entries(FIRE_SEVERITY_LABELS) as [FireLogSeverity, string][]).map(([value, label]) => ({ value, label }));
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FireLog | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCameraId, setSelectedCameraId] = useState<number | null>(null);
  const [hazardType, setHazardType] = useState<FireLogHazardType>("fire");
  const [severity, setSeverity] = useState<FireLogSeverity>("medium");
  const [detectionDate, setDetectionDate] = useState(() => toJalaliDateValue());
  const [detectionTime, setDetectionTime] = useState(() => toTehranTimeValue());
  const mediaRequestsRef = useRef(new Set<string>());
  const [loadingMediaKeys, setLoadingMediaKeys] = useState<Set<string>>(() => new Set());

  const cameraById = useMemo(() => buildCameraLogLookup(cameras), [cameras]);

  const fetchRows = useCallback(async (filters: FireLogListFilters, signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fireLogsApi.list(filters, signal);
      setRows(data);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      const message = error instanceof Error ? error.message : "خطا در دریافت لاگ‌های حریق و دود";
      setRows([]);
      setLoadError(message);
      toastError(message, "خطا");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void cameraOptionsApi
      .list(controller.signal)
      .then(setCameras)
      .catch((error) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) toastApiError(error, "خطا در دریافت دوربین‌ها");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => void fetchRows({ skip: 0, limit: 500 }, controller.signal), 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const applyFilters = () => {
    setAppliedFilters({ skip: 0, limit: 500 });
  };

  const openCreate = () => {
    if (!canCreate) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    setEditing(null);
    setSelectedCameraId(cameras[0]?.id ?? null);
    setHazardType("fire");
    setSeverity("medium");
    setDetectionDate(toJalaliDateValue());
    setDetectionTime(toTehranTimeValue());
    setModalOpen(true);
  };

  const openEdit = useCallback(
    (row: FireLog) => {
      if (!canManage) {
        toastError(superuserOnlyMessage, "دسترسی محدود");
        return;
      }
      setEditing(row);
      setSelectedCameraId(resolveCameraRecordId(cameras, row.camera_id));
      setHazardType(row.hazard_type);
      setSeverity(row.severity);
      setDetectionDate(toJalaliDateValue(row.detection_time));
      setDetectionTime(toTehranTimeValue(row.detection_time));
      setModalOpen(true);
    },
    [cameras, canManage],
  );

  const handleDelete = useCallback(
    async (row: FireLog) => {
      if (!canManage) {
        toastError(superuserOnlyMessage, "دسترسی محدود");
        return;
      }
      const camera = cameraById.get(row.camera_id);
      const confirmed = await showAppAlert({
        type: "warning",
        title: "حذف لاگ حریق و دود",
        message: `رویداد «${FIRE_HAZARD_LABELS[row.hazard_type]}» دوربین «${camera ? getCameraLabel(camera) : row.camera_id}» در ${formatFireLogDateTime(row.detection_time)} حذف شود؟`,
        confirmText: "حذف",
        cancelText: "انصراف",
        showCancel: true,
      });
      if (!confirmed) return;
      try {
        const result = await fireLogsApi.remove(row.id);
        setRows((current) => current.filter((item) => item.id !== row.id));
        await alertSuccess(result.message || "لاگ حریق و دود با موفقیت حذف شد.", "حذف موفق");
      } catch (error) {
        toastApiError(error, "خطا در حذف لاگ حریق و دود");
      }
    },
    [cameraById, canManage],
  );

  const openMedia = useCallback(async (logId: number, kind: "snapshot" | "video", label: string) => {
    const requestKey = `${kind}:${logId}`;
    if (mediaRequestsRef.current.has(requestKey)) return;

    mediaRequestsRef.current.add(requestKey);
    setLoadingMediaKeys((current) => new Set(current).add(requestKey));

    const previewWindow = window.open("about:blank", "_blank");
    if (previewWindow) {
      previewWindow.opener = null;
      previewWindow.document.title = label;
      previewWindow.document.body.dir = "rtl";
      previewWindow.document.body.style.cssText = "margin:0;min-height:100vh;display:grid;place-items:center;background:#0f172a;color:#fff;font-family:sans-serif";
      previewWindow.document.body.textContent = `در حال دریافت ${label}…`;
    }

    let objectUrl: string | null = null;
    try {
      const blob = kind === "snapshot" ? await fireLogsApi.snapshot(logId) : await fireLogsApi.video(logId);
      objectUrl = URL.createObjectURL(blob);

      if (previewWindow && !previewWindow.closed) {
        previewWindow.location.replace(objectUrl);
      } else {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.target = "_blank";
        link.rel = "noreferrer";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      const urlToRevoke = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 5 * 60 * 1000);
      objectUrl = null;
    } catch (error) {
      if (previewWindow && !previewWindow.closed) previewWindow.close();
      toastApiError(error, `خطا در دریافت ${label}`);
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      mediaRequestsRef.current.delete(requestKey);
      setLoadingMediaKeys((current) => {
        const next = new Set(current);
        next.delete(requestKey);
        return next;
      });
    }
  }, []);

  const mediaRenderer = useCallback(
    (row: FireLog | undefined, kind: "snapshot" | "video", value?: string | null, label = "مشاهده رسانه") => {
      if (!row || !String(value ?? "").trim()) return <span>—</span>;
      const requestKey = `${kind}:${row.id}`;
      const isLoadingMedia = loadingMediaKeys.has(requestKey);
      return (
        <button
          type="button"
          className={styles.mediaLink}
          onClick={(event) => {
            event.stopPropagation();
            void openMedia(row.id, kind, label);
          }}
          disabled={isLoadingMedia}
          title={label}
          aria-label={label}
          aria-busy={isLoadingMedia}
          style={{ padding: 0, opacity: isLoadingMedia ? 0.55 : undefined, cursor: isLoadingMedia ? "wait" : undefined }}
        >
          {isLoadingMedia ? <LoaderCircle className={styles.spinner} size={17} /> : <ExternalLink size={17} />}
        </button>
      );
    },
    [loadingMediaKeys, openMedia],
  );

  const columns = useMemo<AGGridColumn<FireLog>[]>(() => {
    const baseColumns: AGGridColumn<FireLog>[] = [
      {
        field: "detection_date",
        headerName: "تاریخ تشخیص",
        minWidth: 145,
        fieldType: "jalaliDate",
        valueGetter: ({ data }) => data?.detection_time,
        valueFormatter: ({ value }) => formatFireLogDate(String(value ?? "")),
      },
      {
        field: "detection_clock",
        headerName: "ساعت تشخیص",
        minWidth: 120,
        valueGetter: ({ data }) => data?.detection_time,
        valueFormatter: ({ value }) => formatFireLogTime(String(value ?? "")),
      },
      {
        field: "camera_id",
        headerName: "دوربین",
        minWidth: 155,
        valueGetter: ({ data }) => (data ? (cameraById.get(data.camera_id) ? getCameraLabel(cameraById.get(data.camera_id)!) : `دوربین ${data.camera_id}`) : "—"),
      },
      {
        field: "hazard_type",
        headerName: "نوع خطر",
        minWidth: 135,
        cellRenderer: ({ value }) => {
          const hazard = value as FireLogHazardType;
          const className = hazard === "fire" ? styles.badgeDanger : hazard === "smoke" ? styles.badgeNeutral : styles.badgeWarning;
          return <span className={`${styles.badge} ${className}`}>{FIRE_HAZARD_LABELS[hazard] ?? String(value)}</span>;
        },
      },
      {
        field: "severity",
        headerName: "شدت",
        minWidth: 105,
        cellRenderer: ({ value }) => {
          const current = value as FireLogSeverity;
          const className = current === "high" ? styles.badgeDanger : current === "medium" ? styles.badgeWarning : styles.badgeSuccess;
          return <span className={`${styles.badge} ${className}`}>{FIRE_SEVERITY_LABELS[current] ?? String(value)}</span>;
        },
      },
      {
        field: "fire_confidence",
        headerName: "اطمینان حریق",
        minWidth: 115,
        fieldType: "number",
        valueFormatter: ({ value }) => (typeof value === "number" ? `${(value * 100).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪` : "—"),
      },
      {
        field: "smoke_confidence",
        headerName: "اطمینان دود",
        minWidth: 115,
        fieldType: "number",
        valueFormatter: ({ value }) => (typeof value === "number" ? `${(value * 100).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪` : "—"),
      },
      { field: "snapshot_url", headerName: "تصویر لحظه‌ای", width: 120, sortable: false, filter: false, cellRenderer: ({ data, value }) => mediaRenderer(data, "snapshot", String(value || ""), "مشاهده تصویر لحظه‌ای") },
      { field: "thumbnail_url", headerName: "تصویر بندانگشتی", width: 125, sortable: false, filter: false, cellRenderer: ({ data, value }) => mediaRenderer(data, "snapshot", String(value || ""), "مشاهده تصویر بندانگشتی") },
      { field: "video_url", headerName: "ویدیو", width: 95, sortable: false, filter: false, cellRenderer: ({ data, value }) => mediaRenderer(data, "video", String(value || ""), "مشاهده ویدیو") },
      { field: "created_at", headerName: "زمان ثبت", minWidth: 175, fieldType: "jalaliDate", valueFormatter: ({ value }) => formatFireLogDateTime(String(value ?? "")) },
      { field: "updated_at", headerName: "آخرین ویرایش", minWidth: 175, fieldType: "jalaliDate", valueFormatter: ({ value }) => formatFireLogDateTime(String(value ?? "")) },
    ];
    if (canManage) {
      baseColumns.push({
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
              <TableActionButton action="edit" onClick={() => openEdit(data)} title="ویرایش" />
              <TableActionButton action="delete" onClick={() => void handleDelete(data)} title="حذف" />
            </TableActionGroup>
          ) : null,
      });
    }
    return baseColumns;
  }, [cameraById, canManage, handleDelete, mediaRenderer, openEdit]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editing ? !canManage : !canCreate) {
      toastError(editing ? superuserOnlyMessage : adminOnlyMessage, "دسترسی محدود");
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

    const form = new FormData(event.currentTarget);
    let fire_confidence: number | null = null;
    let smoke_confidence: number | null = null;
    try {
      if (hazardType !== "smoke") {
        fire_confidence = parseFireLogConfidence(String(form.get("fire_confidence") ?? ""));
      }
      if (hazardType !== "fire") {
        smoke_confidence = parseFireLogConfidence(String(form.get("smoke_confidence") ?? ""));
      }
    } catch (error) {
      toastError(error instanceof Error ? error.message : "میزان اطمینان معتبر نیست.", "مقدار نامعتبر");
      return;
    }
    if (hazardType !== "smoke" && fire_confidence === null) {
      toastError("میزان اطمینان حریق الزامی است.", "اطلاعات ناقص");
      return;
    }
    if (hazardType !== "fire" && smoke_confidence === null) {
      toastError("میزان اطمینان دود الزامی است.", "اطلاعات ناقص");
      return;
    }

    let detectionIso: string;
    try {
      detectionIso = jalaliLocalToTimezoneIso(detectionDate, detectionTime);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "زمان تشخیص معتبر نیست.", "زمان نامعتبر");
      return;
    }

    const payload: FireLogPayload = {
      detection_time: detectionIso,
      camera_id: cameraLogSourceKey(selectedCamera),
      hazard_type: hazardType,
      severity,
      fire_confidence,
      smoke_confidence,
      snapshot_url: normalizeFireLogMediaUrl(form.get("snapshot_url")),
      video_url: normalizeFireLogMediaUrl(form.get("video_url")),
    };

    setSubmitting(true);
    try {
      if (editing) {
        const updated = await fireLogsApi.update(editing.id, payload);
        setRows((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        toastSuccess("لاگ حریق و دود با موفقیت ویرایش شد.", "ویرایش موفق");
      } else {
        const created = await fireLogsApi.create(payload);
        setRows((current) => [created, ...current]);
        toastSuccess("لاگ حریق و دود با موفقیت ثبت شد.", "ثبت موفق");
      }
      setModalOpen(false);
      setEditing(null);
    } catch (error) {
      toastApiError(error, "خطا در ذخیره لاگ حریق و دود");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title="لاگ‌های تشخیص حریق و دود" subtitle="مشاهده و مدیریت رویدادهای حریق و دود ثبت‌شده توسط دوربین‌ها">
      <div className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.heroIcon}>
              <Flame size={23} />
            </span>
            <div>
              <h1>لاگ‌های تشخیص حریق و دود</h1>
              <p>زمان تشخیص، دوربین، نوع خطر، شدت، میزان اطمینان و رسانه‌های رویداد</p>
            </div>
          </div>
          <div className={styles.heroActions}>
            <button type="button" className={styles.secondaryButton} onClick={() => void fetchRows({ skip: 0, limit: 500 })} disabled={loading}>
              <RefreshCw size={16} /> بروزرسانی
            </button>
            {canCreate ? (
              <button type="button" className={styles.primaryButton} onClick={openCreate}>
                <Plus size={17} /> ثبت رویداد
              </button>
            ) : null}
          </div>
        </section>

        <section className={styles.gridCard}>
          <AGGridTable<FireLog>
            data={rows}
            columns={columns}
            loading={loading}
            error={loadError}
            title="لاگ‌های حریق و دود"
            description={`${rows.length.toLocaleString("fa-IR")} رویداد بارگذاری‌شده — برای مشاهده جزئیات روی ردیف کلیک کنید`}
            lang="fa"
            withSearch
            withPagination
            pageSize={50}
            pageSizeOptions={[10, 20, 50, 100]}
            withRefresh
            onRefresh={() => fetchRows(appliedFilters)}
            withColumnFit
            withSidebar
            withGrouping
            withExcelExport
            withCsvExport
            withStats={false}
            withSelection={false}
            minGridHeight={520}
            rowHeight={43}
            headerHeight={36}
            getRowId={(row) => row.id}
            onRowClick={(row) => setSelectedLogDetail(row)}
            storageKey="fire-logs-grid"
            autoPersistColumnState
            autoRestoreColumnState
            themeMode={isDark ? "dark" : "light"}
            visualDensity="compact"
            designVariant="minimal"
            showGridWhenEmpty
          />
        </section>
      </div>

      {selectedLogDetail && <LogDetailModal isOpen log={selectedLogDetail} logKind="fire_smoke" onClose={() => setSelectedLogDetail(null)} title="جزئیات کامل لاگ حریق و دود" />}

      {modalOpen && (
        <ManagementModal
          key={editing?.id ?? "create"}
          open
          title={editing ? "ویرایش لاگ حریق و دود" : "ثبت لاگ حریق و دود"}
          description={editing ? "اطلاعات رویداد انتخاب‌شده را اصلاح کنید." : "رویداد تشخیص را با تاریخ و ساعت محلی ثبت کنید."}
          submitLabel={editing ? "ذخیره تغییرات" : "ثبت رویداد"}
          submitting={submitting}
          onClose={() => !submitting && setModalOpen(false)}
          onSubmit={handleSubmit}
          wide
        >
          <div className={`${styles.formGrid} ${styles.formGridThree}`}>
            <div className={styles.field}>
              <label className={styles.required}>تاریخ تشخیص</label>
              <PersianDatePicker value={detectionDate} onChange={setDetectionDate} placeholder="انتخاب تاریخ" />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>ساعت تشخیص</label>
              <input type="time" value={detectionTime} onChange={(event) => setDetectionTime(event.target.value)} required />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>دوربین</label>
              <ComboBox<number> options={cameras.map((camera) => ({ value: camera.id, label: getCameraLabel(camera) }))} value={selectedCameraId} onChange={setSelectedCameraId} placeholder="انتخاب دوربین" required ariaLabel="دوربین" />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>نوع خطر</label>
              <ComboBox<FireLogHazardType> options={hazardOptions} value={hazardType} onChange={setHazardType} searchable={false} ariaLabel="نوع خطر" />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>شدت خطر</label>
              <ComboBox<FireLogSeverity> options={severityOptions} value={severity} onChange={setSeverity} searchable={false} ariaLabel="شدت خطر" />
            </div>
            {hazardType !== "smoke" && (
              <div className={styles.field}>
                <label className={styles.required}>میزان اطمینان حریق</label>
                <input name="fire_confidence" type="number" min={0} max={1} step="0.01" defaultValue={editing?.fire_confidence ?? ""} placeholder="0.87" required />
                <small>عدد بین صفر و یک؛ در جدول به درصد نمایش داده می‌شود.</small>
              </div>
            )}
            {hazardType !== "fire" && (
              <div className={styles.field}>
                <label className={styles.required}>میزان اطمینان دود</label>
                <input name="smoke_confidence" type="number" min={0} max={1} step="0.01" defaultValue={editing?.smoke_confidence ?? ""} placeholder="0.87" required />
                <small>عدد بین صفر و یک؛ در جدول به درصد نمایش داده می‌شود.</small>
              </div>
            )}
            <div className={styles.field}>
              <label>آدرس تصویر لحظه‌ای</label>
              <input name="snapshot_url" maxLength={512} defaultValue={editing?.snapshot_url ?? ""} dir="ltr" placeholder="/media/fire/snapshot.jpg" />
            </div>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label>آدرس ویدیو</label>
              <input name="video_url" maxLength={512} defaultValue={editing?.video_url ?? ""} dir="ltr" placeholder="/media/fire/event.mp4" />
            </div>
          </div>
        </ManagementModal>
      )}
    </Layout>
  );
}
