"use client";

import { Boxes, Plus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import ComboBox from "../components/ui/ComboBox";
import { TableActionButton, TableActionGroup } from "../components/ui/TableActionButton";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import { AccessDenied, PageLoading } from "../components/management/ManagementStates";
import ManagementModal from "../components/management/ManagementModal";
import styles from "../components/management/management.module.css";
import { modelExportsApi } from "../services/vehicleManagementApi";
import type { ModelExportJob } from "../types/vehicleManagement";
import { useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { isSuperuserRole } from "../utils/permissions";
import { alertSuccess, showAppAlert, toastApiError, toastError, toastSuccess } from "../utils/alerts";

const sourceLabels: Record<string, string> = {
  detection: "تشخیص چهره",
  recognition: "شناسایی چهره",
  fire_smoke: "آتش و دود",
  plate: "تشخیص پلاک",
};

const stateLabels: Record<string, string> = {
  queued: "در صف",
  running: "در حال اجرا",
  succeeded: "موفق",
  failed: "ناموفق",
};

const formatLabels: Record<string, string> = { onnx: "ONNX", engine: "TensorRT Engine" };
const precisionLabels: Record<string, string> = { fp_16: "FP16", fp_32: "FP32" };

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(date);
};

const badgeClass = (state: string) => {
  if (state === "succeeded") return `${styles.badge} ${styles.badgeSuccess}`;
  if (state === "failed") return `${styles.badge} ${styles.badgeDanger}`;
  if (state === "running") return `${styles.badge} ${styles.badgeInfo}`;
  return `${styles.badge} ${styles.badgeWarning}`;
};

export default function ModelExportsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canAccess = isSuperuserRole(user?.role);

  const [rows, setRows] = useState<ModelExportJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sourceType, setSourceType] = useState("detection");
  const [exportFormat, setExportFormat] = useState("onnx");
  const [modelFamily, setModelFamily] = useState("auto");
  const [modelTask, setModelTask] = useState("auto");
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
    const timeoutId = window.setTimeout(() => void fetchRows(controller.signal), 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [canAccess, fetchRows]);

  useEffect(() => {
    if (!canAccess || !rows.some((row) => row.state === "queued" || row.state === "running")) return;
    const interval = window.setInterval(() => void fetchRows(), 5000);
    return () => window.clearInterval(interval);
  }, [canAccess, rows, fetchRows]);

  const handleDelete = useCallback(async (row: ModelExportJob) => {
    if (row.state === "running") {
      toastError("خروجی در حال اجرا قابل حذف نیست.", "عملیات نامعتبر");
      return;
    }
    const confirmed = await showAppAlert({
      type: "warning",
      title: "حذف خروجی مدل",
      message: `رکورد «${row.output_filename}» و فایل‌های خروجی مرتبط حذف شوند؟`,
      confirmText: "حذف",
      cancelText: "انصراف",
      showCancel: true,
    });
    if (!confirmed) return;

    try {
      await modelExportsApi.remove(row.id);
      setRows((current) => current.filter((item) => item.id !== row.id));
      await alertSuccess("رکورد خروجی مدل با موفقیت حذف شد.", "حذف موفق");
    } catch (error) {
      toastApiError(error, "خطا در حذف خروجی مدل");
    }
  }, []);

  const columns = useMemo<AGGridColumn<ModelExportJob>[]>(() => [
    { field: "id", headerName: "شناسه", width: 90, fieldType: "number" },
    {
      field: "state",
      headerName: "وضعیت",
      minWidth: 120,
      cellRenderer: ({ value }) => <span className={badgeClass(String(value))}>{stateLabels[String(value)] ?? String(value)}</span>,
    },
    {
      field: "source_type",
      headerName: "کاربرد مدل",
      minWidth: 140,
      valueFormatter: ({ value }) => sourceLabels[String(value)] ?? String(value ?? "—"),
    },
    { field: "uploaded_filename", headerName: "فایل ورودی", minWidth: 180, tooltipField: "uploaded_filename" },
    { field: "output_filename", headerName: "فایل خروجی", minWidth: 220, tooltipField: "output_filename" },
    {
      field: "request.format",
      headerName: "فرمت",
      minWidth: 110,
      valueGetter: ({ data }) => data?.request?.format,
      valueFormatter: ({ value }) => formatLabels[String(value)] ?? String(value ?? "—"),
    },
    {
      field: "request.precision",
      headerName: "دقت",
      minWidth: 95,
      valueGetter: ({ data }) => data?.request?.precision,
      valueFormatter: ({ value }) => precisionLabels[String(value)] ?? String(value ?? "—"),
    },
    {
      field: "request.imgsz",
      headerName: "ابعاد تصویر",
      minWidth: 115,
      valueGetter: ({ data }) => Array.isArray(data?.request?.imgsz) ? data?.request?.imgsz.join(" × ") : data?.request?.imgsz,
    },
    { field: "request.batch", headerName: "Batch", width: 95, valueGetter: ({ data }) => data?.request?.batch, fieldType: "number" },
    {
      field: "result.elapsed_seconds",
      headerName: "مدت اجرا",
      minWidth: 110,
      valueGetter: ({ data }) => data?.result?.elapsed_seconds,
      valueFormatter: ({ value }) => typeof value === "number" ? `${value.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} ثانیه` : "—",
    },
    {
      field: "created_at",
      headerName: "زمان ایجاد",
      minWidth: 175,
      fieldType: "jalaliDate",
      valueFormatter: ({ value }) => formatDateTime(String(value ?? "")),
    },
    {
      field: "error",
      headerName: "خطا",
      minWidth: 190,
      tooltipField: "error",
      valueFormatter: ({ value }) => String(value || "—"),
    },
    {
      field: "actions",
      headerName: "عملیات",
      width: 92,
      pinned: "left",
      sortable: false,
      filter: false,
      enableRowGroup: false,
      cellRenderer: ({ data }) => data ? (
        <TableActionGroup>
          <TableActionButton
            action="delete"
            onClick={() => void handleDelete(data)}
            disabled={data.state === "running"}
            title={data.state === "running" ? "خروجی در حال اجرا قابل حذف نیست" : "حذف"}
          />
        </TableActionGroup>
      ) : null,
    },
  ], [handleDelete]);


  const openCreateModal = () => {
    setSourceType("detection");
    setExportFormat("onnx");
    setModelFamily("auto");
    setModelTask("auto");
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
    if (!name || /[\\/]/.test(name) || name.includes(".")) {
      toastError("نام خروجی نباید خالی باشد، پسوند داشته باشد یا شامل مسیر باشد.", "نام نامعتبر");
      return;
    }

    const payload = new FormData();
    const textFields = ["name", "source_type", "model_family", "task", "format", "imgsz", "batch", "precision", "device", "workspace", "opset"];
    for (const field of textFields) {
      const value = raw.get(field);
      if (value !== null && String(value).trim() !== "") payload.append(field, String(value));
    }
    for (const field of ["dynamic", "simplify", "nms", "end2end", "verbose", "overwrite", "write_manifest"]) {
      payload.append(field, raw.get(field) === "on" ? "true" : "false");
    }
    payload.append("file", file);

    setSubmitting(true);
    try {
      await modelExportsApi.create(payload);
      setModalOpen(false);
      form.reset();
      setSourceType("detection");
      setExportFormat("onnx");
      setModelFamily("auto");
      setModelTask("auto");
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
        <AccessDenied message="این صفحه فقط برای ابرمدیر سامانه قابل مشاهده و استفاده است." />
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
              <p>ثبت فایل مدل، پیگیری وضعیت پردازش و حذف خروجی‌های پایان‌یافته</p>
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
            getRowId={(row) => row.id}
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
            <input name="name" required placeholder="مثال: face_detector_v2" pattern="[^./\\]+" />
          </div>
          <div className={styles.field}>
            <label className={styles.required}>کاربرد مدل</label>
            <ComboBox<string> name="source_type" options={Object.entries(sourceLabels).map(([value, label]) => ({ value, label }))} value={sourceType} onChange={setSourceType} required searchable={false} ariaLabel="کاربرد مدل" />
          </div>
          <div className={styles.field}>
            <label>فرمت خروجی</label>
            <ComboBox<string> name="format" options={[{ value: "onnx", label: "ONNX" }, { value: "engine", label: "TensorRT Engine" }]} value={exportFormat} onChange={setExportFormat} searchable={false} ariaLabel="فرمت خروجی" />
          </div>
          <div className={styles.field}>
            <label>خانواده مدل</label>
            <ComboBox<string> name="model_family" options={[{ value: "auto", label: "تشخیص خودکار" }, { value: "yolo", label: "YOLO" }]} value={modelFamily} onChange={setModelFamily} searchable={false} ariaLabel="خانواده مدل" />
          </div>
          <div className={styles.field}>
            <label>وظیفه YOLO</label>
            <ComboBox<string> name="task" options={[{ value: "auto", label: "تشخیص خودکار" }, { value: "detect", label: "Detect" }]} value={modelTask} onChange={setModelTask} searchable={false} ariaLabel="وظیفه YOLO" />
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
            <input name="batch" type="number" min={1} max={256} defaultValue={1} required />
          </div>
          <div className={styles.field}>
            <label>دستگاه</label>
            <input name="device" defaultValue="0" placeholder="0 یا cpu" required />
          </div>
          <div className={styles.field}>
            <label>Workspace (GB)</label>
            <input name="workspace" type="number" min="0.1" step="0.1" defaultValue="4" />
          </div>
          <div className={styles.field}>
            <label>ONNX Opset</label>
            <input name="opset" type="number" min={11} max={21} placeholder="پیش‌فرض بک‌اند" />
          </div>
          <div className={styles.checkboxGrid}>
            <label className={styles.checkboxCard}><input name="dynamic" type="checkbox" defaultChecked /> ابعاد پویا</label>
            <label className={styles.checkboxCard}><input name="simplify" type="checkbox" defaultChecked /> ساده‌سازی مدل</label>
            <label className={styles.checkboxCard}><input name="nms" type="checkbox" /> NMS داخلی</label>
            <label className={styles.checkboxCard}><input name="end2end" type="checkbox" /> خروجی End-to-End</label>
            <label className={styles.checkboxCard}><input name="overwrite" type="checkbox" /> بازنویسی فایل</label>
            <label className={styles.checkboxCard}><input name="write_manifest" type="checkbox" defaultChecked /> ساخت Manifest</label>
            <label className={styles.checkboxCard}><input name="verbose" type="checkbox" /> گزارش جزئیات</label>
          </div>
        </div>
      </ManagementModal>
    </Layout>
  );
}
