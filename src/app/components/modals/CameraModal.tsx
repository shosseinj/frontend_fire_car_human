"use client";

import React, { useEffect, useMemo, useState, type CSSProperties } from "react";
import { CarFront, Check, Flame, ScanFace, type LucideIcon } from "lucide-react";
import ComboBox from "../ui/ComboBox";
import Time24Input from "../ui/Time24Input";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import { buildEditModalTitle } from "../../utils/editModalTitle";
import type { CamSourceType, CameraHealthCheckResponse, CameraResponse } from "../../types/camera";
import { getCameraSectionId } from "../../types/camera";
import type { SectionResponse } from "../../types/location";
import type { ProcessingSource, ProcessingType, TaskDrawOptionKey, TaskThresholdKey } from "../../task-management/types";
import { BACKEND_TASK_TO_PROCESSING, DEFAULT_DRAW_OPTIONS, DEFAULT_THRESHOLDS, readDrawOptionsFromMetadata } from "../../task-management/types";
import {
  DEFAULT_CAMERA_AUTOMATION_SCHEDULE,
  DEFAULT_CAMERA_SOURCE_OPTIONS,
  type CameraAutomationSchedule,
  type CameraSourceOptions,
} from "../../types/cameraAdvanced";
import {
  buildRtspUrl,
  emptyRtspConnectionFields,
  maskRtspUrl,
  parseRtspUrl,
  validateRtspConnectionFields,
  type RtspConnectionFields,
} from "../../utils/rtspUrl";

type CameraFieldTab = "details" | "connection" | "ai" | "schedule";

interface CameraFormState {
  name: string;
  rtsp: RtspConnectionFields;
  camera_number: number;
  frame_width: number;
  frame_height: number;
  source_type: CamSourceType;
  section_id: number;
}

export interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<unknown>;
  onHealthCheck: (sourceUri: string) => Promise<CameraHealthCheckResponse>;
  mode: "create" | "edit";
  camera?: CameraResponse | null;
  sourceConfig?: ProcessingSource | null;
  sections: SectionResponse[];
}

const PROCESS_OPTIONS: Array<{ id: ProcessingType; label: string; description: string; icon: LucideIcon }> = [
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

const WEEKDAYS = [
  { id: 0, label: "ش" }, { id: 1, label: "ی" }, { id: 2, label: "د" },
  { id: 3, label: "س" }, { id: 4, label: "چ" }, { id: 5, label: "پ" }, { id: 6, label: "ج" },
];

const emptyCameraForm = (): CameraFormState => ({
  name: "",
  rtsp: emptyRtspConnectionFields(),
  camera_number: 1,
  frame_width: 640,
  frame_height: 640,
  source_type: "rtsp",
  section_id: 0,
});

const sourceOptionsFromConfig = (source?: ProcessingSource | null): CameraSourceOptions => {
  if (!source) return { ...DEFAULT_CAMERA_SOURCE_OPTIONS, thresholds: { ...DEFAULT_THRESHOLDS }, drawOptions: { ...DEFAULT_DRAW_OPTIONS } };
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

const scheduleStorageKeys = (camera?: CameraResponse | null, builtUrl?: string): string[] => {
  const keys = [
    camera?.id ? `camera-automation:id:${camera.id}` : null,
    camera?.url ? `camera-automation:${camera.url}` : null,
    builtUrl ? `camera-automation:${builtUrl}` : null,
  ];
  return [...new Set(keys.filter((key): key is string => Boolean(key)))];
};

export default function CameraModal({
  isOpen,
  onClose,
  onSubmit,
  onHealthCheck,
  mode,
  camera,
  sourceConfig,
  sections,
}: CameraModalProps) {
  const [activeTab, setActiveTab] = useState<CameraFieldTab>("details");
  const [cameraForm, setCameraForm] = useState<CameraFormState>(emptyCameraForm);
  const [sourceOptions, setSourceOptions] = useState<CameraSourceOptions>(DEFAULT_CAMERA_SOURCE_OPTIONS);
  const [schedule, setSchedule] = useState<CameraAutomationSchedule>(DEFAULT_CAMERA_AUTOMATION_SCHEDULE);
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
    setActiveTab("details");
    setHealthResult(null);
    setHealthChecking(false);
    setSourceOptions(sourceOptionsFromConfig(sourceConfig));

    if (mode === "edit" && camera) {
      setCameraForm({
        name: camera.name,
        rtsp: parseRtspUrl(camera.url) ?? emptyRtspConnectionFields(),
        camera_number: camera.camera_number,
        frame_width: camera.frame_width,
        frame_height: camera.frame_height,
        source_type: camera.source_type,
        section_id: currentSectionId ?? 0,
      });
    } else {
      setCameraForm(emptyCameraForm());
    }

    const stored = typeof window !== "undefined"
      ? scheduleStorageKeys(camera).map((key) => window.localStorage.getItem(key)).find(Boolean) ?? null
      : null;
    if (stored) {
      try { setSchedule({ ...DEFAULT_CAMERA_AUTOMATION_SCHEDULE, ...JSON.parse(stored) }); }
      catch { setSchedule({ ...DEFAULT_CAMERA_AUTOMATION_SCHEDULE }); }
    } else setSchedule({ ...DEFAULT_CAMERA_AUTOMATION_SCHEDULE });
  }, [camera, currentSectionId, isOpen, mode, sourceConfig]);

  const builtRtspUrl = useMemo(() => buildRtspUrl(cameraForm.rtsp), [cameraForm.rtsp]);

  const updateRtspField = <K extends keyof RtspConnectionFields>(field: K, value: RtspConnectionFields[K]) => {
    setCameraForm((current) => ({ ...current, rtsp: { ...current.rtsp, [field]: value } }));
    setHealthResult(null);
  };

  const handleHealthCheck = async () => {
    const validationError = validateRtspConnectionFields(cameraForm.rtsp, { requireHost: true });
    if (validationError || !builtRtspUrl) {
      setActiveTab("connection");
      toastError(validationError || "آدرس RTSP کامل نیست", "خطای آدرس RTSP");
      return;
    }
    setHealthChecking(true);
    setHealthResult(null);
    try { setHealthResult(await onHealthCheck(builtRtspUrl)); }
    catch (error) { toastError(error instanceof Error ? error.message : "خطا در بررسی اتصال دوربین", "خطا"); }
    finally { setHealthChecking(false); }
  };

  const setProcessEnabled = (process: ProcessingType, enabled: boolean) => {
    setSourceOptions((current) => ({
      ...current,
      processes: enabled
        ? current.processes.includes(process) ? current.processes : [...current.processes, process]
        : current.processes.filter((item) => item !== process),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = cameraForm.name.trim();
    if (!name) { setActiveTab("details"); toastError("نام دوربین الزامی است", "خطای اعتبارسنجی"); return; }
    if (!Number.isInteger(cameraForm.camera_number) || cameraForm.camera_number < 1) { setActiveTab("details"); toastError("شماره دوربین معتبر نیست", "خطای اعتبارسنجی"); return; }
    if (!Number.isInteger(cameraForm.section_id) || cameraForm.section_id < 1) { setActiveTab("details"); toastError("انتخاب بخش دوربین الزامی است", "خطای اعتبارسنجی"); return; }
    if (!Number.isInteger(cameraForm.frame_width) || cameraForm.frame_width < 1 || !Number.isInteger(cameraForm.frame_height) || cameraForm.frame_height < 1) {
      setActiveTab("details"); toastError("ابعاد فریم معتبر نیست", "خطای اعتبارسنجی"); return;
    }
    const rtspError = validateRtspConnectionFields(cameraForm.rtsp, { requireHost: mode === "create" });
    if (rtspError) { setActiveTab("connection"); toastError(rtspError, "خطای آدرس RTSP"); return; }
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
      payload.set("camera_name", name);
      payload.set("camera_number", String(cameraForm.camera_number));
      payload.set("width", String(cameraForm.frame_width));
      payload.set("high", String(cameraForm.frame_height));
      payload.set("source_type", cameraForm.source_type);
      payload.set("section_id", String(cameraForm.section_id));
      if (builtRtspUrl) payload.set("url", builtRtspUrl);
      payload.set("source_options", JSON.stringify(sourceOptions));
      payload.set("automation_schedule", JSON.stringify(schedule));
      await onSubmit(payload);
      scheduleStorageKeys(camera, builtRtspUrl).forEach((key) => {
        window.localStorage.setItem(key, JSON.stringify(schedule));
      });
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره دوربین", "خطا");
    } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  const tabButton = (id: CameraFieldTab, icon: string, label: string) => (
    <button type="button" role="tab" aria-selected={activeTab === id} className={`${styles.cameraTab} ${activeTab === id ? styles.cameraTabActive : ""}`} onClick={() => setActiveTab(id)} disabled={loading}>
      <span aria-hidden="true">{icon}</span>{label}
    </button>
  );

  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section className={`${styles.modalCard} ${styles.cameraModal} app-modal-card`} role="dialog" aria-modal="true" aria-labelledby="camera-modal-title" onMouseDown={(event) => event.stopPropagation()} dir="rtl">
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت دوربین</span>
            <h2 id="camera-modal-title" className={styles.title}>{mode === "create" ? "افزودن دوربین" : buildEditModalTitle("دوربین", [camera?.camera_name, camera?.name], camera?.id)}</h2>
            <p className={styles.description}>اتصال، پردازش هوشمند و برنامه روشن/خاموش دوربین در تب‌های جدا تنظیم می‌شوند.</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <form className={`${styles.form} ${styles.cameraForm}`} onSubmit={handleSubmit}>
          <div className={styles.cameraTabs} role="tablist" aria-label="بخش‌های فرم دوربین">
            {tabButton("details", "📷", "مشخصات")}
            {tabButton("connection", "📡", "اتصال")}
            {tabButton("ai", "🧠", "هوش مصنوعی")}
            {tabButton("schedule", "⏱", "زمان‌بندی")}
          </div>

          <div className={styles.cameraTabViewport}>
            {activeTab === "details" && (
              <section className={`${styles.cameraTabPanel} ${styles.cameraDetailsPanel}`} role="tabpanel">
                <div className={styles.sectionHeader}><h3 className={styles.sectionTitle}>مشخصات اصلی</h3><p className={styles.sectionDescription}>اطلاعات عمومی، ابعاد فریم و بخش سازمانی دوربین.</p></div>
                <div className={styles.cameraFieldGrid}>
                  <label className={styles.cameraFieldLabel}><span>نام دوربین <span className={styles.required}>*</span></span><input className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.name} onChange={(e) => setCameraForm((c) => ({ ...c, name: e.target.value }))} disabled={loading} autoFocus /></label>
                  <label className={styles.cameraFieldLabel}><span>شماره دوربین <span className={styles.required}>*</span></span><input className={`${styles.input} ${styles.cameraFieldControl}`} type="number" min={1} value={cameraForm.camera_number} onChange={(e) => setCameraForm((c) => ({ ...c, camera_number: Number(e.target.value) }))} disabled={loading} dir="ltr" /></label>
                  <label className={styles.cameraFieldLabel}><span>عرض فریم</span><input className={`${styles.input} ${styles.cameraFieldControl}`} type="number" min={1} max={16384} value={cameraForm.frame_width} onChange={(e) => setCameraForm((c) => ({ ...c, frame_width: Number(e.target.value) }))} disabled={loading} dir="ltr" /></label>
                  <label className={styles.cameraFieldLabel}><span>ارتفاع فریم</span><input className={`${styles.input} ${styles.cameraFieldControl}`} type="number" min={1} max={16384} value={cameraForm.frame_height} onChange={(e) => setCameraForm((c) => ({ ...c, frame_height: Number(e.target.value) }))} disabled={loading} dir="ltr" /></label>
                  <label className={styles.cameraFieldLabel}><span>نوع منبع</span><input className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.source_type} disabled dir="ltr" /></label>
                  <div className={styles.cameraFieldLabel}><span>بخش دوربین <span className={styles.required}>*</span></span><div className={styles.cameraComboBox}><ComboBox options={sectionOptions} value={cameraForm.section_id} onChange={(value) => setCameraForm((c) => ({ ...c, section_id: value }))} disabled={loading} width="100%" /></div></div>
                </div>
              </section>
            )}

            {activeTab === "connection" && (
              <section className={`${styles.cameraTabPanel} ${styles.cameraConnectionPanel}`} role="tabpanel">
                <div className={styles.sectionHeader}><h3 className={styles.sectionTitle}>اتصال RTSP</h3><p className={styles.sectionDescription}>آدرس واقعی برای اتصال و ذخیره استفاده می‌شود و نسخه ماسک‌شده فقط نمایش داده می‌شود.</p></div>
                <div className={styles.cameraRtspWorkspace}>
                  <div className={styles.cameraRtspBuilder}>
                    <div className={styles.cameraRtspFieldGrid}>
                      <label className={styles.cameraFieldLabel}><span>پروتکل</span><select className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.rtsp.protocol} onChange={(e) => updateRtspField("protocol", e.target.value === "rtsps" ? "rtsps" : "rtsp")} disabled={loading} dir="ltr"><option value="rtsp">rtsp</option><option value="rtsps">rtsps</option></select></label>
                      <label className={styles.cameraFieldLabel}><span>IP یا نام میزبان</span><input className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.rtsp.host} onChange={(e) => updateRtspField("host", e.target.value)} disabled={loading} placeholder="192.168.1.20" dir="ltr" /></label>
                      <label className={styles.cameraFieldLabel}><span>پورت</span><input className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.rtsp.port} onChange={(e) => updateRtspField("port", e.target.value.replace(/\D/g, ""))} disabled={loading} placeholder="554" dir="ltr" /></label>
                      <label className={styles.cameraFieldLabel}><span>نام کاربری</span><input className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.rtsp.username} onChange={(e) => updateRtspField("username", e.target.value)} disabled={loading} dir="ltr" /></label>
                      <label className={styles.cameraFieldLabel}><span>رمز عبور</span><input className={`${styles.input} ${styles.cameraFieldControl}`} type="password" value={cameraForm.rtsp.password} onChange={(e) => updateRtspField("password", e.target.value)} disabled={loading} dir="ltr" /></label>
                      <label className={styles.cameraFieldLabel}><span>مسیر Stream</span><input className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.rtsp.path} onChange={(e) => updateRtspField("path", e.target.value)} disabled={loading} placeholder="Streaming/Channels/101" dir="ltr" /></label>
                      <label className={`${styles.cameraFieldLabel} ${styles.cameraFieldFull}`}><span>پارامتر Query</span><input className={`${styles.input} ${styles.cameraFieldControl}`} value={cameraForm.rtsp.query} onChange={(e) => updateRtspField("query", e.target.value)} disabled={loading} dir="ltr" /></label>
                    </div>
                    <div className={styles.cameraUrlRow}><div className={styles.cameraGeneratedUrl} dir="ltr">{maskRtspUrl(builtRtspUrl)}</div><button type="button" className={styles.cameraHealthButton} onClick={() => void handleHealthCheck()} disabled={loading || healthChecking || !builtRtspUrl}>{healthChecking ? "در حال بررسی..." : "بررسی تصویر"}</button></div>
                    {mode === "edit" && <span className={styles.fieldHint}>برای حفظ URL فعلی، فیلدهای اتصال را خالی بگذارید.</span>}
                  </div>
                  <aside className={`${styles.cameraPreviewPanel} ${healthResult?.status === "healthy" ? styles.cameraHealthHealthy : healthResult ? styles.cameraHealthUnhealthy : ""}`}>
                    <div className={styles.cameraPreviewHeader}><strong>پیش‌نمایش اتصال</strong><span>{healthResult?.status ?? "آماده"}</span></div>
                    {healthResult?.snapshot ? <img className={styles.cameraHealthSnapshot} src={healthResult.snapshot} alt="تصویر آزمایشی دوربین" /> : <div className={styles.cameraPreviewEmpty}><span>📡</span><p>پس از بررسی، فریم آزمایشی اینجا نمایش داده می‌شود.</p></div>}
                    {healthResult && <div className={styles.cameraHealthMessage}><strong>{healthResult.status === "healthy" ? "اتصال موفق" : "اتصال ناموفق"}</strong><span>{healthResult.message}</span></div>}
                  </aside>
                </div>
              </section>
            )}

            {activeTab === "ai" && (
              <section className={`${styles.cameraTabPanel} ${styles.cameraAiPanel}`} role="tabpanel">
                <div className={styles.sectionHeader}><h3 className={styles.sectionTitle}>منبع پردازشی و مدل‌های AI</h3><p className={styles.sectionDescription}>هر سه پردازش را می‌توانید مستقل از هم فعال کنید. اگر هیچ پردازشی انتخاب نشود، هنگام ساخت دوربین رکورد source ایجاد نمی‌شود.</p></div>
                <div className={styles.cameraAiToolbar}>
                  <label className={styles.cameraAiMasterToggle}>
                    <span>source پس از ایجاد فعال باشد</span>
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
                                          <label htmlFor={`camera-threshold-${key}`}>{label}</label>
                                          <output htmlFor={`camera-threshold-${key}`}>{Math.round(value * 100).toLocaleString("fa-IR")}٪</output>
                                        </div>
                                        <div
                                          className={styles.cameraAiThresholdSliderWrap}
                                          style={{ "--camera-threshold-progress": `${value * 100}%` } as CSSProperties}
                                        >
                                          <input
                                            id={`camera-threshold-${key}`}
                                            className={styles.cameraAiThresholdRange}
                                            type="range"
                                            min={0}
                                            max={1}
                                            step={0.01}
                                            value={value}
                                            aria-valuetext={`${label}: ${Math.round(value * 100)} درصد`}
                                            onChange={(event) => setSourceOptions((current) => ({
                                              ...current,
                                              thresholds: { ...current.thresholds, [key]: Number(event.target.value) },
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
                                          drawOptions: { ...current.drawOptions, [key]: event.target.checked },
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
                  <div className={styles.cameraAiEmptyState}>برای ساخت source، حداقل یکی از پردازش‌های بالا را فعال کنید.</div>
                )}
              </section>
            )}

            {activeTab === "schedule" && (
              <section className={`${styles.cameraTabPanel} ${styles.cameraSchedulePanel}`} role="tabpanel">
                <div className={styles.sectionHeader}><h3 className={styles.sectionTitle}>برنامه روشن و خاموش</h3><p className={styles.sectionDescription}>این داده‌ها فعلاً به سرویس آزمایشی فرانت‌اند ارسال می‌شوند.</p></div>
                <div className={styles.cameraScheduleGrid}>
                  <label className={`${styles.cameraInlineToggle} ${styles.cameraScheduleMaster}`}><input type="checkbox" checked={schedule.enabled} onChange={(e) => setSchedule((c) => ({ ...c, enabled: e.target.checked }))} /><span>زمان‌بندی خودکار فعال باشد</span></label>
                  <label className={styles.cameraFieldLabel}><span>زمان روشن‌شدن</span><Time24Input className={`${styles.input} ${styles.cameraFieldControl}`} value={schedule.turn_on_time} onValueChange={(value) => setSchedule((current) => ({ ...current, turn_on_time: value }))} disabled={!schedule.enabled} aria-label="زمان روشن‌شدن" /></label>
                  <label className={styles.cameraFieldLabel}><span>زمان خاموش‌شدن</span><Time24Input className={`${styles.input} ${styles.cameraFieldControl}`} value={schedule.turn_off_time} onValueChange={(value) => setSchedule((current) => ({ ...current, turn_off_time: value }))} disabled={!schedule.enabled} aria-label="زمان خاموش‌شدن" /></label>
                  <label className={styles.cameraFieldLabel}><span>خاموشی در بیکاری (دقیقه)</span><input className={`${styles.input} ${styles.cameraFieldControl}`} type="number" min={0} max={1440} value={schedule.idle_shutdown_minutes} onChange={(e) => setSchedule((c) => ({ ...c, idle_shutdown_minutes: Number(e.target.value) }))} /></label>
                  <label className={styles.cameraFieldLabel}><span>زمان آماده‌سازی (ثانیه)</span><input className={`${styles.input} ${styles.cameraFieldControl}`} type="number" min={0} max={600} value={schedule.warmup_seconds} onChange={(e) => setSchedule((c) => ({ ...c, warmup_seconds: Number(e.target.value) }))} /></label>
                  <label className={styles.cameraFieldLabel}><span>منطقه زمانی</span><select className={`${styles.input} ${styles.cameraFieldControl}`} value={schedule.timezone} onChange={(e) => setSchedule((c) => ({ ...c, timezone: e.target.value }))}><option value="Asia/Tehran">Asia/Tehran</option><option value="Asia/Baku">Asia/Baku</option><option value="UTC">UTC</option></select></label>
                  <label className={styles.cameraInlineToggle}><input type="checkbox" checked={schedule.restart_on_failure} onChange={(e) => setSchedule((c) => ({ ...c, restart_on_failure: e.target.checked }))} /><span>راه‌اندازی مجدد پس از قطع اتصال</span></label>
                </div>
                <div className={styles.cameraWeekdays}>{WEEKDAYS.map((day) => <button key={day.id} type="button" className={schedule.active_days.includes(day.id) ? styles.cameraWeekdayActive : ""} onClick={() => setSchedule((c) => ({ ...c, active_days: c.active_days.includes(day.id) ? c.active_days.filter((id) => id !== day.id) : [...c.active_days, day.id].sort() }))}>{day.label}</button>)}</div>
                <div className={styles.cameraMockPayload}><strong>نمونه payload آزمایشی</strong><code dir="ltr">{JSON.stringify(schedule)}</code></div>
              </section>
            )}
          </div>

          <footer className={styles.footer}><button type="button" className={styles.secondaryAction} onClick={onClose} disabled={loading}>انصراف</button><button type="submit" className={styles.primaryAction} disabled={loading}>{loading ? "در حال ذخیره..." : mode === "create" ? "ایجاد دوربین" : "ذخیره تغییرات"}</button></footer>
        </form>
      </section>
    </div>
  );
}
