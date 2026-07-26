"use client";

import React, { useEffect, useState } from "react";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import { staticVideoFilename, type StaticVideoResponse } from "../../types/staticVideo";

interface StaticVideoFormState {
  name: string;
  file: File | null;
}

export interface StaticVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<unknown>;
  mode: "create" | "edit";
  staticVideo?: StaticVideoResponse | null;
}

const emptyForm = (): StaticVideoFormState => ({ name: "", file: null });

const isSupportedVideoFile = (file: File): boolean =>
  /\.(mp4|avi|mov|mkv|m4v|webm)$/i.test(file.name);

export default function StaticVideoModal({
  isOpen,
  onClose,
  onSubmit,
  mode,
  staticVideo,
}: StaticVideoModalProps) {
  const [form, setForm] = useState<StaticVideoFormState>(emptyForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(
      mode === "edit" && staticVideo
        ? { name: staticVideo.name, file: null }
        : emptyForm(),
    );
  }, [isOpen, mode, staticVideo]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const name = form.name.trim();
    if (name.length > 300) {
      toastError("نام ویدیوی ثابت حداکثر ۳۰۰ کاراکتر است", "خطای اعتبارسنجی");
      return;
    }
    if (mode === "edit" && !name) {
      toastError("نام ویدیوی ثابت الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (mode === "create" && !form.file) {
      toastError("انتخاب فایل ویدیو الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (form.file && !isSupportedVideoFile(form.file)) {
      toastError("فرمت فایل باید یکی از mp4، avi، mov، mkv، m4v یا webm باشد", "خطای اعتبارسنجی");
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.set("name", name);
      if (form.file) payload.set("file", form.file);
      await onSubmit(payload);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره ویدیوی ثابت", "خطا");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section
        className={`${styles.modalCard} ${styles.staticVideoModal} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="static-video-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت ویدیوی ثابت</span>
            <h2 id="static-video-modal-title" className={styles.title}>
              {mode === "create" ? "افزودن ویدیوی ثابت" : "ویرایش ویدیوی ثابت"}
            </h2>
            <p className={styles.description}>
              {mode === "create"
                ? "فایل ویدیو را انتخاب کنید تا در منبع ویدیوهای ثابت ثبت شود."
                : "نام را تغییر دهید یا در صورت نیاز فایل فعلی را جایگزین کنید."}
            </p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <form className={`${styles.form} ${styles.staticVideoForm}`} onSubmit={handleSubmit}>
          <section className={`${styles.sectionCard} ${styles.staticVideoPanel}`}>
            <div className={styles.cameraFieldGrid}>
              <label className={`${styles.cameraFieldLabel} ${styles.cameraFieldFull}`}>
                <span>نام نمایشی</span>
                <input
                  className={`${styles.input} ${styles.cameraFieldControl}`}
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  disabled={loading}
                  maxLength={300}
                  autoFocus
                  placeholder={mode === "edit" ? "نام ویدیوی ثابت" : "اختیاری؛ در صورت خالی بودن نام فایل استفاده می‌شود"}
                />
              </label>

              {mode === "edit" && staticVideo && (
                <label className={`${styles.cameraFieldLabel} ${styles.cameraFieldFull}`}>
                  <span>فایل فعلی</span>
                  <input
                    className={`${styles.input} ${styles.cameraFieldControl}`}
                    value={staticVideoFilename(staticVideo.source_uri)}
                    disabled
                    dir="ltr"
                  />
                  <span className={styles.fieldHint} dir="ltr">{staticVideo.source_uri}</span>
                </label>
              )}

              <label className={`${styles.cameraFieldLabel} ${styles.cameraFieldFull}`}>
                <span>
                  {mode === "edit" ? "فایل جایگزین" : "فایل ویدیو"}
                  {mode === "create" && <span className={styles.required}> *</span>}
                </span>
                <input
                  className={`${styles.input} ${styles.cameraFieldControl} ${styles.cameraFileInput}`}
                  type="file"
                  accept=".mp4,.avi,.mov,.mkv,.m4v,.webm,video/*"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      file: event.target.files?.[0] ?? null,
                    }))
                  }
                  disabled={loading}
                />
                <span className={styles.fieldHint} dir="ltr">
                  {form.file
                    ? `${form.file.name} — ${(form.file.size / (1024 * 1024)).toFixed(2)} MB`
                    : mode === "edit"
                      ? "بدون تغییر فایل فعلی"
                      : "No file selected"}
                </span>
              </label>

              <label className={styles.cameraFieldLabel}>
                <span>نوع منبع</span>
                <input
                  className={`${styles.input} ${styles.cameraFieldControl}`}
                  value="static_video"
                  disabled
                  dir="ltr"
                />
              </label>
            </div>
          </section>

          <footer className={styles.footer}>
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={loading}>انصراف</button>
            <button type="submit" className={styles.primaryAction} disabled={loading}>
              {loading
                ? "در حال ذخیره..."
                : mode === "create"
                  ? "آپلود ویدیوی ثابت"
                  : "ذخیره تغییرات ویدیو"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
