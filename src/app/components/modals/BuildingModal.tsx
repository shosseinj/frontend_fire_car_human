"use client";

import React, { useEffect, useState } from "react";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import { buildEditModalTitle } from "../../utils/editModalTitle";

interface BuildingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<unknown>;
  mode: "create" | "edit";
  initialData?: {
    id?: number;
    name: string;
    address?: string | null;
    description?: string | null;
  } | null;
}

export default function BuildingModal({
  isOpen,
  onClose,
  onSubmit,
  mode,
  initialData,
}: BuildingModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    description: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormData({
      name: mode === "edit" ? initialData?.name ?? "" : "",
      address: mode === "edit" ? initialData?.address ?? "" : "",
      description: mode === "edit" ? initialData?.description ?? "" : "",
    });
  }, [initialData, isOpen, mode]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = formData.name.trim();
    if (!name) {
      toastError("نام ساختمان الزامی است", "خطای اعتبارسنجی");
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.set("name", name);
      payload.set("address", formData.address.trim());
      payload.set("description", formData.description.trim());
      await onSubmit(payload);
    } catch (error) {
      toastError(
        error instanceof Error ? error.message : "خطا در ذخیره ساختمان",
        "خطا",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section
        className={`${styles.modalCard} ${styles.modalSmall} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="building-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت ساختمان</span>
            <h2 id="building-modal-title" className={styles.title}>
              {mode === "create" ? "ایجاد ساختمان جدید" : buildEditModalTitle("ساختمان", [initialData?.name], initialData?.id)}
            </h2>
            <p className={styles.description}>
              نام، آدرس و توضیحات ساختمان را مطابق اطلاعات مکانی ثبت کنید.
            </p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">
            ×
          </button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <section className={styles.sectionCard}>
            <div className={styles.fieldsList}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="building-name">
                  نام ساختمان <span className={styles.required}>*</span>
                </label>
                <input
                  id="building-name"
                  className={styles.input}
                  value={formData.name}
                  onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
                  maxLength={500}
                  disabled={loading}
                  autoFocus
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="building-address">آدرس</label>
                <textarea
                  id="building-address"
                  className={styles.textarea}
                  value={formData.address}
                  onChange={(event) => setFormData((current) => ({ ...current, address: event.target.value }))}
                  maxLength={1000}
                  disabled={loading}
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="building-description">توضیحات</label>
                <textarea
                  id="building-description"
                  className={styles.textarea}
                  value={formData.description}
                  onChange={(event) => setFormData((current) => ({ ...current, description: event.target.value }))}
                  maxLength={2000}
                  disabled={loading}
                />
              </div>
            </div>
          </section>

          <footer className={styles.footer}>
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={loading}>
              انصراف
            </button>
            <button type="submit" className={styles.primaryAction} disabled={loading}>
              {loading ? "در حال ذخیره..." : mode === "create" ? "ایجاد ساختمان" : "ذخیره تغییرات"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
