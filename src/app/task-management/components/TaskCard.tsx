"use client";

import {
  AlertTriangle,
  Camera,
  CarFront,
  CircleCheck,
  CircleOff,
  Flame,
  Pencil,
  ScanFace,
  Settings2,
  Trash2,
  Video,
  Check,
} from "lucide-react";
import styles from "../TaskManagementPage.module.css";
import type { ProcessingSource, ProcessingType, TaskItem } from "../types";

const processMeta: Record<ProcessingType, { label: string; icon: typeof ScanFace }> = {
  face: { label: "تشخیص چهره", icon: ScanFace },
  plate: { label: "تشخیص پلاک", icon: CarFront },
  fire: { label: "حریق و دود", icon: Flame },
};

type TaskCardProps = {
  task: TaskItem;
  source?: ProcessingSource;
  onOpen: () => void;
  onDelete: () => void;
  selected: boolean;
  onSelect: (selected: boolean) => void;
};

export default function TaskCard({ task, source, onOpen, onDelete, selected, onSelect }: TaskCardProps) {
  const isConfigured = Boolean(task.sourceType && task.sourceId);
  const sourceMissing = Boolean(isConfigured && !source);
  const SourceIcon = task.sourceType === "static-video" ? Video : Camera;
  const statusLabel = !isConfigured
    ? "تعریف نشده"
    : sourceMissing
      ? "منبع یافت نشد"
      : source?.enabled
        ? "آماده اجرا"
        : "منبع غیرفعال";

  return (
    <article className={styles.taskCard} data-configured={isConfigured ? "true" : "false"} data-selected={selected ? "true" : "false"}>
      <label className={styles.selectCardControl} title={selected ? "لغو انتخاب" : "انتخاب وظیفه"}>
        <input
          type="checkbox"
          checked={selected}
          onChange={(event) => onSelect(event.target.checked)}
          aria-label={`انتخاب ${task.title?.trim() || task.sourceName || "وظیفه"}`}
        />
        <span aria-hidden="true">{selected && <Check size={15} strokeWidth={3} />}</span>
      </label>
      <button type="button" className={styles.taskCardMain} onClick={onOpen} aria-label={isConfigured ? `ویرایش ${task.sourceName ?? "وظیفه"}` : "تنظیم وظیفه جدید"}>
        <div className={styles.taskVisual}>
          <span className={styles.sourceIcon}><SourceIcon size={30} strokeWidth={1.8} /></span>
          <span className={styles.taskIndex}>وظیفه</span>
          {sourceMissing && <span className={styles.missingBadge}><AlertTriangle size={14} /> منبع یافت نشد</span>}
        </div>

        <div className={styles.taskContent}>
          <div className={styles.taskTitleRow}>
            <div>
              <h2>{isConfigured ? task.title?.trim() || task.sourceName || "وظیفه پردازشی" : "وظیفه تنظیم نشده"}</h2>
              <p>{isConfigured ? (task.sourceType === "camera" ? "منبع دوربین" : "ویدئوی استاتیک") : "برای انتخاب منبع و پردازش کلیک کنید"}</p>
            </div>
            <span className={styles.editHint}><Pencil size={16} /></span>
          </div>

          <div className={styles.processBadges}>
            {!isConfigured ? (
              <span className={styles.neutralBadge}><Settings2 size={14} /> نیازمند پیکربندی</span>
            ) : task.enabledProcesses.length === 0 ? (
              <span className={styles.neutralBadge}><CircleCheck size={14} /> نمایش عادی</span>
            ) : (
              task.enabledProcesses.map((process) => {
                const meta = processMeta[process];
                const Icon = meta.icon;
                return <span key={process} className={styles.processBadge}><Icon size={14} />{meta.label}</span>;
              })
            )}
          </div>

          <div className={styles.taskMeta}>
            <span>{isConfigured && source?.enabled ? <CircleCheck size={15} /> : <CircleOff size={15} />}{statusLabel}</span>
            {isConfigured && <code title={task.sourceId ?? ""}>{task.sourceId}</code>}
          </div>
        </div>
      </button>

      <button type="button" className={styles.deleteCardButton} onClick={onDelete} aria-label={`حذف ${task.sourceName ?? "وظیفه"}`} title="حذف وظیفه">
        <Trash2 size={17} />
      </button>
    </article>
  );
}
