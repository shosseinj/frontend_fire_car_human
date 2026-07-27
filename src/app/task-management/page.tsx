"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Camera,
  Database,
  ListTodo,
  Plus,
  RefreshCcw,
  Video,
  Trash2,
  CheckSquare,
  X,
} from "lucide-react";
import Layout from "../components/layout/Layout";
import { confirmApp, toastApiError, toastSuccess, toastWarning } from "../utils/alerts";
import TaskCard from "./components/TaskCard";
import TaskConfigModal from "./components/TaskConfigModal";
import {
  deleteProcessingTaskConfig,
  fetchProcessingSources,
  updateProcessingSourceTaskConfig,
} from "./lib/taskManagementApi";
import styles from "./TaskManagementPage.module.css";
import {
  DEFAULT_DRAW_OPTIONS,
  DEFAULT_THRESHOLDS,
  getProcessingSourceIdentifier,
  matchesProcessingSourceIdentifier,
  processingSourceToTaskItem,
  type ProcessingSource,
  type TaskDraft,
  type TaskItem,
} from "./types";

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

export default function TaskManagementPage() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [sources, setSources] = useState<ProcessingSource[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(true);
  const [sourceError, setSourceError] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(() => new Set());

  const loadSources = useCallback(async () => {
    setIsLoadingSources(true);
    setSourceError("");
    try {
      const data = await fetchProcessingSources();
      setSources(data);
      const registeredTasks = data
        .map(processingSourceToTaskItem)
        .filter((task): task is TaskItem => task !== null);
      setTasks((current) => [
        ...registeredTasks,
        ...current.filter((task) => task.sourceId === null),
      ]);
    } catch (error) {
      setSourceError(error instanceof Error ? error.message : "دریافت منابع با خطا روبه‌رو شد.");
    } finally {
      setIsLoadingSources(false);
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const editingTask = tasks.find((task) => task.id === editingTaskId) ?? null;
  const usedSourceIds = useMemo(
    () => new Set(
      tasks
        .filter((task) => task.sourceId && task.id !== editingTaskId)
        .map((task) => {
          const source = sources.find((item) => matchesProcessingSourceIdentifier(item, task.sourceId));
          return source ? getProcessingSourceIdentifier(source) : (task.sourceId as string);
        }),
    ),
    [tasks, editingTaskId, sources],
  );
  const cameraCount = sources.filter((source) => source.type === "camera").length;
  const staticVideoCount = sources.filter((source) => source.type === "static-video").length;
  const configuredTaskCount = tasks.filter((task) => task.sourceId).length;
  const selectedTasks = tasks.filter((task) => selectedTaskIds.has(task.id));
  const allTasksSelected = tasks.length > 0 && selectedTaskIds.size === tasks.length;

  const addTask = () => {
    setTasks((current) => [...current, createBlankTask()]);
  };

  const removeTask = async (task: TaskItem) => {
    const confirmed = await confirmApp(
      task.sourceId
        ? "این کارت حذف و وظایف پردازشی منبع آن غیرفعال می‌شوند. ادامه می‌دهید؟"
        : "این کارت تنظیم‌نشده حذف شود؟",
      "حذف وظیفه",
    );
    if (!confirmed) return;

    setIsSaving(true);
    try {
      const taskSource = task.sourceId
        ? sources.find((source) => matchesProcessingSourceIdentifier(source, task.sourceId))
        : undefined;
      const updatedSource = taskSource
        ? await deleteProcessingTaskConfig(taskSource)
        : undefined;
      setTasks((current) => current.filter((item) => item.id !== task.id));
      setSelectedTaskIds((current) => {
        const next = new Set(current);
        next.delete(task.id);
        return next;
      });
      setEditingTaskId(null);
      if (updatedSource) {
        setSources((current) => current.map((source) =>
          matchesProcessingSourceIdentifier(source, task.sourceId)
            ? updatedSource
            : source,
        ));
      }
      toastSuccess("وظیفه از فضای کاری حذف شد.", "حذف موفق");
    } catch (error) {
      toastApiError(error, "خطا در حذف وظیفه");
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
    const configuredCount = selectedTasks.filter((task) => task.sourceId).length;
    const confirmed = await confirmApp(
      configuredCount > 0
        ? `${selectedTasks.length.toLocaleString("fa-IR")} وظیفه حذف می‌شوند و پردازش ${configuredCount.toLocaleString("fa-IR")} منبع نیز غیرفعال خواهد شد. ادامه می‌دهید؟`
        : `${selectedTasks.length.toLocaleString("fa-IR")} وظیفه انتخاب‌شده حذف شوند؟`,
      "حذف وظایف انتخاب‌شده",
    );
    if (!confirmed) return;

    setIsSaving(true);
    try {
      const configuredTasks = selectedTasks.filter((task) => task.sourceId);
      const configuredSources = configuredTasks.map((task) => ({
        task,
        source: sources.find((source) => matchesProcessingSourceIdentifier(source, task.sourceId)),
      }));
      const results = await Promise.allSettled(
        configuredSources.map(({ source }) => {
          if (!source) return Promise.reject(new Error("منبع پردازشی پیدا نشد"));
          return deleteProcessingTaskConfig(source);
        }),
      );
      const failedSourceIds = new Set<string>(
        results.flatMap((result, index) => result.status === "rejected" ? [configuredSources[index].task.sourceId as string] : []),
      );
      const removableIds = new Set<string>(
        selectedTasks.filter((task) => !task.sourceId || !failedSourceIds.has(task.sourceId)).map((task) => task.id),
      );
      setTasks((current) => current.filter((task) => !removableIds.has(task.id)));
      const updatedSources = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      setSources((current) => current.map((source) =>
        updatedSources.find((updated) =>
          matchesProcessingSourceIdentifier(source, getProcessingSourceIdentifier(updated)),
        ) ?? source,
      ));
      setSelectedTaskIds(new Set());
      if (editingTaskId && removableIds.has(editingTaskId)) setEditingTaskId(null);

      if (failedSourceIds.size > 0) {
        toastWarning(
          `${removableIds.size.toLocaleString("fa-IR")} وظیفه حذف شد؛ حذف ${failedSourceIds.size.toLocaleString("fa-IR")} مورد به‌دلیل خطای غیرفعال‌سازی منبع انجام نشد.`,
          "حذف ناقص",
        );
      } else {
        toastSuccess(`${removableIds.size.toLocaleString("fa-IR")} وظیفه حذف شد.`, "حذف گروهی موفق");
      }
    } catch (error) {
      toastApiError(error, "خطا در حذف وظایف انتخاب‌شده");
    } finally {
      setIsSaving(false);
    }
  };

  const saveTask = async (task: TaskItem, draft: TaskDraft) => {
    if (!draft.sourceId || !draft.sourceType) return;
    setIsSaving(true);
    try {
      const selectedSource = sources.find((source) => matchesProcessingSourceIdentifier(source, draft.sourceId));
      if (!selectedSource?.sourceApiId) throw new Error("منبع پردازشی انتخاب‌شده معتبر نیست");

      const sourceChanged = Boolean(
        task.sourceId && !matchesProcessingSourceIdentifier(selectedSource, task.sourceId),
      );
      const processingSource = await updateProcessingSourceTaskConfig(
        selectedSource,
        draft.enabledProcesses,
        draft.thresholds,
        draft.drawOptions,
        true,
        draft.title,
      );

      if (sourceChanged && task.sourceId) {
        const previousSource = sources.find(
          (source) => matchesProcessingSourceIdentifier(source, task.sourceId),
        );
        try {
          if (previousSource) await deleteProcessingTaskConfig(previousSource);
        } catch {
          toastWarning("منبع جدید ذخیره شد، اما پاک‌کردن وظایف منبع قبلی موفق نبود.", "نیاز به بررسی");
        }
      }

      const savedTask = processingSourceToTaskItem(processingSource);
      if (!savedTask) throw new Error("پاسخ ذخیره وظیفه معتبر نیست");
      setTasks((current) => {
        let replaced = false;
        const next = current.flatMap((item) => {
          if (item.id === task.id) {
            replaced = true;
            return [savedTask];
          }
          if (item.sourceId && matchesProcessingSourceIdentifier(processingSource, item.sourceId)) {
            return [];
          }
          return [item];
        });
        if (!replaced) next.push(savedTask);
        return next;
      });
      setSources((current) => {
        const withoutSelected = current.filter((source) => !matchesProcessingSourceIdentifier(source, selectedSource.id));
        return withoutSelected.map((source) => {
          if (sourceChanged && task.sourceId && matchesProcessingSourceIdentifier(source, task.sourceId)) {
            return {
              ...source,
              enabled: source.enabled,
              tasks: [],
              metadata: { ...source.metadata, task_managed: false },
            };
          }
          return source;
        }).concat(processingSource).sort((left, right) => left.name.localeCompare(right.name, "fa"));
      });
      setEditingTaskId(null);
      toastSuccess("وظیفه و تنظیمات پردازشی با موفقیت ذخیره شدند.", "ذخیره موفق");
    } catch (error) {
      toastApiError(error, "خطا در ذخیره وظیفه");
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
                <p>دوربین‌ها و ویدئوهای استاتیک را به قابلیت‌های تشخیص چهره، پلاک و حریق متصل کنید.</p>
              </div>
            </div>

            <div className={styles.heroActions}>
              <button type="button" className={styles.refreshButton} onClick={() => void loadSources()} disabled={isLoadingSources}>
                <RefreshCcw size={18} className={isLoadingSources ? styles.spin : undefined} />
                {isLoadingSources ? "در حال دریافت..." : "تازه‌سازی منابع"}
              </button>
            </div>

            <div className={styles.statsGrid}>
              <div className={styles.stat}><span><ListTodo size={18} /></span><div><strong>{configuredTaskCount.toLocaleString("fa-IR")}</strong><small>وظیفه تنظیم‌شده</small></div></div>
              <div className={styles.stat}><span><Camera size={18} /></span><div><strong>{cameraCount.toLocaleString("fa-IR")}</strong><small>دوربین موجود</small></div></div>
              <div className={styles.stat}><span><Video size={18} /></span><div><strong>{staticVideoCount.toLocaleString("fa-IR")}</strong><small>ویدئوی استاتیک</small></div></div>
              <div className={styles.stat}><span><Database size={18} /></span><div><strong>{sources.length.toLocaleString("fa-IR")}</strong><small>کل منابع</small></div></div>
            </div>
          </header>

          {sourceError && (
            <section className={styles.errorState} role="alert">
              <div><strong>دریافت منابع انجام نشد</strong><p>{sourceError}</p></div>
              <button type="button" onClick={() => void loadSources()}>تلاش مجدد</button>
            </section>
          )}

          <section className={styles.workspaceHeader}>
            <div><h2>فضای کاری</h2><p>برای ساخت کارت جدید روی «افزودن وظیفه» بزنید؛ سپس خود کارت را برای پیکربندی باز کنید.</p></div>
            <div className={styles.workspaceHeaderActions}>
              {tasks.length > 0 && (
                <button type="button" className={styles.selectAllButton} onClick={toggleSelectAll}>
                  <CheckSquare size={17} />
                  {allTasksSelected ? "لغو انتخاب همه" : "انتخاب همه"}
                </button>
              )}
              <span>{tasks.length.toLocaleString("fa-IR")} کارت</span>
            </div>
          </section>

          {selectedTaskIds.size > 0 && (
            <section className={styles.bulkActionBar} aria-label="عملیات گروهی وظایف">
              <div>
                <CheckSquare size={19} />
                <strong>{selectedTaskIds.size.toLocaleString("fa-IR")} وظیفه انتخاب شده</strong>
              </div>
              <div className={styles.bulkActionButtons}>
                <button type="button" className={styles.clearSelectionButton} onClick={() => setSelectedTaskIds(new Set())} disabled={isSaving}>
                  <X size={17} /> لغو انتخاب
                </button>
                <button type="button" className={styles.bulkDeleteButton} onClick={() => void removeSelectedTasks()} disabled={isSaving}>
                  <Trash2 size={17} /> {isSaving ? "در حال حذف..." : "حذف انتخاب‌شده‌ها"}
                </button>
              </div>
            </section>
          )}

          <section className={styles.taskGrid} aria-label="کارت‌های مدیریت وظایف">
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                taskNumber={index + 1}
                source={task.sourceId ? sources.find((source) => matchesProcessingSourceIdentifier(source, task.sourceId)) : undefined}
                onOpen={() => setEditingTaskId(task.id)}
                onDelete={() => void removeTask(task)}
                selected={selectedTaskIds.has(task.id)}
                onSelect={(selected) => toggleTaskSelection(task.id, selected)}
              />
            ))}

            <button type="button" className={styles.addCard} onClick={addTask} aria-label="افزودن وظیفه جدید">
              <span className={styles.addIcon}><Plus size={38} /></span>
              <strong>افزودن وظیفه</strong>
              <small>یک دوربین یا ویدئوی استاتیک برای پردازش انتخاب کنید</small>
            </button>
          </section>
        </div>

        {editingTask && (
          <TaskConfigModal
            task={editingTask}
            sources={sources}
            usedSourceIds={usedSourceIds}
            isSaving={isSaving}
            onClose={() => setEditingTaskId(null)}
            onSave={(draft) => saveTask(editingTask, draft)}
            onDelete={() => removeTask(editingTask)}
          />
        )}
      </main>
    </Layout>
  );
}
