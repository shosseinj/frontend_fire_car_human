"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type MouseEvent } from "react";
import {
  AlertTriangle,
  Camera,
  CarFront,
  Check,
  Flame,
  Loader2,
  Save,
  ScanFace,
  Search,
  Trash2,
  Video,
  X,
} from "lucide-react";
import styles from "../TaskManagementPage.module.css";
import {
  BACKEND_TASK_TO_PROCESSING,
  DEFAULT_DRAW_OPTIONS,
  DEFAULT_THRESHOLDS,
  clampThreshold,
  readDrawOptionsFromMetadata,
  type ProcessingSource,
  type ProcessingType,
  type TaskDraft,
  type TaskDrawOptionKey,
  type TaskItem,
  type TaskSourceType,
  type TaskThresholdKey,
} from "../types";

const processOptions: Array<{
  id: ProcessingType;
  label: string;
  description: string;
  icon: typeof ScanFace;
}> = [
  { id: "face", label: "تشخیص چهره", description: "تشخیص انسان، چهره و شناسایی هویت", icon: ScanFace },
  { id: "plate", label: "تشخیص پلاک", description: "تشخیص خودرو، پلاک و کنترل هم‌پوشانی", icon: CarFront },
  { id: "fire", label: "تشخیص حریق و دود", description: "کنترل مستقل حساسیت آتش و دود", icon: Flame },
];

type ThresholdOption = {
  key: TaskThresholdKey;
  label: string;
  description: string;
};

type DrawOption = {
  key: TaskDrawOptionKey;
  label: string;
  description: string;
};

const thresholdOptions: Record<ProcessingType, ThresholdOption[]> = {
  face: [
    { key: "face_human_confidence", label: "اطمینان تشخیص انسان", description: "حداقل اطمینان مدل برای پذیرش انسان در تصویر" },
    { key: "face_detection_confidence", label: "اطمینان تشخیص چهره", description: "حداقل اطمینان لازم برای پذیرش کادر چهره" },
    { key: "face_recognition_threshold", label: "آستانه شناسایی چهره", description: "مقدار بالاتر، تطبیق هویت را سخت‌گیرانه‌تر می‌کند" },
  ],
  plate: [
    { key: "vehicle_confidence", label: "اطمینان تشخیص خودرو", description: "حداقل اطمینان لازم برای پذیرش خودرو" },
    { key: "vehicle_iou", label: "IoU خودرو", description: "آستانه هم‌پوشانی کادرهای تشخیص خودرو" },
    { key: "plate_confidence", label: "اطمینان تشخیص پلاک", description: "حداقل اطمینان لازم برای پذیرش پلاک" },
    { key: "plate_iou", label: "IoU پلاک", description: "آستانه هم‌پوشانی کادرهای تشخیص پلاک" },
  ],
  fire: [
    { key: "fire_confidence", label: "اطمینان تشخیص آتش", description: "حداقل اطمینان لازم برای ثبت آتش" },
    { key: "smoke_confidence", label: "اطمینان تشخیص دود", description: "حداقل اطمینان لازم برای ثبت دود" },
  ],
};

const drawOptions: Record<ProcessingType, DrawOption[]> = {
  face: [
    { key: "draw_human", label: "نمایش کادر انسان", description: "محدوده تشخیص انسان روی تصویر رسم شود" },
    { key: "draw_face", label: "نمایش کادر چهره", description: "محدوده چهره روی تصویر رسم شود" },
    { key: "draw_skeleton", label: "نمایش اسکلت بدن", description: "نقاط و اتصالات اسکلت بدن نمایش داده شود" },
  ],
  plate: [
    { key: "draw_vehicle", label: "نمایش کادر خودرو", description: "محدوده خودرو روی تصویر رسم شود" },
    { key: "draw_plate", label: "نمایش کادر پلاک", description: "محدوده پلاک روی تصویر رسم شود" },
  ],
  fire: [
    { key: "draw_fire", label: "نمایش کادر آتش", description: "محدوده تشخیص آتش روی تصویر رسم شود" },
    { key: "draw_smoke", label: "نمایش کادر دود", description: "محدوده تشخیص دود روی تصویر رسم شود" },
  ],
};

type TaskConfigModalProps = {
  task: TaskItem;
  sources: ProcessingSource[];
  usedSourceIds: Set<string>;
  isSaving: boolean;
  onClose: () => void;
  onSave: (draft: TaskDraft) => Promise<void>;
  onDelete: () => Promise<void>;
};

const normalizeSearch = (value: string) => value.trim().toLocaleLowerCase("fa");

export default function TaskConfigModal({
  task,
  sources,
  usedSourceIds,
  isSaving,
  onClose,
  onSave,
  onDelete,
}: TaskConfigModalProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const [draft, setDraft] = useState<TaskDraft>({
    title: task.title ?? "",
    sourceType: task.sourceType,
    sourceId: task.sourceId,
    sourceName: task.sourceName,
    enabledProcesses: [...task.enabledProcesses],
    thresholds: { ...DEFAULT_THRESHOLDS, ...task.thresholds },
    drawOptions: { ...DEFAULT_DRAW_OPTIONS, ...task.drawOptions },
  });
  const [sourceSearch, setSourceSearch] = useState("");
  const [validationError, setValidationError] = useState("");

  const typedSources = useMemo(
    () => sources.filter((source) => source.type === draft.sourceType),
    [sources, draft.sourceType],
  );

  const filteredSources = useMemo(() => {
    const query = normalizeSearch(sourceSearch);
    if (!query) return typedSources;
    return typedSources.filter((source) =>
      [source.name, source.id, source.sourceUri ?? ""]
        .some((value) => value.toLocaleLowerCase("fa").includes(query)),
    );
  }, [sourceSearch, typedSources]);

  const selectedSource = sources.find((source) => source.id === draft.sourceId);

  useEffect(() => {
    const previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>("button, input")?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving) {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      )].filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActive?.focus();
    };
  }, [isSaving, onClose]);

  const setSourceType = (sourceType: TaskSourceType) => {
    setValidationError("");
    setSourceSearch("");
    setDraft((current) => ({ ...current, sourceType, sourceId: null, sourceName: undefined }));
  };

  const selectSource = (source: ProcessingSource) => {
    if (usedSourceIds.has(source.id) && source.id !== task.sourceId) return;
    const effective = source.effectiveSettings;
    setValidationError("");
    const sourceProcesses = source.tasks
      .map((backendTask) => BACKEND_TASK_TO_PROCESSING[backendTask])
      .filter((process): process is ProcessingType => Boolean(process));

    setDraft((current) => {
      const nextThresholds = { ...current.thresholds };
      (Object.keys(nextThresholds) as TaskThresholdKey[]).forEach((key) => {
        if (typeof effective[key] === "number") nextThresholds[key] = clampThreshold(effective[key] as number);
      });

      return {
        ...current,
        sourceId: source.id,
        sourceName: source.name,
        title: current.title || source.name,
        enabledProcesses: sourceProcesses,
        thresholds: nextThresholds,
        drawOptions: readDrawOptionsFromMetadata(source.metadata, current.drawOptions),
      };
    });
  };

  const toggleProcess = (process: ProcessingType) => {
    setDraft((current) => ({
      ...current,
      enabledProcesses: current.enabledProcesses.includes(process)
        ? current.enabledProcesses.filter((item) => item !== process)
        : [...current.enabledProcesses, process],
    }));
  };

  const setThreshold = (key: TaskThresholdKey, value: number) => {
    setDraft((current) => ({
      ...current,
      thresholds: { ...current.thresholds, [key]: clampThreshold(value) },
    }));
  };

  const setDrawOption = (key: TaskDrawOptionKey, value: boolean) => {
    setDraft((current) => ({
      ...current,
      drawOptions: { ...current.drawOptions, [key]: value },
    }));
  };

  const submit = async () => {
    if (!draft.sourceType) {
      setValidationError("نوع منبع را انتخاب کنید.");
      return;
    }
    if (!draft.sourceId || !selectedSource) {
      setValidationError("یک منبع معتبر انتخاب کنید.");
      return;
    }
    await onSave({ ...draft, sourceName: selectedSource.name });
  };

  return (
    <div className={styles.modalOverlay} role="presentation" onMouseDown={() => !isSaving && onClose()}>
      <section
        ref={dialogRef}
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-config-title"
        dir="rtl"
        onMouseDown={(event: MouseEvent<HTMLElement>) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <div>
            <span className={styles.modalEyebrow}>پیکربندی وظیفه پردازشی</span>
            <h2 id="task-config-title">انتخاب منبع و قابلیت‌ها</h2>
            <p>یک دوربین یا ویدئوی استاتیک را انتخاب کرده و پردازش‌های موردنیاز را فعال کنید.</p>
          </div>
          <button type="button" className={styles.iconButton} onClick={onClose} disabled={isSaving} aria-label="بستن پنجره"><X size={20} /></button>
        </header>

        <div className={styles.modalBody}>
          <section className={styles.modalSection}>
            <div className={styles.sectionHeading}>
              <span>۱</span>
              <div><h3>نوع منبع</h3><p>نوع ورودی این وظیفه را مشخص کنید.</p></div>
            </div>
            <div className={styles.sourceTypeGrid} role="radiogroup" aria-label="نوع منبع">
              <button type="button" className={styles.sourceTypeCard} data-active={draft.sourceType === "camera"} role="radio" aria-checked={draft.sourceType === "camera"} onClick={() => setSourceType("camera")}>
                <Camera size={24} /><span><strong>دوربین</strong><small>منبع زنده RTSP یا دوربین ثبت‌شده</small></span>{draft.sourceType === "camera" && <Check size={18} />}
              </button>
              <button type="button" className={styles.sourceTypeCard} data-active={draft.sourceType === "static-video"} role="radio" aria-checked={draft.sourceType === "static-video"} onClick={() => setSourceType("static-video")}>
                <Video size={24} /><span><strong>ویدئوی استاتیک</strong><small>فایل ویدئویی ثبت‌شده در سامانه</small></span>{draft.sourceType === "static-video" && <Check size={18} />}
              </button>
            </div>
          </section>

          <section className={styles.modalSection}>
            <div className={styles.sectionHeading}>
              <span>۲</span>
              <div><h3>انتخاب منبع</h3><p>نام، شناسه یا مسیر دوربین و ویدئو قابل جست‌وجو است.</p></div>
            </div>

            {!draft.sourceType ? (
              <div className={styles.modalEmpty}>ابتدا نوع منبع را انتخاب کنید.</div>
            ) : typedSources.length === 0 ? (
              <div className={styles.modalEmpty}>{draft.sourceType === "camera" ? "هیچ دوربینی ثبت نشده است." : "هیچ ویدئوی استاتیکی ثبت نشده است."}</div>
            ) : (
              <>
                <div className={styles.sourceSearch}>
                  <Search size={18} aria-hidden="true" />
                  <input
                    type="search"
                    value={sourceSearch}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => setSourceSearch(event.target.value)}
                    placeholder={draft.sourceType === "camera" ? "جست‌وجوی نام یا شناسه دوربین..." : "جست‌وجوی نام یا مسیر ویدئو..."}
                    aria-label={draft.sourceType === "camera" ? "جست‌وجوی دوربین" : "جست‌وجوی ویدئوی استاتیک"}
                  />
                  {sourceSearch && <button type="button" onClick={() => setSourceSearch("")} aria-label="پاک کردن جست‌وجو"><X size={16} /></button>}
                </div>

                {filteredSources.length === 0 ? (
                  <div className={styles.modalEmpty}>منبعی مطابق عبارت «{sourceSearch}» پیدا نشد.</div>
                ) : (
                  <div className={styles.sourceList} role="listbox" aria-label="منابع موجود">
                    {filteredSources.map((source) => {
                      const isUsed = usedSourceIds.has(source.id) && source.id !== task.sourceId;
                      const isSelected = draft.sourceId === source.id;
                      const SourceIcon = source.type === "camera" ? Camera : Video;
                      return (
                        <button key={source.id} type="button" className={styles.sourceOption} data-selected={isSelected} disabled={isUsed} onClick={() => selectSource(source)} role="option" aria-selected={isSelected}>
                          <span className={styles.sourceOptionIcon}><SourceIcon size={21} /></span>
                          <span className={styles.sourceOptionCopy}>
                            <strong>{source.name}</strong>
                            <small dir="ltr" title={source.id}>{source.id}</small>
                          </span>
                          <span className={styles.sourceOptionState}>{isUsed ? "در وظیفه دیگر" : source.enabled ? "فعال" : "غیرفعال"}</span>
                          {isSelected && <Check size={18} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>

          <section className={styles.modalSection}>
            <div className={styles.sectionHeading}>
              <span>۳</span>
              <div><h3>قابلیت‌های پردازشی</h3><p>انتخاب خالی یعنی نمایش عادی؛ با فعال‌سازی هر پردازش، آستانه‌ها و گزینه‌های ترسیم آن نمایش داده می‌شوند.</p></div>
            </div>

            <div className={styles.processGrid}>
              {processOptions.map((option) => {
                const active = draft.enabledProcesses.includes(option.id);
                const Icon = option.icon;
                return (
                  <div key={option.id} className={styles.processOption} data-active={active}>
                    <label className={styles.processToggle}>
                      <span className={styles.processIcon}><Icon size={21} /></span>
                      <span><strong>{option.label}</strong><small>{option.description}</small></span>
                      <input type="checkbox" checked={active} onChange={() => toggleProcess(option.id)} />
                      <i aria-hidden="true"><b /></i>
                    </label>

                    {active && (
                      <div className={styles.processSettings}>
                        <div className={styles.settingsGroup}>
                          <div className={styles.settingsGroupHeader}>
                            <strong>آستانه‌های پردازش</strong>
                            <small>تمام مقادیر بین صفر تا یک هستند</small>
                          </div>
                          <div className={styles.thresholdList}>
                            {thresholdOptions[option.id].map((threshold) => {
                              const value = draft.thresholds[threshold.key];
                              return (
                                <div key={threshold.key} className={styles.thresholdControl}>
                                  <div className={styles.thresholdHeader}>
                                    <label htmlFor={`threshold-${threshold.key}`}>{threshold.label}</label>
                                    <input
                                      id={`threshold-number-${threshold.key}`}
                                      type="number"
                                      min={0}
                                      max={1}
                                      step={0.01}
                                      value={value}
                                      onChange={(event: ChangeEvent<HTMLInputElement>) => setThreshold(threshold.key, Number(event.target.value))}
                                      aria-label={`مقدار ${threshold.label}`}
                                    />
                                  </div>
                                  <input
                                    id={`threshold-${threshold.key}`}
                                    className={styles.thresholdRange}
                                    type="range"
                                    min={0}
                                    max={1}
                                    step={0.01}
                                    value={value}
                                    style={{ "--threshold-progress": `${value * 100}%` } as CSSProperties}
                                    onChange={(event: ChangeEvent<HTMLInputElement>) => setThreshold(threshold.key, Number(event.target.value))}
                                  />
                                  <p>{threshold.description}. مقدار فعلی: <strong>{value.toFixed(2)}</strong></p>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className={styles.settingsGroup}>
                          <div className={styles.settingsGroupHeader}>
                            <strong>موارد قابل ترسیم</strong>
                            <small>کادر یا نشانه موردنظر روی خروجی نمایش داده شود</small>
                          </div>
                          <div className={styles.drawChecklist}>
                            {drawOptions[option.id].map((drawOption) => (
                              <label key={drawOption.key} className={styles.drawOption}>
                                <input
                                  type="checkbox"
                                  checked={draft.drawOptions[drawOption.key]}
                                  onChange={(event: ChangeEvent<HTMLInputElement>) => setDrawOption(drawOption.key, event.target.checked)}
                                />
                                <span className={styles.drawCheck} aria-hidden="true"><Check size={14} /></span>
                                <span><strong>{drawOption.label}</strong><small>{drawOption.description}</small></span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {draft.sourceType === "static-video" && draft.enabledProcesses.length > 0 && (
              <div className={styles.backendNotice} role="note">
                <AlertTriangle size={19} />
                <p>وظایف انتخاب‌شده روی بک‌اند ویدئو اعمال می‌شوند. بک‌اند فعلی endpoint آستانه اختصاصی برای ویدئوی استاتیک ندارد؛ بنابراین آستانه‌ها در فضای کاری این صفحه نگهداری می‌شوند.</p>
              </div>
            )}
          </section>

          <section className={styles.modalSection}>
            <div className={styles.sectionHeading}>
              <span>۴</span>
              <div><h3>نام نمایشی</h3><p>برای پیدا کردن سریع‌تر کارت در صفحه استفاده می‌شود.</p></div>
            </div>
            <label className={styles.fieldLabel}>
              عنوان وظیفه
              <input type="text" value={draft.title ?? ""} onChange={(event: ChangeEvent<HTMLInputElement>) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder={selectedSource?.name ?? "مثلاً ورودی اصلی پارکینگ"} maxLength={80} />
            </label>
          </section>

          {validationError && <div className={styles.validationError} role="alert">{validationError}</div>}
        </div>

        <footer className={styles.modalFooter}>
          <button type="button" className={styles.dangerButton} onClick={() => void onDelete()} disabled={isSaving}><Trash2 size={17} /> حذف وظیفه</button>
          <span className={styles.footerSpacer} />
          <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={isSaving}>انصراف</button>
          <button type="button" className={styles.primaryButton} onClick={() => void submit()} disabled={isSaving || !draft.sourceType || !draft.sourceId}>
            {isSaving ? <Loader2 size={18} className={styles.spin} /> : <Save size={18} />}
            {isSaving ? "در حال ذخیره..." : "ذخیره وظیفه"}
          </button>
        </footer>
      </section>
    </div>
  );
}
