"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Camera,
  CheckSquare,
  Database,
  ListTodo,
  Plus,
  RefreshCcw,
  Trash2,
  Video,
  X,
} from "lucide-react";
import Layout from "../components/layout/Layout";
import { confirmApp, toastApiError, toastSuccess, toastWarning } from "../utils/alerts";
import TaskCard from "./components/TaskCard";
import {
  createProcessingSourceTaskConfig,
  deleteProcessingTaskConfig,
  fetchTaskManagementWorkspace,
  updateProcessingSourceTaskConfig,
} from "./lib/taskManagementApi";
import styles from "./TaskManagementPage.module.css";
import {
  DEFAULT_DRAW_OPTIONS,
  DEFAULT_THRESHOLDS,
  matchesProcessingSourceIdentifier,
  processingSourceToTaskItem,
  type ProcessingSource,
  type TaskDraft,
  type TaskItem,
  type TaskSourceCandidate,
} from "./types";

const TaskConfigModal = dynamic(() => import("./components/TaskConfigModal"), { ssr: false });

const createTaskId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

const createBlankTask = (): TaskItem => {
  const timestamp = new Date().toISOString();
  return {
    id: createTaskId(),
    sourceType: null,
    sourceId: null,
    enabledProcesses: [],
    thresholds: { ...DEFAULT_THRESHOLDS },
    drawOptions: { ...DEFAULT_DRAW_OPTIONS },
    createdAt: timestamp,
    updatedAt: timestamp,
  };
};

const replaceSource = (
  current: ProcessingSource[],
  updated: ProcessingSource,
): ProcessingSource[] => {
  const index = current.findIndex((source) =>
    source.id === updated.id
    || (source.sourceApiId && source.sourceApiId === updated.sourceApiId),
  );
  if (index < 0) return [...current, updated].sort((left, right) => left.name.localeCompare(right.name, "fa"));
  const next = [...current];
  next[index] = updated;
  return next;
};

export default function TaskManagementPage() {
  const [sources, setSources] = useState<ProcessingSource[]>([]);
  const [candidates, setCandidates] = useState<TaskSourceCandidate[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(true);
  const [sourceError, setSourceError] = useState("");
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(() => new Set());

  const tasks = useMemo(
    () => sources.map(processingSourceToTaskItem),
    [sources],
  );

  const loadSources = useCallback(async () => {
    setIsLoadingSources(true);
    setSourceError("");
    try {
      const workspace = await fetchTaskManagementWorkspace();
      setSources(workspace.sources);
      setCandidates(workspace.candidates);
      setSelectedTaskIds((current) => {
        const validIds = new Set(workspace.sources.map((source) => processingSourceToTaskItem(source).id));
        return new Set([...current].filter((id) => validIds.has(id)));
      });
    } catch (error) {
      setSourceError(error instanceof Error ? error.message : "دریافت منابع با خطا روبه‌رو شد.");
    } finally {
      setIsLoadingSources(false);
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const configuredTaskCount = sources.filter((source) => source.tasks.length > 0).length;
  const cameraCount = candidates.filter((candidate) => candidate.type === "camera").length;
  const staticVideoCount = candidates.filter((candidate) => candidate.type === "static-video").length;
  const assignableCount = candidates.filter((candidate) => !candidate.locked).length;
  const selectedTasks = tasks.filter((task) => selectedTaskIds.has(task.id));
  const allTasksSelected = tasks.length > 0 && selectedTaskIds.size === tasks.length;

  const addTask = () => {
    setEditingTask(createBlankTask());
  };

  const removeTask = async (task: TaskItem) => {
    if (!task.sourceId) {
      setEditingTask(null);
      return;
    }
    const confirmed = await confirmApp(
      "وظایف پردازشی این منبع پاک می‌شوند، اما خود منبع و دوربین/ویدئو باقی می‌مانند. ادامه می‌دهید؟",
      "پاک‌کردن تنظیمات پردازشی",
    );
    if (!confirmed) return;

    const taskSource = sources.find((source) => matchesProcessingSourceIdentifier(source, task.sourceId));
    if (!taskSource) {
      toastWarning("منبع مربوط به این کارت پیدا نشد.", "نیاز به تازه‌سازی");
      return;
    }

    setIsSaving(true);
    try {
      const updatedSource = await deleteProcessingTaskConfig(taskSource);
      setSources((current) => replaceSource(current, updatedSource));
      setSelectedTaskIds((current) => {
        const next = new Set(current);
        next.delete(task.id);
        return next;
      });
      setEditingTask(null);
      await loadSources();
      toastSuccess("تنظیمات پردازشی منبع پاک شد.", "به‌روزرسانی موفق");
    } catch (error) {
      toastApiError(error, "خطا در پاک‌کردن تنظیمات پردازشی");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleTaskSelection = (taskId: string, selected: boolean) => {
    setSelectedTaskIds((current) => {
      const next = new Set(current);
      if (selected) next.add(taskId);
      else next.delete(taskId);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedTaskIds(allTasksSelected ? new Set() : new Set(tasks.map((task) => task.id)));
  };

  const removeSelectedTasks = async () => {
    if (selectedTasks.length === 0) return;
    const confirmed = await confirmApp(
      `تنظیمات پردازشی ${selectedTasks.length.toLocaleString("fa-IR")} منبع پاک شود؟ خود منابع حذف نخواهند شد.`,
      "پاک‌کردن گروهی پردازش‌ها",
    );
    if (!confirmed) return;

    const selectedSources = selectedTasks.flatMap((task) => {
      const source = sources.find((item) => matchesProcessingSourceIdentifier(item, task.sourceId));
      return source ? [source] : [];
    });

    setIsSaving(true);
    try {
      const results = await Promise.allSettled(
        selectedSources.map((source) => deleteProcessingTaskConfig(source)),
      );
      const updatedSources = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      setSources((current) => updatedSources.reduce(replaceSource, current));
      setSelectedTaskIds(new Set());
      await loadSources();

      const failedCount = results.length - updatedSources.length;
      if (failedCount > 0) {
        toastWarning(
          `${updatedSources.length.toLocaleString("fa-IR")} منبع به‌روزرسانی شد و ${failedCount.toLocaleString("fa-IR")} مورد ناموفق بود.`,
          "عملیات ناقص",
        );
      } else {
        toastSuccess("تنظیمات پردازشی منابع انتخاب‌شده پاک شد.", "به‌روزرسانی موفق");
      }
    } catch (error) {
      toastApiError(error, "خطا در پاک‌کردن گروهی پردازش‌ها");
    } finally {
      setIsSaving(false);
    }
  };

  const saveTask = async (task: TaskItem, draft: TaskDraft) => {
    if (!draft.sourceId || !draft.sourceType) return;
    setIsSaving(true);
    try {
      let processingSource: ProcessingSource;
      if (task.sourceId) {
        const existingSource = sources.find((source) =>
          matchesProcessingSourceIdentifier(source, task.sourceId),
        );
        if (!existingSource?.sourceApiId) throw new Error("منبع پردازشی انتخاب‌شده معتبر نیست");
        processingSource = await updateProcessingSourceTaskConfig(
          existingSource,
          draft.enabledProcesses,
          draft.thresholds,
          draft.drawOptions,
          true,
          draft.title,
        );
      } else {
        const candidate = candidates.find((item) => item.id === draft.sourceId);
        if (!candidate) throw new Error("دوربین یا ویدئوی انتخاب‌شده پیدا نشد");
        if (candidate.locked) throw new Error(candidate.lockedReason || "این منبع قبلاً وظیفه پردازشی دارد");
        processingSource = await createProcessingSourceTaskConfig(
          candidate,
          draft.enabledProcesses,
          draft.thresholds,
          draft.drawOptions,
          true,
          draft.title,
        );
      }

      setSources((current) => replaceSource(current, processingSource));
      setEditingTask(null);
      await loadSources();
      toastSuccess(
        task.sourceId
          ? "وظایف و تنظیمات منبع با موفقیت به‌روزرسانی شد."
          : "منبع پردازشی با موفقیت به دوربین یا ویدئو اختصاص داده شد.",
        "ذخیره موفق",
      );
    } catch (error) {
      toastApiError(error, "خطا در ذخیره منبع پردازشی");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Layout title="مدیریت وظایف" subtitle="مدیریت منابع و قابلیت‌های پردازشی" showHeader showFooter>
      <main className={styles.page} dir="rtl">
        <div className={styles.container}>
          <header className={styles.hero}>
            <div className={styles.heroCopy}>
              <span className={styles.heroIcon}><ListTodo size={27} /></span>
              <div>
                <span className={styles.eyebrow}>مرکز تخصیص پردازش</span>
                <h1>مدیریت وظایف</h1>
                <p>هر کارت نماینده یک رکورد source است؛ دوربین‌ها و ویدئوهای بدون وظیفه را از اینجا به پردازش‌ها متصل کنید.</p>
              </div>
            </div>

            <div className={styles.heroActions}>
              <button type="button" className={styles.refreshButton} onClick={() => void loadSources()} disabled={isLoadingSources}>
                <RefreshCcw size={18} className={isLoadingSources ? styles.spin : undefined} />
                {isLoadingSources ? "در حال دریافت..." : "تازه‌سازی منابع"}
              </button>
            </div>

            <div className={styles.statsGrid}>
              <div className={styles.stat}><span><ListTodo size={18} /></span><div><strong>{configuredTaskCount.toLocaleString("fa-IR")}</strong><small>منبع دارای وظیفه</small></div></div>
              <div className={styles.stat}><span><Camera size={18} /></span><div><strong>{cameraCount.toLocaleString("fa-IR")}</strong><small>دوربین ثبت‌شده</small></div></div>
              <div className={styles.stat}><span><Video size={18} /></span><div><strong>{staticVideoCount.toLocaleString("fa-IR")}</strong><small>ویدئوی استاتیک</small></div></div>
              <div className={styles.stat}><span><Database size={18} /></span><div><strong>{sources.length.toLocaleString("fa-IR")}</strong><small>رکورد source</small></div></div>
            </div>
          </header>

          {sourceError && (
            <section className={styles.errorState} role="alert">
              <div><strong>دریافت منابع انجام نشد</strong><p>{sourceError}</p></div>
              <button type="button" onClick={() => void loadSources()}>تلاش مجدد</button>
            </section>
          )}

          <section className={styles.workspaceHeader}>
            <div>
              <h2>منابع پردازشی</h2>
              <p>کارت‌های موجود مستقیماً از جدول source می‌آیند. برای اتصال یک دوربین یا ویدئوی آزاد، «افزودن منبع» را بزنید.</p>
            </div>
            <div className={styles.workspaceHeaderActions}>
              {tasks.length > 0 && (
                <button type="button" className={styles.selectAllButton} onClick={toggleSelectAll}>
                  <CheckSquare size={17} />
                  {allTasksSelected ? "لغو انتخاب همه" : "انتخاب همه"}
                </button>
              )}
              <span>{tasks.length.toLocaleString("fa-IR")} کارت source</span>
            </div>
          </section>

          {selectedTaskIds.size > 0 && (
            <section className={styles.bulkActionBar} aria-label="عملیات گروهی منابع">
              <div>
                <CheckSquare size={19} />
                <strong>{selectedTaskIds.size.toLocaleString("fa-IR")} منبع انتخاب شده</strong>
              </div>
              <div className={styles.bulkActionButtons}>
                <button type="button" className={styles.clearSelectionButton} onClick={() => setSelectedTaskIds(new Set())} disabled={isSaving}>
                  <X size={17} /> لغو انتخاب
                </button>
                <button type="button" className={styles.bulkDeleteButton} onClick={() => void removeSelectedTasks()} disabled={isSaving}>
                  <Trash2 size={17} /> {isSaving ? "در حال به‌روزرسانی..." : "پاک‌کردن پردازش‌ها"}
                </button>
              </div>
            </section>
          )}

          <section className={styles.taskGrid} aria-label="کارت‌های منابع پردازشی">
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                taskNumber={index + 1}
                source={task.sourceId ? sources.find((source) => matchesProcessingSourceIdentifier(source, task.sourceId)) : undefined}
                onOpen={() => setEditingTask(task)}
                onDelete={() => void removeTask(task)}
                selected={selectedTaskIds.has(task.id)}
                onSelect={(selected: boolean) => toggleTaskSelection(task.id, selected)}
              />
            ))}

            <button type="button" className={styles.addCard} onClick={addTask} aria-label="افزودن منبع پردازشی جدید">
              <span className={styles.addIcon}><Plus size={38} /></span>
              <strong>افزودن منبع</strong>
              <small>{assignableCount > 0 ? `${assignableCount.toLocaleString("fa-IR")} دوربین یا ویدئو قابل تخصیص است` : "منبع آزاد جدیدی وجود ندارد"}</small>
            </button>
          </section>
        </div>

        {editingTask && (
          <TaskConfigModal
            task={editingTask}
            sources={sources}
            candidates={candidates}
            isSaving={isSaving}
            onClose={() => setEditingTask(null)}
            onSave={(draft) => saveTask(editingTask, draft)}
            onDelete={editingTask.sourceId ? () => removeTask(editingTask) : undefined}
          />
        )}
      </main>
    </Layout>
  );
}
