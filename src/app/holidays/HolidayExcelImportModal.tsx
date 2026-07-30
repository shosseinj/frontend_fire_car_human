"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  UploadCloud,
} from "lucide-react";
import modalStyles from "../components/modals/AppModal.module.css";
import { authFetch } from "../providers/AuthProvider";
import { URLs } from "../config/urls";
import { alertSuccess, toastApiError, toastError } from "../utils/alerts";
import {
  ApiRequestError,
  extractApiErrorMessage,
  isRecord,
} from "../utils/apiError";
import { uploadFormDataWithProgress } from "../utils/uploadWithProgress";
import styles from "./HolidaysPage.module.css";

type HolidayExcelImportModalProps = {
  open: boolean;
  onClose: () => void;
  onImported: () => Promise<void> | void;
  initialYear?: number;
};

type ImportLifecycle =
  | "idle"
  | "uploading"
  | "processing"
  | "completed"
  | "failed";

type ImportFailure = {
  rowNumber: number | string;
  label: string;
  message: string;
};

const MIN_IMPORT_YEAR = 1406;
const MAX_IMPORT_YEAR = 1500;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function formatFileSize(size: number): string {
  if (size < 1024) return `${size.toLocaleString("fa-IR")} بایت`;
  if (size < 1024 * 1024) {
    return `${(size / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} کیلوبایت`;
  }
  return `${(size / (1024 * 1024)).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} مگابایت`;
}

function resolveDownloadFileName(contentDisposition: string | null): string {
  if (!contentDisposition) return "official_holidays_template_fa.xlsx";
  const encodedMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].replace(/["']/g, "").trim());
    } catch {
      return encodedMatch[1].replace(/["']/g, "").trim();
    }
  }
  const plainMatch = contentDisposition.match(/filename\s*=\s*"?([^";]+)"?/i);
  return plainMatch?.[1]?.trim() || "official_holidays_template_fa.xlsx";
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : fallback;
}

function readFailures(payload: unknown): ImportFailure[] {
  const envelope = isRecord(payload) ? payload : {};
  const detail = isRecord(envelope.detail) ? envelope.detail : envelope;
  const failures: ImportFailure[] = [];

  const fileErrors = Array.isArray(detail.file_errors) ? detail.file_errors : [];
  fileErrors.forEach((value, index) => {
    const item = isRecord(value) ? value : {};
    failures.push({
      rowNumber: "فایل",
      label: typeof item.code === "string" ? item.code : `خطای فایل ${index + 1}`,
      message:
        typeof item.message === "string"
          ? item.message
          : "فایل اکسل قابل پردازش نیست.",
    });
  });

  const failedRows = Array.isArray(detail.failed_rows) ? detail.failed_rows : [];
  failedRows.forEach((value, index) => {
    const row = isRecord(value) ? value : {};
    const fieldErrors = Array.isArray(row.field_errors) ? row.field_errors : [];
    if (!fieldErrors.length) {
      failures.push({
        rowNumber:
          typeof row.row === "number" || typeof row.row === "string"
            ? row.row
            : index + 2,
        label: "ردیف نامعتبر",
        message: "این ردیف با قرارداد Backend مطابقت ندارد.",
      });
      return;
    }

    fieldErrors.forEach((fieldValue, fieldIndex) => {
      const field = isRecord(fieldValue) ? fieldValue : {};
      failures.push({
        rowNumber:
          typeof row.row === "number" || typeof row.row === "string"
            ? row.row
            : index + 2,
        label:
          typeof field.column === "string"
            ? field.column
            : typeof field.field === "string"
              ? field.field
              : `فیلد ${fieldIndex + 1}`,
        message:
          typeof field.message === "string"
            ? field.message
            : "مقدار این فیلد معتبر نیست.",
      });
    });
  });

  return failures.slice(0, 30);
}

export default function HolidayExcelImportModal({
  open,
  onClose,
  onImported,
  initialYear = MIN_IMPORT_YEAR,
}: HolidayExcelImportModalProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importYear, setImportYear] = useState(() =>
    Math.min(MAX_IMPORT_YEAR, Math.max(MIN_IMPORT_YEAR, initialYear)),
  );
  const [lifecycle, setLifecycle] = useState<ImportLifecycle>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [failures, setFailures] = useState<ImportFailure[]>([]);
  const [successSummary, setSuccessSummary] = useState<{
    imported: number;
    total: number;
  } | null>(null);

  const isBusy = lifecycle === "uploading" || lifecycle === "processing";
  const isIndeterminateProcessing = lifecycle === "processing";

  useEffect(() => {
    if (!open) return;
    setImportYear(
      Math.min(MAX_IMPORT_YEAR, Math.max(MIN_IMPORT_YEAR, initialYear)),
    );
  }, [initialYear, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isBusy) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isBusy, onClose, open]);

  useEffect(() => {
    if (open) return;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setSelectedFile(null);
    setLifecycle("idle");
    setUploadProgress(0);
    setProgressMessage("");
    setFailures([]);
    setSuccessSummary(null);
  }, [open]);

  if (!open) return null;

  const handleClose = () => {
    if (isBusy) return;
    onClose();
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension !== "xlsx" && extension !== "xlsm") {
      toastError("فقط فایل‌های xlsx و xlsm مطابق Backend پذیرفته می‌شوند.", "فایل نامعتبر");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toastError("حجم فایل اکسل نباید بیشتر از ۵ مگابایت باشد.", "فایل بزرگ است");
      return;
    }

    setSelectedFile(file);
    setLifecycle("idle");
    setUploadProgress(0);
    setProgressMessage("");
    setFailures([]);
    setSuccessSummary(null);
  };

  const downloadTemplate = async () => {
    if (downloadingTemplate || isBusy) return;
    setDownloadingTemplate(true);
    try {
      const response = await authFetch(
        `${URLs.fastapi.holidays}/import-excel/template`,
        { method: "GET", cache: "no-store" },
      );
      if (!response.ok) {
        const payload = await response.json().catch(() => response.statusText);
        throw new ApiRequestError(
          extractApiErrorMessage(payload, "دانلود قالب تعطیلات ناموفق بود."),
          response.status,
          payload,
        );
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
    } catch (error) {
      toastApiError(error, "خطا در دانلود قالب تعطیلات");
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const startImport = async () => {
    if (!selectedFile || isBusy) return;
    if (importYear < MIN_IMPORT_YEAR || importYear > MAX_IMPORT_YEAR) {
      toastError(
        `سال ورود باید بین ${MIN_IMPORT_YEAR.toLocaleString("fa-IR")} و ${MAX_IMPORT_YEAR.toLocaleString("fa-IR")} باشد.`,
        "سال نامعتبر",
      );
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current?.abort();
    abortControllerRef.current = controller;
    setFailures([]);
    setSuccessSummary(null);
    setLifecycle("uploading");
    setUploadProgress(0);
    setProgressMessage("در حال ارسال فایل به Backend...");

    const formData = new FormData();
    formData.append("file", selectedFile);
    const endpoint = `${URLs.fastapi.holidays}/import-excel?year=${encodeURIComponent(String(importYear))}`;

    try {
      const result = await uploadFormDataWithProgress<unknown>(endpoint, formData, {
        signal: controller.signal,
        onProgress: ({ percent }) => setUploadProgress(percent),
        onUploadComplete: () => {
          setUploadProgress(100);
          setLifecycle("processing");
          setProgressMessage(
            "فایل ارسال شد؛ Backend در حال اعتبارسنجی کامل و جایگزینی اتمیک تعطیلات سال است.",
          );
        },
      });
      if (controller.signal.aborted) return;

      const response = isRecord(result) ? result : {};
      const summary = isRecord(response.summary) ? response.summary : {};
      const total = toNumber(summary.total_data_rows);
      const imported = toNumber(response.imported_count, total);
      setUploadProgress(100);
      setLifecycle("completed");
      setProgressMessage(
        typeof response.message === "string"
          ? response.message
          : "ورود تعطیلات با موفقیت تکمیل شد.",
      );
      setSuccessSummary({ imported, total });
      await onImported();
      await alertSuccess(
        `${imported.toLocaleString("fa-IR")} تعطیلی رسمی برای سال ${importYear.toLocaleString("fa-IR")} وارد شد.`,
        "ورود موفق",
      );
      onClose();
    } catch (error) {
      if (
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      setLifecycle("failed");
      setProgressMessage(
        extractApiErrorMessage(error, "ورود تعطیلات از اکسل ناموفق بود."),
      );
      setFailures(
        readFailures(error instanceof ApiRequestError ? error.payload : error),
      );
      toastApiError(error, "خطا در ورود تعطیلات");
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const progressTitle =
    lifecycle === "uploading"
      ? `ارسال فایل: ${Math.round(uploadProgress).toLocaleString("fa-IR")}%`
      : lifecycle === "processing"
        ? "در حال پردازش Backend"
        : lifecycle === "completed"
          ? "ورود کامل شد"
          : lifecycle === "failed"
            ? "ورود ناموفق بود"
            : "آماده ورود";

  return (
    <div
      className={modalStyles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="holiday-import-modal-title"
      dir="rtl"
      onMouseDown={(event: MouseEvent<HTMLDivElement>) =>
        event.target === event.currentTarget && handleClose()
      }
    >
      <section
        className={`${modalStyles.modalCard} app-modal-card ${styles.importModalCard}`}
      >
        <header className={modalStyles.header}>
          <span className={modalStyles.iconBadge} aria-hidden="true">
            <FileSpreadsheet size={24} />
          </span>
          <div className={modalStyles.headerCopy}>
            <h2 id="holiday-import-modal-title" className={modalStyles.title}>
              ورود رسمی تعطیلی‌ها از اکسل
            </h2>
            <p className={modalStyles.subtitle}>
              قالب رسمی Backend را تکمیل کنید؛ فایل پس از اعتبارسنجی کامل، به‌صورت اتمیک برای یک سال جلالی ثبت می‌شود.
            </p>
          </div>
          <button
            type="button"
            className="app-header-button"
            onClick={handleClose}
            disabled={isBusy}
            aria-label="بستن"
          >
            ✕
          </button>
        </header>

        <div className={modalStyles.body}>
          <section className={modalStyles.infoCard}>
            <div className={modalStyles.infoHeader}>
              <strong>قرارداد فایل Backend</strong>
            </div>
            <p className={modalStyles.infoText}>
              فقط xlsx یا xlsm تا حجم ۵ مگابایت پذیرفته می‌شود. فایل شامل ماه، روز، نام، توضیحات و کد نوع تعطیلی است و تمام ردیف‌ها پیش از تغییر پایگاه داده اعتبارسنجی می‌شوند.
            </p>
          </section>

          <label className={modalStyles.fieldLabel}>
            سال جلالی مقصد
            <input
              type="number"
              min={MIN_IMPORT_YEAR}
              max={MAX_IMPORT_YEAR}
              value={importYear}
              onChange={(event) => setImportYear(Number(event.target.value))}
              disabled={isBusy}
            />
            <span className={modalStyles.fieldHint}>
              بازه مجاز Backend: {MIN_IMPORT_YEAR.toLocaleString("fa-IR")} تا {MAX_IMPORT_YEAR.toLocaleString("fa-IR")}
            </span>
          </label>

          <div className={modalStyles.actionGrid}>
            <button
              type="button"
              className={modalStyles.actionButton}
              onClick={() => void downloadTemplate()}
              disabled={downloadingTemplate || isBusy}
            >
              <Download size={18} />
              {downloadingTemplate ? "در حال دانلود..." : "دانلود قالب رسمی Backend"}
            </button>
            <label
              className={modalStyles.filePicker}
              htmlFor={inputId}
              aria-disabled={isBusy}
            >
              <UploadCloud size={18} />
              {selectedFile ? "انتخاب فایل دیگر" : "انتخاب فایل اکسل"}
            </label>
          </div>

          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept=".xlsx,.xlsm"
            className={modalStyles.hiddenInput}
            onChange={onFileChange}
            disabled={isBusy}
          />

          {selectedFile ? (
            <div className={modalStyles.fileCard}>
              <span className={modalStyles.fileName}>{selectedFile.name}</span>
              <span className={modalStyles.fileSize}>
                {formatFileSize(selectedFile.size)}
              </span>
            </div>
          ) : null}

          {lifecycle !== "idle" ? (
            <section className={modalStyles.progressCard} aria-live="polite">
              <div className={modalStyles.progressHeader}>
                <strong>{progressTitle}</strong>
                <span className={modalStyles.progressLabel}>
                  {isIndeterminateProcessing
                    ? "در انتظار پاسخ نهایی"
                    : `${Math.round(uploadProgress).toLocaleString("fa-IR")}%`}
                </span>
              </div>
              <div
                className={modalStyles.progressTrack}
                role="progressbar"
                aria-label="وضعیت ورود تعطیلات"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={
                  isIndeterminateProcessing ? undefined : Math.round(uploadProgress)
                }
                aria-valuetext={
                  isIndeterminateProcessing ? "در حال پردازش در Backend" : undefined
                }
              >
                <div
                  className={`${modalStyles.progressFill} ${
                    isIndeterminateProcessing
                      ? modalStyles.progressFillIndeterminate
                      : ""
                  }`}
                  style={{
                    width: isIndeterminateProcessing
                      ? undefined
                      : `${uploadProgress}%`,
                  }}
                />
              </div>
              <p className={modalStyles.progressServerMessage}>
                {progressMessage}
              </p>
              {isIndeterminateProcessing ? (
                <p className={modalStyles.progressBackendNotice}>
                  این endpoint درصد ردیف‌به‌ردیف ارائه نمی‌کند؛ بنابراین پس از ارسال واقعی فایل، نوار تا پاسخ نهایی به‌صورت نامعین است.
                </p>
              ) : null}
            </section>
          ) : null}

          {successSummary ? (
            <section className={`${modalStyles.optionsCard} ${styles.importStateCard}`}>
              <div className={styles.importStateTitle}>
                <CheckCircle2 size={20} />
                <strong>
                  {successSummary.imported.toLocaleString("fa-IR")} از {successSummary.total.toLocaleString("fa-IR")} ردیف ثبت شد
                </strong>
              </div>
            </section>
          ) : null}

          {failures.length ? (
            <section className={`${modalStyles.optionsCard} ${styles.importStateCard}`}>
              <div className={styles.importStateTitle}>
                <AlertTriangle size={20} />
                <strong>خطاهای اعتبارسنجی Backend</strong>
              </div>
              <div className={styles.importResultList}>
                {failures.map((failure, index) => (
                  <div key={`${failure.rowNumber}-${failure.label}-${index}`}>
                    <span>
                      {failure.rowNumber === "فایل"
                        ? "خطای فایل"
                        : `ردیف ${String(failure.rowNumber)}`} · {failure.label}
                    </span>
                    <p>{failure.message}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <footer className={modalStyles.footer}>
          <button
            type="button"
            className="app-secondary-action"
            onClick={handleClose}
            disabled={isBusy}
          >
            انصراف
          </button>
          <button
            type="button"
            className="app-primary-action"
            onClick={() => void startImport()}
            disabled={!selectedFile || isBusy}
          >
            {isBusy ? "در حال پردازش..." : "شروع ورود تعطیلات"}
          </button>
        </footer>
      </section>
    </div>
  );
}
