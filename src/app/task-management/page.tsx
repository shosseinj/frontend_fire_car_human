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
import { useAuth } from "../providers/AuthProvider";
import { canManageApplication } from "../utils/permissions";
import { confirmApp, toastApiError, toastSuccess, toastWarning } from "../utils/alerts";
import TaskCard from "./components/TaskCard";
import {
  createProcessingSourceTaskConfig,
  deleteProcessingSource,
  fetchTaskManagementWorkspace,
  setProcessingSourceEnabled,
  updateProcessingSourceTaskConfig,
} from "./lib/taskManagementApi";
import styles from "./TaskManagementPage.module.css";
import {
  DEFAULT_DRAW_OPTIONS,
  DEFAULT_THRESHOLDS,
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
  const { user } = useAuth();
  const canManage = canManageApplication(user);
  const [sources, setSources] = useState<ProcessingSource[]>([]);
  const [candidates, setCandidates] = useState<TaskSourceCandidate[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(true);
  const [sourceError, setSourceError] = useState("");
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [changingSourceIds, setChangingSourceIds] = useState<Set<string>>(() => new Set());
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(() => new Set());

  const tasks = useMemo(
    () => sources.map(processingSourceToTaskItem),
    [sources],
  );

  const sourceByIdentifier = useMemo(() => {
    const index = new Map<string, ProcessingSource>();
    const add = (identifier: string | null | undefined, source: ProcessingSource) => {
      // Preserve Array.find semantics when legacy rows accidentally share an identifier.
      if (identifier && !index.has(identifier)) index.set(identifier, source);
    };

    sources.forEach((source) => {
      add(source.id, source);
      add(source.cameraApiId, source);
      add(source.cameraApiId ? `camera:${source.cameraApiId}` : undefined, source);
      add(source.sourceApiId, source);
      add(source.sourceApiId ? `source:${source.sourceApiId}` : undefined, source);
      add(source.sourceUri, source);
      add(source.runtimeSourceId, source);
    });

    return index;
  }, [sources]);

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

  const { configuredTaskCount, cameraCount, staticVideoCount, assignableCount } = useMemo(() => {
    let configured = 0;
    for (const source of sources) {
      if (source.tasks.length > 0) configured += 1;
    }

    let cameras = 0;
    let staticVideos = 0;
    let assignable = 0;
    for (const candidate of candidates) {
      if (candidate.type === "camera") cameras += 1;
      else if (candidate.type === "static-video") staticVideos += 1;
      if (!candidate.locked) assignable += 1;
    }

    return {
      configuredTaskCount: configured,
      cameraCount: cameras,
      staticVideoCount: staticVideos,
      assignableCount: assignable,
    };
  }, [candidates, sources]);

  const selectedTasks = useMemo(
    () => tasks.filter((task) => selectedTaskIds.has(task.id)),
    [selectedTaskIds, tasks],
  );
  const allTasksSelected = tasks.length > 0 && selectedTaskIds.size === tasks.length;

  const addTask = () => {
    if (!canManage) return;
    setEditingTask(createBlankTask());
  };

  const removeTask = async (task: TaskItem) => {
    if (!canManage) return;
    if (!task.sourceId) {
      setEditingTask(null);
      return;
    }
    const confirmed = await confirmApp(
      "رکورد source این کارت به‌طور کامل حذف می‌شود. خود دوربین یا ویدئو حذف نخواهد شد و بعداً می‌توان دوباره برای آن source ساخت. ادامه می‌دهید؟",
      "حذف منبع پردازشی",
    );
    if (!confirmed) return;

    const taskSource = task.sourceId ? sourceByIdentifier.get(task.sourceId) : undefined;
    if (!taskSource) {
      toastWarning("منبع مربوط به این کارت پیدا نشد.", "نیاز به تازه‌سازی");
      return;
    }

    setIsSaving(true);
    try {
      await deleteProcessingSource(taskSource);
      setSources((current) => current.filter((source) => source.id !== taskSource.id));
      setSelectedTaskIds((current) => {
        const next = new Set(current);
        next.delete(task.id);
        return next;
      });
      setEditingTask(null);
      await loadSources();
      toastSuccess("رکورد source با موفقیت حذف شد.", "حذف موفق");
    } catch (error) {
      toastApiError(error, "خطا در حذف منبع پردازشی");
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

  const toggleSourceEnabled = async (source: ProcessingSource) => {
    if (!canManage) return;
    const nextEnabled = !source.enabled;
    if (!nextEnabled) {
      const confirmed = await confirmApp(
        `source «${source.name}» غیرفعال شود؟ پردازش و دریافت فریم آن تا فعال‌سازی دوباره متوقف می‌شود.`,
        "غیرفعال‌سازی source",
      );
      if (!confirmed) return;
    }

    setChangingSourceIds((current) => new Set(current).add(source.id));
    try {
      const updated = await setProcessingSourceEnabled(source, nextEnabled);
      setSources((current) => replaceSource(current, updated));
      setCandidates((current) => current.map((candidate) =>
        candidate.source?.id === updated.id
          ? { ...candidate, source: updated }
          : candidate,
      ));
      toastSuccess(
        nextEnabled ? "source با موفقیت فعال شد." : "source با موفقیت غیرفعال شد.",
        nextEnabled ? "فعال‌سازی موفق" : "غیرفعال‌سازی موفق",
      );
    } catch (error) {
      toastApiError(
        error,
        nextEnabled ? "خطا در فعال‌سازی source" : "خطا در غیرفعال‌سازی source",
      );
    } finally {
      setChangingSourceIds((current) => {
        const next = new Set(current);
        next.delete(source.id);
        return next;
      });
    }
  };

  const removeSelectedTasks = async () => {
    if (!canManage || selectedTasks.length === 0) return;
    const confirmed = await confirmApp(
      `${selectedTasks.length.toLocaleString("fa-IR")} رکورد source به‌طور کامل حذف شود؟ دوربین‌ها و ویدئوهای اصلی باقی می‌مانند.`,
      "حذف گروهی منابع",
    );
    if (!confirmed) return;

    const selectedSources = selectedTasks.flatMap((task) => {
      const source = task.sourceId ? sourceByIdentifier.get(task.sourceId) : undefined;
      return source ? [source] : [];
    });

    setIsSaving(true);
    try {
      const results = await Promise.allSettled(
        selectedSources.map((source) => deleteProcessingSource(source)),
      );
      const deletedSourceIds = new Set(
        results.flatMap((result, index) =>
          result.status === "fulfilled" ? [selectedSources[index]?.id] : [],
        ).filter((id): id is string => Boolean(id)),
      );
      setSources((current) => current.filter((source) => !deletedSourceIds.has(source.id)));
      setSelectedTaskIds(new Set());
      await loadSources();

      const deletedCount = deletedSourceIds.size;
      const failedCount = results.length - deletedCount;
      if (failedCount > 0) {
        toastWarning(
          `${deletedCount.toLocaleString("fa-IR")} منبع حذف شد و ${failedCount.toLocaleString("fa-IR")} مورد ناموفق بود.`,
          "عملیات ناقص",
        );
      } else {
        toastSuccess("منابع انتخاب‌شده با موفقیت حذف شدند.", "حذف موفق");
      }
    } catch (error) {
      toastApiError(error, "خطا در حذف گروهی منابع");
    } finally {
      setIsSaving(false);
    }
  };

  const saveTask = async (task: TaskItem, draft: TaskDraft) => {
    if (!canManage) return;
    if (!draft.sourceId || !draft.sourceType) return;
    setIsSaving(true);
    try {
      let processingSource: ProcessingSource;
      if (task.sourceId) {
        const existingSource = task.sourceId ? sourceByIdentifier.get(task.sourceId) : undefined;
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
    <Layout title="مدیریت منابع تصویری" subtitle="مدیریت منابع و قابلیت‌های پردازشی" showHeader showFooter>
      <main className={styles.page} dir="rtl">
        <div className={styles.container}>
          <header className={styles.hero}>
            <div className={styles.heroCopy}>
              <span className={styles.heroIcon}><ListTodo size={27} /></span>
              <div>
                <span className={styles.eyebrow}>مرکز تخصیص پردازش</span>
                <h1>مدیریت منابع تصویری</h1>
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
              {canManage && tasks.length > 0 && (
                <button type="button" className={styles.selectAllButton} onClick={toggleSelectAll}>
                  <CheckSquare size={17} />
                  {allTasksSelected ? "لغو انتخاب همه" : "انتخاب همه"}
                </button>
              )}
              <span>{tasks.length.toLocaleString("fa-IR")} کارت source</span>
            </div>
          </section>

          {canManage && selectedTaskIds.size > 0 && (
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
                  <Trash2 size={17} /> {isSaving ? "در حال حذف..." : "حذف منابع"}
                </button>
              </div>
            </section>
          )}

          <section className={styles.taskGrid} aria-label="کارت‌های منابع پردازشی">
            {tasks.map((task, index) => {
              const source = task.sourceId
                ? sourceByIdentifier.get(task.sourceId)
                : undefined;
              return (
                <TaskCard
                  key={task.id}
                  task={task}
                  taskNumber={index + 1}
                  source={source}
                  onOpen={canManage ? () => setEditingTask(task) : undefined}
                  onDelete={canManage ? () => void removeTask(task) : undefined}
                  onToggleEnabled={canManage && source ? () => void toggleSourceEnabled(source) : undefined}
                  statusChanging={Boolean(source && changingSourceIds.has(source.id))}
                  selected={canManage && selectedTaskIds.has(task.id)}
                  onSelect={canManage ? (selected) => toggleTaskSelection(task.id, selected) : undefined}
                />
              );
            })}

            {canManage && (
              <button type="button" className={styles.addCard} onClick={addTask} aria-label="افزودن منبع پردازشی جدید">
                <span className={styles.addIcon}><Plus size={38} /></span>
                <strong>افزودن منبع</strong>
                <small>{assignableCount > 0 ? `${assignableCount.toLocaleString("fa-IR")} دوربین یا ویدئو قابل تخصیص است` : "منبع آزاد جدیدی وجود ندارد"}</small>
              </button>
            )}
          </section>
        </div>

        {canManage && editingTask && (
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
