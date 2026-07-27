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

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function toCount(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0;
}

function formatFileSize(size: number) {
  if (!size) return "نامشخص";
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(value: string) {
  return formatBrowserLocalDateTime(value, { placeholder: "نامشخص" });
}

export default function ImportResultModal({
  result,
  onClose,
  onNewImport,
}: ImportResultModalProps) {
  const successRate = useMemo(() => {
    if (!result.totalCount) return 0;
    return Math.round((result.successCount / result.totalCount) * 100);
  }, [result.successCount, result.totalCount]);

  const isZip = result.type === "zip";
  const rawResult = asRecord(result.rawResult);
  const rawSummary = asRecord(rawResult.summary);
  const zipDetails = asArray(rawResult.details).map(asRecord);
  const zipSavedImages = toCount(
    rawSummary.total_images_saved ?? rawSummary.total_processed,
  );
  const zipFailedImages = toCount(rawSummary.total_errors);
  const zipProcessedPersonnel = toCount(
    rawSummary.total_persons ?? zipDetails.length,
  );
  const zipSuccessfulPersonnel = zipDetails.filter(
    (detail) => String(detail.status ?? "").toLowerCase() === "success",
  ).length;
  const zipUnsuccessfulPersonnel = Math.max(
    zipProcessedPersonnel - zipSuccessfulPersonnel,
    0,
  );
  const zipSkippedFolders = toCount(
    rawSummary.skipped_folders ?? result.skippedCount,
  );

  const resultTypeTitle = isZip ? "نتیجه ورود ZIP" : "نتیجه ورود اکسل";
  const hasIssues = result.issues.length > 0 || result.failedCount > 0;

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
        className={`${styles.modalCard} app-modal-card`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.header}>
          <div>
            <span
              className={
                hasIssues ? styles.statusChipWarning : styles.statusChipSuccess
              }
            >
              {hasIssues ? "پردازش با هشدار" : "پردازش موفق"}
            </span>
            <h2 id="import-result-title" className={styles.title}>
              {resultTypeTitle}
            </h2>
            <p className={styles.subtitle}>
              فایل <strong>{result.fileName}</strong> در{" "}
              {formatDateTime(result.createdAt)} پردازش شد.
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

        <div className={styles.body}>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span>{isZip ? "کل تصاویر" : "کل رکوردها"}</span>
              <strong>{result.totalCount.toLocaleString("fa-IR")}</strong>
            </div>
            <div className={styles.statCard}>
              <span>{isZip ? "تصاویر موفق" : "موفق"}</span>
              <strong className={styles.successText}>
                {result.successCount.toLocaleString("fa-IR")}
              </strong>
            </div>
            <div className={styles.statCard}>
              <span>{isZip ? "تصاویر ناموفق" : "ناموفق"}</span>
              <strong className={styles.dangerText}>
                {result.failedCount.toLocaleString("fa-IR")}
              </strong>
            </div>
            <div className={styles.statCard}>
              <span>درصد موفقیت</span>
              <strong>{successRate.toLocaleString("fa-IR")}%</strong>
            </div>
          </div>

          <div className={styles.contentGrid}>
            <aside className={styles.panel}>
              <h3 className={styles.panelTitle}>جزئیات فایل</h3>
              <dl className={styles.fileDetails}>
                <div className={styles.detailRow}>
                  <dt>نام فایل</dt>
                  <dd>{result.fileName}</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>نوع ورود</dt>
                  <dd>{isZip ? "ZIP" : "اکسل"}</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>حجم فایل</dt>
                  <dd>{formatFileSize(result.fileSize)}</dd>
                </div>

                {isZip ? (
                  <>
                    <div className={styles.detailRow}>
                      <dt>پوشه‌های پردازش‌شده</dt>
                      <dd>{zipProcessedPersonnel.toLocaleString("fa-IR")}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt>پرسنل دارای تصویر موفق</dt>
                      <dd>{zipSuccessfulPersonnel.toLocaleString("fa-IR")}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt>پرسنل ناموفق یا بدون تصویر</dt>
                      <dd>{zipUnsuccessfulPersonnel.toLocaleString("fa-IR")}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt>تصاویر ذخیره‌شده</dt>
                      <dd>{zipSavedImages.toLocaleString("fa-IR")}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt>تصاویر ناموفق</dt>
                      <dd>{zipFailedImages.toLocaleString("fa-IR")}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt>پوشه‌های ردشده</dt>
                      <dd>{zipSkippedFolders.toLocaleString("fa-IR")}</dd>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.detailRow}>
                      <dt>ایجاد شده</dt>
                      <dd>{result.createdCount.toLocaleString("fa-IR")}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt>به‌روزرسانی شده</dt>
                      <dd>{result.updatedCount.toLocaleString("fa-IR")}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt>رد شده</dt>
                      <dd>{result.skippedCount.toLocaleString("fa-IR")}</dd>
                    </div>
                  </>
                )}
              </dl>
            </aside>

            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h3 className={styles.panelTitle}>خطاها و هشدارها</h3>
                  <p className={styles.panelDescription}>
                    موارد ناموفق یا هشدارهای برگشتی از پردازش فایل.
                  </p>
                </div>
                <span
                  className={
                    result.issues.length
                      ? styles.countChipDanger
                      : styles.countChipSuccess
                  }
                >
                  {result.issues.length.toLocaleString("fa-IR")} مورد
                </span>
              </div>

              {result.issues.length ? (
                <div className={styles.tableWrap}>
                  <table className={styles.issueTable}>
                    <thead>
                      <tr>
                        <th>{isZip ? "پوشه/پرسنل" : "ردیف"}</th>
                        <th>کد ملی</th>
                        <th>{isZip ? "فایل" : "نام"}</th>
                        <th>دلیل</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.issues.map((issue, index) => (
                        <tr key={`${issue.reason}-${index}`}>
                          <td>{issue.row ?? index + 1}</td>
                          <td>{issue.nationalCode ?? "—"}</td>
                          <td>{issue.name ?? "—"}</td>
                          <td className={styles.dangerText}>{issue.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className={styles.emptyState}>
                  خطا یا هشدار قابل نمایش وجود ندارد.
                </div>
              )}
            </section>
          </div>
        </div>

        <footer className={styles.footer}>
          <button
            type="button"
            onClick={onNewImport}
            className="app-secondary-action"
          >
            ورود فایل جدید
          </button>
          <button
            type="button"
            onClick={onClose}
            className="app-primary-action"
          >
            بستن
          </button>
        </footer>
      </section>
    </div>
  );
}
