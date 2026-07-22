"use client";

import { X } from "lucide-react";
import { useId, type FormEvent, type ReactNode } from "react";
import modalStyles from "../modals/AppModal.module.css";
import styles from "./management.module.css";

type Props = {
  open: boolean;
  title: string;
  description: string;
  submitLabel: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  wide?: boolean;
};

export default function ManagementModal({
  open,
  title,
  description,
  submitLabel,
  submitting,
  onClose,
  onSubmit,
  children,
  wide = false,
}: Props) {
  const titleId = useId();

  if (!open) return null;

  return (
    <div
      className={modalStyles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      dir="rtl"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <form
        className={`${modalStyles.modalCard} ${styles.managementModal} ${wide ? styles.managementModalWide : ""}`}
        onSubmit={onSubmit}
      >
        <header className={modalStyles.header}>
          <div className={modalStyles.headerCopy}>
            <span className={modalStyles.eyebrow}>مدیریت اطلاعات</span>
            <h2 id={titleId} className={modalStyles.title}>{title}</h2>
            <p className={modalStyles.subtitle}>{description}</p>
          </div>
          <button
            type="button"
            className={modalStyles.closeButton}
            onClick={onClose}
            aria-label="بستن"
            disabled={submitting}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </header>

        <div className={`${modalStyles.body} ${styles.managementModalBody}`}>
          {children}
        </div>

        <footer className={`${modalStyles.footer} ${styles.managementModalFooter}`}>
          <button
            type="button"
            className="app-secondary-action"
            onClick={onClose}
            disabled={submitting}
          >
            انصراف
          </button>
          <button type="submit" className="app-primary-action" disabled={submitting}>
            {submitting ? "در حال ذخیره..." : submitLabel}
          </button>
        </footer>
      </form>
    </div>
  );
}
