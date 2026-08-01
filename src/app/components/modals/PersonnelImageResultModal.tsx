"use client";

import { useMemo } from "react";
import type { PersonnelImageResultSummary } from "../../utils/personnelImageResults";
import styles from "./AppModal.module.css";

const STATUS_COPY = {
  success: {
    label: "ثبت کامل",
    description: "همه تصاویر با موفقیت پردازش و ثبت شدند.",
    badgeClass: styles.statusChipSuccess,
  },
  partial: {
    label: "ثبت ناقص",
    description: "بخشی از تصاویر ثبت شد و تعدادی تصویر به دلیل کنترل کیفیت رد شد.",
    badgeClass: styles.statusChipWarning,
  },
  failed: {
    label: "ثبت ناموفق",
    description: "هیچ تصویری ثبت نشد. دلیل هر مورد را بررسی کنید.",
    badgeClass: styles.statusChipError,
  },
} as const;

type PersonnelImageResultModalProps = {
  result: PersonnelImageResultSummary;
  onClose: () => void;
};

export default function PersonnelImageResultModal({
  result,
  onClose,
}: PersonnelImageResultModalProps) {
  const failedItems = useMemo(
    () => result.items.filter((item) => !item.success),
    [result.items],
  );
  const statusCopy = STATUS_COPY[result.status];

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="personnel-image-result-title"
      dir="rtl"
      style={{ zIndex: 1250 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className={`${styles.modalCard} ${styles.importResultModal}`}>
        <header className={styles.header}>
          <div className={styles.importResultHeaderCopy}>
            <div className={styles.importResultTitleRow}>
              <span className={`${styles.statusChip} ${statusCopy.badgeClass}`}>
                {statusCopy.label}
              </span>
              <h2 id="personnel-image-result-title" className={styles.title}>
                نتیجه پردازش تصاویر پرسنل
              </h2>
            </div>
            <p className={styles.importResultMeta}>
              <span>{statusCopy.description}</span>
            </p>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="بستن نتیجه پردازش تصاویر"
          >
            ×
          </button>
        </header>

        <div className={styles.importResultBody}>
          <div
            className={styles.importResultSummaryRow}
            style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
          >
            <div className={`${styles.importResultCount} ${styles.importCountTotal}`}>
              <span>کل تصاویر</span>
              <strong>{result.totalCount.toLocaleString("fa-IR")}</strong>
            </div>
            <div className={`${styles.importResultCount} ${styles.importCountSuccess}`}>
              <span>ثبت‌شده</span>
              <strong>{result.successCount.toLocaleString("fa-IR")}</strong>
            </div>
            <div className={`${styles.importResultCount} ${styles.importCountError}`}>
              <span>ناموفق</span>
              <strong>{result.failedCount.toLocaleString("fa-IR")}</strong>
            </div>
          </div>

          <section className={styles.importResultTableSection}>
            <div className={styles.importResultTableHeader}>
              <div>
                <h3 className={styles.panelTitle}>تصاویر ناموفق</h3>
                <p className={styles.panelDescription}>
                  علت رد شدن هر تصویر از پاسخ واقعی سرور نمایش داده می‌شود.
                </p>
              </div>
              <span className={styles.importResultRowsCount}>
                {failedItems.length.toLocaleString("fa-IR")} مورد
              </span>
            </div>

            {failedItems.length > 0 ? (
              <div className={styles.importResultTableWrap}>
                <table className={styles.importResultTable}>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">وضعیت</th>
                      <th scope="col">فایل</th>
                      <th scope="col">کد خطا</th>
                      <th scope="col">دلیل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {failedItems.map((item, rowIndex) => (
                      <tr key={`${item.index}-${item.fileName}-${rowIndex}`}>
                        <td>{(rowIndex + 1).toLocaleString("fa-IR")}</td>
                        <td>
                          <span className={`${styles.statusChip} ${styles.statusChipError} ${styles.importResultStatusBadge}`}>
                            ناموفق
                          </span>
                        </td>
                        <td title={item.fileName}>{item.fileName}</td>
                        <td title={item.failureCode || "—"}>{item.failureCode || "—"}</td>
                        <td title={item.failureMessage || "دلیل نامشخص"}>
                          <span className={styles.importResultReasonCompact}>
                            {item.failureMessage || "دلیل نامشخص"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={styles.importResultEmptyState}>
                همه تصاویر با موفقیت ثبت شدند.
              </div>
            )}
          </section>
        </div>

        <footer className={styles.footer}>
          <button type="button" className={styles.primaryAction} onClick={onClose}>
            تأیید و بستن
          </button>
        </footer>
      </section>
    </div>
  );
}
