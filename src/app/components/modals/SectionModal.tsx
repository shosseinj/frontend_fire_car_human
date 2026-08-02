"use client";

import React, { useEffect, useMemo, useState } from "react";
import styles from "./AppModal.module.css";
import ComboBox from "../ui/ComboBox";
import { toastError } from "../../utils/alerts";
import { buildEditModalTitle } from "../../utils/editModalTitle";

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
    floor?: string | null;
    description?: string | null;
  } | null;
  lockedBuildingId?: number | null;
}

export default function SectionModal({
  isOpen,
  onClose,
  onSubmit,
  mode,
  buildings,
  initialData,
  lockedBuildingId = null,
}: SectionModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    building_id: 0,
    floor: "",
    description: "",
  });
  const [loading, setLoading] = useState(false);

  const isBuildingLocked =
    mode === "create" &&
    Number.isInteger(lockedBuildingId) &&
    Number(lockedBuildingId) > 0;

  const buildingOptions = useMemo(
    () => [
      { value: 0, label: "بدون ساختمان" },
      ...buildings.map((building) => ({ value: building.id, label: `🏢 ${building.name}` })),
    ],
    [buildings],
  );

  const lockedBuildingName = useMemo(
    () => buildings.find((building) => building.id === lockedBuildingId)?.name ?? "ساختمان انتخاب‌شده",
    [buildings, lockedBuildingId],
  );

  useEffect(() => {
    if (!isOpen) return;
    setFormData({
      name: mode === "edit" ? initialData?.name ?? "" : "",
      building_id: isBuildingLocked ? Number(lockedBuildingId) : initialData?.building_id ?? 0,
      floor: mode === "edit" ? initialData?.floor ?? "" : "",
      description: mode === "edit" ? initialData?.description ?? "" : "",
    });
  }, [initialData, isBuildingLocked, isOpen, lockedBuildingId, mode]);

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
      const buildingId = isBuildingLocked ? Number(lockedBuildingId) : formData.building_id;
      payload.set("building_id", buildingId ? String(buildingId) : "");
      payload.set("floor", formData.floor.trim());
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
              {mode === "create" ? "ایجاد بخش جدید" : buildEditModalTitle("بخش", [initialData?.name], initialData?.id)}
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

              <div className={styles.field}>
                <ComboBox
                  options={buildingOptions}
                  value={formData.building_id}
                  onChange={(value) => setFormData((current) => ({ ...current, building_id: value }))}
                  label={isBuildingLocked ? "ساختمان (قفل‌شده)" : "ساختمان"}
                  disabled={loading || isBuildingLocked}
                  width="100%"
                />
                {isBuildingLocked && (
                  <p className={styles.fieldHint}>
                    🔒 این بخش فقط برای ساختمان «{lockedBuildingName}» ایجاد می‌شود.
                  </p>
                )}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="section-floor">طبقه</label>
                <input
                  id="section-floor"
                  className={styles.input}
                  value={formData.floor}
                  onChange={(event) => setFormData((current) => ({ ...current, floor: event.target.value }))}
                  maxLength={50}
                  placeholder="مثلاً طبقه همکف یا ۲"
                  disabled={loading}
                />
              </div>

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
