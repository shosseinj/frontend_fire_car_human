// src/app/components/modals/CameraSettingsModal.tsx
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { alertSuccess, toastError, toastInfo } from "../../utils/alerts";
import styles from "./AppModal.module.css";
import ComboBox from "../ui/ComboBox";
import { inheritedBooleanState, inheritedBooleanValue, type InheritedBooleanState } from "./cameraModalUtils";

type CameraProcessingSettings = {
  enable_processing?: boolean | null;
  process_fire?: boolean | null;
  process_plate?: boolean | null;
  margin_level?: number | null;
  draw_box?: boolean | null;
  draw_face?: boolean | null;
  draw_skeleton?: boolean | null;
  draw_zones?: boolean | null;
  face_rec_score?: number | null;
  face_recognition_threshold?: number | null;
  face_det_score?: number | null;
  human_det_score?: number | null;
  confirmation_threshold?: number | null;
  detection_threshold?: number;
  confidence_threshold?: number;
};

type CameraSettingsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  cameraName: string;
  initialSettings: CameraProcessingSettings;
  onSubmit?: (formData: FormData) => void | Promise<void>;
  loading?: boolean;
  readOnly?: boolean;
};

type ToggleProps = {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

type RangeProps = {
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
};

const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");

const processingFields = [
  "enable_processing",
  "process_fire",
  "process_plate",
  "margin_level",
  "draw_box",
  "draw_face",
  "draw_skeleton",
  "draw_zones",
  "face_recognition_threshold",
  "face_rec_score",
  "face_det_score",
  "human_det_score",
  "confirmation_threshold",
] as const;

const clampScore = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
const clampMargin = (value: number) => Math.min(5, Math.max(1, Number.isFinite(value) ? value : 1));
const hasCustomProcessing = (settings: CameraProcessingSettings) =>
  processingFields.some((field) => settings[field] !== null && settings[field] !== undefined)
  || (settings.face_rec_score !== null && settings.face_rec_score !== undefined);


const inheritedBooleanOptions: Array<{ value: InheritedBooleanState; label: string }> = [
  { value: "inherit", label: "استفاده از تنظیمات عمومی" },
  { value: "enabled", label: "فعال" },
  { value: "disabled", label: "غیرفعال" },
];

function Toggle({ label, description, checked, onChange, disabled = false }: ToggleProps) {
  return (
    <label className={cx(styles.toggleCard, disabled && styles.disabled)}>
      <span className={styles.toggleCopy}>
        <span className={styles.toggleTitle}>{label}</span>
        {description && <span className={styles.toggleDescription}>{description}</span>}
      </span>
      <span className={styles.switchTrack} data-checked={checked ? "true" : "false"} aria-hidden="true">
        <span className={styles.switchThumb} />
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        className={styles.switchInput}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

function RangeControl({ label, description, value, min, max, step, suffix, disabled = false, onChange }: RangeProps) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div className={cx(styles.rangeCard, disabled && styles.disabled)}>
      <div className={styles.rangeHeader}>
        <div className={styles.rangeCopy}>
          <span className={styles.rangeLabel}>{label}</span>
          <span className={styles.rangeDescription}>{description}</span>
        </div>
        <span className={styles.rangeValue}>{suffix ? `${value.toFixed(1)} ${suffix}` : value.toFixed(2)}</span>
      </div>
      <input
        className={styles.rangeInput}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ ["--range-progress" as string]: `${percent}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

export default function CameraSettingsModal({
  isOpen,
  onClose,
  cameraName,
  initialSettings,
  onSubmit,
  loading = false,
  readOnly = false,
}: CameraSettingsModalProps) {
  const [useGlobalProcessing, setUseGlobalProcessing] = useState(true);
  const [enableProcessing, setEnableProcessing] = useState(true);
  const [processFire, setProcessFire] = useState<InheritedBooleanState>("inherit");
  const [processPlate, setProcessPlate] = useState<InheritedBooleanState>("inherit");
  const [marginLevel, setMarginLevel] = useState(1);
  const [drawBox, setDrawBox] = useState(true);
  const [drawFace, setDrawFace] = useState(true);
  const [drawSkeleton, setDrawSkeleton] = useState(false);
  const [drawZones, setDrawZones] = useState(true);
  const [faceDetScore, setFaceDetScore] = useState(0.4);
  const [faceRecognitionThreshold, setFaceRecognitionThreshold] = useState(0.45);
  const [faceRecScore, setFaceRecScore] = useState(0.4);
  const [humanDetScore, setHumanDetScore] = useState(0.4);
  const [confirmationThreshold, setConfirmationThreshold] = useState(0.6);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timeoutId = window.setTimeout(() => {
      setUseGlobalProcessing(!hasCustomProcessing(initialSettings));
      setEnableProcessing(initialSettings.enable_processing ?? true);
      setProcessFire(inheritedBooleanState(initialSettings.process_fire));
      setProcessPlate(inheritedBooleanState(initialSettings.process_plate));
      setMarginLevel(clampMargin(initialSettings.margin_level ?? 1));
      setDrawBox(initialSettings.draw_box ?? true);
      setDrawFace(initialSettings.draw_face ?? true);
      setDrawSkeleton(initialSettings.draw_skeleton ?? false);
      setDrawZones(initialSettings.draw_zones ?? true);
      setFaceDetScore(clampScore(initialSettings.face_det_score ?? initialSettings.detection_threshold ?? 0.4));
      setFaceRecognitionThreshold(clampScore(initialSettings.face_recognition_threshold ?? initialSettings.confidence_threshold ?? 0.45));
      setFaceRecScore(clampScore(initialSettings.face_rec_score ?? 0.4));
      setHumanDetScore(clampScore(initialSettings.human_det_score ?? 0.4));
      setConfirmationThreshold(clampScore(initialSettings.confirmation_threshold ?? 0.6));
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [isOpen, initialSettings]);

  const appendProcessingFields = (formData: FormData) => {
    if (useGlobalProcessing) {
      processingFields.forEach((field) => formData.append(field, "use_global"));
      return;
    }
    formData.append("enable_processing", enableProcessing.toString());
    formData.append("process_fire", inheritedBooleanValue(processFire));
    formData.append("process_plate", inheritedBooleanValue(processPlate));
    formData.append("margin_level", marginLevel.toString());
    formData.append("draw_box", drawBox.toString());
    formData.append("draw_face", drawFace.toString());
    formData.append("draw_skeleton", drawSkeleton.toString());
    formData.append("draw_zones", drawZones.toString());
    formData.append("face_det_score", faceDetScore.toString());
    formData.append("face_recognition_threshold", faceRecognitionThreshold.toString());
    formData.append("face_rec_score", faceRecScore.toString());
    formData.append("human_det_score", humanDetScore.toString());
    formData.append("confirmation_threshold", confirmationThreshold.toString());
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (readOnly) {
      toastInfo("این فرم فقط نمایشی است و ذخیره واقعی انجام نمی‌شود.");
      return;
    }
    if (isSubmitting || loading) return;
    if (!useGlobalProcessing && faceRecScore > confirmationThreshold) {
      toastError("آستانه تأیید نهایی باید بزرگ‌تر یا مساوی امتیاز شناسایی چهره باشد", "خطای اعتبارسنجی");
      return;
    }
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      appendProcessingFields(formData);
      await onSubmit?.(formData);
      await alertSuccess("تنظیمات دوربین با موفقیت ذخیره شد.", "ذخیره موفق");
      onClose();
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره تنظیمات دوربین", "خطا");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const controlsDisabled = useGlobalProcessing || readOnly || loading || isSubmitting;

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="تنظیمات پردازش دوربین"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      dir="rtl"
    >
      <div className={cx("app-modal-card", styles.modalCard)}>
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>تنظیمات پردازش دوربین</span>
            <h2 className={styles.title}>{cameraName || "دوربین انتخاب‌شده"}</h2>
            <p className={styles.description}>این فرم فقط فیلدهای واقعی backend را مدیریت می‌کند؛ مقادیر سراسری به صورت `use_global/null` ارسال می‌شوند.</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <section className={cx("app-modal-surface", styles.section)}>
            <div className={styles.sectionHeaderInline}>
              <div>
                <h3 className={styles.sectionTitle}>منبع تنظیمات</h3>
                <p className={styles.sectionDescription}>پیشنهاد پیش‌فرض، استفاده از تنظیمات عمومی بک‌اند است.</p>
              </div>
              <span className={styles.modeChip}>{useGlobalProcessing ? "سراسری" : "اختصاصی"}</span>
            </div>
            <Toggle label="استفاده از تنظیمات سراسری" description="همه فیلدها از /general-settings خوانده شوند." checked={useGlobalProcessing} disabled={readOnly || loading} onChange={setUseGlobalProcessing} />
          </section>

          <section className={cx("app-modal-surface", styles.section)}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>پرچم‌های پردازش</h3>
              <p className={styles.sectionDescription}>فعال/غیرفعال بودن پردازش و اجزای رسم‌شده روی خروجی.</p>
            </div>
            <div className={styles.toggleGrid}>
              <Toggle label="فعال‌سازی پردازش" checked={enableProcessing} disabled={controlsDisabled} onChange={setEnableProcessing} />
              <div className={cx(styles.triStateCard, controlsDisabled && styles.disabled)}>
                <div className={styles.triStateCopy}>
                  <span className={styles.triStateTitle}>پردازش تشخیص حریق</span>
                  <span className={styles.triStateDescription}>ارث‌بری از تنظیمات عمومی یا مقدار اختصاصی این دوربین</span>
                </div>
                <ComboBox<InheritedBooleanState> options={inheritedBooleanOptions} value={processFire} onChange={setProcessFire} disabled={controlsDisabled} searchable={false} ariaLabel="پردازش تشخیص حریق" />
              </div>
              <div className={cx(styles.triStateCard, controlsDisabled && styles.disabled)}>
                <div className={styles.triStateCopy}>
                  <span className={styles.triStateTitle}>پردازش تشخیص پلاک خودرو</span>
                  <span className={styles.triStateDescription}>ارث‌بری از تنظیمات عمومی یا مقدار اختصاصی این دوربین</span>
                </div>
                <ComboBox<InheritedBooleanState> options={inheritedBooleanOptions} value={processPlate} onChange={setProcessPlate} disabled={controlsDisabled} searchable={false} ariaLabel="پردازش تشخیص پلاک خودرو" />
              </div>
              <Toggle label="رسم کادر چهره" checked={drawBox} disabled={controlsDisabled} onChange={setDrawBox} />
              <Toggle label="نمایش چهره" checked={drawFace} disabled={controlsDisabled} onChange={setDrawFace} />
              <Toggle label="نمایش اسکلت" checked={drawSkeleton} disabled={controlsDisabled} onChange={setDrawSkeleton} />
              <Toggle label="نمایش نواحی" checked={drawZones} disabled={controlsDisabled} onChange={setDrawZones} />
            </div>
          </section>

          <section className={cx("app-modal-surface", styles.section)}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>آستانه‌ها و سطح حاشیه</h3>
              <p className={styles.sectionDescription}>همه مقادیر مطابق validatorهای بک‌اند محدود شده‌اند.</p>
            </div>
            <div className={styles.rangeGrid}>
              <RangeControl label="سطح حاشیه" description="margin_level؛ بازه ۱ تا ۵" value={marginLevel} min={1} max={5} step={0.1} suffix="سطح" disabled={controlsDisabled} onChange={(value) => setMarginLevel(clampMargin(value))} />
              <RangeControl label="تشخیص چهره" description="face_det_score؛ بازه ۰ تا ۱" value={faceDetScore} min={0} max={1} step={0.01} disabled={controlsDisabled} onChange={(value) => setFaceDetScore(clampScore(value))} />
              <RangeControl label="آستانه تطبیق مدل" description="face_recognition_threshold؛ آستانه داخلی موتور شناسایی و مستقل از طبقه‌بندی کارت‌ها" value={faceRecognitionThreshold} min={0} max={1} step={0.01} disabled={controlsDisabled} onChange={(value) => setFaceRecognitionThreshold(clampScore(value))} />
              <RangeControl label="آستانه پایین طبقه‌بندی" description="face_rec_score؛ کمتر از این مقدار ناشناس است" value={faceRecScore} min={0} max={1} step={0.01} disabled={controlsDisabled} onChange={(value) => setFaceRecScore(clampScore(value))} />
              <RangeControl label="تشخیص انسان" description="human_det_score؛ بازه ۰ تا ۱" value={humanDetScore} min={0} max={1} step={0.01} disabled={controlsDisabled} onChange={(value) => setHumanDetScore(clampScore(value))} />
              <RangeControl label="آستانه بالا" description="confirmation_threshold؛ باید بزرگ‌تر یا مساوی آستانه پایین باشد" value={confirmationThreshold} min={0} max={1} step={0.01} disabled={controlsDisabled} onChange={(value) => setConfirmationThreshold(clampScore(value))} />
            </div>
          </section>

          <footer className={styles.footer}>
            <button type="button" className="app-secondary-action" onClick={onClose} disabled={isSubmitting}>انصراف</button>
            <button type="submit" className="app-primary-action" disabled={isSubmitting || loading}>{isSubmitting ? "در حال ذخیره..." : "ذخیره تنظیمات"}</button>
          </footer>
        </form>
      </div>
    </div>
  );
}
