"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import Layout from "./components/layout/Layout";
import styles from "./Dashboard.module.css";

type MainDashboardTab = "dashboard" | "video-wall" | "logs";
type VideoWallMode = "normal" | "ai";

const LiveDashboardView = dynamic(
  () => import("./LiveDashboardView").then((module) => module.LiveDashboardView),
  {
    ssr: false,
    loading: () => <div className={styles.tabLoading}>در حال آماده‌سازی کنترل تردد…</div>,
  },
);

const NormalVideoWallView = dynamic(
  () => import("./simple-video-wall/NormalVideoWallView").then((module) => module.NormalVideoWallView),
  {
    ssr: false,
    loading: () => <div className={styles.tabLoading}>در حال آماده‌سازی دیوار ویدیویی عادی…</div>,
  },
);

const SmartVideoWallView = dynamic(
  () => import("./videos/SmartVideoWallView").then((module) => module.SmartVideoWallView),
  {
    ssr: false,
    loading: () => <div className={styles.tabLoading}>در حال آماده‌سازی دیوار ویدیویی هوشمند…</div>,
  },
);

const LogsView = dynamic(
  () => import("./logs/LogsView").then((module) => module.LogsView),
  {
    ssr: false,
    loading: () => <div className={styles.tabLoading}>در حال آماده‌سازی گزارشات و لاگ‌ها…</div>,
  },
);

const isMainDashboardTab = (value: string | null): value is MainDashboardTab =>
  value === "dashboard" || value === "video-wall" || value === "logs";

const isVideoWallMode = (value: string | null): value is VideoWallMode =>
  value === "normal" || value === "ai";

const readLocationState = (): { tab: MainDashboardTab; mode: VideoWallMode } => {
  if (typeof window === "undefined") return { tab: "dashboard", mode: "normal" };
  const searchParams = new URLSearchParams(window.location.search);
  const requestedTab = searchParams.get("tab");
  const requestedMode = searchParams.get("mode");
  return {
    tab: isMainDashboardTab(requestedTab) ? requestedTab : "dashboard",
    mode: isVideoWallMode(requestedMode) ? requestedMode : "normal",
  };
};

export default function Home() {
  const [activeMainTab, setActiveMainTab] = useState<MainDashboardTab>("dashboard");
  const [videoWallMode, setVideoWallMode] = useState<VideoWallMode>("normal");

  useEffect(() => {
    const syncStateFromUrl = () => {
      const locationState = readLocationState();
      setActiveMainTab(locationState.tab);
      setVideoWallMode(locationState.mode);
    };
    syncStateFromUrl();
    window.addEventListener("popstate", syncStateFromUrl);
    return () => window.removeEventListener("popstate", syncStateFromUrl);
  }, []);

  const replaceLocationState = useCallback((tab: MainDashboardTab, mode: VideoWallMode) => {
    if (typeof window === "undefined") return;
    const nextUrl = new URL(window.location.href);
    if (tab === "dashboard") nextUrl.searchParams.delete("tab");
    else nextUrl.searchParams.set("tab", tab);
    if (tab === "video-wall") nextUrl.searchParams.set("mode", mode);
    else nextUrl.searchParams.delete("mode");
    window.history.replaceState(window.history.state, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
  }, []);

  const selectMainTab = useCallback((tab: MainDashboardTab) => {
    setActiveMainTab(tab);
    replaceLocationState(tab, videoWallMode);
  }, [replaceLocationState, videoWallMode]);

  const selectVideoWallMode = useCallback((mode: VideoWallMode) => {
    setVideoWallMode(mode);
    replaceLocationState("video-wall", mode);
  }, [replaceLocationState]);

  const pageTitle = activeMainTab === "dashboard"
    ? "سامانه نظارت تصویری مبتنی بر هوش مصنوعی"
    : activeMainTab === "video-wall"
      ? "🎥 دیوار ویدیویی"
      : "📋 گزارشات و لاگ‌ها";
  const pageSubtitle = activeMainTab === "dashboard"
    ? "نمایش زنده ویدیوهای عادی بدون پردازش در کنار تشخیص‌ها"
    : activeMainTab === "video-wall"
      ? "نمایش یکپارچه ویدیوهای عادی و پردازش‌شده هوش مصنوعی"
      : "بررسی دقیق تشخیص‌های چهره بر اساس دقت";

  return (
    <Layout title={pageTitle} subtitle={pageSubtitle} showHeader showFooter>
      <div className={styles.mainTabsShell}>
        <nav className={styles.mainTabs} aria-label="بخش‌های اصلی داشبورد">
          <button
            type="button"
            className={`${styles.mainTabButton} ${activeMainTab === "dashboard" ? styles.mainTabButtonActive : ""}`}
            onClick={() => selectMainTab("dashboard")}
            aria-current={activeMainTab === "dashboard" ? "page" : undefined}
          >
            <span aria-hidden="true">⌘</span>
            تردد
          </button>
          <button
            type="button"
            className={`${styles.mainTabButton} ${activeMainTab === "video-wall" ? styles.mainTabButtonActive : ""}`}
            onClick={() => selectMainTab("video-wall")}
            aria-current={activeMainTab === "video-wall" ? "page" : undefined}
          >
            <span aria-hidden="true">▦</span>
            دیوار ویدیویی
          </button>
          <button
            type="button"
            className={`${styles.mainTabButton} ${activeMainTab === "logs" ? styles.mainTabButtonActive : ""}`}
            onClick={() => selectMainTab("logs")}
            aria-current={activeMainTab === "logs" ? "page" : undefined}
          >
            <span aria-hidden="true">▤</span>
            بررسی تردد ها
          </button>
        </nav>

        <section className={styles.mainTabContent}>
          {activeMainTab === "dashboard" ? (
            <LiveDashboardView />
          ) : activeMainTab === "video-wall" ? (
            <div className={styles.videoWallTab}>
              <div className={styles.videoModeSwitcher} role="group" aria-label="نوع دیوار ویدیویی">
                <button
                  type="button"
                  className={`${styles.videoModeButton} ${videoWallMode === "normal" ? styles.videoModeButtonActive : ""}`}
                  onClick={() => selectVideoWallMode("normal")}
                  aria-pressed={videoWallMode === "normal"}
                >
                  ویدیوی عادی
                </button>
                <button
                  type="button"
                  className={`${styles.videoModeButton} ${videoWallMode === "ai" ? styles.videoModeButtonActive : ""}`}
                  onClick={() => selectVideoWallMode("ai")}
                  aria-pressed={videoWallMode === "ai"}
                >
                  ویدیوی هوش مصنوعی
                </button>
              </div>

              <div className={styles.embeddedPage}>
                {videoWallMode === "normal" ? (
                  <NormalVideoWallView />
                ) : (
                  <SmartVideoWallView />
                )}
              </div>
            </div>
          ) : (
            <div className={`${styles.embeddedPage} ${styles.embeddedLogsPage}`}>
              <LogsView />
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
