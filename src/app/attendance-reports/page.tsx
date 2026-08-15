// src/app/attendance-reports/page.tsx

"use client";

import { useState, useCallback, useEffect, useMemo, memo, startTransition } from "react";
import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import CheckInTab from "./components/CheckInTab";
import Layout from "../components/layout/Layout";
import { useTheme } from "../providers/ThemeProvider";
import { useAuth } from "../providers/AuthProvider";
import { canManageApplication, canReadPersonnel } from "../utils/permissions";
import { TABS, TabKey } from "./types";
import { ThemeCtx } from "./utils/shared";

const TabLoading = () => (
  <div className="attendance-tab-loading" role="status" aria-live="polite">
    <div className="attendance-tab-loading__spinner" />
    <span>در حال آماده‌سازی بخش...</span>
  </div>
);

type PreloadableTab = ComponentType & { preload?: () => void };

const TAB_COMPONENTS: Record<TabKey, PreloadableTab> = {
  // The default tab is part of the route chunk so data fetching can start
  // immediately after the attendance page mounts instead of waiting for an
  // additional client-only chunk. Secondary tabs remain lazy-loaded.
  checkin: CheckInTab as PreloadableTab,
  shift: dynamic(() => import("./components/ShiftTab"), {
    ssr: false,
    loading: TabLoading,
  }),
  cafeteria: dynamic(() => import("./components/PersonnelRequestsTab"), {
    ssr: false,
    loading: TabLoading,
  }),
  payroll: dynamic(() => import("./components/PayrollTab"), {
    ssr: false,
    loading: TabLoading,
  }),
  analytics: dynamic(() => import("./components/AnalyticsTab"), {
    ssr: false,
    loading: TabLoading,
  }),
  employees: dynamic(() => import("./components/EmployeesTab"), {
    ssr: false,
    loading: TabLoading,
  }),
  employeeTypes: dynamic(() => import("./components/EmployeeTypesTab"), {
    ssr: false,
    loading: TabLoading,
  }),
  leave: dynamic(() => import("./components/LeaveTab"), {
    ssr: false,
    loading: TabLoading,
  }),
  monthly: dynamic(() => import("./components/MonthlyWorkTab"), {
    ssr: false,
    loading: TabLoading,
  }),
  timesheet: dynamic(() => import("./components/TimesheetTab"), {
    ssr: false,
    loading: TabLoading,
  }),
};

const TabBar = memo(
  ({
    tabs,
    activeTab,
    onTabChange,
    onTabIntent,
  }: {
    tabs: typeof TABS;
    activeTab: TabKey;
    onTabChange: (tab: TabKey) => void;
    onTabIntent: (tab: TabKey) => void;
  }) => {
    return (
      <nav aria-label="بخش‌های حضور و غیاب" className="attendance-pro-tabs">
        <div
          role="tablist"
          aria-label="تب‌های گزارش حضور و غیاب"
          className="attendance-pro-tabs__list"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={tab.label}
                title={tab.label}
                onClick={() => onTabChange(tab.key)}
                onPointerEnter={() => onTabIntent(tab.key)}
                onFocus={() => onTabIntent(tab.key)}
                className={`attendance-pro-tab ${isActive ? "attendance-pro-tab--active" : ""}`}
              >
                <span className="attendance-pro-tab__icon" aria-hidden="true">
                  {tab.icon}
                </span>
                <span className="attendance-pro-tab__label">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    );
  },
);

TabBar.displayName = "TabBar";

const DEFAULT_TAB: TabKey = "checkin";

export default function AttendanceReportsPage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const isDark = theme === "dark";
  const canManage = canManageApplication(user);
  const canViewPersonnel = canReadPersonnel(user);
  const visibleTabs = useMemo(
    () => TABS.filter((tab) => {
      if (tab.key === "employeeTypes") return canManage;
      if (tab.key === "employees") return canViewPersonnel;
      return true;
    }),
    [canManage, canViewPersonnel],
  );
  const [activeTab, setActiveTab] = useState<TabKey>(DEFAULT_TAB);

  const preloadTab = useCallback((tab: TabKey) => {
    TAB_COMPONENTS[tab].preload?.();
  }, []);

  useEffect(() => {
    const restoreTabFromUrl = () => {
      const url = new URL(window.location.href);
      const nextTab = url.searchParams.get("tab");
      const resolvedTab = nextTab && visibleTabs.some((tab) => tab.key === nextTab)
        ? nextTab as TabKey
        : DEFAULT_TAB;
      preloadTab(resolvedTab);
      startTransition(() => setActiveTab(resolvedTab));
    };
    restoreTabFromUrl();
    window.addEventListener("popstate", restoreTabFromUrl);
    return () => window.removeEventListener("popstate", restoreTabFromUrl);
  }, [preloadTab, visibleTabs]);

  const handleTabChange = useCallback((tab: TabKey) => {
    if (!visibleTabs.some((item) => item.key === tab)) return;
    preloadTab(tab);
    startTransition(() => setActiveTab(tab));

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }
  }, [preloadTab, visibleTabs]);

  const ActiveTabComponent = TAB_COMPONENTS[activeTab];

  return (
    <ThemeCtx.Provider value={{ isDark }}>
      <Layout
        title="📋 مدیریت حضور و غیاب"
        subtitle="گزارش‌ها و عملیات حضور و غیاب"
        showHeader={true}
        showFooter={false}
      >
        <style>{`
          .attendance-page-shell {
            height: 100%;
            min-height: 0;
            display: flex;
            flex-direction: column;
            gap: 6px;
            padding: 0;
            overflow: hidden;
          }

          .attendance-pro-tabs {
            flex: 0 0 42px;
            height: 42px;
            max-height: 42px;
            overflow: hidden;
            padding: 4px 6px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.16);
            background: transparent;
          }

          .attendance-pro-tabs__list {
            height: 34px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            overflow-x: auto;
            overflow-y: hidden;
            padding: 0 2px 3px;
            scrollbar-width: thin;
          }

          .attendance-pro-tabs__list::-webkit-scrollbar { height: 3px; }
          .attendance-pro-tabs__list::-webkit-scrollbar-thumb {
            background: rgba(var(--accent-rgb, 99,102,241), 0.42);
            border-radius: 999px;
          }

          .attendance-pro-tab {
            flex: 0 0 auto;
            height: 32px;
            width: auto;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            padding: 4px 12px;
            border-radius: 10px;
            border: 1px solid rgba(148, 163, 184, 0.18);
            color: ${isDark ? "#ffffff" : "#000000"};
            background: transparent;
            cursor: pointer;
            font-family: inherit;
            font-size: var(--app-font-size-sm);
            font-weight: 800;
            line-height: 1;
            white-space: nowrap;
            transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
          }

          .attendance-pro-tab:hover {
            color: ${isDark ? "#ffffff" : "#000000"};
            border-color: rgba(var(--accent-rgb, 99,102,241), 0.28);
            background: rgba(var(--accent-rgb, 99,102,241), 0.08);
          }

          .attendance-pro-tab--active {
            color: ${isDark ? "#ffffff" : "#000000"};
            border-color: rgba(var(--accent-rgb, 99,102,241), 0.42);
            background: rgba(var(--accent-rgb, 99,102,241), ${isDark ? "0.18" : "0.12"});
          }

          .attendance-pro-tab__icon {
            font-size: var(--app-font-size-sm);
            line-height: 1;
          }

          .attendance-pro-tab__label {
            line-height: 1;
          }

          .attendance-content-shell {
            flex: 1 1 auto;
            min-height: 0;
            overflow: hidden;
            padding: 0;
            background: transparent;
            border: 0;
          }

          .attendance-tab-loading {
            min-height: 260px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            color: var(--text-secondary);
            font-size: var(--app-font-size-sm);
            font-weight: 800;
          }

          .attendance-tab-loading__spinner {
            width: 16px;
            height: 16px;
            border-radius: 999px;
            border: 2px solid rgba(var(--accent-rgb, 99,102,241), 0.2);
            border-top-color: var(--accent);
            animation: attendance-spin 0.75s linear infinite;
          }

          @keyframes attendance-spin { to { transform: rotate(360deg); } }
          .tab-panel { height: 100%; min-height: 0; }

          button:focus-visible {
            outline: 2px solid var(--accent);
            outline-offset: 2px;
          }

          @media (max-width: 768px) {
            .attendance-pro-tabs__list { justify-content: flex-start; }
            .attendance-pro-tab { padding-inline: 10px; }
          }

          @media (prefers-reduced-motion: reduce) {
            .attendance-pro-tab { transition-duration: 1ms !important; }
            .attendance-tab-loading__spinner { animation: none !important; }
          }
        `}</style>

        <div className="attendance-page-shell">
          <TabBar
            tabs={visibleTabs}
            activeTab={activeTab}
            onTabChange={handleTabChange}
            onTabIntent={preloadTab}
          />

          <div className="attendance-content-shell">
            <div
              key={activeTab}
              role="tabpanel"
              aria-label={TABS.find((tab) => tab.key === activeTab)?.label}
              className="tab-panel"
            >
              <ActiveTabComponent />
            </div>
          </div>
        </div>
      </Layout>
    </ThemeCtx.Provider>
  );
}
