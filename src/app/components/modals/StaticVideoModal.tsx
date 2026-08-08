"use client";

import React, { useEffect, useState, type CSSProperties } from "react";
import { CarFront, Check, Flame, ScanFace, type LucideIcon } from "lucide-react";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import { buildEditModalTitle } from "../../utils/editModalTitle";
import type {
  ProcessingSource,
  ProcessingType,
  TaskDrawOptionKey,
  TaskThresholdKey,
} from "../../task-management/types";
import {
  BACKEND_TASK_TO_PROCESSING,
  DEFAULT_DRAW_OPTIONS,
  DEFAULT_THRESHOLDS,
  readDrawOptionsFromMetadata,
} from "../../task-management/types";
import {
  DEFAULT_CAMERA_SOURCE_OPTIONS,
  type CameraSourceOptions,
} from "../../types/cameraAdvanced";
import { staticVideoFilename, type StaticVideoResponse } from "../../types/staticVideo";

type StaticVideoTab = "details" | "ai";

interface StaticVideoFormState {
  name: string;
  file: File | null;
  loop: boolean;
}

export interface StaticVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<unknown>;
  mode: "create" | "edit";
  staticVideo?: StaticVideoResponse | null;
  sourceConfig?: ProcessingSource | null;
}

const PROCESS_OPTIONS: Array<{
  id: ProcessingType;
  label: string;
  description: string;
  icon: LucideIcon;
}> = [
  { id: "face", label: "تشخیص چهره", description: "انسان، چهره و شناسایی هویت", icon: ScanFace },
  { id: "plate", label: "تشخیص پلاک", description: "خودرو، پلاک و کنترل هم‌پوشانی", icon: CarFront },
  { id: "fire", label: "تشخیص حریق و دود", description: "تشخیص مستقل آتش و دود", icon: Flame },
];

const THRESHOLDS: Record<ProcessingType, Array<{ key: TaskThresholdKey; label: string }>> = {
  face: [
    { key: "face_human_confidence", label: "اطمینان انسان" },
    { key: "face_detection_confidence", label: "اطمینان چهره" },
    { key: "face_recognition_threshold", label: "آستانه تطبیق مدل" },
    { key: "face_rec_score", label: "آستانه پایین" },
    { key: "confirmation_threshold", label: "آستانه بالا" },
  ],
  plate: [
    { key: "vehicle_confidence", label: "اطمینان خودرو" },
    { key: "vehicle_iou", label: "هم‌پوشانی خودرو" },
    { key: "plate_confidence", label: "اطمینان پلاک" },
    { key: "plate_iou", label: "هم‌پوشانی پلاک" },
  ],
  fire: [
    { key: "fire_confidence", label: "اطمینان آتش" },
    { key: "smoke_confidence", label: "اطمینان دود" },
  ],
};

const DRAW_OPTIONS: Record<ProcessingType, Array<{ key: TaskDrawOptionKey; label: string }>> = {
  face: [
    { key: "draw_human", label: "ترسیم انسان" },
    { key: "draw_face", label: "ترسیم چهره" },
    { key: "draw_skeleton", label: "ترسیم اسکلت" },
  ],
  plate: [
    { key: "draw_vehicle", label: "ترسیم خودرو" },
    { key: "draw_plate", label: "ترسیم پلاک" },
  ],
  fire: [
    { key: "draw_fire", label: "ترسیم آتش" },
    { key: "draw_smoke", label: "ترسیم دود" },
  ],
};

const emptyForm = (): StaticVideoFormState => ({ name: "", file: null, loop: false });

const emptySourceOptions = (): CameraSourceOptions => ({
  ...DEFAULT_CAMERA_SOURCE_OPTIONS,
  processes: [],
  thresholds: { ...DEFAULT_THRESHOLDS },
  drawOptions: { ...DEFAULT_DRAW_OPTIONS },
});

const sourceOptionsFromConfig = (source?: ProcessingSource | null): CameraSourceOptions => {
  if (!source) return emptySourceOptions();

  const thresholds = { ...DEFAULT_THRESHOLDS };
  (Object.keys(thresholds) as TaskThresholdKey[]).forEach((key) => {
    const value = source.effectiveSettings[key];
    if (typeof value === "number" && Number.isFinite(value)) thresholds[key] = value;
  });

  return {
    enabled: source.enabled,
    processes: source.tasks.flatMap((task) => {
      const process = BACKEND_TASK_TO_PROCESSING[task];
      return process ? [process] : [];
    }),
    thresholds,
    drawOptions: readDrawOptionsFromMetadata(source.metadata),
  };
};

const isSupportedVideoFile = (file: File): boolean =>
  /\.(mp4|avi|mov|mkv|m4v|webm)$/i.test(file.name);

export default function StaticVideoModal({
  isOpen,
  onClose,
  onSubmit,
  mode,
  staticVideo,
  sourceConfig,
}: StaticVideoModalProps) {
  const [activeTab, setActiveTab] = useState<StaticVideoTab>("details");
  const [form, setForm] = useState<StaticVideoFormState>(emptyForm);
  const [sourceOptions, setSourceOptions] = useState<CameraSourceOptions>(emptySourceOptions);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab("details");
    setForm(
      mode === "edit" && staticVideo
        ? { name: staticVideo.name, file: null, loop: staticVideo.loop }
        : emptyForm(),
    );
    setSourceOptions(sourceOptionsFromConfig(sourceConfig));
  }, [isOpen, mode, sourceConfig, staticVideo]);

  const setProcessEnabled = (process: ProcessingType, enabled: boolean) => {
    setSourceOptions((current) => ({
      ...current,
      processes: enabled
        ? current.processes.includes(process)
          ? current.processes
          : [...current.processes, process]
        : current.processes.filter((item) => item !== process),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const name = form.name.trim();
    if (name.length > 300) {
      setActiveTab("details");
      toastError("نام ویدیوی ثابت حداکثر ۳۰۰ کاراکتر است", "خطای اعتبارسنجی");
      return;
    }
    if (mode === "edit" && !name) {
      setActiveTab("details");
      toastError("نام ویدیوی ثابت الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (mode === "create" && !form.file) {
      setActiveTab("details");
      toastError("انتخاب فایل ویدیو الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (form.file && !isSupportedVideoFile(form.file)) {
      setActiveTab("details");
      toastError("فرمت فایل باید یکی از mp4، avi، mov، mkv، m4v یا webm باشد", "خطای اعتبارسنجی");
      return;
    }
    if (
      sourceOptions.processes.includes("face")
      && sourceOptions.thresholds.confirmation_threshold < sourceOptions.thresholds.face_rec_score
    ) {
      setActiveTab("ai");
      toastError("آستانه بالا باید بزرگ‌تر یا مساوی آستانه پایین باشد", "خطای آستانه‌ها");
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.set("name", name);
      if (form.file) payload.set("file", form.file);
      payload.set("loop", String(form.loop));
      payload.set("source_options", JSON.stringify(sourceOptions));
      await onSubmit(payload);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره ویدیوی ثابت", "خطا");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const tabButton = (id: StaticVideoTab, icon: string, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === id}
      className={`${styles.cameraTab} ${activeTab === id ? styles.cameraTabActive : ""}`}
      onClick={() => setActiveTab(id)}
      disabled={loading}
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </button>
  );

  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section
        className={`${styles.modalCard} ${styles.cameraModal} ${styles.staticVideoModal} app-modal-card`}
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
              {mode === "create" ? "افزودن ویدیوی ثابت" : buildEditModalTitle("ویدیوی ثابت", [staticVideo?.name, staticVideo ? staticVideoFilename(staticVideo.source_uri) : null], staticVideo?.id)}
            </h2>
            <p className={styles.description}>
              {mode === "create"
                ? "فایل ویدیو و در صورت نیاز پردازش‌های هوش مصنوعی آن را تنظیم کنید."
                : "نام، پخش تکراری و تنظیمات source پردازشی این ویدیو را مدیریت کنید."}
            </p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <form className={`${styles.form} ${styles.cameraForm} ${styles.staticVideoForm}`} onSubmit={handleSubmit}>
          <div className={styles.cameraTabs} role="tablist" aria-label="بخش‌های فرم ویدیوی ثابت">
            {tabButton("details", "🎬", mode === "create" ? "مشخصات و فایل" : "مشخصات")}
            {tabButton("ai", "🧠", "هوش مصنوعی")}
          </div>

          <div className={styles.cameraTabViewport}>
            {activeTab === "details" && (
              <section className={`${styles.cameraTabPanel} ${styles.staticVideoDetailsPanel}`} role="tabpanel">
                <div className={styles.sectionHeader}>
                  <h3 className={styles.sectionTitle}>مشخصات ویدیوی ثابت</h3>
                  <p className={styles.sectionDescription}>
                    {mode === "create"
                      ? "ابتدا فایل را انتخاب کنید. تنظیم source هوش مصنوعی در تب بعدی اختیاری است."
                      : "نام، وضعیت پخش تکراری و source هوش مصنوعی ویدیوی فعلی را ویرایش کنید."}
                  </p>
                </div>

                <div className={`${styles.sectionCard} ${styles.staticVideoPanel}`}>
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

                    {mode === "create" && (
                      <label className={`${styles.cameraFieldLabel} ${styles.cameraFieldFull}`}>
                        <span>فایل ویدیو <span className={styles.required}> *</span></span>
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
                            : "No file selected"}
                        </span>
                      </label>
                    )}

                    <label className={styles.cameraFieldLabel}>
                      <span>نوع منبع</span>
                      <input
                        className={`${styles.input} ${styles.cameraFieldControl}`}
                        value="static_video"
                        disabled
                        dir="ltr"
                      />
                    </label>

                    <div className={styles.cameraFieldFull}>
                      <label className={styles.cameraInlineToggle}>
                        <input
                          type="checkbox"
                          checked={form.loop}
                          onChange={(event) =>
                            setForm((current) => ({ ...current, loop: event.target.checked }))
                          }
                          disabled={loading}
                        />
                        <span>پس از پایان، ویدیو از ابتدا دوباره پخش شود</span>
                      </label>
                      <span className={styles.fieldHint}>
                        این گزینه مقدار loop را برای پردازش پیوسته ویدیوی ثابت فعال می‌کند.
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {activeTab === "ai" && (
              <section className={`${styles.cameraTabPanel} ${styles.cameraAiPanel}`} role="tabpanel">
                <div className={styles.sectionHeader}>
                  <h3 className={styles.sectionTitle}>منبع پردازشی و مدل‌های AI</h3>
                  <p className={styles.sectionDescription}>
                    این بخش اختیاری است. اگر هیچ پردازشی انتخاب نشود، ویدیو بدون وظیفه هوش مصنوعی آپلود می‌شود.
                  </p>
                </div>

                <div className={styles.cameraAiToolbar}>
                  <label className={styles.cameraAiMasterToggle}>
                    <span>source پس از ذخیره فعال باشد</span>
                    <input
                      type="checkbox"
                      checked={sourceOptions.enabled}
                      onChange={(event) => setSourceOptions((current) => ({ ...current, enabled: event.target.checked }))}
                      disabled={sourceOptions.processes.length === 0}
                    />
                    <i aria-hidden="true"><b /></i>
                  </label>
                  <span>{sourceOptions.processes.length.toLocaleString("fa-IR")} از ۳ پردازش فعال</span>
                </div>

                <div className={styles.cameraAiGeneralSettings}>
                  <label className={styles.cameraAiGeneralToggle}>
                    <span>
                      <strong>ترسیم نواحی روی تصویر</strong>
                      <small>تنظیم عمومی source و مستقل از تشخیص چهره، پلاک و حریق</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={sourceOptions.drawOptions.draw_zone}
                      onChange={(event) => setSourceOptions((current) => ({
                        ...current,
                        drawOptions: {
                          ...current.drawOptions,
                          draw_zone: event.target.checked,
                        },
                      }))}
                    />
                    <i aria-hidden="true"><b /></i>
                  </label>
                </div>

                <div className={styles.cameraAiProcessGrid}>
                  {PROCESS_OPTIONS.map((process) => {
                    const active = sourceOptions.processes.includes(process.id);
                    const Icon = process.icon;
                    return (
                      <label key={process.id} className={styles.cameraAiProcessOption} data-active={active}>
                        <span className={styles.cameraAiProcessIcon}><Icon size={24} /></span>
                        <span className={styles.cameraAiProcessCopy}>
                          <strong>{process.label}</strong>
                          <small>{process.description}</small>
                        </span>
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={(event) => setProcessEnabled(process.id, event.target.checked)}
                        />
                        <span className={styles.cameraAiProcessCheck} aria-hidden="true">{active && <Check size={16} />}</span>
                      </label>
                    );
                  })}
                </div>

                {sourceOptions.processes.length > 0 ? (
                  <div className={styles.cameraAiDetailsGrid}>
                    {PROCESS_OPTIONS
                      .filter((process) => sourceOptions.processes.includes(process.id))
                      .map((process) => {
                        const Icon = process.icon;
                        return (
                          <article key={process.id} className={styles.cameraAiDetailCard}>
                            <header className={styles.cameraAiDetailHeader}>
                              <span className={styles.cameraAiProcessIcon}><Icon size={20} /></span>
                              <strong>{process.label}</strong>
                            </header>

                            <div className={styles.cameraAiDetailBody}>
                              <section className={styles.cameraAiSettingsGroup}>
                                <h4>آستانه‌ها</h4>
                                <div className={styles.cameraAiThresholdList}>
                                  {THRESHOLDS[process.id].map(({ key, label }) => {
                                    const value = sourceOptions.thresholds[key];
                                    return (
                                      <div key={key} className={styles.cameraAiThresholdControl}>
                                        <div className={styles.cameraAiThresholdLabelRow}>
                                          <label htmlFor={`static-video-threshold-${key}`}>{label}</label>
                                          <output htmlFor={`static-video-threshold-${key}`}>
                                            {Math.round(value * 100).toLocaleString("fa-IR")}٪
                                          </output>
                                        </div>
                                        <div
                                          className={styles.cameraAiThresholdSliderWrap}
                                          style={{ "--camera-threshold-progress": `${value * 100}%` } as CSSProperties}
                                        >
                                          <input
                                            id={`static-video-threshold-${key}`}
                                            className={styles.cameraAiThresholdRange}
                                            type="range"
                                            min={0}
                                            max={1}
                                            step={0.01}
                                            value={value}
                                            aria-valuetext={`${label}: ${Math.round(value * 100)} درصد`}
                                            onChange={(event) => setSourceOptions((current) => ({
                                              ...current,
                                              thresholds: {
                                                ...current.thresholds,
                                                [key]: Number(event.target.value),
                                              },
                                            }))}
                                          />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </section>

                              <section className={styles.cameraAiSettingsGroup}>
                                <h4>ترسیم روی تصویر</h4>
                                <div className={styles.cameraAiDrawList}>
                                  {DRAW_OPTIONS[process.id].map(({ key, label }) => (
                                    <label key={key} className={styles.cameraAiDrawOption}>
                                      <span>{label}</span>
                                      <input
                                        type="checkbox"
                                        checked={sourceOptions.drawOptions[key]}
                                        onChange={(event) => setSourceOptions((current) => ({
                                          ...current,
                                          drawOptions: {
                                            ...current.drawOptions,
                                            [key]: event.target.checked,
                                          },
                                        }))}
                                      />
                                      <i aria-hidden="true"><b /></i>
                                    </label>
                                  ))}
                                </div>
                              </section>
                            </div>
                          </article>
                        );
                      })}
                  </div>
                ) : (
                  <div className={styles.cameraAiEmptyState}>
                    انتخاب پردازش الزامی نیست؛ در این حالت فقط فایل ویدیو ثبت می‌شود.
                  </div>
                )}
              </section>
            )}
          </div>

          <footer className={styles.footer}>
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={loading}>انصراف</button>
            <button type="submit" className={styles.primaryAction} disabled={loading}>
              {loading
                ? "در حال ذخیره..."
                : mode === "create"
                  ? sourceOptions.processes.length > 0
                    ? "آپلود و ساخت source"
                    : "آپلود ویدیوی ثابت"
                  : "ذخیره تغییرات ویدیو"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
