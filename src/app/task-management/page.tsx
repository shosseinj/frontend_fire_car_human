"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Camera,
  Database,
  ListTodo,
  Plus,
  RefreshCcw,
  Video,
} from "lucide-react";
import Layout from "../components/layout/Layout";
import { confirmApp, toastApiError, toastSuccess, toastWarning } from "../utils/alerts";
import TaskCard from "./components/TaskCard";
import TaskConfigModal from "./components/TaskConfigModal";
import { assignProcessingTasks, fetchProcessingSources, updateCameraThresholds, updateSourceDrawOptions } from "./lib/taskManagementApi";
import { readTaskWorkspace, writeTaskWorkspace } from "./lib/taskStorage";
import styles from "./TaskManagementPage.module.css";
import {
  DEFAULT_DRAW_OPTIONS,
  DEFAULT_THRESHOLDS,
  PROCESSING_TO_BACKEND_TASK,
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
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoadingSources, setIsLoadingSources] = useState(true);
  const [sourceError, setSourceError] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setTasks(readTaskWorkspace());
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated) writeTaskWorkspace(tasks);
  }, [tasks, isHydrated]);

  const loadSources = useCallback(async () => {
    setIsLoadingSources(true);
    setSourceError("");
    try {
      const data = await fetchProcessingSources();
      setSources(data);
      setTasks((current) => current.map((task) => {
        if (!task.sourceId) return task;
        const source = data.find((item) => item.id === task.sourceId);
        return source ? { ...task, sourceName: source.name, sourceType: source.type } : task;
      }));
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
    () => new Set(tasks.filter((task) => task.sourceId && task.id !== editingTaskId).map((task) => task.sourceId as string)),
    [tasks, editingTaskId],
  );
  const cameraCount = sources.filter((source) => source.type === "camera").length;
  const staticVideoCount = sources.filter((source) => source.type === "static-video").length;
  const configuredTaskCount = tasks.filter((task) => task.sourceId).length;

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
      if (task.sourceId) await assignProcessingTasks(task.sourceId, []);
      setTasks((current) => current.filter((item) => item.id !== task.id));
      setEditingTaskId(null);
      if (task.sourceId) {
        setSources((current) => current.map((source) => source.id === task.sourceId ? { ...source, tasks: [] } : source));
      }
      toastSuccess("وظیفه از فضای کاری حذف شد.", "حذف موفق");
    } catch (error) {
      toastApiError(error, "خطا در حذف وظیفه");
    } finally {
      setIsSaving(false);
    }
  };

  const saveTask = async (task: TaskItem, draft: TaskDraft) => {
    if (!draft.sourceId || !draft.sourceType) return;
    setIsSaving(true);
    try {
      await assignProcessingTasks(draft.sourceId, draft.enabledProcesses);

      let thresholdWarning = false;
      let drawOptionsWarning = false;
      const selectedSource = sources.find((source) => source.id === draft.sourceId);

      if (draft.sourceType === "camera") {
        try {
          await updateCameraThresholds(draft.sourceId, draft.enabledProcesses, draft.thresholds);
        } catch (error) {
          thresholdWarning = true;
          toastApiError(error, "ذخیره ناقص آستانه‌ها");
        }
      }

      if (selectedSource && draft.sourceType === "camera") {
        try {
          await updateSourceDrawOptions(selectedSource, draft.drawOptions);
        } catch (error) {
          drawOptionsWarning = true;
          toastApiError(error, "ذخیره ناقص گزینه‌های ترسیم");
        }
      }

      if (task.sourceId && task.sourceId !== draft.sourceId) {
        try {
          await assignProcessingTasks(task.sourceId, []);
        } catch {
          toastWarning("منبع جدید ذخیره شد، اما پاک‌کردن وظایف منبع قبلی موفق نبود.", "نیاز به بررسی");
        }
      }

      const timestamp = new Date().toISOString();
      setTasks((current) => current.map((item) => item.id === task.id ? {
        ...item,
        ...draft,
        title: draft.title?.trim() || draft.sourceName,
        updatedAt: timestamp,
      } : item));
      setSources((current) => current.map((source) => {
        if (source.id === draft.sourceId) {
          return {
            ...source,
            tasks: draft.enabledProcesses.map((process) => PROCESSING_TO_BACKEND_TASK[process]),
            metadata: { ...source.metadata, ...draft.drawOptions },
          };
        }
        if (task.sourceId && task.sourceId !== draft.sourceId && source.id === task.sourceId) return { ...source, tasks: [] };
        return source;
      }));
      setEditingTaskId(null);

      if (draft.sourceType === "static-video" && draft.enabledProcesses.length > 0) {
        toastWarning("وظایف روی ویدئو اعمال شدند؛ آستانه‌ها و گزینه‌های ترسیم اختصاصی به‌دلیل محدودیت API در فضای کاری ذخیره شدند.", "ذخیره با توضیح");
      } else if (!thresholdWarning && !drawOptionsWarning) {
        toastSuccess("وظیفه و تنظیمات پردازشی با موفقیت ذخیره شدند.", "ذخیره موفق");
      }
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
            <span>{tasks.length.toLocaleString("fa-IR")} کارت</span>
          </section>

          <section className={styles.taskGrid} aria-label="کارت‌های مدیریت وظایف">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                source={task.sourceId ? sources.find((source) => source.id === task.sourceId) : undefined}
                onOpen={() => setEditingTaskId(task.id)}
                onDelete={() => void removeTask(task)}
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
