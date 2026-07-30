"use client";

import { useId, useRef, useState } from "react";
import { Download, FileSpreadsheet, UploadCloud } from "lucide-react";
import ComboBox, { type ComboBoxOption } from "../ui/ComboBox";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { toastApiError, toastError, toastSuccess } from "../../utils/alerts";
import { ApiRequestError, isRecord } from "../../utils/apiError";
import {
  saveImportResult,
  type ImportResultIssue,
  type ImportResultSummary,
} from "../../utils/importResults";
import { uploadFormDataWithProgress } from "../../utils/uploadWithProgress";
import ImportResultModal from "./ImportResultModal";
import styles from "./AppModal.module.css";

type LogImportCalendar = "jalali" | "gregorian";
type ImportLifecycle =
  | "idle"
  | "uploading"
  | "processing"
  | "completed"
  | "failed";

type LogImportModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: () => void | Promise<void>;
};

type UnknownRecord = Record<string, unknown>;

const CALENDAR_OPTIONS: ComboBoxOption<LogImportCalendar>[] = [
  { value: "jalali", label: "تقویم شمسی" },
  { value: "gregorian", label: "تقویم میلادی" },
];

function asRecord(value: unknown): UnknownRecord {
  return isRecord(value) ? value : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function toCount(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : fallback;
}

function readText(record: UnknownRecord, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function formatFileSize(size: number): string {
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function resolveDownloadFileName(contentDisposition: string | null): string {
  if (!contentDisposition) return "logs_import_template.xlsx";

  const encodedMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].replace(/["']/g, "").trim());
    } catch {
      return encodedMatch[1].replace(/["']/g, "").trim();
    }
  }

  const plainMatch = contentDisposition.match(/filename\s*=\s*"?([^";]+)"?/i);
  return plainMatch?.[1]?.trim() || "logs_import_template.xlsx";
}

function issueFromFailedRow(value: unknown, index: number): ImportResultIssue {
  const row = asRecord(value);
  return {
    row:
      typeof row.row === "number" || typeof row.row === "string"
        ? row.row
        : index + 2,
    nationalCode: readText(row, ["national_code", "person"]),
    reason:
      readText(row, ["error", "reason", "message"]) || "ردیف قابل پردازش نبود.",
  };
}

function issueFromSkippedRow(value: unknown, index: number): ImportResultIssue {
  const row = asRecord(value);
  return {
    row:
      typeof row.row === "number" || typeof row.row === "string"
        ? row.row
        : index + 2,
    nationalCode: readText(row, ["national_code", "person"]),
    name:
      row.existing_log_id !== undefined
        ? `لاگ موجود: ${String(row.existing_log_id)}`
        : undefined,
    reason: readText(row, ["reason", "error", "message"]) || "ردیف تکراری بود.",
  };
}

function createLogImportSummary(
  rawResult: unknown,
  file: File,
): ImportResultSummary {
  const envelope = asRecord(rawResult);
  const detail = asRecord(envelope.detail);
  const result = Object.keys(detail).length ? detail : envelope;

  const importedRows = asArray(result.imported_rows);
  const failedRows = asArray(result.failed_rows);
  const skippedRows = asArray(result.skipped_rows);
  const importedCount = toCount(result.imported_count ?? result.imported_rows, importedRows.length);
  const failedCount = toCount(result.failed_count ?? result.failed_rows, failedRows.length);
  const skippedCount = toCount(result.skipped_count ?? result.skipped_rows, skippedRows.length);

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: "excel",
    fileName: file.name,
    fileSize: file.size,
    createdAt: new Date().toISOString(),
    status:
      importedCount > 0
        ? failedCount > 0 || skippedCount > 0
          ? "partial"
          : "success"
        : "failed",
    totalCount: importedCount + failedCount + skippedCount,
    successCount: importedCount,
    failedCount,
    warningCount: 0,
    skippedCount,
    createdCount: importedCount,
    updatedCount: 0,
    message:
      readText(result, ["message"]) ||
      readText(envelope, ["message"]) ||
      "پردازش فایل ورود لاگ‌ها تکمیل شد.",
    issues: [
      ...failedRows.map((row, index) => ({ ...issueFromFailedRow(row, index), status: "error" as const })),
      ...skippedRows.map((row, index) => ({ ...issueFromSkippedRow(row, index), status: "skipped" as const })),
    ],
    items: [
      ...importedRows.map((row, index) => ({
        status: "success" as const,
        row: typeof asRecord(row).row === "number" || typeof asRecord(row).row === "string"
          ? (asRecord(row).row as number | string)
          : index + 2,
      })),
      ...failedRows.map((row, index) => ({
        status: "error" as const,
        ...issueFromFailedRow(row, index),
      })),
      ...skippedRows.map((row, index) => ({
        status: "skipped" as const,
        ...issueFromSkippedRow(row, index),
      })),
    ],
    rawResult: result,
  };
}

function SwitchOption({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className={styles.optionRow}>
      <div className={styles.optionText}>
        <strong>نادیده گرفتن لاگ‌های تکراری</strong>
        <span>
          لاگ هم‌زمان برای همان کد ملی، اتاق و دقیقه دوباره ثبت نمی‌شود.
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        data-checked={checked}
        className={styles.switchControl}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.switchThumb} />
      </button>
    </div>
  );
}

export default function LogImportModal({
  isOpen,
  onClose,
  onImportSuccess,
}: LogImportModalProps) {
  const inputId = useId();
  const abortControllerRef = useRef<AbortController | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [calendar, setCalendar] = useState<LogImportCalendar>("jalali");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [lifecycle, setLifecycle] = useState<ImportLifecycle>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [result, setResult] = useState<ImportResultSummary | null>(null);

  const isBusy = lifecycle === "uploading" || lifecycle === "processing";

  const reset = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setSelectedFile(null);
    setLifecycle("idle");
    setUploadProgress(0);
    setProgressMessage("");
    setResult(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleDownloadTemplate = async () => {
    if (isDownloadingTemplate) return;
    setIsDownloadingTemplate(true);
    try {
      const response = await authFetch(
        `${URLs.fastapi.logs}/import-excel/template`,
        {
          method: "GET",
          cache: "no-store",
        },
      );
      if (!response.ok) {
        throw new Error(`دانلود قالب با کد ${response.status} ناموفق بود.`);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = resolveDownloadFileName(
        response.headers.get("Content-Disposition"),
      );
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      toastSuccess("قالب ورود لاگ‌ها دانلود شد.");
    } catch (error) {
      toastApiError(error, "خطا در دانلود قالب");
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension !== "xlsx" && extension !== "xlsm") {
      toastError("فقط فایل اکسل با فرمت xlsx یا xlsm پذیرفته می‌شود.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setLifecycle("idle");
    setUploadProgress(0);
    setProgressMessage("");
  };

  const handleImport = async () => {
    if (!selectedFile || isBusy) {
      if (!selectedFile) toastError("ابتدا فایل اکسل را انتخاب کنید.");
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current?.abort();
    abortControllerRef.current = controller;
    setLifecycle("uploading");
    setUploadProgress(0);
    setProgressMessage("در حال ارسال فایل به سرور...");

    const formData = new FormData();
    formData.append("file", selectedFile);
    const endpoint = buildUrl(`${URLs.fastapi.logs}/import-excel`, {
      calendar,
      skip_duplicates: skipDuplicates,
    });

    try {
      const rawResult = await uploadFormDataWithProgress<unknown>(
        endpoint,
        formData,
        {
          signal: controller.signal,
          onProgress: ({ percent }) => setUploadProgress(percent),
          onUploadComplete: () => {
            setUploadProgress(100);
            setLifecycle("processing");
            setProgressMessage(
              "فایل ارسال شد؛ سرور در حال اعتبارسنجی و ثبت لاگ‌ها است.",
            );
          },
        },
      );

      if (controller.signal.aborted) return;
      const summary = createLogImportSummary(rawResult, selectedFile);
      saveImportResult(summary);
      setLifecycle("completed");
      setProgressMessage("ورود لاگ‌ها تکمیل شد.");
      setResult(summary);
      if (summary.successCount > 0) await onImportSuccess();
    } catch (error) {
      if (
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }

      setLifecycle("failed");
      setProgressMessage("ورود لاگ‌ها ناموفق بود.");
      toastApiError(error, "خطا در ورود لاگ‌ها");

      if (error instanceof ApiRequestError && selectedFile) {
        const summary = createLogImportSummary(error.payload, selectedFile);
        if (summary.failedCount > 0 || summary.skippedCount > 0) {
          saveImportResult(summary);
          setResult(summary);
        }
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  if (!isOpen) return null;

  if (result) {
    return (
      <ImportResultModal
        result={result}
        onClose={handleClose}
        onNewImport={() => {
          setResult(null);
          setSelectedFile(null);
          setLifecycle("idle");
          setUploadProgress(0);
          setProgressMessage("");
        }}
      />
    );
  }

  const isIndeterminateProcessing = lifecycle === "processing";
  const progressLabel =
    lifecycle === "uploading"
      ? `${Math.round(uploadProgress).toLocaleString("fa-IR")}% ارسال فایل`
      : lifecycle === "processing"
        ? "در حال پردازش سرور"
        : lifecycle === "completed"
          ? "تکمیل‌شده"
          : lifecycle === "failed"
            ? "ناموفق"
            : "آماده ورود";

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-import-modal-title"
      dir="rtl"
      onClick={handleClose}
    >
      <section
        className={`${styles.modalCard} app-modal-card`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.header}>
          <span className={styles.iconBadge} aria-hidden="true">
            <FileSpreadsheet size={24} />
          </span>
          <div className={styles.headerCopy}>
            <h2 id="log-import-modal-title" className={styles.title}>
              ورود گروهی لاگ‌ها از اکسل
            </h2>
            <p className={styles.subtitle}>
              قالب رسمی را دریافت کنید، ردیف‌های تردد را تکمیل کنید و فایل را
              برای ثبت گروهی بارگذاری کنید.
            </p>
          </div>
          <button
            type="button"
            className="app-header-button"
            onClick={handleClose}
            aria-label={isBusy ? "لغو ورود لاگ‌ها" : "بستن"}
          >
            ✕
          </button>
        </header>

        <div className={styles.body}>
          <section className={styles.infoCard}>
            <div className={styles.infoHeader}>
              <strong>ساختار فایل</strong>
            </div>
            <p className={styles.infoText}>
              ستون‌های کد ملی، سال، ماه، روز، ساعت و دقیقه اجباری‌اند. شناسه
              اتاق، دسترسی مجاز و لحاظ در حضور و غیاب اختیاری هستند.
            </p>
          </section>

          <div className={styles.actionGrid}>
            <button
              type="button"
              className={styles.actionButton}
              onClick={handleDownloadTemplate}
              disabled={isBusy || isDownloadingTemplate}
            >
              <Download size={18} />
              {isDownloadingTemplate ? "در حال دانلود..." : "دانلود قالب اکسل"}
            </button>
            <label
              className={styles.filePicker}
              htmlFor={inputId}
              aria-disabled={isBusy}
            >
              <UploadCloud size={18} />
              انتخاب فایل اکسل
            </label>
          </div>

          <input
            id={inputId}
            type="file"
            accept=".xlsx,.xlsm"
            className={styles.hiddenInput}
            onChange={handleFileChange}
            disabled={isBusy}
          />

          {selectedFile ? (
            <div className={styles.fileCard}>
              <span className={styles.fileName}>{selectedFile.name}</span>
              <span className={styles.fileSize}>
                {formatFileSize(selectedFile.size)}
              </span>
            </div>
          ) : null}

          <section className={styles.optionsCard}>
            <div className={styles.fieldGrid}>
              <label className={styles.fieldLabel}>
                نوع تقویم ستون‌های تاریخ
                <ComboBox<LogImportCalendar>
                  options={CALENDAR_OPTIONS}
                  value={calendar}
                  onChange={setCalendar}
                  disabled={isBusy}
                  ariaLabel="نوع تقویم فایل ورود لاگ‌ها"
                  dropdownPreferredWidth={260}
                />
                <span className={styles.fieldHint}>
                  برای قالب پیش‌فرض Backend، تقویم شمسی را نگه دارید.
                </span>
              </label>
              <SwitchOption
                checked={skipDuplicates}
                onChange={setSkipDuplicates}
              />
            </div>
          </section>

          {lifecycle !== "idle" ? (
            <section className={styles.progressCard}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <strong>{progressLabel}</strong>
                <span className={styles.progressLabel}>{progressMessage}</span>
              </div>
              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-label="وضعیت ورود لاگ‌ها"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={isIndeterminateProcessing ? undefined : Math.round(uploadProgress)}
                aria-valuetext={isIndeterminateProcessing ? "در حال پردازش در سرور" : undefined}
              >
                <div
                  className={`${styles.progressFill} ${
                    isIndeterminateProcessing ? styles.progressFillIndeterminate : ""
                  }`}
                  style={{
                    width: isIndeterminateProcessing
                      ? undefined
                      : `${Math.max(0, Math.min(100, uploadProgress))}%`,
                  }}
                />
              </div>
              {isIndeterminateProcessing ? (
                <p className={styles.progressBackendNotice}>
                  Backend ورود لاگ درصد ردیف‌به‌ردیف برنمی‌گرداند؛ نوار تا دریافت پاسخ نهایی به‌صورت نامعین نمایش داده می‌شود.
                </p>
              ) : null}
            </section>
          ) : null}
        </div>

        <footer className={styles.footer}>
          <button
            type="button"
            className="app-secondary-action"
            onClick={handleClose}
          >
            {isBusy ? "لغو عملیات" : "انصراف"}
          </button>
          <button
            type="button"
            className="app-primary-action"
            onClick={() => void handleImport()}
            disabled={!selectedFile || isBusy}
          >
            {isBusy ? "در حال پردازش..." : "شروع ورود لاگ‌ها"}
          </button>
        </footer>
      </section>
    </div>
  );
}
