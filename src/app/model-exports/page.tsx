"use client";

import { Boxes, Plus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import ComboBox from "../components/ui/ComboBox";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import { AccessDenied, PageLoading } from "../components/management/ManagementStates";
import styles from "../components/management/management.module.css";
import { modelExportsApi } from "../services/vehicleManagementApi";
import type { ModelExportJob } from "../types/vehicleManagement";
import { useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { canAccessModelExports } from "../utils/permissions";
import { toastApiError, toastError, toastSuccess } from "../utils/alerts";

const ManagementModal = dynamic(() => import("../components/management/ManagementModal"), { ssr: false });

const sourceLabels: Record<string, string> = {
  fire_smoke: "آتش و دود",
  vehicle_detector: "تشخیص خودرو",
  plate_detector: "تشخیص پلاک",
};

const stateLabels: Record<string, string> = {
  queued: "در صف",
  running: "در حال اجرا",
  completed: "موفق",
  completed_with_fallback: "موفق با خروجی جایگزین",
  failed: "ناموفق",
};


const modelExportDateTimeFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Tehran",
});

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return modelExportDateTimeFormatter.format(date);
};

const badgeClass = (state: string) => {
  if (state === "completed" || state === "completed_with_fallback") return `${styles.badge} ${styles.badgeSuccess}`;
  if (state === "failed") return `${styles.badge} ${styles.badgeDanger}`;
  if (state === "running") return `${styles.badge} ${styles.badgeInfo}`;
  return `${styles.badge} ${styles.badgeWarning}`;
};

export default function ModelExportsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canAccess = canAccessModelExports(user);

  const [rows, setRows] = useState<ModelExportJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sourceType, setSourceType] = useState("vehicle_detector");
  const [exportFormat, setExportFormat] = useState("engine_with_onnx");
  const [precision, setPrecision] = useState("fp_16");

  const fetchRows = useCallback(async (signal?: AbortSignal) => {
    if (!canAccess) return;
    setLoading(true);
    setLoadError(null);
    try {
      const payload = await modelExportsApi.list(signal);
      setRows(payload);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      const message = error instanceof Error ? error.message : "خطا در دریافت خروجی‌های مدل";
      setLoadError(message);
      setRows([]);
      toastError(message, "خطا");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [canAccess]);

  useEffect(() => {
    if (!canAccess) return;
    const controller = new AbortController();
    void fetchRows(controller.signal);
    return () => controller.abort();
  }, [canAccess, fetchRows]);

  useEffect(() => {
    if (!canAccess || !rows.some((row) => row.status === "queued" || row.status === "running")) return;
    const interval = window.setInterval(() => void fetchRows(), 5000);
    return () => window.clearInterval(interval);
  }, [canAccess, rows, fetchRows]);


  const columns = useMemo<AGGridColumn<ModelExportJob>[]>(() => [
    { field: "job_id", headerName: "شناسه", minWidth: 210 },
    {
      field: "status",
      headerName: "وضعیت",
      minWidth: 145,
      cellRenderer: ({ value }) => <span className={badgeClass(String(value))}>{stateLabels[String(value)] ?? String(value)}</span>,
    },
    {
      field: "role",
      headerName: "کاربرد مدل",
      minWidth: 145,
      valueFormatter: ({ value }) => sourceLabels[String(value)] ?? String(value ?? "—"),
    },
    { field: "source_model", headerName: "فایل ورودی", minWidth: 220, tooltipField: "source_model" },
    { field: "output_directory", headerName: "مسیر خروجی", minWidth: 220, tooltipField: "output_directory" },
    {
      field: "artifacts",
      headerName: "خروجی‌ها",
      minWidth: 220,
      valueFormatter: ({ value }) => Array.isArray(value) && value.length ? value.join("، ") : "—",
    },
    {
      field: "options.half",
      headerName: "دقت",
      minWidth: 95,
      valueGetter: ({ data }) => data?.options?.half,
      valueFormatter: ({ value }) => value ? "FP16" : "FP32",
    },
    { field: "options.imgsz", headerName: "ابعاد تصویر", minWidth: 115, valueGetter: ({ data }) => data?.options?.imgsz, fieldType: "number" },
    { field: "options.batch", headerName: "Batch", width: 95, valueGetter: ({ data }) => data?.options?.batch, fieldType: "number" },
    {
      field: "created_at_utc",
      headerName: "زمان ایجاد",
      minWidth: 175,
      fieldType: "jalaliDate",
      valueFormatter: ({ value }) => formatDateTime(String(value ?? "")),
    },
    {
      field: "updated_at_utc",
      headerName: "آخرین تغییر",
      minWidth: 175,
      fieldType: "jalaliDate",
      valueFormatter: ({ value }) => formatDateTime(String(value ?? "")),
    },
    {
      field: "errors",
      headerName: "خطا",
      minWidth: 230,
      valueFormatter: ({ value }) => Array.isArray(value) && value.length
        ? value.map((item) => item?.error ?? String(item)).join(" | ")
        : "—",
    },
  ], []);


  const openCreateModal = () => {
    setSourceType("vehicle_detector");
    setExportFormat("engine_with_onnx");
    setPrecision("fp_16");
    setModalOpen(true);
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const raw = new FormData(form);
    const file = raw.get("file");
    const name = String(raw.get("name") ?? "").trim();
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".pt")) {
      toastError("یک فایل مدل با پسوند .pt انتخاب کنید.", "فایل نامعتبر");
      return;
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) {
      toastError("نام خروجی باید با حرف یا عدد شروع شود و فقط شامل حروف، اعداد، نقطه، خط تیره یا زیرخط باشد.", "نام نامعتبر");
      return;
    }

    const payload = new FormData();
    payload.set("file", file);
    payload.set("role", sourceType);
    payload.set("output_name", name);
    payload.set("imgsz", String(raw.get("imgsz") ?? 640));
    payload.set("batch", String(raw.get("batch") ?? 1));
    payload.set("device", String(raw.get("device") ?? "0"));
    const workspace = String(raw.get("workspace_gb") ?? "").trim();
    if (workspace) payload.set("workspace_gb", workspace);
    const timeout = String(raw.get("timeout_seconds") ?? "").trim();
    if (timeout) payload.set("timeout_seconds", timeout);
    payload.set("half", precision === "fp_16" ? "true" : "false");
    payload.set("dynamic", raw.get("dynamic") === "on" ? "true" : "false");
    payload.set("create_onnx_fallback", exportFormat === "engine_with_onnx" ? "true" : "false");
    payload.set("select_when_ready", raw.get("select_when_ready") === "on" ? "true" : "false");
    payload.set("overwrite", raw.get("overwrite") === "on" ? "true" : "false");

    setSubmitting(true);
    try {
      await modelExportsApi.create(payload);
      setModalOpen(false);
      form.reset();
      setSourceType("vehicle_detector");
      setExportFormat("engine_with_onnx");
      setPrecision("fp_16");
      toastSuccess("درخواست خروجی مدل ثبت شد و در صف پردازش قرار گرفت.", "ثبت موفق");
      await fetchRows();
    } catch (error) {
      toastApiError(error, "خطا در ایجاد خروجی مدل");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) return <Layout title="خروجی مدل‌ها"><PageLoading /></Layout>;
  if (!canAccess) {
    return (
      <Layout title="خروجی مدل‌ها" subtitle="مدیریت تبدیل و خروجی مدل‌های هوش مصنوعی">
        <AccessDenied message="برای مشاهده و استفاده از این صفحه مجوز application.system لازم است." />
      </Layout>
    );
  }

  return (
    <Layout title="خروجی مدل‌ها" subtitle="مدیریت تبدیل و خروجی مدل‌های هوش مصنوعی">
      <div className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.heroIcon}><Boxes size={23} /></span>
            <div>
              <h1>مدیریت خروجی مدل‌ها</h1>
              <p>ثبت فایل مدل و پیگیری وضعیت تبدیل TensorRT و خروجی جایگزین ONNX</p>
            </div>
          </div>
          <div className={styles.heroActions}>
            <button type="button" className={styles.secondaryButton} onClick={() => void fetchRows()} disabled={loading}>
              <RefreshCw size={16} /> بروزرسانی
            </button>
            <button type="button" className={styles.primaryButton} onClick={openCreateModal}>
              <Plus size={17} /> ایجاد خروجی جدید
            </button>
          </div>
        </section>

        <section className={styles.gridCard}>
          <AGGridTable<ModelExportJob>
            data={rows}
            columns={columns}
            loading={loading}
            error={loadError}
            title="خروجی مدل‌ها"
            description={`${rows.length.toLocaleString("fa-IR")} رکورد`}
            lang="fa"
            withSearch
            withPagination
            pageSize={50}
            pageSizeOptions={[10, 20, 50, 100]}
            withRefresh
            onRefresh={fetchRows}
            withColumnFit
            withSidebar
            withGrouping
            withExcelExport
            withCsvExport
            withStats={false}
            withSelection={false}
            minGridHeight={520}
            rowHeight={42}
            headerHeight={36}
            getRowId={(row) => row.job_id}
            storageKey="model-exports-grid"
            autoPersistColumnState
            autoRestoreColumnState
            themeMode={isDark ? "dark" : "light"}
            visualDensity="compact"
            designVariant="minimal"
            showGridWhenEmpty
          />
        </section>
      </div>

      {modalOpen && (
      <ManagementModal
          open={modalOpen}
          title="ایجاد خروجی مدل"
          description="فایل YOLO/PyTorch را بارگذاری و تنظیمات خروجی را مشخص کنید."
          submitLabel="ثبت و شروع پردازش"
          submitting={submitting}
          onClose={() => !submitting && setModalOpen(false)}
          onSubmit={handleCreate}
          wide
        >
          <div className={`${styles.formGrid} ${styles.formGridThree}`}>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.required}>فایل مدل (.pt)</label>
              <input name="file" type="file" accept=".pt" required />
              <small>فقط فایل‌های دارای پسوند .pt توسط بک‌اند پذیرفته می‌شوند.</small>
            </div>
            <div className={styles.field}>
              <label className={styles.required}>نام خروجی</label>
              <input name="name" required placeholder="مثال: vehicle_detector_v2" pattern="[A-Za-z0-9][A-Za-z0-9._-]*" />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>کاربرد مدل</label>
              <ComboBox<string> name="source_type" options={Object.entries(sourceLabels).map(([value, label]) => ({ value, label }))} value={sourceType} onChange={setSourceType} required searchable={false} ariaLabel="کاربرد مدل" />
            </div>
            <div className={styles.field}>
              <label>نوع خروجی</label>
              <ComboBox<string> name="format" options={[{ value: "engine_with_onnx", label: "TensorRT با ONNX جایگزین" }, { value: "engine_only", label: "فقط TensorRT Engine" }]} value={exportFormat} onChange={setExportFormat} searchable={false} ariaLabel="نوع خروجی" />
            </div>
            <div className={styles.field}>
              <label>دقت محاسبات</label>
              <ComboBox<string> name="precision" options={[{ value: "fp_16", label: "FP16" }, { value: "fp_32", label: "FP32" }]} value={precision} onChange={setPrecision} searchable={false} ariaLabel="دقت محاسبات" />
            </div>
            <div className={styles.field}>
              <label>اندازه تصویر</label>
              <input name="imgsz" type="number" min={32} defaultValue={640} required />
            </div>
            <div className={styles.field}>
              <label>Batch</label>
              <input name="batch" type="number" min={1} max={128} defaultValue={1} required />
            </div>
            <div className={styles.field}>
              <label>دستگاه</label>
              <input name="device" defaultValue="0" placeholder="0 یا cpu" required />
            </div>
            <div className={styles.field}>
              <label>Workspace (GB)</label>
              <input name="workspace_gb" type="number" min="0.25" max="128" step="0.25" defaultValue="4" />
            </div>
            <div className={styles.field}>
              <label>مهلت پردازش (ثانیه)</label>
              <input name="timeout_seconds" type="number" min={30} max={7200} placeholder="پیش‌فرض بک‌اند" />
            </div>
            <div className={styles.checkboxGrid}>
              <label className={styles.checkboxCard}><input name="dynamic" type="checkbox" /> ابعاد پویا</label>
              <label className={styles.checkboxCard}><input name="select_when_ready" type="checkbox" defaultChecked /> انتخاب خودکار پس از آماده‌شدن</label>
              <label className={styles.checkboxCard}><input name="overwrite" type="checkbox" /> بازنویسی فایل موجود</label>
            </div>
          </div>
        </ManagementModal>
      )}
    </Layout>
  );
}
