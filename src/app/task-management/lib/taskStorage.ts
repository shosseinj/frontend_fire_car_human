import type { TaskItem } from "../types";

/**
 * Legacy compatibility only.
 *
 * Task Management is now fully server-backed through `/api/v1/sources`.
 * These functions intentionally do not read from or write to browser storage.
 */
export const readTaskWorkspace = (): TaskItem[] => [];

export const writeTaskWorkspace = (_tasks: TaskItem[]): void => {
  // No-op: persisted task configuration lives in the backend source registry.
};
