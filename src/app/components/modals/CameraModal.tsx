"use client";

import React, { useEffect, useMemo, useState } from "react";
import ComboBox from "../ui/ComboBox";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import type { CameraHealthCheckResponse, CameraResponse, CameraSourceType } from "../../types/camera";
import { getCameraSectionId } from "../../types/camera";
import type { SectionResponse } from "../../types/location";
import { staticVideoFilename, type StaticVideoResponse } from "../../types/staticVideo";
import {
  buildRtspUrl,
  emptyRtspConnectionFields,
  maskRtspUrl,
  validateRtspConnectionFields,
  type RtspConnectionFields,
} from "../../utils/rtspUrl";

export type CameraModalResource = "camera" | "static-video";

interface CameraFormState {
  name: string;
  rtsp: RtspConnectionFields;
  frame_width: number;
  frame_height: number;
  source_type: CameraSourceType;
  section_id: number;
  metadata_json: string;
  remove_source_uri: boolean;
}

interface StaticVideoFormState {
  name: string;
  file: File | null;
}

export interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData, resource: CameraModalResource) => Promise<unknown>;
  onHealthCheck: (sourceUri: string) => Promise<CameraHealthCheckResponse>;
  mode: "create" | "edit";
  camera?: CameraResponse | null;
  staticVideo?: StaticVideoResponse | null;
  sections: SectionResponse[];
  initialResource?: CameraModalResource;
}

const emptyCameraForm = (): CameraFormState => ({
  name: "",
  rtsp: emptyRtspConnectionFields(),
  frame_width: 640,
  frame_height: 640,
  source_type: "rtsp",
  section_id: 0,
  metadata_json: "{}",
  remove_source_uri: false,
});

const emptyStaticVideoForm = (): StaticVideoFormState => ({
  name: "",
  file: null,
});

const parseMetadataObject = (value: string): Record<string, unknown> => {
  const trimmed = value.trim();
  if (!trimmed) return {};
  const parsed: unknown = JSON.parse(trimmed);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("متادیتا باید یک شیء معتبر JSON باشد");
  }
  return parsed as Record<string, unknown>;
};

const isSupportedVideoFile = (file: File): boolean =>
  /\.(mp4|avi|mov|mkv|m4v|webm)$/i.test(file.name);

export default function CameraModal({
  isOpen,
  onClose,
  onSubmit,
  onHealthCheck,
  mode,
  camera,
  staticVideo,
  sections,
  initialResource = "camera",
}: CameraModalProps) {
  const [activeTab, setActiveTab] = useState<CameraModalResource>("camera");
  const [cameraForm, setCameraForm] = useState<CameraFormState>(emptyCameraForm);
  const [staticVideoForm, setStaticVideoForm] = useState<StaticVideoFormState>(emptyStaticVideoForm);
  const [loading, setLoading] = useState(false);
  const [healthChecking, setHealthChecking] = useState(false);
  const [healthResult, setHealthResult] = useState<CameraHealthCheckResponse | null>(null);

  const currentSectionId = getCameraSectionId(camera);
  const sectionOptions = useMemo(
    () => [
      { value: 0, label: "بدون بخش" },
      ...sections.map((section) => ({ value: section.id, label: section.name })),
    ],
    [sections],
  );

  useEffect(() => {
    if (!isOpen) return;
    const resource = mode === "create" ? initialResource : staticVideo ? "static-video" : "camera";
    setActiveTab(resource);
    setStaticVideoForm(
      resource === "static-video" && staticVideo
        ? { name: staticVideo.name, file: null }
        : emptyStaticVideoForm(),
    );
    setHealthResult(null);
    setHealthChecking(false);

    if (mode === "edit" && camera) {
      setCameraForm({
        name: camera.name,
        rtsp: emptyRtspConnectionFields(),
        frame_width: camera.frame_width,
        frame_height: camera.frame_height,
        source_type: camera.source_type,
        section_id: currentSectionId ?? 0,
        metadata_json: JSON.stringify(camera.metadata ?? {}, null, 2),
        remove_source_uri: false,
      });
      return;
    }

    setCameraForm(emptyCameraForm());
  }, [camera, currentSectionId, initialResource, isOpen, mode, staticVideo]);

  const builtRtspUrl = useMemo(() => buildRtspUrl(cameraForm.rtsp), [cameraForm.rtsp]);

  const updateRtspField = <K extends keyof RtspConnectionFields,>(
    field: K,
    value: RtspConnectionFields[K],
  ) => {
    setCameraForm((current) => ({
      ...current,
      rtsp: { ...current.rtsp, [field]: value },
      remove_source_uri: false,
    }));
    setHealthResult(null);
  };

  const handleHealthCheck = async () => {
    const validationError = validateRtspConnectionFields(cameraForm.rtsp, { requireHost: true });
    if (validationError) {
      toastError(validationError, "خطای آدرس RTSP");
      return;
    }
    if (!builtRtspUrl) {
      toastError("آدرس RTSP کامل نیست", "خطای آدرس RTSP");
      return;
    }

    setHealthChecking(true);
    setHealthResult(null);
    try {
      setHealthResult(await onHealthCheck(builtRtspUrl));
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در بررسی اتصال دوربین", "خطا");
    } finally {
      setHealthChecking(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (activeTab === "static-video") {
      const name = staticVideoForm.name.trim();
      if (name.length > 300) {
        toastError("نام ویدیوی ثابت حداکثر ۳۰۰ کاراکتر است", "خطای اعتبارسنجی");
        return;
      }
      if (mode === "edit" && !name) {
        toastError("نام ویدیوی ثابت الزامی است", "خطای اعتبارسنجی");
        return;
      }
      if (mode === "create" && !staticVideoForm.file) {
        toastError("انتخاب فایل ویدیو الزامی است", "خطای اعتبارسنجی");
        return;
      }
      if (staticVideoForm.file && !isSupportedVideoFile(staticVideoForm.file)) {
        toastError("فرمت فایل باید یکی از mp4، avi، mov، mkv، m4v یا webm باشد", "خطای اعتبارسنجی");
        return;
      }

      setLoading(true);
      try {
        const payload = new FormData();
        payload.set("name", name);
        if (staticVideoForm.file) payload.set("file", staticVideoForm.file);
        await onSubmit(payload, "static-video");
      } catch (error) {
        toastError(error instanceof Error ? error.message : "خطا در ذخیره ویدیوی ثابت", "خطا");
      } finally {
        setLoading(false);
      }
      return;
    }

    const name = cameraForm.name.trim();
    if (!name) {
      toastError("نام دوربین الزامی است", "خطای اعتبارسنجی");
      return;
    }
    const rtspValidationError = validateRtspConnectionFields(cameraForm.rtsp);
    if (rtspValidationError) {
      toastError(rtspValidationError, "خطای آدرس RTSP");
      return;
    }

    if (
      !Number.isInteger(cameraForm.frame_width) ||
      cameraForm.frame_width < 16 ||
      cameraForm.frame_width > 4096 ||
      !Number.isInteger(cameraForm.frame_height) ||
      cameraForm.frame_height < 16 ||
      cameraForm.frame_height > 4096
    ) {
      toastError("عرض و ارتفاع باید عدد صحیح بین ۱۶ و ۴۰۹۶ باشند", "خطای اعتبارسنجی");
      return;
    }

    let metadata: Record<string, unknown>;
    try {
      metadata = parseMetadataObject(cameraForm.metadata_json);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "متادیتا معتبر نیست", "خطای اعتبارسنجی");
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.set("name", name);
      payload.set("frame_width", String(cameraForm.frame_width));
      payload.set("frame_height", String(cameraForm.frame_height));
      payload.set("source_type", cameraForm.source_type);
      payload.set("section_id", cameraForm.section_id ? String(cameraForm.section_id) : "");
      payload.set("metadata_json", JSON.stringify(metadata));

      if (mode === "create") {
        payload.set("source_uri_mode", "replace");
        payload.set("source_uri", builtRtspUrl ?? "");
      } else if (cameraForm.remove_source_uri) {
        payload.set("source_uri_mode", "remove");
      } else if (builtRtspUrl) {
        payload.set("source_uri_mode", "replace");
        payload.set("source_uri", builtRtspUrl);
      } else {
        payload.set("source_uri_mode", "preserve");
      }

      await onSubmit(payload, "camera");
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره دوربین", "خطا");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const isStaticVideoTab = activeTab === "static-video";

  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section
        className={`${styles.modalCard} ${styles.cameraModal} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="camera-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت منابع ویدیویی</span>
            <h2 id="camera-modal-title" className={styles.title}>
              {mode === "edit"
                ? isStaticVideoTab
                  ? "ویرایش ویدیوی ثابت"
                  : "ویرایش دوربین"
                : "افزودن منبع جدید"}
            </h2>
            <p className={styles.description}>
              {isStaticVideoTab
                ? mode === "edit"
                  ? "نام ویدیو را ویرایش کنید یا با انتخاب فایل جدید، ویدیوی فعلی را جایگزین کنید."
                  : "فایل در مسیر static-videos آپلود و برای پردازش ثبت می‌شود."
                : "دوربین با قرارداد جدید camera و فیلدهای منبع RTSP ثبت می‌شود."}
            </p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <form className={`${styles.form} ${styles.cameraForm}`} onSubmit={handleSubmit}>
          {mode === "create" && (
            <div className={styles.cameraTabs} role="tablist" aria-label="نوع منبع ویدیویی">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "camera"}
                className={`${styles.cameraTab} ${activeTab === "camera" ? styles.cameraTabActive : ""}`}
                onClick={() => setActiveTab("camera")}
                disabled={loading}
              >
                <span aria-hidden="true">📷</span>
                دوربین
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "static-video"}
                className={`${styles.cameraTab} ${activeTab === "static-video" ? styles.cameraTabActive : ""}`}
                onClick={() => setActiveTab("static-video")}
                disabled={loading}
              >
                <span aria-hidden="true">🎞️</span>
                ویدیوی ثابت
              </button>
            </div>
          )}

          <div className={styles.cameraTabViewport}>
            {isStaticVideoTab ? (
              <section className={styles.cameraTabPanel} role="tabpanel">
                <div className={styles.sectionHeader}>
                  <h3 className={styles.sectionTitle}>
                    {mode === "edit" ? "ویرایش ویدیوی ثابت" : "آپلود ویدیوی ثابت"}
                  </h3>
                  <p className={styles.sectionDescription}>
                    {mode === "edit"
                      ? "نام نمایشی را تغییر دهید. انتخاب فایل جدید اختیاری است و فایل فعلی را جایگزین می‌کند."
                      : "فرمت‌های مجاز: MP4، AVI، MOV، MKV، M4V و WEBM. نام اختیاری است و در صورت خالی بودن، نام فایل استفاده می‌شود."}
                  </p>
                </div>

                <div className={styles.cameraFieldGrid}>
                  <label className={`${styles.cameraFieldLabel} ${styles.cameraFieldFull}`}>
                    <span>نام نمایشی</span>
                    <input
                      className={`${styles.input} ${styles.cameraFieldControl}`}
                      value={staticVideoForm.name}
                      onChange={(event) => setStaticVideoForm((current) => ({ ...current, name: event.target.value }))}
                      disabled={loading}
                      maxLength={300}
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
                        setStaticVideoForm((current) => ({
                          ...current,
                          file: event.target.files?.[0] ?? null,
                        }))
                      }
                      disabled={loading}
                    />
                    <span className={styles.fieldHint} dir="ltr">
                      {staticVideoForm.file
                        ? `${staticVideoForm.file.name} — ${(staticVideoForm.file.size / (1024 * 1024)).toFixed(2)} MB`
                        : mode === "edit"
                          ? "بدون تغییر فایل فعلی"
                          : "No file selected"}
                    </span>
                  </label>

                  <label className={styles.cameraFieldLabel}>
                    <span>نوع منبع</span>
                    <input className={`${styles.input} ${styles.cameraFieldControl}`} value="static_video" disabled dir="ltr" />
                  </label>
                </div>
              </section>
            ) : (
              <section className={styles.cameraTabPanel} role="tabpanel">
                <div className={styles.sectionHeader}>
                  <h3 className={styles.sectionTitle}>مشخصات دوربین</h3>
                  <p className={styles.sectionDescription}>
                    فیلدها مطابق CameraCreate و CameraUpdate بک‌اند هستند. وضعیت و وظایف دیگر در قرارداد camera قرار ندارند.
                  </p>
                </div>

                <div className={styles.cameraFieldGrid}>
                  <label className={styles.cameraFieldLabel}>
                    <span>شناسه دوربین <span className={styles.required}>*</span></span>
                    <input
                      className={`${styles.input} ${styles.cameraFieldControl}`}
                      disabled={loading || mode === "edit"}
                      maxLength={200}
                      dir="ltr"
                    />
                    {mode === "edit" && <span className={styles.fieldHint}>شناسه پس از ایجاد قابل تغییر نیست.</span>}
                  </label>

                  <label className={styles.cameraFieldLabel}>
                    <span>نام دوربین <span className={styles.required}>*</span></span>
                    <input
                      className={`${styles.input} ${styles.cameraFieldControl}`}
                      value={cameraForm.name}
                      onChange={(event) => setCameraForm((current) => ({ ...current, name: event.target.value }))}
                      disabled={loading}
                      maxLength={300}
                    />
                  </label>

                  <label className={styles.cameraFieldLabel}>
                    <span>عرض فریم</span>
                    <input
                      className={`${styles.input} ${styles.cameraFieldControl}`}
                      type="number"
                      min={16}
                      max={4096}
                      step={1}
                      value={cameraForm.frame_width}
                      onChange={(event) => setCameraForm((current) => ({ ...current, frame_width: Number(event.target.value) }))}
                      disabled={loading}
                    />
                  </label>

                  <label className={styles.cameraFieldLabel}>
                    <span>ارتفاع فریم</span>
                    <input
                      className={`${styles.input} ${styles.cameraFieldControl}`}
                      type="number"
                      min={16}
                      max={4096}
                      step={1}
                      value={cameraForm.frame_height}
                      onChange={(event) => setCameraForm((current) => ({ ...current, frame_height: Number(event.target.value) }))}
                      disabled={loading}
                    />
                  </label>

                  <label className={styles.cameraFieldLabel}>
                    <span>نوع منبع</span>
                    <input className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.source_type} disabled dir="ltr" />
                    <span className={styles.fieldHint}>برای فایل آپلودی از تب «ویدیوی ثابت» استفاده کنید.</span>
                  </label>

                  <div className={styles.cameraFieldLabel}>
                    <span>بخش دوربین</span>
                    <div className={styles.cameraComboBox}>
                      <ComboBox
                        options={sectionOptions}
                        value={cameraForm.section_id}
                        onChange={(value) => setCameraForm((current) => ({ ...current, section_id: value }))}
                        disabled={loading}
                        width="100%"
                      />
                    </div>
                  </div>

                  <div className={`${styles.cameraFieldFull} ${styles.cameraRtspWorkspace}`}>
                    <div className={styles.cameraRtspBuilder}>
                      <div className={styles.cameraRtspHeader}>
                        <div>
                          <strong>ساخت آدرس RTSP</strong>
                          <span>اجزای اتصال را جداگانه وارد کنید؛ هنگام ذخیره یک source_uri ساخته می‌شود.</span>
                        </div>
                      </div>

                      <div className={styles.cameraRtspFieldGrid}>
                        <label className={styles.cameraFieldLabel}>
                          <span>پروتکل</span>
                          <select
                            className={`${styles.input} ${styles.cameraFieldControl}`}
                            value={cameraForm.rtsp.protocol}
                            onChange={(event) => updateRtspField("protocol", event.target.value === "rtsps" ? "rtsps" : "rtsp")}
                            disabled={loading || cameraForm.remove_source_uri}
                            dir="ltr"
                          >
                            <option value="rtsp">rtsp</option>
                            <option value="rtsps">rtsps</option>
                          </select>
                        </label>

                        <label className={styles.cameraFieldLabel}>
                          <span>IP یا نام میزبان</span>
                          <input
                            className={`${styles.input} ${styles.cameraFieldControl}`}
                            value={cameraForm.rtsp.host}
                            onChange={(event) => updateRtspField("host", event.target.value)}
                            disabled={loading || cameraForm.remove_source_uri}
                            placeholder="192.168.1.20"
                            dir="ltr"
                            autoComplete="off"
                          />
                        </label>

                        <label className={styles.cameraFieldLabel}>
                          <span>پورت</span>
                          <input
                            className={`${styles.input} ${styles.cameraFieldControl}`}
                            value={cameraForm.rtsp.port}
                            onChange={(event) => updateRtspField("port", event.target.value.replace(/\D/g, ""))}
                            disabled={loading || cameraForm.remove_source_uri}
                            inputMode="numeric"
                            placeholder="554"
                            dir="ltr"
                          />
                        </label>

                        <label className={styles.cameraFieldLabel}>
                          <span>نام کاربری</span>
                          <input
                            className={`${styles.input} ${styles.cameraFieldControl}`}
                            value={cameraForm.rtsp.username}
                            onChange={(event) => updateRtspField("username", event.target.value)}
                            disabled={loading || cameraForm.remove_source_uri}
                            autoComplete="username"
                            dir="ltr"
                          />
                        </label>

                        <label className={styles.cameraFieldLabel}>
                          <span>رمز عبور</span>
                          <input
                            className={`${styles.input} ${styles.cameraFieldControl}`}
                            type="password"
                            value={cameraForm.rtsp.password}
                            onChange={(event) => updateRtspField("password", event.target.value)}
                            disabled={loading || cameraForm.remove_source_uri}
                            autoComplete="new-password"
                            dir="ltr"
                          />
                        </label>

                        <label className={styles.cameraFieldLabel}>
                          <span>مسیر Stream</span>
                          <input
                            className={`${styles.input} ${styles.cameraFieldControl}`}
                            value={cameraForm.rtsp.path}
                            onChange={(event) => updateRtspField("path", event.target.value)}
                            disabled={loading || cameraForm.remove_source_uri}
                            placeholder="Streaming/Channels/101"
                            dir="ltr"
                          />
                        </label>

                        <label className={`${styles.cameraFieldLabel} ${styles.cameraFieldFull}`}>
                          <span>پارامترهای Query</span>
                          <input
                            className={`${styles.input} ${styles.cameraFieldControl}`}
                            value={cameraForm.rtsp.query}
                            onChange={(event) => updateRtspField("query", event.target.value)}
                            disabled={loading || cameraForm.remove_source_uri}
                            placeholder="transport=tcp&channel=1"
                            dir="ltr"
                          />
                        </label>
                      </div>

                      <div className={styles.cameraUrlRow}>
                        <div className={styles.cameraGeneratedUrl} dir="ltr" title={maskRtspUrl(builtRtspUrl)}>
                          {maskRtspUrl(builtRtspUrl)}
                        </div>
                        <button
                          type="button"
                          className={styles.cameraHealthButton}
                          onClick={() => void handleHealthCheck()}
                          disabled={loading || healthChecking || cameraForm.remove_source_uri || !builtRtspUrl}
                        >
                          {healthChecking ? "در حال بررسی..." : "بررسی و نمایش تصویر"}
                        </button>
                      </div>

                      {mode === "edit" && (
                        <span className={styles.fieldHint}>
                          برای حفظ source_uri فعلی، همه فیلدهای اتصال را خالی بگذارید. بک‌اند رمز فعلی را در پاسخ ماسک می‌کند.
                        </span>
                      )}
                    </div>

                    <aside
                      className={`${styles.cameraPreviewPanel} ${
                        healthResult?.status === "healthy"
                          ? styles.cameraHealthHealthy
                          : healthResult
                            ? styles.cameraHealthUnhealthy
                            : ""
                      }`}
                      aria-live="polite"
                    >
                      <div className={styles.cameraPreviewHeader}>
                        <strong>پیش‌نمایش اتصال</strong>
                        <span>{healthResult?.status ?? "آماده بررسی"}</span>
                      </div>
                      {healthResult?.snapshot ? (
                        <img
                          className={styles.cameraHealthSnapshot}
                          src={healthResult.snapshot}
                          alt="تصویر آزمایشی دریافت‌شده از دوربین"
                        />
                      ) : (
                        <div className={styles.cameraPreviewEmpty}>
                          <span aria-hidden="true">📡</span>
                          <p>پس از بررسی اتصال، آخرین فریم برگشتی health-check در این کادر نمایش داده می‌شود.</p>
                        </div>
                      )}
                      {healthResult && (
                        <div className={styles.cameraHealthMessage}>
                          <strong>{healthResult.status === "healthy" ? "اتصال موفق" : "اتصال ناموفق"}</strong>
                          <span>{healthResult.message}</span>
                        </div>
                      )}
                    </aside>
                  </div>

                  {mode === "edit" && (
                    <label className={`${styles.switchCard} ${styles.cameraFieldFull}`}>
                      <span className={styles.switchText}>
                        <strong className={styles.toggleTitle}>حذف آدرس منبع فعلی</strong>
                        <span className={styles.toggleDescription}>در صورت فعال‌سازی، source_uri برابر null ارسال می‌شود.</span>
                      </span>
                      <input
                        className={styles.switchInput}
                        type="checkbox"
                        checked={cameraForm.remove_source_uri}
                        onChange={(event) =>
                          setCameraForm((current) => ({
                            ...current,
                            remove_source_uri: event.target.checked,
                            rtsp: emptyRtspConnectionFields(),
                          }))
                        }
                        disabled={loading}
                      />
                      <span className={styles.switchTrack} aria-hidden="true"><span className={styles.switchThumb} /></span>
                    </label>
                  )}

                  <label className={`${styles.cameraFieldLabel} ${styles.cameraFieldFull}`}>
                    <span>متادیتا (JSON)</span>
                    <textarea
                      className={`${styles.textarea} ${styles.cameraFieldControl} ${styles.cameraMetadataTextarea}`}
                      value={cameraForm.metadata_json}
                      onChange={(event) => setCameraForm((current) => ({ ...current, metadata_json: event.target.value }))}
                      disabled={loading}
                      rows={5}
                      dir="ltr"
                      spellCheck={false}
                    />
                    <span className={styles.fieldHint}>انتخاب بخش، مقدار section_id را در همین metadata تنظیم می‌کند.</span>
                  </label>
                </div>
              </section>
            )}
          </div>

          <footer className={styles.footer}>
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={loading}>انصراف</button>
            <button type="submit" className={styles.primaryAction} disabled={loading}>
              {loading
                ? "در حال ذخیره..."
                : isStaticVideoTab
                  ? mode === "edit"
                    ? "ذخیره تغییرات ویدیو"
                    : "آپلود ویدیوی ثابت"
                  : mode === "create"
                    ? "ایجاد دوربین"
                    : "ذخیره تغییرات"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
