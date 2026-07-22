"use client";

import React, { useEffect, useMemo, useState } from "react";
import styles from "./AppModal.module.css";
import ComboBox from "../ui/ComboBox";
import { toastError } from "../../utils/alerts";

interface BuildingOption {
  id: number;
  name: string;
}

interface SectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<unknown>;
  mode: "create" | "edit";
  buildings: BuildingOption[];
  initialData?: {
    id?: number;
    name?: string;
    building_id?: number | null;
    description?: string | null;
  } | null;
}

export default function SectionModal({
  isOpen,
  onClose,
  onSubmit,
  mode,
  buildings,
  initialData,
}: SectionModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    building_id: 0,
    description: "",
  });
  const [loading, setLoading] = useState(false);

  const buildingOptions = useMemo(
    () => [
      { value: 0, label: "بدون ساختمان" },
      ...buildings.map((building) => ({ value: building.id, label: `🏢 ${building.name}` })),
    ],
    [buildings],
  );

  useEffect(() => {
    if (!isOpen) return;
    setFormData({
      name: mode === "edit" ? initialData?.name ?? "" : "",
      building_id: initialData?.building_id ?? 0,
      description: mode === "edit" ? initialData?.description ?? "" : "",
    });
  }, [initialData, isOpen, mode]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = formData.name.trim();
    if (!name) {
      toastError("نام بخش الزامی است", "خطای اعتبارسنجی");
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.set("name", name);
      payload.set("building_id", formData.building_id ? String(formData.building_id) : "");
      payload.set("description", formData.description.trim());
      await onSubmit(payload);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره بخش", "خطا");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section
        className={`${styles.modalCard} ${styles.modalMedium} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="section-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>ساختار مکانی</span>
            <h2 id="section-modal-title" className={styles.title}>
              {mode === "create" ? "ایجاد بخش جدید" : "ویرایش بخش"}
            </h2>
            <p className={styles.description}>بخش را به یک ساختمان متصل کنید یا بدون ساختمان نگه دارید.</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <section className={styles.sectionCard}>
            <div className={styles.fieldsList}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="section-name">
                  نام بخش <span className={styles.required}>*</span>
                </label>
                <input
                  id="section-name"
                  className={styles.input}
                  value={formData.name}
                  onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
                  maxLength={500}
                  disabled={loading}
                  autoFocus
                />
              </div>

              <ComboBox
                options={buildingOptions}
                value={formData.building_id}
                onChange={(value) => setFormData((current) => ({ ...current, building_id: value }))}
                label="ساختمان"
                disabled={loading}
                width="100%"
              />

              <div className={styles.field}>
                <label className={styles.label} htmlFor="section-description">توضیحات</label>
                <textarea
                  id="section-description"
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
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={loading}>انصراف</button>
            <button type="submit" className={styles.primaryAction} disabled={loading}>
              {loading ? "در حال ذخیره..." : mode === "create" ? "ایجاد بخش" : "ذخیره تغییرات"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
