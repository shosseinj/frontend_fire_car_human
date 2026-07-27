// components/modals/ImportModal.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { authFetch } from "@/app/providers/AuthProvider";
import { toastApiError, toastError, toastSuccess } from "@/app/utils/alerts";
import { uploadFormDataWithProgress } from "@/app/utils/uploadWithProgress";
import {
  saveImportResult,
  toImportSummary,
  type ImportResultSummary,
} from "@/app/utils/importResults";
import ImportResultModal from "./ImportResultModal";
import styles from "./AppModal.module.css";

type ImportType = "excel" | "zip";
type ImportLifecycle =
  | "idle"
  | "validating"
  | "uploading"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled";

type ImportModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: () => void;
  baseUrl: string;
  updateExisting?: boolean;
  skipInvalidRows?: boolean;
  skipInvalidNationalCodes?: boolean;
};

function formatFileSize(size: number) {
  if (!size) return "نامشخص";
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function SwitchOption({
  checked,
  title,
  description,
  onChange,
}: {
  checked: boolean;
  title: string;
  description?: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className={styles.optionRow}>
      <div className={styles.optionText}>
        <strong>{title}</strong>
        {description ? <span>{description}</span> : null}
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

export default function ImportModal({
  isOpen,
  onClose,
  onImportSuccess,
  baseUrl,
  updateExisting = false,
  skipInvalidRows = true,
  skipInvalidNationalCodes = false,
}: ImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importType, setImportType] = useState<ImportType>("excel");
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [lifecycle, setLifecycle] = useState<ImportLifecycle>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const uploadAbortRef = useRef<AbortController | null>(null);
  const activeRunIdRef = useRef(0);
  const mountedRef = useRef(true);
  const [excelUpdateExisting, setExcelUpdateExisting] =
    useState(updateExisting);
  const [excelSkipInvalidRows, setExcelSkipInvalidRows] =
    useState(skipInvalidRows);
  const [skipInvalidCodes, setSkipInvalidCodes] = useState(
    skipInvalidNationalCodes,
  );
  const [importResult, setImportResult] = useState<ImportResultSummary | null>(
    null,
  );

  const resetState = () => {
    activeRunIdRef.current += 1;
    uploadAbortRef.current?.abort();
    uploadAbortRef.current = null;
    setSelectedFile(null);
    setUploadProgress(0);
    setLifecycle("idle");
    setProgressMessage("");
    setIsLoading(false);
    const fileInput = document.getElementById(
      "import-file-input",
    ) as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeRunIdRef.current += 1;
      uploadAbortRef.current?.abort();
    };
  }, []);

  const handleClose = () => {
    if (isLoading) {
      uploadAbortRef.current?.abort();
      setLifecycle("cancelled");
    }
    resetState();
    onClose();
  };

  const handleDownloadTemplate = async () => {
    try {
      setIsDownloadingTemplate(true);

      const response = await authFetch(`${baseUrl}/personnel/import-template`, {
        method: "GET",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const contentDisposition = response.headers.get("Content-Disposition");
      let filename = "قالب_ورود_پرسنل.xlsx";
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(
          /filename\*=utf-8''(.+)/,
        );
        if (filenameMatch) {
          filename = decodeURIComponent(filenameMatch[1]);
        }
      }

      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toastSuccess("قالب با موفقیت دانلود شد.");
    } catch (err) {
      console.error("Error downloading template:", err);
      toastError("خطا در دانلود قالب");
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileExtension = `.${file.name.split(".").pop()?.toLowerCase()}`;
    const isValid =
      importType === "excel"
        ? [".xlsx", ".xlsm"].includes(fileExtension)
        : fileExtension === ".zip";

    if (!isValid) {
      toastError(
        importType === "excel"
          ? "لطفاً فایل اکسل معتبر (xlsx یا xlsm) انتخاب کنید"
          : "لطفاً فایل ZIP معتبر انتخاب کنید",
      );
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    toastSuccess("فایل انتخاب شد.");
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toastError("لطفاً ابتدا فایل را انتخاب کنید");
      return;
    }
    if (isLoading) return;

    const controller = new AbortController();
    const runId = activeRunIdRef.current + 1;
    activeRunIdRef.current = runId;
    uploadAbortRef.current?.abort();
    uploadAbortRef.current = controller;

    const isCurrentRun = () =>
      mountedRef.current &&
      activeRunIdRef.current === runId &&
      !controller.signal.aborted;

    try {
      setImportResult(null);
      setIsLoading(true);
      setLifecycle("validating");
      setUploadProgress(0);
      setProgressMessage("در حال آماده‌سازی فایل برای ارسال...");

      const formData = new FormData();
      formData.append("file", selectedFile);

      let url: URL;
      if (importType === "excel") {
        url = new URL(`${baseUrl}/personnel/import-excel`);
        formData.append("update_existing", String(excelUpdateExisting));
        formData.append("skip_invalid_rows", String(excelSkipInvalidRows));
      } else {
        url = new URL(`${baseUrl}/personnel/upload-personnel-zip`);
        formData.append("skip_invalid_national_codes", String(skipInvalidCodes));
      }

      setLifecycle("uploading");
      setProgressMessage("در حال ارسال فایل به سرور");

      const result = await uploadFormDataWithProgress<unknown>(
        url.toString(),
        formData,
        {
          signal: controller.signal,
          // Backend فعلی درصد پردازش مرحله‌ای برنمی‌گرداند.
          // بنابراین درصد Upload را به‌عنوان Progress پردازش نمایش نمی‌دهیم.
          onUploadComplete: () => {
            if (!isCurrentRun()) return;
            setUploadProgress(0);
            setLifecycle("processing");
            setProgressMessage(
              importType === "zip"
                ? "فایل دریافت شد؛ Backend در حال پردازش تصاویر و پوشه‌ها است."
                : "فایل دریافت شد؛ Backend در حال اعتبارسنجی و ثبت ردیف‌ها است.",
            );
          },
        },
      );

      if (!isCurrentRun()) return;

      if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw new Error("پاسخ سرور برای نتیجه ورود اطلاعات معتبر نیست.");
      }
      const resultRecord = result as Record<string, unknown>;
      const importSummary = toImportSummary({
        type: importType,
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        rawResult: result,
      });
      setLifecycle("completed");
      setUploadProgress(100);
      setProgressMessage(
        typeof resultRecord.message === "string" && resultRecord.message.trim()
          ? resultRecord.message
          : importSummary.status === "success"
            ? "عملیات ورود اطلاعات با موفقیت تکمیل شد."
            : importSummary.status === "partial"
              ? "پردازش فایل با تعدادی خطا یا هشدار تکمیل شد."
              : "پردازش فایل تکمیل شد، اما مورد موفقی ثبت نشد.",
      );
      saveImportResult(importSummary);

      // نتیجه معتبر Backend، حتی در حالت partial/failed، باید در Modal نمایش داده شود.
      await new Promise((resolve) => window.setTimeout(resolve, 250));
      if (!isCurrentRun()) return;

      setImportResult(importSummary);
      setSelectedFile(null);
      if (importSummary.successCount > 0) {
        onImportSuccess();
      }
    } catch (error) {
      if (
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        if (mountedRef.current && activeRunIdRef.current === runId) {
          setLifecycle("cancelled");
        }
        return;
      }
      if (!mountedRef.current || activeRunIdRef.current !== runId) return;
      console.error("Error importing file:", error);
      setLifecycle("failed");
      setProgressMessage("عملیات ورود اطلاعات ناموفق بود.");
      toastApiError(error, "خطا در وارد کردن فایل");
    } finally {
      if (uploadAbortRef.current === controller) uploadAbortRef.current = null;
      if (mountedRef.current && activeRunIdRef.current === runId) {
        setIsLoading(false);
      }
    }
  };

  const handleImportTypeChange = (type: ImportType) => {
    if (isLoading) return;
    setImportType(type);
    setSelectedFile(null);
    setUploadProgress(0);
    setLifecycle("idle");
    setProgressMessage("");

    const fileInput = document.getElementById(
      "import-file-input",
    ) as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  if (!isOpen) return null;

  if (importResult) {
    const closeResultModal = () => {
      setImportResult(null);
      resetState();
      onClose();
    };

    return (
      <ImportResultModal
        result={importResult}
        onClose={closeResultModal}
        onNewImport={() => {
          setImportResult(null);
          resetState();
        }}
      />
    );
  }

  const isExcel = importType === "excel";
  const roundedProgress = Math.round(uploadProgress);
  const progressLabel =
    lifecycle === "validating"
      ? "در حال آماده‌سازی فایل"
      : lifecycle === "uploading"
        ? "در حال ارسال فایل"
        : lifecycle === "processing"
          ? "در حال پردازش در سرور"
          : lifecycle === "completed"
            ? "تکمیل‌شده"
            : lifecycle === "failed"
              ? "ناموفق"
              : lifecycle === "cancelled"
                ? "لغوشده"
                : "در انتظار شروع";

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      dir="rtl"
      onClick={handleClose}
    >
      <section
        className={`${styles.modalCard} app-modal-card`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.header}>
          <span className={styles.iconBadge}>{isExcel ? "📊" : "📦"}</span>
          <div>
            <h2 id="import-modal-title" className={styles.title}>
              {isExcel ? "وارد کردن از اکسل" : "وارد کردن از فایل ZIP"}
            </h2>
            <p className={styles.subtitle}>
              {isExcel
                ? "با فایل اکسل، اشخاص را به صورت گروهی وارد کنید و نتیجه پردازش را بعد از پایان ببینید."
                : "با فایل ZIP شامل پوشه‌های کد ملی، تصاویر پرسنل را به صورت گروهی وارد کنید."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="app-header-button"
            aria-label={isLoading ? "لغو ورود اطلاعات" : "بستن فرم ورود اطلاعات"}
          >
            ✕
          </button>
        </header>

        <div className={styles.body}>
          <div className={`${styles.typeTabs} ${styles.importTypeTabs}`} role="tablist" aria-label="نوع ورود اطلاعات">
            <button
              type="button"
              onClick={() => handleImportTypeChange("excel")}
              className={`${styles.typeButton} ${styles.importTypeButton} ${
                isExcel ? styles.typeButtonActive : ""
              }`}
              role="tab"
              aria-selected={isExcel}
            >
              📊 فایل اکسل
            </button>
            <button
              type="button"
              onClick={() => handleImportTypeChange("zip")}
              className={`${styles.typeButton} ${styles.importTypeButton} ${
                !isExcel ? styles.typeButtonActive : ""
              }`}
              role="tab"
              aria-selected={!isExcel}
            >
              📦 فایل ZIP
            </button>
          </div>

          {!isLoading ? (
            <div className={styles.actionGrid}>
              {isExcel ? (
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className={styles.actionButton}
                  disabled={isDownloadingTemplate}
                >
                  {isDownloadingTemplate ? "در حال دانلود..." : "📥 دانلود قالب"}
                </button>
              ) : null}
              <label className={styles.filePicker} htmlFor="import-file-input">
                📂 انتخاب فایل
              </label>
            </div>
          ) : null}

          <input
            id="import-file-input"
            type="file"
            accept={isExcel ? ".xlsx,.xls" : ".zip"}
            onChange={handleFileSelect}
            className={styles.hiddenInput}
          />

          {selectedFile && !isLoading ? (
            <div className={styles.fileCard}>
              <span className={styles.fileName}>
                {isExcel ? "📄" : "📦"} {selectedFile.name}
              </span>
              <span className={styles.fileSize}>
                {formatFileSize(selectedFile.size)}
              </span>
            </div>
          ) : null}

          {selectedFile && !isLoading ? (
            <section className={styles.optionsCard}>
              {isExcel ? (
                <>
                  <SwitchOption
                    checked={excelUpdateExisting}
                    onChange={setExcelUpdateExisting}
                    title="به‌روزرسانی پرسنل موجود"
                    description="اگر کد ملی قبلاً وجود داشته باشد، رکورد موجود به‌روزرسانی می‌شود."
                  />
                  <SwitchOption
                    checked={excelSkipInvalidRows}
                    onChange={setExcelSkipInvalidRows}
                    title="رد شدن از سطرهای نامعتبر"
                    description="پردازش فایل با وجود سطرهای نامعتبر ادامه پیدا می‌کند."
                  />
                </>
              ) : (
                <SwitchOption
                  checked={skipInvalidCodes}
                  onChange={setSkipInvalidCodes}
                  title="رد شدن از کدهای ملی نامعتبر"
                  description="پرسنل با کد ملی نامعتبر نادیده گرفته می‌شوند و بقیه فایل پردازش می‌شود."
                />
              )}
            </section>
          ) : null}

          {!isExcel && !selectedFile && !isLoading ? (
            <section className={styles.infoCard}>
              <div className={styles.infoHeader}>
                <span>📌</span>
                <strong>ساختار فایل ZIP مورد نیاز</strong>
              </div>
              <p className={styles.infoText}>
                داخل فایل ZIP باید پوشه‌ها با نام کد ملی افراد وجود داشته باشد و
                تصاویر هر فرد داخل پوشه خودش قرار بگیرد.
              </p>
              <div className={styles.zipTree}>
                <div>personnel_images.zip</div>
                <div>└── 0012345678/</div>
                <div>    ├── face1.jpg</div>
                <div>    └── face2.jpg</div>
                <div>└── 0098765432/</div>
                <div>    └── photo.png</div>
              </div>
            </section>
          ) : null}

          {isLoading ? (
            <section className={styles.progressCard}>
              <div className={styles.progressHeader}>
                <p className={styles.progressLabel}>{progressLabel}</p>
                <strong className={styles.progressPercent}>
                  {`${roundedProgress.toLocaleString("fa-IR")}%`}
                </strong>
              </div>
              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-label="وضعیت پردازش فایل در Backend"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={roundedProgress}
              >
                <div
                  className={styles.progressFill}
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className={styles.progressServerMessage}>{progressMessage}</p>
            </section>
          ) : null}

          <div className={styles.helpCard}>
            {isExcel
              ? "راهنما: ابتدا قالب را دانلود و تکمیل کنید؛ سپس فایل اکسل را انتخاب و ارسال کنید."
              : "راهنما: فایل ZIP باید شامل پوشه‌هایی با نام کد ملی افراد باشد و تصاویر هر فرد داخل پوشه خودش قرار بگیرد."}
          </div>
        </div>

        <footer className={styles.footer}>
          <button
            type="button"
            onClick={handleClose}
            className="app-secondary-action"
          >
            {isLoading ? "لغو عملیات" : "انصراف"}
          </button>
          {selectedFile && !isLoading ? (
            <button
              type="button"
              onClick={handleImport}
              className="app-primary-action"
            >
              شروع وارد کردن
            </button>
          ) : null}
        </footer>
      </section>
    </div>
  );
}
