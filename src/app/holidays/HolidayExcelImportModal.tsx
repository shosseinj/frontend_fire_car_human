"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, UploadCloud } from "lucide-react";
import modalStyles from "../components/modals/AppModal.module.css";
import { authFetch } from "../providers/AuthProvider";
import { URLs } from "../config/urls";
import { alertSuccess, toastError } from "../utils/alerts";
import { extractApiErrorMessage } from "../utils/apiError";
import styles from "./HolidaysPage.module.css";
import {
  parseHolidayImportRows,
  type HolidayImportIssue,
  type HolidayImportParseResult,
  type HolidayImportRow,
} from "./holidayExcelImport";

type HolidayExcelImportModalProps = {
  open: boolean;
  onClose: () => void;
  onImported: () => Promise<void> | void;
};

type ImportFailure = {
  rowNumber: number;
  name: string;
  message: string;
};

type SelectedImport = HolidayImportParseResult & {
  fileName: string;
  fileSize: number;
};

const ACCEPTED_EXTENSIONS = ["xlsx", "xlsm", "xls"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const fieldLabels: Record<HolidayImportIssue["field"], string> = {
  row: "ردیف",
  name: "نام تعطیلی",
  date: "تاریخ",
  description: "توضیحات",
  holiday_type: "نوع تعطیلی",
  every_year: "تکرار سالانه",
  is_active: "وضعیت",
};
const typeLabels = {
  national: "ملی",
  religious: "مذهبی",
  company: "سازمانی",
  other: "سایر",
};

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size.toLocaleString("fa-IR")} بایت`;
  if (size < 1024 * 1024) return `${(size / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} کیلوبایت`;
  return `${(size / (1024 * 1024)).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} مگابایت`;
};

async function readApiFailure(response: Response, fallback: string): Promise<string> {
  const payload = await response.json().catch(async () => response.text().catch(() => ""));
  return extractApiErrorMessage(payload, fallback);
}

async function createHoliday(row: HolidayImportRow): Promise<void> {
  const response = await authFetch(`${URLs.fastapi.holidays}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(row.payload),
  });

  if (!response.ok) throw new Error(await readApiFailure(response, "ثبت تعطیلی ناموفق بود."));

  const created = (await response.json().catch(() => null)) as { id?: unknown } | null;
  if (row.payload.is_active || typeof created?.id !== "number") return;

  const deactivateResponse = await authFetch(`${URLs.fastapi.holidays}/${created.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ is_active: false }),
  });
  if (!deactivateResponse.ok) {
    throw new Error(await readApiFailure(deactivateResponse, "تعطیلی ثبت شد اما غیرفعال‌سازی آن ناموفق بود."));
  }
}

export default function HolidayExcelImportModal({ open, onClose, onImported }: HolidayExcelImportModalProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selected, setSelected] = useState<SelectedImport | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [failures, setFailures] = useState<ImportFailure[]>([]);
  const [completedSuccesses, setCompletedSuccesses] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !importing) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [importing, onClose, open]);

  useEffect(() => {
    if (open) return;
    setSelected(null);
    setFailures([]);
    setCompletedSuccesses(0);
    setProgress({ completed: 0, total: 0 });
  }, [open]);

  if (!open) return null;

  const parseFile = async (file: File) => {
    const extension = file.name.split(".").pop()?.toLocaleLowerCase("en-US") ?? "";
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      toastError("فقط فایل‌های Excel با فرمت xlsx، xlsm یا xls قابل قبول هستند.", "فایل نامعتبر");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toastError("حجم فایل اکسل نباید بیشتر از ۱۰ مگابایت باشد.", "فایل بزرگ است");
      return;
    }

    setParsing(true);
    setFailures([]);
    setCompletedSuccesses(0);
    setProgress({ completed: 0, total: 0 });
    try {
      const xlsxModule = (await import("xlsx")) as typeof import("xlsx") & { default?: typeof import("xlsx") };
      const XLSX = xlsxModule.default ?? xlsxModule;
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) throw new Error("فایل اکسل هیچ برگه‌ای ندارد.");

      const worksheet = workbook.Sheets[firstSheetName];
      const sourceRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: "", raw: true });
      if (!sourceRows.length) throw new Error("برگه اول فایل اکسل هیچ ردیف اطلاعاتی ندارد.");

      setSelected({ fileName: file.name, fileSize: file.size, ...parseHolidayImportRows(sourceRows) });
    } catch (error) {
      setSelected(null);
      toastError(error instanceof Error ? error.message : "خواندن فایل اکسل ناموفق بود.", "خطا در خواندن فایل");
    } finally {
      setParsing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void parseFile(file);
  };

  const downloadTemplate = async () => {
    if (downloadingTemplate) return;
    setDownloadingTemplate(true);
    try {
      const xlsxModule = (await import("xlsx")) as typeof import("xlsx") & { default?: typeof import("xlsx") };
      const XLSX = xlsxModule.default ?? xlsxModule;
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet([
        {
          "نام تعطیلی": "روز نمونه",
          تاریخ: "1405/01/01",
          "نوع تعطیلی": "ملی",
          توضیحات: "توضیحات اختیاری",
          "تکرار سالانه": "خیر",
          "وضعیت فعال": "بله",
        },
        {
          "نام تعطیلی": "تعطیلی سازمانی",
          تاریخ: "2026-04-01",
          "نوع تعطیلی": "سازمانی",
          توضیحات: "تاریخ میلادی نیز پذیرفته می‌شود",
          "تکرار سالانه": "بله",
          "وضعیت فعال": "بله",
        },
      ]);
      worksheet["!cols"] = [{ wch: 28 }, { wch: 16 }, { wch: 18 }, { wch: 38 }, { wch: 18 }, { wch: 16 }];

      const guide = XLSX.utils.aoa_to_sheet([
        ["راهنمای ورود تعطیلی‌ها"],
        ["ستون", "اجباری", "مقادیر قابل قبول"],
        ["نام تعطیلی", "بله", "حداقل ۲ و حداکثر ۲۵۵ کاراکتر"],
        ["تاریخ", "بله", "شمسی: 1405/01/01 یا میلادی: 2026-03-21"],
        ["نوع تعطیلی", "خیر", "ملی، مذهبی، سازمانی، سایر یا national/religious/company/other"],
        ["توضیحات", "خیر", "متن آزاد"],
        ["تکرار سالانه", "خیر", "بله/خیر، ۱/۰ یا true/false؛ پیش‌فرض خیر"],
        ["وضعیت فعال", "خیر", "بله/خیر، فعال/غیرفعال، ۱/۰؛ پیش‌فرض بله"],
      ]);
      guide["!cols"] = [{ wch: 22 }, { wch: 12 }, { wch: 72 }];

      XLSX.utils.book_append_sheet(workbook, worksheet, "تعطیلی‌ها");
      XLSX.utils.book_append_sheet(workbook, guide, "راهنما");
      XLSX.writeFile(workbook, "holiday-import-template.xlsx", { compression: true });
    } catch (error) {
      toastError(error instanceof Error ? error.message : "ساخت قالب اکسل ناموفق بود.", "خطا در دانلود قالب");
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const startImport = async () => {
    if (!selected || importing) return;
    if (selected.issues.length) {
      toastError("ابتدا خطاهای فایل اکسل را اصلاح و فایل را دوباره انتخاب کنید.", "فایل نیازمند اصلاح است");
      return;
    }
    if (!selected.rows.length) {
      toastError("هیچ ردیف معتبری برای ورود وجود ندارد.", "فایل خالی است");
      return;
    }

    setImporting(true);
    setFailures([]);
    setCompletedSuccesses(0);
    setProgress({ completed: 0, total: selected.rows.length });
    const nextFailures: ImportFailure[] = [];
    let successes = 0;

    for (const row of selected.rows) {
      try {
        await createHoliday(row);
        successes += 1;
      } catch (error) {
        nextFailures.push({
          rowNumber: row.rowNumber,
          name: row.payload.name,
          message: extractApiErrorMessage(error, "ثبت این ردیف ناموفق بود."),
        });
      } finally {
        setProgress((previous) => ({ ...previous, completed: previous.completed + 1 }));
      }
    }

    setFailures(nextFailures);
    setCompletedSuccesses(successes);
    await onImported();
    setImporting(false);

    if (!nextFailures.length) {
      await alertSuccess(`${successes.toLocaleString("fa-IR")} تعطیلی با موفقیت از اکسل ثبت شد.`, "ورود موفق");
      onClose();
    }
  };

  const validCount = selected?.rows.length ?? 0;
  const issueCount = selected?.issues.length ?? 0;
  const finished = progress.total > 0 && progress.completed === progress.total;
  const progressPercent = progress.total ? Math.round((progress.completed / progress.total) * 100) : 0;

  return (
    <div
      className={modalStyles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="holiday-import-modal-title"
      dir="rtl"
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => event.target === event.currentTarget && !importing && onClose()}
    >
      <section className={`${modalStyles.modalCard} app-modal-card ${styles.importModalCard}`}>
        <header className={modalStyles.header}>
          <span className={modalStyles.iconBadge} aria-hidden="true"><FileSpreadsheet size={24} /></span>
          <div className={modalStyles.headerCopy}>
            <h2 id="holiday-import-modal-title" className={modalStyles.title}>ورود گروهی تعطیلی‌ها از اکسل</h2>
            <p className={modalStyles.subtitle}>قالب را دریافت کنید، اطلاعات تعطیلی‌ها را تکمیل کنید و فایل را برای ثبت گروهی انتخاب کنید.</p>
          </div>
          <button type="button" className="app-header-button" onClick={onClose} disabled={importing} aria-label="بستن">✕</button>
        </header>

        <div className={modalStyles.body}>
          <section className={modalStyles.infoCard}>
            <div className={modalStyles.infoHeader}><strong>ساختار فایل</strong></div>
            <p className={modalStyles.infoText}>نام تعطیلی و تاریخ اجباری‌اند. تاریخ شمسی و میلادی پذیرفته می‌شود و نوع، توضیحات، تکرار سالانه و وضعیت اختیاری هستند.</p>
          </section>

          <div className={modalStyles.actionGrid}>
            <button type="button" className={modalStyles.actionButton} onClick={() => void downloadTemplate()} disabled={downloadingTemplate || importing}>
              <Download size={18} />
              {downloadingTemplate ? "در حال دانلود..." : "دانلود قالب اکسل"}
            </button>
            <label className={modalStyles.filePicker} htmlFor={inputId} aria-disabled={parsing || importing}>
              <UploadCloud size={18} />
              {selected ? "انتخاب فایل دیگر" : "انتخاب فایل اکسل"}
            </label>
          </div>

          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept=".xlsx,.xlsm,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className={modalStyles.hiddenInput}
            onChange={onFileChange}
            disabled={parsing || importing}
          />

          {parsing ? (
            <section className={modalStyles.progressCard}>
              <strong>در حال بررسی فایل اکسل...</strong>
              <div className={modalStyles.progressTrack}><div className={modalStyles.progressFill} style={{ width: "55%" }} /></div>
            </section>
          ) : null}

          {selected ? (
            <>
              <div className={modalStyles.fileCard}>
                <span className={modalStyles.fileName}>{selected.fileName}</span>
                <span className={modalStyles.fileSize}>{formatFileSize(selected.fileSize)}</span>
              </div>

              <section className={modalStyles.optionsCard}>
                <div className={styles.importSummaryGrid}>
                  <div><span>ردیف معتبر</span><strong>{validCount.toLocaleString("fa-IR")}</strong></div>
                  <div data-state={issueCount ? "error" : "success"}><span>خطای فایل</span><strong>{issueCount.toLocaleString("fa-IR")}</strong></div>
                  <div><span>ردیف خالی</span><strong>{selected.ignoredRows.toLocaleString("fa-IR")}</strong></div>
                </div>
              </section>

              {selected.issues.length ? (
                <section className={`${modalStyles.optionsCard} ${styles.importStateCard}`}>
                  <div className={styles.importStateTitle}><AlertTriangle size={20} /><strong>فایل نیازمند اصلاح است</strong></div>
                  <div className={styles.importResultList}>
                    {selected.issues.slice(0, 12).map((issue, index) => (
                      <div key={`${issue.rowNumber}-${issue.field}-${index}`}>
                        <span>ردیف {issue.rowNumber.toLocaleString("fa-IR")} · {fieldLabels[issue.field]}</span>
                        <p>{issue.message}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : (
                <section className={`${modalStyles.optionsCard} ${styles.importStateCard}`}>
                  <div className={styles.importStateTitle}><CheckCircle2 size={20} /><strong>فایل آماده ورود است</strong></div>
                  <div className={styles.importPreviewList}>
                    {selected.rows.slice(0, 6).map((row) => (
                      <div key={row.rowNumber}>
                        <span className={styles.importPreviewIndex}>{row.rowNumber.toLocaleString("fa-IR")}</span>
                        <div><strong>{row.payload.name}</strong><small>{row.sourceDate} · {typeLabels[row.payload.holiday_type]} · {row.payload.every_year ? "سالانه" : "یک‌بار"}</small></div>
                        <span className={row.payload.is_active ? styles.importActive : styles.importInactive}>{row.payload.is_active ? "فعال" : "غیرفعال"}</span>
                      </div>
                    ))}
                  </div>
                  {selected.rows.length > 6 ? <p className={styles.importMoreRows}>و {(selected.rows.length - 6).toLocaleString("fa-IR")} ردیف دیگر</p> : null}
                </section>
              )}
            </>
          ) : null}

          {(importing || finished) ? (
            <section className={modalStyles.progressCard} aria-live="polite">
              <div className={styles.importProgressHeader}>
                <strong>{importing ? "در حال ثبت تعطیلی‌ها" : "پردازش پایان یافت"}</strong>
                <span className={modalStyles.progressLabel}>{progress.completed.toLocaleString("fa-IR")} از {progress.total.toLocaleString("fa-IR")} ردیف</span>
              </div>
              <div className={modalStyles.progressTrack}><div className={modalStyles.progressFill} style={{ width: `${progressPercent}%` }} /></div>
            </section>
          ) : null}

          {failures.length ? (
            <section className={`${modalStyles.optionsCard} ${styles.importStateCard}`}>
              <div className={styles.importStateTitle}><AlertTriangle size={20} /><strong>{completedSuccesses.toLocaleString("fa-IR")} موفق، {failures.length.toLocaleString("fa-IR")} ناموفق</strong></div>
              <div className={styles.importResultList}>
                {failures.slice(0, 15).map((failure) => (
                  <div key={`${failure.rowNumber}-${failure.name}`}>
                    <span>ردیف {failure.rowNumber.toLocaleString("fa-IR")} · {failure.name}</span>
                    <p>{failure.message}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <footer className={modalStyles.footer}>
          <button type="button" className="app-secondary-action" onClick={onClose} disabled={importing}>{importing ? "در حال پردازش" : "انصراف"}</button>
          <button type="button" className="app-primary-action" onClick={() => void startImport()} disabled={!selected || !validCount || Boolean(issueCount) || parsing || importing || finished}>
            {importing ? `در حال ورود ${progress.completed.toLocaleString("fa-IR")} از ${progress.total.toLocaleString("fa-IR")}` : `شروع ورود ${validCount.toLocaleString("fa-IR")} تعطیلی`}
          </button>
        </footer>
      </section>
    </div>
  );
}
