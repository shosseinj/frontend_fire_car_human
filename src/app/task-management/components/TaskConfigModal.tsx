"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type MouseEvent } from "react";
import {
  AlertTriangle,
  Camera,
  CarFront,
  Check,
  ChevronLeft,
  ChevronRight,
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

type WizardStep = 1 | 2 | 3 | 4;

const WIZARD_STEPS: Array<{ id: WizardStep; title: string; short: string }> = [
  { id: 1, title: "انتخاب منبع", short: "منبع" },
  { id: 2, title: "پردازش‌ها و تنظیمات", short: "پردازش" },
  { id: 3, title: "عنوان نمایشی", short: "عنوان" },
  { id: 4, title: "خلاصه و تأیید", short: "خلاصه" },
];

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

  const [activeStep, setActiveStep] = useState<WizardStep>(1);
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

  const cameraCandidateCount = candidates.filter((candidate) => candidate.type === "camera").length;
  const videoCandidateCount = candidates.filter((candidate) => candidate.type === "static-video").length;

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

  useEffect(() => {
    setValidationError("");
  }, [activeStep]);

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
        if (typeof effective[key] === "number") {
          nextThresholds[key] = clampThreshold(effective[key] as number);
        }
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
      thresholds: {
        ...current.thresholds,
        [key]: clampThreshold(value),
      },
    }));
  };

  const setDrawOption = (key: TaskDrawOptionKey, value: boolean) => {
    setDraft((current) => ({
      ...current,
      drawOptions: {
        ...current.drawOptions,
        [key]: value,
      },
    }));
  };

  const validateStep = (step: WizardStep): string | null => {
    if (step === 1) {
      if (!draft.sourceType) return "نوع منبع را انتخاب کنید.";
      if (!draft.sourceId || (!currentSource && !selectedCandidate)) {
        return "یک دوربین یا ویدئوی معتبر انتخاب کنید.";
      }
      if (selectedCandidate?.locked) {
        return selectedCandidate.lockedReason || "این منبع قبلاً وظیفه دارد.";
      }
      return null;
    }

    if (step === 2) {
      if (draft.enabledProcesses.length === 0) {
        return "حداقل یکی از پردازش‌های چهره، پلاک یا حریق را فعال کنید.";
      }

      if (
        draft.enabledProcesses.includes("face")
        && draft.thresholds.confirmation_threshold < draft.thresholds.face_rec_score
      ) {
        return "آستانه بالا باید بزرگ‌تر یا مساوی آستانه پایین باشد.";
      }

      return null;
    }

    if (step === 3) {
      if (!(draft.title ?? "").trim()) {
        return "عنوان وظیفه را وارد کنید.";
      }

      return null;
    }

    return null;
  };

  const goNext = () => {
    const error = validateStep(activeStep);
    if (error) {
      setValidationError(error);
      return;
    }

    if (activeStep < 4) {
      setActiveStep((activeStep + 1) as WizardStep);
    }
  };

  const goPrevious = () => {
    if (activeStep > 1 && !isSaving) {
      setActiveStep((activeStep - 1) as WizardStep);
    }
  };

  const submit = async () => {
    const step1Error = validateStep(1);
    const step2Error = validateStep(2);
    const step3Error = validateStep(3);
    const error = step1Error || step2Error || step3Error;

    if (error) {
      setValidationError(error);

      if (step1Error) setActiveStep(1);
      else if (step2Error) setActiveStep(2);
      else if (step3Error) setActiveStep(3);

      return;
    }

    await onSave({
      ...draft,
      title: (draft.title ?? "").trim(),
      sourceName: selectedName,
    });
  };

  const selectedSourceTypeLabel =
    draft.sourceType === "camera"
      ? "دوربین"
      : draft.sourceType === "static-video"
        ? "ویدئوی استاتیک"
        : "—";

  const enabledProcessOptions = processOptions.filter((option) =>
    draft.enabledProcesses.includes(option.id),
  );

  return (
    <>
      <style>{`
        .${styles.modalOverlay} {
          padding: 0 !important;
          align-items: stretch !important;
          justify-content: stretch !important;
        }

        .${styles.modalCard} {
          width: calc(100vw - 24px) !important;
          max-width: none !important;
          height: calc(100vh - 24px) !important;
          max-height: none !important;
          margin: 12px !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
          border-radius: 16px !important;
          font-size: 0.92rem !important;
        }

        .${styles.modalHeader} {
          flex: 0 0 auto !important;
          padding-top: 14px !important;
          padding-bottom: 12px !important;
        }

        .${styles.modalHeader} h2 {
          margin-top: 2px !important;
          margin-bottom: 4px !important;
          font-size: 1.04rem !important;
          line-height: 1.5 !important;
        }

        .${styles.modalHeader} p {
          margin-top: 2px !important;
          font-size: 0.76rem !important;
          line-height: 1.55 !important;
        }

        .${styles.modalEyebrow} {
          font-size: 0.68rem !important;
        }

        .${styles.modalBody} {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          gap: 14px !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          overflow-y: auto !important;
          overflow-x: hidden !important;
          overscroll-behavior: contain !important;
          scrollbar-gutter: stable !important;
          padding-bottom: 20px !important;
        }

        .${styles.modalFooter} {
          flex: 0 0 auto !important;
          position: relative !important;
          z-index: 2 !important;
          padding-top: 10px !important;
          padding-bottom: 10px !important;
        }

        .task-config-wizard {
          flex: 0 0 auto;
          padding: 0 18px 12px;
          border-bottom: 1px solid rgba(148, 163, 184, 0.18);
        }

        .task-config-wizard__track {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }

        .task-config-wizard__step {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.22);
          background: rgba(148, 163, 184, 0.07);
          color: inherit;
        }

        .task-config-wizard__step[data-active="true"] {
          border-color: rgba(var(--accent-rgb), 0.55);
          background: rgba(var(--accent-rgb), 0.12);
          box-shadow: inset 0 0 0 1px rgba(var(--accent-rgb), 0.08);
        }

        .task-config-wizard__step[data-done="true"] {
          border-color: rgba(34, 197, 94, 0.35);
          background: rgba(34, 197, 94, 0.08);
        }

        .task-config-wizard__number {
          width: 28px;
          height: 28px;
          flex: 0 0 28px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          background: rgba(148, 163, 184, 0.16);
          font-size: 0.74rem;
          font-weight: 900;
        }

        .task-config-wizard__step[data-active="true"] .task-config-wizard__number {
          background: var(--accent);
          color: white;
        }

        .task-config-wizard__step[data-done="true"] .task-config-wizard__number {
          background: #16a34a;
          color: white;
        }

        .task-config-wizard__copy {
          min-width: 0;
          display: grid;
          gap: 2px;
        }

        .task-config-wizard__copy strong {
          font-size: 0.78rem;
          line-height: 1.4;
        }

        .task-config-wizard__copy small {
          font-size: 0.64rem;
          opacity: 0.66;
        }

        .task-config-step-shell {
          width: 100%;
          min-width: 0;
          display: grid;
          gap: 12px;
        }

        .task-config-step-title {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 2px;
        }

        .task-config-step-title > span {
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          background: rgba(var(--accent-rgb), 0.13);
          color: var(--accent);
          font-weight: 900;
          font-size: 0.78rem;
        }

        .task-config-step-title h3 {
          margin: 0;
          font-size: 0.96rem;
        }

        .task-config-step-title p {
          margin: 2px 0 0;
          font-size: 0.72rem;
          opacity: 0.72;
        }

        .task-config-review {
          display: grid;
          gap: 14px;
        }

        .task-config-review__grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .task-config-review__item {
          min-width: 0;
          display: grid;
          gap: 5px;
          padding: 12px;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          background: rgba(148, 163, 184, 0.06);
        }

        .task-config-review__item span {
          font-size: 0.68rem;
          opacity: 0.68;
        }

        .task-config-review__item strong {
          font-size: 0.82rem;
          overflow-wrap: anywhere;
        }

        .task-config-review__processes {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .task-config-review__process {
          display: grid;
          gap: 10px;
          padding: 12px;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          background: rgba(148, 163, 184, 0.05);
        }

        .task-config-review__process header {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .task-config-review__process header strong {
          font-size: 0.8rem;
        }

        .task-config-review__process section {
          display: grid;
          gap: 6px;
        }

        .task-config-review__process section > strong {
          font-size: 0.7rem;
          opacity: 0.7;
        }

        .task-config-review__rows {
          display: grid;
          gap: 4px;
        }

        .task-config-review__row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 5px 0;
          border-bottom: 1px dashed rgba(148, 163, 184, 0.14);
          font-size: 0.68rem;
        }

        .task-config-review__row:last-child {
          border-bottom: 0;
        }

        .task-config-review__row b {
          font-size: 0.68rem;
        }

        .${styles.modalSection} {
          width: 100% !important;
          min-width: 0 !important;
          position: relative !important;
          inset: auto !important;
          margin: 0 !important;
          clear: both !important;
          flex: 0 0 auto !important;
        }

        .${styles.sectionHeading} {
          margin-bottom: 9px !important;
        }

        .${styles.sectionHeading} h3 {
          font-size: 0.9rem !important;
          line-height: 1.45 !important;
        }

        .${styles.sectionHeading} > span {
          width: 26px !important;
          height: 26px !important;
          min-width: 26px !important;
          font-size: 0.72rem !important;
        }

        .${styles.panelLabel},
        .${styles.sourcePickerHeader},
        .${styles.processOptionCopy} strong,
        .${styles.processDetailHeader} strong,
        .${styles.compactSettingsGroup} h4,
        .${styles.generalDrawSettings} strong,
        .${styles.fieldLabel} {
          font-size: 0.78rem !important;
        }

        .${styles.sourceTypeCard} small,
        .${styles.sourceOptionCopy} small,
        .${styles.processOptionCopy} small,
        .${styles.generalDrawSettings} small,
        .${styles.backendNotice} p {
          font-size: 0.68rem !important;
          line-height: 1.45 !important;
        }

        .${styles.processGrid},
        .${styles.sourceSetupGrid} {
          gap: 10px !important;
        }

        .${styles.processColumn},
        .${styles.processDetailBody},
        .${styles.thresholdList},
        .${styles.drawToggleList} {
          gap: 8px !important;
        }

        .${styles.processOption},
        .${styles.processDetailCard},
        .${styles.generalDrawSettings},
        .${styles.sourceTypeCard},
        .${styles.sourceOption} {
          padding-top: 9px !important;
          padding-bottom: 9px !important;
        }

        .${styles.thresholdLabelRow},
        .${styles.drawToggleOption} {
          font-size: 0.72rem !important;
        }

        .${styles.fieldLabel} input {
          min-height: 42px !important;
          padding-top: 8px !important;
          padding-bottom: 8px !important;
          font-size: 0.8rem !important;
        }

        .${styles.modalBody}::-webkit-scrollbar {
          width: 8px;
        }

        .${styles.modalBody}::-webkit-scrollbar-thumb {
          background: rgba(100, 116, 139, 0.35);
          border-radius: 999px;
        }

        .${styles.modalBody}::-webkit-scrollbar-track {
          background: transparent;
        }

        .${styles.modalFooter} button {
          min-height: 38px !important;
          padding-top: 7px !important;
          padding-bottom: 7px !important;
          font-size: 0.76rem !important;
        }

        @media (max-width: 900px) {
          .${styles.modalCard} {
            width: 100vw !important;
            height: 100vh !important;
            margin: 0 !important;
            border-radius: 0 !important;
          }

          .task-config-wizard__track {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .task-config-review__grid,
          .task-config-review__processes {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div
        className={styles.modalOverlay}
        role="presentation"
        onMouseDown={() => !isSaving && onClose()}
      >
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
              <h2 id="task-config-title">
                {isCreateMode
                  ? "افزودن منبع پردازشی"
                  : buildEditModalTitle(
                      "منبع پردازشی",
                      [task.title, task.sourceName, currentSource?.name],
                      task.id,
                    )}
              </h2>
              <p>
                {isCreateMode
                  ? "پیکربندی را مرحله‌به‌مرحله انجام دهید و پیش از ذخیره، خلاصه نهایی را بررسی کنید."
                  : "تنظیمات source را مرحله‌به‌مرحله ویرایش کنید و در پایان خلاصه تغییرات را بررسی کنید."}
              </p>
            </div>

            <button
              type="button"
              className={styles.iconButton}
              onClick={onClose}
              disabled={isSaving}
              aria-label="بستن پنجره"
            >
              <X size={20} />
            </button>
          </header>

          <div className="task-config-wizard" aria-label="مراحل پیکربندی">
            <div className="task-config-wizard__track">
              {WIZARD_STEPS.map((step) => {
                const active = step.id === activeStep;
                const done = step.id < activeStep;

                return (
                  <div
                    key={step.id}
                    className="task-config-wizard__step"
                    data-active={active}
                    data-done={done}
                    aria-current={active ? "step" : undefined}
                  >
                    <span className="task-config-wizard__number">
                      {done ? <Check size={15} aria-hidden /> : step.id.toLocaleString("fa-IR")}
                    </span>
                    <span className="task-config-wizard__copy">
                      <strong>{step.title}</strong>
                      <small>مرحله {step.id.toLocaleString("fa-IR")} از ۴</small>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.modalBody}>
            {activeStep === 1 && (
              <div className="task-config-step-shell">
                <div className="task-config-step-title">
                  <span>۱</span>
                  <div>
                    <h3>{isCreateMode ? "انتخاب دوربین یا ویدئو" : "منبع متصل"}</h3>
                    <p>
                      {isCreateMode
                        ? "نوع منبع را مشخص کنید و سپس یکی از منابع آزاد را انتخاب کنید."
                        : "در حالت ویرایش، source متصل قابل تعویض نیست و فقط برای بررسی نمایش داده می‌شود."}
                    </p>
                  </div>
                </div>

                <section className={`${styles.modalSection} ${styles.sourceSetupSection}`}>
                  <div className={styles.sourceSetupGrid}>
                    <div className={styles.sourceTypePanel}>
                      <div className={styles.panelLabel}>نوع منبع</div>

                      <div
                        className={styles.sourceTypeGrid}
                        role="radiogroup"
                        aria-label="نوع منبع"
                      >
                        <button
                          type="button"
                          disabled={!isCreateMode}
                          className={styles.sourceTypeCard}
                          data-active={draft.sourceType === "camera"}
                          role="radio"
                          aria-checked={draft.sourceType === "camera"}
                          onClick={() => setSourceType("camera")}
                        >
                          <Camera size={23} />
                          <span>
                            <strong>دوربین</strong>
                            <small>{cameraCandidateCount.toLocaleString("fa-IR")} رکورد camera</small>
                          </span>
                          {draft.sourceType === "camera" && <Check size={18} />}
                        </button>

                        <button
                          type="button"
                          disabled={!isCreateMode}
                          className={styles.sourceTypeCard}
                          data-active={draft.sourceType === "static-video"}
                          role="radio"
                          aria-checked={draft.sourceType === "static-video"}
                          onClick={() => setSourceType("static-video")}
                        >
                          <Video size={23} />
                          <span>
                            <strong>ویدئوی استاتیک</strong>
                            <small>{videoCandidateCount.toLocaleString("fa-IR")} رکورد video</small>
                          </span>
                          {draft.sourceType === "static-video" && <Check size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className={styles.sourcePickerPanel}>
                      <div className={styles.sourcePickerHeader}>
                        <strong>
                          {draft.sourceType === "camera"
                            ? "انتخاب دوربین"
                            : draft.sourceType === "static-video"
                              ? "انتخاب ویدئو"
                              : "انتخاب منبع"}
                        </strong>

                        {draft.sourceType && (
                          <span>
                            {isCreateMode
                              ? typedCandidates.length
                              : currentSource
                                ? 1
                                : 0}{" "}
                            مورد
                          </span>
                        )}
                      </div>

                      {!isCreateMode ? (
                        currentSource ? (
                          <div className={styles.sourceList} role="listbox" aria-label="منبع فعلی">
                            <button
                              type="button"
                              className={styles.sourceOption}
                              data-selected="true"
                              disabled
                              role="option"
                              aria-selected="true"
                            >
                              <span className={styles.sourceOptionIcon}>
                                {currentSource.type === "camera"
                                  ? <Camera size={21} />
                                  : <Video size={21} />}
                              </span>

                              <span className={styles.sourceOptionCopy}>
                                <strong>{currentSource.name}</strong>
                                <small
                                  dir="ltr"
                                  title={currentSource.displaySourceUri ?? currentSource.id}
                                >
                                  {currentSource.displaySourceUri ?? currentSource.id}
                                </small>
                              </span>

                              <span className={styles.sourceOptionState}>
                                <LockKeyhole size={14} />
                                source #{currentSource.sourceApiId}
                              </span>

                              <Check size={18} />
                            </button>
                          </div>
                        ) : (
                          <div className={styles.modalEmpty}>
                            رکورد source این کارت پیدا نشد؛ صفحه را تازه‌سازی کنید.
                          </div>
                        )
                      ) : !draft.sourceType ? (
                        <div className={styles.modalEmpty}>
                          نوع منبع را از ستون کناری انتخاب کنید.
                        </div>
                      ) : typedCandidates.length === 0 ? (
                        <div className={styles.modalEmpty}>
                          {draft.sourceType === "camera"
                            ? "هیچ دوربینی ثبت نشده است."
                            : "هیچ ویدئوی استاتیکی ثبت نشده است."}
                        </div>
                      ) : (
                        <>
                          <div className={styles.sourceSearch}>
                            <Search size={18} aria-hidden="true" />
                            <input
                              type="search"
                              value={sourceSearch}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                setSourceSearch(event.target.value)
                              }
                              placeholder={
                                draft.sourceType === "camera"
                                  ? "جست‌وجوی نام یا شناسه دوربین..."
                                  : "جست‌وجوی نام یا مسیر ویدئو..."
                              }
                              aria-label={
                                draft.sourceType === "camera"
                                  ? "جست‌وجوی دوربین"
                                  : "جست‌وجوی ویدئوی استاتیک"
                              }
                            />

                            {sourceSearch && (
                              <button
                                type="button"
                                onClick={() => setSourceSearch("")}
                                aria-label="پاک کردن جست‌وجو"
                              >
                                <X size={16} />
                              </button>
                            )}
                          </div>

                          {filteredCandidates.length === 0 ? (
                            <div className={styles.modalEmpty}>
                              منبعی مطابق عبارت «{sourceSearch}» پیدا نشد.
                            </div>
                          ) : (
                            <div
                              className={styles.sourceList}
                              role="listbox"
                              aria-label="دوربین‌ها و ویدئوهای موجود"
                            >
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
                                    <span className={styles.sourceOptionIcon}>
                                      <SourceIcon size={21} />
                                    </span>

                                    <span className={styles.sourceOptionCopy}>
                                      <strong>{candidate.name}</strong>
                                      <small dir="ltr" title={candidate.displaySourceUri}>
                                        {candidate.displaySourceUri}
                                      </small>
                                    </span>

                                    <span className={styles.sourceOptionState}>
                                      {candidate.locked && <LockKeyhole size={14} />}
                                      {stateLabel}
                                    </span>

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
              </div>
            )}

            {activeStep === 2 && (
              <div className="task-config-step-shell">
                <div className="task-config-step-title">
                  <span>۲</span>
                  <div>
                    <h3>پردازش‌ها و تنظیمات</h3>
                    <p>پردازش‌های موردنیاز را فعال کنید و Thresholdها و گزینه‌های ترسیم را تنظیم کنید.</p>
                  </div>
                </div>

                <section className={styles.modalSection}>
                  <div className={styles.processGrid}>
                    {processOptions.map((option) => {
                      const active = draft.enabledProcesses.includes(option.id);
                      const Icon = option.icon;

                      return (
                        <div key={option.id} className={styles.processColumn}>
                          <label
                            className={styles.processOption}
                            data-active={active}
                          >
                            <span className={styles.processIcon}>
                              <Icon size={24} />
                            </span>

                            <span className={styles.processOptionCopy}>
                              <strong>{option.label}</strong>
                              <small>{option.description}</small>
                            </span>

                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => toggleProcess(option.id)}
                            />

                            <span className={styles.processCheck} aria-hidden="true">
                              {active && <Check size={16} />}
                            </span>
                          </label>

                          {active && (
                            <article className={styles.processDetailCard}>
                              <header className={styles.processDetailHeader}>
                                <span className={styles.processIcon}>
                                  <Icon size={20} />
                                </span>
                                <strong>{option.label}</strong>
                              </header>

                              <div className={styles.processDetailBody}>
                                <section className={styles.compactSettingsGroup}>
                                  <h4>آستانه‌ها</h4>

                                  <div className={styles.thresholdList}>
                                    {thresholdOptions[option.id].map((threshold) => {
                                      const value = draft.thresholds[threshold.key];

                                      return (
                                        <div
                                          key={threshold.key}
                                          className={styles.thresholdControl}
                                        >
                                          <div className={styles.thresholdLabelRow}>
                                            <label htmlFor={`threshold-${threshold.key}`}>
                                              {threshold.label}
                                            </label>

                                            <output htmlFor={`threshold-${threshold.key}`}>
                                              {Math.round(value * 100).toLocaleString("fa-IR")}٪
                                            </output>
                                          </div>

                                          <div
                                            className={styles.thresholdSliderWrap}
                                            style={{
                                              "--threshold-progress": `${value * 100}%`,
                                            } as CSSProperties}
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
                                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                                setThreshold(
                                                  threshold.key,
                                                  Number(event.target.value),
                                                )
                                              }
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
                                      <label
                                        key={drawOption.key}
                                        className={styles.drawToggleOption}
                                      >
                                        <span>{drawOption.label}</span>

                                        <input
                                          type="checkbox"
                                          checked={draft.drawOptions[drawOption.key]}
                                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                            setDrawOption(
                                              drawOption.key,
                                              event.target.checked,
                                            )
                                          }
                                        />

                                        <i aria-hidden="true">
                                          <b />
                                        </i>
                                      </label>
                                    ))}
                                  </div>
                                </section>
                              </div>
                            </article>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className={styles.generalDrawSettings}>
                    <div>
                      <strong>تنظیم عمومی ترسیم source</strong>
                      <small>
                        این گزینه به نوع پردازش وابسته نیست و برای تمام مدل‌های فعال اعمال می‌شود.
                      </small>
                    </div>

                    <label className={styles.drawToggleOption}>
                      <span>ترسیم نواحی روی تصویر</span>
                      <input
                        type="checkbox"
                        checked={draft.drawOptions.draw_zone}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setDrawOption("draw_zone", event.target.checked)
                        }
                      />
                      <i aria-hidden="true">
                        <b />
                      </i>
                    </label>
                  </div>

                  {draft.sourceType === "static-video"
                    && draft.enabledProcesses.length > 0 && (
                      <div className={styles.backendNotice} role="note">
                        <AlertTriangle size={18} />
                        <p>
                          اگر رکورد source ویدئو از قبل وجود داشته باشد، تنظیمات با PATCH روی همان شناسه ذخیره می‌شود.
                        </p>
                      </div>
                    )}
                </section>
              </div>
            )}

            {activeStep === 3 && (
              <div className="task-config-step-shell">
                <div className="task-config-step-title">
                  <span>۳</span>
                  <div>
                    <h3>عنوان نمایشی</h3>
                    <p>یک نام قابل‌فهم برای این وظیفه تعیین کنید تا در کارت‌ها و مدیریت source مشخص باشد.</p>
                  </div>
                </div>

                <section className={styles.modalSection}>
                  <label className={styles.fieldLabel}>
                    عنوان وظیفه
                    <input
                      type="text"
                      value={draft.title ?? ""}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        setDraft((current) => ({
                          ...current,
                          title: event.target.value,
                        }))
                      }
                      placeholder={selectedName ?? "مثلاً ورودی اصلی پارکینگ"}
                      maxLength={80}
                      autoFocus
                    />
                  </label>
                </section>
              </div>
            )}

            {activeStep === 4 && (
              <div className="task-config-step-shell">
                <div className="task-config-step-title">
                  <span>۴</span>
                  <div>
                    <h3>خلاصه و تأیید نهایی</h3>
                    <p>پیش از ذخیره، منبع، پردازش‌ها و تنظیمات انتخاب‌شده را بررسی کنید.</p>
                  </div>
                </div>

                <section className={`${styles.modalSection} task-config-review`}>
                  <div className="task-config-review__grid">
                    <div className="task-config-review__item">
                      <span>عنوان وظیفه</span>
                      <strong>{(draft.title ?? "").trim() || "—"}</strong>
                    </div>

                    <div className="task-config-review__item">
                      <span>نوع منبع</span>
                      <strong>{selectedSourceTypeLabel}</strong>
                    </div>

                    <div className="task-config-review__item">
                      <span>منبع انتخاب‌شده</span>
                      <strong>{selectedName || "—"}</strong>
                    </div>

                    <div className="task-config-review__item">
                      <span>شناسه منبع</span>
                      <strong dir="ltr">{draft.sourceId || "—"}</strong>
                    </div>

                    <div className="task-config-review__item">
                      <span>تعداد پردازش فعال</span>
                      <strong>{enabledProcessOptions.length.toLocaleString("fa-IR")} پردازش</strong>
                    </div>

                    <div className="task-config-review__item">
                      <span>ترسیم نواحی</span>
                      <strong>{draft.drawOptions.draw_zone ? "فعال" : "غیرفعال"}</strong>
                    </div>
                  </div>

                  <div className="task-config-review__processes">
                    {enabledProcessOptions.map((option) => {
                      const Icon = option.icon;

                      return (
                        <article key={option.id} className="task-config-review__process">
                          <header>
                            <span className={styles.processIcon}>
                              <Icon size={20} />
                            </span>
                            <strong>{option.label}</strong>
                          </header>

                          <section>
                            <strong>آستانه‌ها</strong>
                            <div className="task-config-review__rows">
                              {thresholdOptions[option.id].map((threshold) => (
                                <div key={threshold.key} className="task-config-review__row">
                                  <span>{threshold.label}</span>
                                  <b>{Math.round(draft.thresholds[threshold.key] * 100).toLocaleString("fa-IR")}٪</b>
                                </div>
                              ))}
                            </div>
                          </section>

                          <section>
                            <strong>ترسیم</strong>
                            <div className="task-config-review__rows">
                              {drawOptions[option.id].map((drawOption) => (
                                <div key={drawOption.key} className="task-config-review__row">
                                  <span>{drawOption.label}</span>
                                  <b>{draft.drawOptions[drawOption.key] ? "فعال" : "غیرفعال"}</b>
                                </div>
                              ))}
                            </div>
                          </section>
                        </article>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {validationError && (
              <div className={styles.validationError} role="alert">
                {validationError}
              </div>
            )}
          </div>

          <footer className={styles.modalFooter}>
            {onDelete && (
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => void onDelete()}
                disabled={isSaving}
              >
                <Trash2 size={17} />
                حذف source
              </button>
            )}

            <span className={styles.footerSpacer} />

            {activeStep > 1 && (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={goPrevious}
                disabled={isSaving}
              >
                <ChevronRight size={17} />
                مرحله قبل
              </button>
            )}

            {activeStep < 4 ? (
              <button
                type="button"
                className={styles.primaryButton}
                onClick={goNext}
                disabled={isSaving}
              >
                مرحله بعد
                <ChevronLeft size={17} />
              </button>
            ) : (
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => void submit()}
                disabled={isSaving}
              >
                {isSaving
                  ? <Loader2 size={18} className={styles.spin} />
                  : <Save size={18} />}
                {isSaving
                  ? "در حال ذخیره..."
                  : isCreateMode
                    ? "تأیید و اختصاص source"
                    : "تأیید و ذخیره تغییرات"}
              </button>
            )}
          </footer>
        </section>
      </div>
    </>
  );
}