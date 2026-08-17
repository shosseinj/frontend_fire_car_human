"use client";

import { memo } from "react";
import {
  AlertTriangle,
  Camera,
  CarFront,
  CircleCheck,
  CircleOff,
  Flame,
  Pencil,
  Power,
  PowerOff,
  ScanFace,
  Settings2,
  Trash2,
  Video,
  Check,
  LoaderCircle,
  X,
} from "lucide-react";
import VideoPlayer from "../../components/video/VideoPlayer";
import styles from "../TaskManagementPage.module.css";
import type { ProcessingSource, ProcessingType, TaskItem } from "../types";

const processMeta: Record<ProcessingType, { label: string; icon: typeof ScanFace }> = {
  face: { label: "تشخیص چهره", icon: ScanFace },
  plate: { label: "تشخیص پلاک", icon: CarFront },
  fire: { label: "حریق و دود", icon: Flame },
};

type TaskCardProps = {
  task: TaskItem;
  taskNumber: number;
  source?: ProcessingSource;
  onOpen?: () => void;
  onDelete?: () => void;
  onToggleEnabled?: () => void;
  statusChanging?: boolean;
  selected: boolean;
  onSelect?: (selected: boolean) => void;
};

function TaskCard({
  task,
  taskNumber,
  source,
  onOpen,
  onDelete,
  onToggleEnabled,
  statusChanging = false,
  selected,
  onSelect,
}: TaskCardProps) {
  const isConfigured = Boolean(task.sourceType && task.sourceId);
  const sourceMissing = Boolean(isConfigured && !source);
  const SourceIcon = task.sourceType === "static-video" ? Video : Camera;
  const runtimeSourceId = source?.runtimeSourceId ?? source?.sourceUri ?? source?.id ?? "";
  const hasPreview = Boolean(isConfigured && source && runtimeSourceId);
  const taskNumberLabel = `منبع ${taskNumber.toLocaleString("fa-IR")}`;
  const statusLabel = !isConfigured
    ? "تعریف نشده"
    : sourceMissing
      ? "منبع یافت نشد"
      : source?.enabled
        ? task.enabledProcesses.length > 0 ? "آماده پردازش" : "بدون وظیفه پردازشی"
        : "منبع غیرفعال";

  return (
    <article
      className={styles.taskCard}
      data-configured={isConfigured ? "true" : "false"}
      data-selected={selected ? "true" : "false"}
      data-source-enabled={source ? (source.enabled ? "true" : "false") : undefined}
    >
      {onSelect && (
        <label className={styles.selectCardControl} title={selected ? "لغو انتخاب" : "انتخاب source"}>
          <input
            type="checkbox"
            checked={selected}
            onChange={(event) => onSelect(event.target.checked)}
            aria-label={`انتخاب ${taskNumberLabel}`}
          />
          <span aria-hidden="true">{selected && <Check size={17} strokeWidth={3} />}</span>
        </label>
      )}

      <div className={styles.taskCardMain}>
        <div className={styles.taskVisual}>
          {hasPreview ? (
            <div className={styles.taskPreviewPlayer} aria-label={`خروجی زنده ${taskNumberLabel}`}>
              <VideoPlayer
                cameraId={runtimeSourceId}
                title={task.sourceName ?? source?.name ?? "منبع پردازشی"}
                compact
                hideHeader
              />
            </div>
          ) : (
            <div className={styles.taskPreviewFallback}>
              <span className={styles.sourceIcon}>
                {isConfigured ? <SourceIcon size={34} strokeWidth={1.8} /> : <Settings2 size={34} strokeWidth={1.8} />}
              </span>
              <span>{isConfigured ? "پیش‌نمایش منبع در دسترس نیست" : "ابتدا دوربین یا ویدئو را انتخاب کنید"}</span>
            </div>
          )}

          <span className={styles.taskIndex}>{taskNumberLabel}</span>
          {hasPreview && (
            <span className={styles.previewModeBadge}>
              {task.enabledProcesses.length > 0 ? "خروجی پردازش" : "نمایش زنده"}
            </span>
          )}
          {sourceMissing && (
            <span className={styles.missingBadge}>
              <AlertTriangle size={16} /> منبع یافت نشد
            </span>
          )}
          {source && !source.enabled && (
            <div className={styles.disabledSourceOverlay} aria-label="منبع غیرفعال">
              <X size={86} strokeWidth={2.4} aria-hidden="true" />
              <span>غیرفعال</span>
            </div>
          )}
        </div>

        {onOpen ? (
        <button
          type="button"
          className={styles.taskContent}
          onClick={onOpen}
          aria-label={isConfigured ? `ویرایش ${taskNumberLabel}` : `تنظیم ${taskNumberLabel}`}
        >
          <div className={styles.taskTitleRow}>
            <div>
              <h2>{isConfigured ? task.title?.trim() || task.sourceName || "منبع پردازشی" : "منبع تنظیم نشده"}</h2>
              <p>{isConfigured ? (task.sourceType === "camera" ? "source متصل به دوربین" : "source متصل به ویدئوی استاتیک") : "برای اختصاص source و پردازش کلیک کنید"}</p>
            </div>
            <span className={styles.editHint}><Pencil size={16} /></span>
          </div>

          <div className={styles.processBadges}>
            {!isConfigured ? (
              <span className={styles.neutralBadge}><Settings2 size={16} /> نیازمند پیکربندی</span>
            ) : task.enabledProcesses.length === 0 ? (
              <span className={styles.neutralBadge}><CircleCheck size={16} /> بدون وظیفه پردازشی</span>
            ) : (
              task.enabledProcesses.map((process) => {
                const meta = processMeta[process];
                const Icon = meta.icon;
                return <span key={process} className={styles.processBadge}><Icon size={16} />{meta.label}</span>;
              })
            )}
          </div>

          <div className={styles.taskMeta}>
            <span>{isConfigured && source?.enabled ? <CircleCheck size={17} /> : <CircleOff size={17} />}{statusLabel}</span>
            {isConfigured && (
              <code title={source?.displaySourceUri ?? task.sourceId ?? ""}>
                source-id: {source?.sourceApiId ?? task.sourceId}
              </code>
            )}
          </div>
        </button>
        ) : (
          <div className={styles.taskContent}>
            <div className={styles.taskTitleRow}>
              <div>
                <h2>{isConfigured ? task.title?.trim() || task.sourceName || "منبع پردازشی" : "منبع تنظیم نشده"}</h2>
                <p>{statusLabel}</p>
              </div>
            </div>
            <div className={styles.processBadges}>
              {task.enabledProcesses.map((process) => {
                const meta = processMeta[process];
                const Icon = meta.icon;
                return <span key={process} className={styles.processBadge}><Icon size={16} />{meta.label}</span>;
              })}
            </div>
            <div className={styles.taskMeta}>
              <span>{isConfigured && source?.enabled ? <CircleCheck size={17} /> : <CircleOff size={17} />}{statusLabel}</span>
            </div>
          </div>
        )}
      </div>

      {onDelete && (
      <button
        type="button"
        className={styles.deleteCardButton}
        onClick={onDelete}
        disabled={statusChanging}
        aria-label={`پاک‌کردن پردازش‌های ${taskNumberLabel}`}
        title="پاک‌کردن تنظیمات پردازشی"
      >
        <Trash2 size={17} />
      </button>
      )}

      {source && onToggleEnabled && (
        <button
          type="button"
          className={styles.sourceStateButton}
          data-enabled={source.enabled ? "true" : "false"}
          onClick={onToggleEnabled}
          disabled={statusChanging}
          aria-label={source.enabled ? `غیرفعال‌کردن ${taskNumberLabel}` : `فعال‌کردن ${taskNumberLabel}`}
          aria-pressed={source.enabled}
          title={source.enabled ? "منبع فعال است؛ برای غیرفعال‌کردن کلیک کنید" : "منبع غیرفعال است؛ برای فعال‌کردن کلیک کنید"}
        >
          {statusChanging
            ? <LoaderCircle size={17} className={styles.spin} />
            : source.enabled
              ? <Power size={17} />
              : <PowerOff size={17} />}
        </button>
      )}
    </article>
  );
}

const areTaskCardPropsEqual = (previous: TaskCardProps, next: TaskCardProps): boolean =>
  previous.task === next.task
  && previous.source === next.source
  && previous.taskNumber === next.taskNumber
  && previous.statusChanging === next.statusChanging
  && previous.selected === next.selected;

export default memo(TaskCard, areTaskCardPropsEqual);
