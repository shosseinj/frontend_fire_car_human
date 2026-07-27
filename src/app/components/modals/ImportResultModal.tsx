"use client";

import { useMemo } from "react";
import type { ImportResultSummary } from "@/app/utils/importResults";
import styles from "./AppModal.module.css";
import { formatBrowserLocalDateTime } from "../../utils/dateUtils";

type ImportResultModalProps = {
  result: ImportResultSummary;
  onClose: () => void;
  onNewImport: () => void;
};

const STATUS_COPY = {
  success: {
    label: "پردازش موفق",
    icon: "✓",
    description: "همه موارد بدون خطا پردازش شدند.",
  },
  partial: {
    label: "پردازش ناقص",
    icon: "!",
    description: "بخشی از فایل پردازش شد و تعدادی مورد نیازمند بررسی است.",
  },
  failed: {
    label: "پردازش ناموفق",
    icon: "×",
    description: "پردازش تکمیل شد، اما مورد موفقی ثبت نشد.",
  },
} as const;

export default function ImportResultModal({
  result,
  onClose,
  onNewImport,
}: ImportResultModalProps) {
  const errorRows = useMemo(
    () => result.issues.filter((issue) => !issue.status || issue.status === "error"),
    [result.issues],
  );
  const statusCopy = STATUS_COPY[result.status];
  const isZip = result.type === "zip";

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-result-title"
      dir="rtl"
      onClick={onClose}
    >
      <section
        className={`${styles.modalCard} ${styles.importResultCard} app-modal-card`}
        data-result-status={result.status}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={`${styles.header} ${styles.importResultHeader}`}>
          <span className={styles.importResultStatusIcon} aria-hidden="true">
            {statusCopy.icon}
          </span>
          <div className={styles.headerCopy}>
            <span className={styles.importResultStatusLabel}>{statusCopy.label}</span>
            <h2 id="import-result-title" className={styles.title}>
              {isZip ? "نتیجه ورود فایل ZIP" : "نتیجه ورود فایل اکسل"}
            </h2>
            <p className={styles.subtitle} title={result.fileName}>
              <span className={styles.importResultFileName}>{result.fileName}</span>
              <span aria-hidden="true"> · </span>
              {formatBrowserLocalDateTime(result.createdAt, { placeholder: "زمان نامشخص" })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="app-header-button"
            aria-label="بستن نتیجه ورود اطلاعات"
          >
            ✕
          </button>
        </header>

        <div className={styles.importResultBody}>
          <p className={styles.importResultLead}>{statusCopy.description}</p>

          <div className={styles.importResultStats} aria-label="خلاصه نتیجه ورود اطلاعات">
            <div className={styles.importResultStat} data-tone="success">
              <span>موفق</span>
              <strong>{result.successCount.toLocaleString("fa-IR")}</strong>
            </div>
            <div className={styles.importResultStat} data-tone="error">
              <span>خطا</span>
              <strong>{result.failedCount.toLocaleString("fa-IR")}</strong>
            </div>
            <div className={styles.importResultStat} data-tone="warning">
              <span>هشدار</span>
              <strong>{result.warningCount.toLocaleString("fa-IR")}</strong>
            </div>
            <div className={styles.importResultStat} data-tone="skipped">
              <span>ردشده</span>
              <strong>{result.skippedCount.toLocaleString("fa-IR")}</strong>
            </div>
          </div>

          <section className={styles.importResultErrors} aria-labelledby="import-errors-title">
            <div className={styles.importResultErrorsHeader}>
              <div>
                <h3 id="import-errors-title" className={styles.panelTitle}>خطاهای نیازمند بررسی</h3>
                <p className={styles.panelDescription}>
                  فقط فایل‌های ناموفق نمایش داده می‌شوند.
                </p>
              </div>
              <span className={errorRows.length ? styles.countChipDanger : styles.countChipSuccess}>
                {errorRows.length.toLocaleString("fa-IR")} مورد
              </span>
            </div>

            {errorRows.length ? (
              <div className={styles.importResultTableViewport}>
                <table className={styles.importResultTable}>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">فایل</th>
                      <th scope="col">دلیل خطا</th>
                    </tr>
                  </thead>
                  <tbody>
                    {errorRows.map((issue, index) => {
                      const fileName = issue.name ?? issue.nationalCode ?? String(issue.row ?? "—");
                      return (
                        <tr key={`${fileName}-${issue.reason}-${index}`}>
                          <td>{(index + 1).toLocaleString("fa-IR")}</td>
                          <td>
                            <span className={styles.importResultCellEllipsis} title={fileName} dir="auto">
                              {fileName}
                            </span>
                          </td>
                          <td>
                            <span className={styles.importResultCellEllipsis} title={issue.reason} dir="auto">
                              {issue.reason}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={styles.importResultEmpty}>
                خطایی برای نمایش وجود ندارد.
              </div>
            )}
          </section>
        </div>

        <footer className={`${styles.footer} ${styles.importResultFooter}`}>
          <button type="button" onClick={onNewImport} className="app-secondary-action">
            ورود فایل جدید
          </button>
          <button type="button" onClick={onClose} className="app-primary-action">
            بستن
          </button>
        </footer>
      </section>
    </div>
  );
}
