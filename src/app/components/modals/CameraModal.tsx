"use client";

import React, { useEffect, useMemo, useState } from "react";
import ComboBox from "../ui/ComboBox";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import type { CameraResponse, CameraTask } from "../../types/camera";
import { getCameraSectionId } from "../../types/camera";
import type { SectionResponse } from "../../types/location";

const TASK_OPTIONS: Array<{ value: CameraTask; label: string; description: string }> = [
  { value: "face_recognition", label: "تشخیص چهره", description: "پردازش و شناسایی چهره" },
  { value: "plate_recognition", label: "تشخیص پلاک", description: "پردازش پلاک خودرو" },
  { value: "fire_smoke", label: "حریق و دود", description: "تشخیص آتش یا دود" },
];


interface CameraFormState {
  camera_id: string;
  name: string;
  source_uri: string;
  enabled: boolean;
  frame_width: number;
  frame_height: number;
  tasks: CameraTask[];
  section_id: number;
  remove_source_uri: boolean;
}

export interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<unknown>;
  mode: "create" | "edit";
  camera?: CameraResponse | null;
  sections: SectionResponse[];
}

export default function CameraModal({
  isOpen,
  onClose,
  onSubmit,
  mode,
  camera,
  sections,
}: CameraModalProps) {
  const [formData, setFormData] = useState<CameraFormState>({
    camera_id: "",
    name: "",
    source_uri: "",
    enabled: true,
    frame_width: 640,
    frame_height: 640,
    tasks: [],
    section_id: 0,
    remove_source_uri: false,
  });
  const [loading, setLoading] = useState(false);

  const currentSectionId = getCameraSectionId(camera);
  const sectionOptions = useMemo(
    () => [
      {
        value: 0,
        label: "بدون بخش",
      },
      ...sections.map((section) => ({ value: section.id, label: section.name })),
    ],
    [currentSectionId, mode, sections],
  );

  useEffect(() => {
    if (!isOpen) return;
    if (mode === "edit" && camera) {
      setFormData({
        camera_id: camera.camera_id,
        name: camera.name,
        source_uri: "",
        enabled: camera.enabled,
        frame_width: camera.frame_width,
        frame_height: camera.frame_height,
        tasks: [...camera.tasks],
        section_id: currentSectionId ?? 0,
        remove_source_uri: false,
      });
      return;
    }

    setFormData({
      camera_id: "",
      name: "",
      source_uri: "",
      enabled: true,
      frame_width: 640,
      frame_height: 640,
      tasks: [],
      section_id: 0,
      remove_source_uri: false,
    });
  }, [camera, currentSectionId, isOpen, mode]);

  const toggleTask = (task: CameraTask) => {
    setFormData((current) => ({
      ...current,
      tasks: current.tasks.includes(task)
        ? current.tasks.filter((item) => item !== task)
        : [...current.tasks, task],
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cameraId = formData.camera_id.trim();
    const name = formData.name.trim();

    if (!cameraId) {
      toastError("شناسه دوربین الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (cameraId.length > 200) {
      toastError("شناسه دوربین حداکثر ۲۰۰ نویسه است", "خطای اعتبارسنجی");
      return;
    }
    if (!name) {
      toastError("نام دوربین الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (name.length > 300) {
      toastError("نام دوربین حداکثر ۳۰۰ نویسه است", "خطای اعتبارسنجی");
      return;
    }
    if (
      !Number.isInteger(formData.frame_width) ||
      !Number.isInteger(formData.frame_height) ||
      formData.frame_width < 16 ||
      formData.frame_width > 4096 ||
      formData.frame_height < 16 ||
      formData.frame_height > 4096
    ) {
      toastError("عرض و ارتفاع باید عدد صحیح بین ۱۶ و ۴۰۹۶ باشند", "خطای اعتبارسنجی");
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.set("camera_id", cameraId);
      payload.set("name", name);
      payload.set("enabled", String(formData.enabled));
      payload.set("frame_width", String(formData.frame_width));
      payload.set("frame_height", String(formData.frame_height));
      payload.set("tasks", JSON.stringify(formData.tasks));
      payload.set("section_id", formData.section_id ? String(formData.section_id) : "");

      if (mode === "create") {
        payload.set("source_uri_mode", "replace");
        payload.set("source_uri", formData.source_uri.trim());
      } else if (formData.remove_source_uri) {
        payload.set("source_uri_mode", "remove");
      } else if (formData.source_uri.trim()) {
        payload.set("source_uri_mode", "replace");
        payload.set("source_uri", formData.source_uri.trim());
      } else {
        payload.set("source_uri_mode", "preserve");
      }

      await onSubmit(payload);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره دوربین", "خطا");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section
        className={`${styles.modalCard} ${styles.modalLarge} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="camera-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت دوربین</span>
            <h2 id="camera-modal-title" className={styles.title}>
              {mode === "create" ? "افزودن دوربین" : "ویرایش دوربین"}
            </h2>
            <p className={styles.description}>
              مشخصات منبع و وظایف پردازشی را مطابق قرارداد فعلی بک‌اند تنظیم کنید.
            </p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <section className={styles.sectionCard}>
            <div className={styles.fieldGrid}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="camera-id">
                  شناسه دوربین <span className={styles.required}>*</span>
                </label>
                <input
                  id="camera-id"
                  className={styles.input}
                  value={formData.camera_id}
                  onChange={(event) => setFormData((current) => ({ ...current, camera_id: event.target.value }))}
                  disabled={loading || mode === "edit"}
                  maxLength={200}
                  dir="ltr"
                />
                {mode === "edit" && <p className={styles.fieldHint}>شناسه دوربین پس از ایجاد قابل تغییر نیست.</p>}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="camera-name">
                  نام دوربین <span className={styles.required}>*</span>
                </label>
                <input
                  id="camera-name"
                  className={styles.input}
                  value={formData.name}
                  onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
                  disabled={loading}
                  maxLength={300}
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="frame-width">عرض فریم</label>
                <input
                  id="frame-width"
                  className={styles.input}
                  type="number"
                  min={16}
                  max={4096}
                  step={1}
                  value={formData.frame_width}
                  onChange={(event) => setFormData((current) => ({ ...current, frame_width: Number(event.target.value) }))}
                  disabled={loading}
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="frame-height">ارتفاع فریم</label>
                <input
                  id="frame-height"
                  className={styles.input}
                  type="number"
                  min={16}
                  max={4096}
                  step={1}
                  value={formData.frame_height}
                  onChange={(event) => setFormData((current) => ({ ...current, frame_height: Number(event.target.value) }))}
                  disabled={loading}
                />
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="source-uri">آدرس منبع ویدیو</label>
              <input
                id="source-uri"
                className={styles.input}
                value={formData.source_uri}
                onChange={(event) => setFormData((current) => ({ ...current, source_uri: event.target.value, remove_source_uri: false }))}
                disabled={loading || formData.remove_source_uri}
                placeholder={mode === "edit" ? "برای حفظ آدرس فعلی، این فیلد را خالی بگذارید" : "rtsp://... یا مسیر فایل"}
                dir="ltr"
              />
              {mode === "edit" && (
                <p className={styles.fieldHint}>
                  مقدار نمایش‌داده‌شده توسط بک‌اند ممکن است ماسک شده باشد؛ آدرس فعلی فقط زمانی تغییر می‌کند که مقدار جدید وارد کنید.
                </p>
              )}
            </div>

            {mode === "edit" && (
              <label className={styles.switchCard}>
                <span className={styles.switchText}>
                  <strong className={styles.toggleTitle}>حذف آدرس منبع فعلی</strong>
                  <span className={styles.toggleDescription}>با فعال‌کردن این گزینه، `source_uri` برابر null ارسال می‌شود.</span>
                </span>
                <input
                  className={styles.switchInput}
                  type="checkbox"
                  checked={formData.remove_source_uri}
                  onChange={(event) => setFormData((current) => ({ ...current, remove_source_uri: event.target.checked, source_uri: "" }))}
                  disabled={loading}
                />
                <span className={styles.switchTrack} aria-hidden="true"><span className={styles.switchThumb} /></span>
              </label>
            )}

            <ComboBox
              options={sectionOptions}
              value={formData.section_id}
              onChange={(value) => setFormData((current) => ({ ...current, section_id: value }))}
              label="بخش دوربین"
              disabled={loading}
              width="100%"
            />
            {mode === "edit" && currentSectionId && formData.section_id === 0 && (
              <p className={styles.fieldHint}>با ذخیره این انتخاب، انتساب بخش از metadata دوربین حذف می‌شود.</p>
            )}
          </section>

          <section className={styles.sectionCard}>
            <div className={styles.sectionHeaderInline}>
              <h3 className={styles.sectionTitle}>وظایف هوش مصنوعی</h3>
              <p className={styles.sectionDescription}>انتخاب خالی یعنی پخش ویدیو بدون پردازش هوش مصنوعی.</p>
            </div>
            <div className={styles.fieldGrid}>
              {TASK_OPTIONS.map((task) => (
                <label key={task.value} className={styles.switchCard}>
                  <span className={styles.switchText}>
                    <strong className={styles.toggleTitle}>{task.label}</strong>
                    <span className={styles.toggleDescription}>{task.description}</span>
                  </span>
                  <input
                    className={styles.switchInput}
                    type="checkbox"
                    checked={formData.tasks.includes(task.value)}
                    onChange={() => toggleTask(task.value)}
                    disabled={loading}
                  />
                  <span className={styles.switchTrack} aria-hidden="true"><span className={styles.switchThumb} /></span>
                </label>
              ))}
            </div>

            <label className={styles.switchCard}>
              <span className={styles.switchText}>
                <strong className={styles.toggleTitle}>دوربین فعال باشد</strong>
                <span className={styles.toggleDescription}>دوربین غیرفعال فریم تولید نمی‌کند.</span>
              </span>
              <input
                className={styles.switchInput}
                type="checkbox"
                checked={formData.enabled}
                onChange={(event) => setFormData((current) => ({ ...current, enabled: event.target.checked }))}
                disabled={loading}
              />
              <span className={styles.switchTrack} aria-hidden="true"><span className={styles.switchThumb} /></span>
            </label>
          </section>

          <footer className={styles.footer}>
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={loading}>انصراف</button>
            <button type="submit" className={styles.primaryAction} disabled={loading}>
              {loading ? "در حال ذخیره..." : mode === "create" ? "ایجاد دوربین" : "ذخیره تغییرات"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
