import { CSSProperties, createContext, useContext } from "react";
import { AGGridTableProps } from "../../components/ui/ag-grid-table/types";

export const JALALI_DAYS_IN_MONTH = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29] as const;

export const padMonth = (n: number) => String(n).padStart(2, "0");
export const monthLastDay = (month: number) => JALALI_DAYS_IN_MONTH[month - 1] ?? 30;

export function buildMonthRange(year: number, month: number) {
  return {
    from: `${year}-${padMonth(month)}-01`,
    to: `${year}-${padMonth(month)}-${monthLastDay(month)}`,
  };
}

// ─── Theme Context ──────────────────────────────────────────
export const ThemeCtx = createContext<{ isDark: boolean }>({ isDark: false });
export const useDark = () => useContext(ThemeCtx).isDark;

// ─── Design Tokens ──────────────────────────────────────────
export const token = {
  glass:      (dark: boolean): string => dark ? "rgba(15,23,42,0.65)" : "rgba(255,255,255,0.80)",
  glassDim:   (dark: boolean): string => dark ? "rgba(15,23,42,0.40)" : "rgba(255,255,255,0.55)",
  border:     (dark: boolean): string => dark ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(0,0,0,0.06)",
  muted:      "#64748b",
  card:       "14px",
  btn:        "8px",
  gap:        "14px",
  transition: "all 0.18s ease",
} as const;

// ─── Style Helpers ──────────────────────────────────────────
export const topBarStyle = (isDark: boolean): CSSProperties => ({
  padding: "8px 12px",
  borderRadius: token.card,
  display: "flex",
  alignItems: "center",
  gap: "12px",
  flexWrap: "wrap" as const,
  flexShrink: 0,
  background: token.glass(isDark),
  backdropFilter: "blur(10px)",
  border: token.border(isDark),
});

export const statBarStyle = (isDark: boolean): CSSProperties => ({
  padding: "6px 12px",
  borderRadius: "8px",
  display: "flex",
  alignItems: "center",
  gap: "16px",
  fontSize: "0.8rem",
  flexWrap: "wrap" as const,
  flexShrink: 0,
  background: token.glassDim(isDark),
});

export const inputStyle = (isDark: boolean): CSSProperties => ({
  width: "100%",
  padding: "8px 12px",
  borderRadius: "8px",
  border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "#e2e8f0"}`,
  background: isDark ? "rgba(0,0,0,0.3)" : "white",
  color: isDark ? "#f1f5f9" : "#0f172a",
  fontSize: "0.95rem",
  boxSizing: "border-box" as const,
});

// ─── Shared Table Props ──────────────────────────────────────

export const sharedTableProps = <T,>(isDark: boolean, storageKey: string): Partial<AGGridTableProps<T>> => ({
  lang: "fa",
  withPagination: true,
  pageSize: 20,
  pageSizeOptions: [10, 20, 50, 100],
  withSearch: true,
  withExcelExport: true,
  withCsvExport: true,
  withRefresh: true,
  withColumnFit: true,
  withSidebar: true,
  withGrouping: true,
  withSelection: false,
  withStats: false,
  rowHeight: 56,
  headerHeight: 40,
  className: "h-full",
  storageKey,
  autoPersistColumnState: true,
  autoRestoreColumnState: true,
  themeMode: (isDark ? "dark" : "light") as "dark" | "light",
  visualDensity: "comfortable" as const,
  designVariant: "elevated" as const,
});