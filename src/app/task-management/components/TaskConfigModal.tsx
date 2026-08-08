"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type MouseEvent } from "react";
import {
  AlertTriangle,
  Camera,
  CarFront,
  Check,
  Flame,
  Loader2,
  LockKeyhole,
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
  matchesProcessingSourceIdentifier,
  readDrawOptionsFromMetadata,
  type ProcessingSource,
  type ProcessingType,
  type TaskDraft,
  type TaskDrawOptionKey,
  type TaskItem,
  type TaskSourceCandidate,
  type TaskSourceType,
  type TaskThresholdKey,
} from "../types";
import { buildEditModalTitle } from "../../utils/editModalTitle";

const processOptions: Array<{
  id: ProcessingType;
  label: string;
  description: string;
  icon: typeof ScanFace;
}> = [
  { id: "face", label: "تشخیص چهره", description: "انسان، چهره و شناسایی هویت", icon: ScanFace },
  { id: "plate", label: "تشخیص پلاک", description: "خودرو، پلاک و کنترل هم‌پوشانی", icon: CarFront },
  { id: "fire", label: "تشخیص حریق و دود", description: "تشخیص مستقل آتش و دود", icon: Flame },
];

type ThresholdOption = {
  key: TaskThresholdKey;
  label: string;
};

type DrawOption = {
  key: TaskDrawOptionKey;
  label: string;
};

const thresholdOptions: Record<ProcessingType, ThresholdOption[]> = {
  face: [
    { key: "face_human_confidence", label: "تشخیص انسان" },
    { key: "face_detection_confidence", label: "تشخیص چهره" },
    { key: "face_recognition_threshold", label: "آستانه تطبیق مدل" },
    { key: "face_rec_score", label: "آستانه پایین" },
    { key: "confirmation_threshold", label: "آستانه بالا" },
  ],
  plate: [
    { key: "vehicle_confidence", label: "تشخیص خودرو" },
    { key: "vehicle_iou", label: "هم‌پوشانی خودرو" },
    { key: "plate_confidence", label: "تشخیص پلاک" },
    { key: "plate_iou", label: "هم‌پوشانی پلاک" },
  ],
  fire: [
    { key: "fire_confidence", label: "تشخیص آتش" },
    { key: "smoke_confidence", label: "تشخیص دود" },
  ],
};

const drawOptions: Record<ProcessingType, DrawOption[]> = {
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

type TaskConfigModalProps = {
  task: TaskItem;
  sources: ProcessingSource[];
  candidates: TaskSourceCandidate[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (draft: TaskDraft) => Promise<void>;
  onDelete?: () => Promise<void>;
};

const normalizeSearch = (value: string) => value.trim().toLocaleLowerCase("fa");

export default function TaskConfigModal({
  task,
  sources,
  candidates,
  isSaving,
  onClose,
  onSave,
  onDelete,
}: TaskConfigModalProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const isCreateMode = task.sourceId === null;
  const currentSource = task.sourceId
    ? sources.find((source) => matchesProcessingSourceIdentifier(source, task.sourceId))
    : undefined;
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

  const typedCandidates = useMemo(
    () => candidates.filter((candidate) => candidate.type === draft.sourceType),
    [candidates, draft.sourceType],
  );

  const filteredCandidates = useMemo(() => {
    const query = normalizeSearch(sourceSearch);
    if (!query) return typedCandidates;
    return typedCandidates.filter((candidate) =>
      [candidate.name, candidate.id, candidate.displaySourceUri]
        .some((value) => value.toLocaleLowerCase("fa").includes(query)),
    );
  }, [sourceSearch, typedCandidates]);

  const selectedCandidate = candidates.find((candidate) => candidate.id === draft.sourceId);
  const selectedName = selectedCandidate?.name ?? currentSource?.name ?? draft.sourceName;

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
    if (!isCreateMode) return;
    setValidationError("");
    setSourceSearch("");
    setDraft((current) => ({
      ...current,
      sourceType,
      sourceId: null,
      sourceName: undefined,
      enabledProcesses: [],
      thresholds: { ...DEFAULT_THRESHOLDS },
      drawOptions: { ...DEFAULT_DRAW_OPTIONS },
    }));
  };

  const selectCandidate = (candidate: TaskSourceCandidate) => {
    if (!isCreateMode || candidate.locked) return;
    const source = candidate.source;
    const effective = source?.effectiveSettings ?? {};
    const sourceProcesses = source
      ? source.tasks
          .map((backendTask) => BACKEND_TASK_TO_PROCESSING[backendTask])
          .filter((process): process is ProcessingType => Boolean(process))
      : [];

    setValidationError("");
    setDraft((current) => {
      const nextThresholds = { ...DEFAULT_THRESHOLDS };
      (Object.keys(nextThresholds) as TaskThresholdKey[]).forEach((key) => {
        if (typeof effective[key] === "number") nextThresholds[key] = clampThreshold(effective[key] as number);
      });
      return {
        ...current,
        sourceType: candidate.type,
        sourceId: candidate.id,
        sourceName: candidate.name,
        title: current.title || candidate.name,
        enabledProcesses: sourceProcesses,
        thresholds: nextThresholds,
        drawOptions: source
          ? readDrawOptionsFromMetadata(source.metadata, DEFAULT_DRAW_OPTIONS)
          : { ...DEFAULT_DRAW_OPTIONS },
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
    if (!draft.sourceId || (!currentSource && !selectedCandidate)) {
      setValidationError("یک دوربین یا ویدئوی معتبر انتخاب کنید.");
      return;
    }
    if (selectedCandidate?.locked) {
      setValidationError(selectedCandidate.lockedReason || "این منبع قبلاً وظیفه دارد.");
      return;
    }
    if (draft.enabledProcesses.length === 0) {
      setValidationError("حداقل یکی از سه پردازش چهره، پلاک یا حریق را فعال کنید.");
      return;
    }
    if (
      draft.enabledProcesses.includes("face")
      && draft.thresholds.confirmation_threshold < draft.thresholds.face_rec_score
    ) {
      setValidationError("آستانه بالا باید بزرگ‌تر یا مساوی آستانه پایین باشد.");
      return;
    }
    await onSave({ ...draft, sourceName: selectedName });
  };

  const cameraCandidateCount = candidates.filter((candidate) => candidate.type === "camera").length;
  const videoCandidateCount = candidates.filter((candidate) => candidate.type === "static-video").length;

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
            <span className={styles.modalEyebrow}>پیکربندی source</span>
            <h2 id="task-config-title">{isCreateMode ? "افزودن منبع پردازشی" : buildEditModalTitle("منبع پردازشی", [task.title, task.sourceName, currentSource?.name], task.id)}</h2>
            <p>{isCreateMode ? "ابتدا یک دوربین یا ویدئوی آزاد انتخاب کنید و سپس پردازش‌های آن را تعیین کنید." : "رکورد source انتخاب‌شده قفل است؛ فقط وظایف و تنظیمات پردازشی آن تغییر می‌کنند."}</p>
          </div>
          <button type="button" className={styles.iconButton} onClick={onClose} disabled={isSaving} aria-label="بستن پنجره"><X size={20} /></button>
        </header>

        <div className={styles.modalBody}>
          <section className={`${styles.modalSection} ${styles.sourceSetupSection}`}>
            <div className={styles.sectionHeading}>
              <span>۱</span>
              <div><h3>{isCreateMode ? "انتخاب دوربین یا ویدئو" : "منبع متصل"}</h3></div>
            </div>

            <div className={styles.sourceSetupGrid}>
              <div className={styles.sourceTypePanel}>
                <div className={styles.panelLabel}>نوع منبع</div>
                <div className={styles.sourceTypeGrid} role="radiogroup" aria-label="نوع منبع">
                  <button type="button" disabled={!isCreateMode} className={styles.sourceTypeCard} data-active={draft.sourceType === "camera"} role="radio" aria-checked={draft.sourceType === "camera"} onClick={() => setSourceType("camera")}>
                    <Camera size={23} /><span><strong>دوربین</strong><small>{cameraCandidateCount.toLocaleString("fa-IR")} رکورد camera</small></span>{draft.sourceType === "camera" && <Check size={18} />}
                  </button>
                  <button type="button" disabled={!isCreateMode} className={styles.sourceTypeCard} data-active={draft.sourceType === "static-video"} role="radio" aria-checked={draft.sourceType === "static-video"} onClick={() => setSourceType("static-video")}>
                    <Video size={23} /><span><strong>ویدئوی استاتیک</strong><small>{videoCandidateCount.toLocaleString("fa-IR")} رکورد video</small></span>{draft.sourceType === "static-video" && <Check size={18} />}
                  </button>
                </div>
              </div>

              <div className={styles.sourcePickerPanel}>
                <div className={styles.sourcePickerHeader}>
                  <strong>{draft.sourceType === "camera" ? "انتخاب دوربین" : draft.sourceType === "static-video" ? "انتخاب ویدئو" : "انتخاب منبع"}</strong>
                  {draft.sourceType && <span>{isCreateMode ? typedCandidates.length : currentSource ? 1 : 0} مورد</span>}
                </div>

                {!isCreateMode ? (
                  currentSource ? (
                    <div className={styles.sourceList} role="listbox" aria-label="منبع فعلی">
                      <button type="button" className={styles.sourceOption} data-selected="true" disabled role="option" aria-selected="true">
                        <span className={styles.sourceOptionIcon}>{currentSource.type === "camera" ? <Camera size={21} /> : <Video size={21} />}</span>
                        <span className={styles.sourceOptionCopy}>
                          <strong>{currentSource.name}</strong>
                          <small dir="ltr" title={currentSource.displaySourceUri ?? currentSource.id}>{currentSource.displaySourceUri ?? currentSource.id}</small>
                        </span>
                        <span className={styles.sourceOptionState}><LockKeyhole size={14} /> source #{currentSource.sourceApiId}</span>
                        <Check size={18} />
                      </button>
                    </div>
                  ) : (
                    <div className={styles.modalEmpty}>رکورد source این کارت پیدا نشد؛ صفحه را تازه‌سازی کنید.</div>
                  )
                ) : !draft.sourceType ? (
                  <div className={styles.modalEmpty}>نوع منبع را از ستون کناری انتخاب کنید.</div>
                ) : typedCandidates.length === 0 ? (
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

                    {filteredCandidates.length === 0 ? (
                      <div className={styles.modalEmpty}>منبعی مطابق عبارت «{sourceSearch}» پیدا نشد.</div>
                    ) : (
                      <div className={styles.sourceList} role="listbox" aria-label="دوربین‌ها و ویدئوهای موجود">
                        {filteredCandidates.map((candidate) => {
                          const isSelected = candidate.id === draft.sourceId;
                          const SourceIcon = candidate.type === "camera" ? Camera : Video;
                          const stateLabel = candidate.locked
                            ? "دارای وظیفه"
                            : candidate.source
                              ? "source آماده؛ قابل تنظیم"
                              : "بدون source؛ قابل تخصیص";
                          return (
                            <button
                              key={candidate.id}
                              type="button"
                              className={styles.sourceOption}
                              data-selected={isSelected}
                              disabled={candidate.locked}
                              onClick={() => selectCandidate(candidate)}
                              role="option"
                              aria-selected={isSelected}
                              title={candidate.lockedReason}
                            >
                              <span className={styles.sourceOptionIcon}><SourceIcon size={21} /></span>
                              <span className={styles.sourceOptionCopy}>
                                <strong>{candidate.name}</strong>
                                <small dir="ltr" title={candidate.displaySourceUri}>{candidate.displaySourceUri}</small>
                              </span>
                              <span className={styles.sourceOptionState}>{candidate.locked && <LockKeyhole size={14} />}{stateLabel}</span>
                              {isSelected && <Check size={18} />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>

          <section className={styles.modalSection}>
            <div className={styles.sectionHeading}>
              <span>۲</span>
              <div><h3>پردازش‌ها</h3></div>
            </div>

            <div className={styles.processGrid}>
              {processOptions.map((option) => {
                const active = draft.enabledProcesses.includes(option.id);
                const Icon = option.icon;
                return (
                  <label key={option.id} className={styles.processOption} data-active={active}>
                    <span className={styles.processIcon}><Icon size={24} /></span>
                    <span className={styles.processOptionCopy}>
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                    <input type="checkbox" checked={active} onChange={() => toggleProcess(option.id)} />
                    <span className={styles.processCheck} aria-hidden="true">{active && <Check size={16} />}</span>
                  </label>
                );
              })}
            </div>

            <div className={styles.generalDrawSettings}>
              <div>
                <strong>تنظیم عمومی ترسیم source</strong>
                <small>این گزینه به نوع پردازش وابسته نیست و برای تمام مدل‌های فعال اعمال می‌شود.</small>
              </div>
              <label className={styles.drawToggleOption}>
                <span>ترسیم نواحی روی تصویر</span>
                <input
                  type="checkbox"
                  checked={draft.drawOptions.draw_zone}
                  onChange={(event: ChangeEvent<HTMLInputElement>) => setDrawOption("draw_zone", event.target.checked)}
                />
                <i aria-hidden="true"><b /></i>
              </label>
            </div>

            {draft.enabledProcesses.length > 0 && (
              <div className={styles.processDetailsGrid}>
                {processOptions
                  .filter((option) => draft.enabledProcesses.includes(option.id))
                  .map((option) => {
                    const Icon = option.icon;
                    return (
                      <article key={option.id} className={styles.processDetailCard}>
                        <header className={styles.processDetailHeader}>
                          <span className={styles.processIcon}><Icon size={20} /></span>
                          <strong>{option.label}</strong>
                        </header>

                        <div className={styles.processDetailBody}>
                          <section className={styles.compactSettingsGroup}>
                            <h4>آستانه‌ها</h4>
                            <div className={styles.thresholdList}>
                              {thresholdOptions[option.id].map((threshold) => {
                                const value = draft.thresholds[threshold.key];
                                return (
                                  <div key={threshold.key} className={styles.thresholdControl}>
                                    <div className={styles.thresholdLabelRow}>
                                      <label htmlFor={`threshold-${threshold.key}`}>{threshold.label}</label>
                                      <output htmlFor={`threshold-${threshold.key}`}>{Math.round(value * 100).toLocaleString("fa-IR")}٪</output>
                                    </div>
                                    <div
                                      className={styles.thresholdSliderWrap}
                                      style={{ "--threshold-progress": `${value * 100}%` } as CSSProperties}
                                    >
                                      <input
                                        id={`threshold-${threshold.key}`}
                                        className={styles.thresholdRange}
                                        type="range"
                                        min={0}
                                        max={1}
                                        step={0.01}
                                        value={value}
                                        aria-valuetext={`${threshold.label}: ${Math.round(value * 100)} درصد`}
                                        onChange={(event: ChangeEvent<HTMLInputElement>) => setThreshold(threshold.key, Number(event.target.value))}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </section>

                          <section className={styles.compactSettingsGroup}>
                            <h4>ترسیم روی تصویر</h4>
                            <div className={styles.drawToggleList}>
                              {drawOptions[option.id].map((drawOption) => (
                                <label key={drawOption.key} className={styles.drawToggleOption}>
                                  <span>{drawOption.label}</span>
                                  <input
                                    type="checkbox"
                                    checked={draft.drawOptions[drawOption.key]}
                                    onChange={(event: ChangeEvent<HTMLInputElement>) => setDrawOption(drawOption.key, event.target.checked)}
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
            )}

            {draft.sourceType === "static-video" && draft.enabledProcesses.length > 0 && (
              <div className={styles.backendNotice} role="note">
                <AlertTriangle size={18} />
                <p>اگر رکورد source ویدئو از قبل وجود داشته باشد، تنظیمات با PATCH روی همان شناسه ذخیره می‌شود.</p>
              </div>
            )}
          </section>

          <section className={styles.modalSection}>
            <div className={styles.sectionHeading}>
              <span>۳</span>
              <div><h3>عنوان نمایشی</h3></div>
            </div>
            <label className={styles.fieldLabel}>
              عنوان وظیفه
              <input type="text" value={draft.title ?? ""} onChange={(event: ChangeEvent<HTMLInputElement>) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder={selectedName ?? "مثلاً ورودی اصلی پارکینگ"} maxLength={80} />
            </label>
          </section>

          {validationError && <div className={styles.validationError} role="alert">{validationError}</div>}
        </div>

        <footer className={styles.modalFooter}>
          {onDelete && <button type="button" className={styles.dangerButton} onClick={() => void onDelete()} disabled={isSaving}><Trash2 size={17} /> حذف source</button>}
          <span className={styles.footerSpacer} />
          <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={isSaving}>انصراف</button>
          <button type="button" className={styles.primaryButton} onClick={() => void submit()} disabled={isSaving || !draft.sourceType || !draft.sourceId}>
            {isSaving ? <Loader2 size={18} className={styles.spin} /> : <Save size={18} />}
            {isSaving ? "در حال ذخیره..." : isCreateMode ? "اختصاص source" : "ذخیره تغییرات"}
          </button>
        </footer>
      </section>
    </div>
  );
}
