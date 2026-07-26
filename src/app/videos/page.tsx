"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Layout from "../components/layout/Layout";
import VideoPlayer from "../components/video/VideoPlayer";
import { useTheme } from "../providers/ThemeProvider";
import { alertInfo } from "../utils/alerts";
import { websocketManager, type CameraChangedEvent } from "../services/websocketManager";
import { fetchPlayableSources } from "../services/playableSourceApi";
import {
  findPlayableSourceByReference,
  playableSourceTypeLabel,
  type PlayableSource,
} from "../types/playableSource";

// Inline Grid Icon renderer
function GridIcon({ size, isActive, color, activeColor }: { size: 1 | 4 | 9 | 16; isActive: boolean; color: string; activeColor: string }) {
  const cols = Math.sqrt(size);
  const cellSize = size === 16 ? 4 : 5;
  const gap = size === 16 ? 1.5 : 2;
  const totalSize = cols * cellSize + (cols - 1) * gap;
  const currentColor = isActive ? activeColor : color;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${cols}, ${cellSize}px)`,
        gap: `${gap}px`,
        width: `${totalSize}px`,
        height: `${totalSize}px`,
      }}
    >
      {Array.from({ length: size }).map((_, i) => (
        <div
          key={i}
          style={{
            width: `${cellSize}px`,
            height: `${cellSize}px`,
            borderRadius: "1px",
            background: currentColor,
            boxShadow: isActive ? `0 0 4px ${currentColor}` : "none",
            transition: "all 0.2s ease",
          }}
        />
      ))}
    </div>
  );
}

export default function VideosPage() {
  const { theme } = useTheme();
  const [sources, setSources] = useState<PlayableSource[]>([]);
  const [gridLayout, setGridLayout] = useState(4);
  const [gridSlots, setGridSlots] = useState<(string | null)[]>(
    Array(16).fill(null),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoadingSources, setIsLoadingSources] = useState(true);
  const [sourceLoadError, setSourceLoadError] = useState<string | null>(null);
  const hasInitializedGridRef = useRef(false);
  const sourceRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const fetchSources = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoadingSources(true);

    try {
      const result = await fetchPlayableSources({ cache: "no-store" });
      const enabledSources = result.sources.filter((source) => source.enabled);
      const enabledSourceKeys = new Set(enabledSources.map((source) => source.key));
      const shouldInitializeGrid = !hasInitializedGridRef.current;
      hasInitializedGridRef.current = true;

      setSources(result.sources);
      setSourceLoadError(result.issues.length > 0 ? result.issues.join(" · ") : null);
      setGridSlots((previousSlots) => {
        const nextSlots = previousSlots.map((sourceKey) =>
          sourceKey !== null && enabledSourceKeys.has(sourceKey) ? sourceKey : null,
        );

        const gridIsEmpty = nextSlots.every((slot) => slot === null);
        if (shouldInitializeGrid && gridIsEmpty) {
          const initializedSlots: (string | null)[] = [...nextSlots];
          const requestedReference =
            typeof window === "undefined"
              ? null
              : new URLSearchParams(window.location.search).get("source") ??
                new URLSearchParams(window.location.search).get("camera");
          const requestedSource = findPlayableSourceByReference(
            enabledSources,
            requestedReference,
          );
          const initialSources = requestedSource
            ? [
                requestedSource,
                ...enabledSources.filter((source) => source.key !== requestedSource.key),
              ]
            : enabledSources;

          initialSources.slice(0, 4).forEach((source, index) => {
            initializedSlots[index] = source.key;
          });
          return initializedSlots;
        }

        return nextSlots;
      });
    } catch (error) {
      console.error("Failed to fetch video sources", error);
      setSourceLoadError(
        error instanceof Error ? error.message : "خطا در دریافت منابع ویدیویی",
      );
    } finally {
      if (showLoading) setIsLoadingSources(false);
    }
  }, []);

  useEffect(() => {
    void fetchSources(true);
  }, [fetchSources]);

  useEffect(() => {
    const handleCameraChange = (_event: CameraChangedEvent) => {
      if (sourceRefreshTimerRef.current) {
        clearTimeout(sourceRefreshTimerRef.current);
      }
      sourceRefreshTimerRef.current = setTimeout(() => {
        sourceRefreshTimerRef.current = null;
        void fetchSources(false);
      }, 250);
    };

    const unsubscribe =
      websocketManager.subscribeToCameraChanges(handleCameraChange);

    return () => {
      unsubscribe();
      if (sourceRefreshTimerRef.current) {
        clearTimeout(sourceRefreshTimerRef.current);
        sourceRefreshTimerRef.current = null;
      }
    };
  }, [fetchSources]);

  const availableSources = sources.filter((source) => source.enabled);
  const normalizedSearchQuery = searchQuery.trim().toLocaleLowerCase();
  const filteredSources = availableSources.filter((source) => {
    const searchableText = `${source.name} ${playableSourceTypeLabel(source.type)} ${source.sourceUri}`.toLocaleLowerCase();
    return searchableText.includes(normalizedSearchQuery);
  });

  const assignedSourceKeys = gridSlots.filter(
    (sourceKey): sourceKey is string => sourceKey !== null,
  );

  // ─── Drag and Drop Handlers ──────────────────────────────

  const handleDragStart = (event: React.DragEvent, sourceKey: string) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", sourceKey);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const target = event.currentTarget as HTMLElement;
    target.style.background =
      theme === "dark"
        ? "rgba(var(--accent-rgb), 0.15)"
        : "rgba(var(--accent-rgb), 0.08)";
    target.style.borderColor = "rgba(var(--accent-rgb), 0.6)";
    target.style.transform = "scale(1.02)";
  };

  const handleDragLeave = (event: React.DragEvent) => {
    const target = event.currentTarget as HTMLElement;
    const index = parseInt(target.getAttribute("data-index") || "0");
    const sourceKey = gridSlots[index];
    target.style.background =
      sourceKey === null
        ? theme === "dark"
          ? "rgba(255,255,255,0.02)"
          : "rgba(0,0,0,0.02)"
        : "rgba(15, 15, 26, 0.8)";
    target.style.borderColor =
      sourceKey === null
        ? theme === "dark"
          ? "rgba(255,255,255,0.1)"
          : "rgba(0,0,0,0.1)"
        : "transparent";
    target.style.transform = "scale(1)";
  };

  const handleDrop = (event: React.DragEvent, slotIndex: number) => {
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.style.background = "";
    target.style.borderColor = "";
    target.style.transform = "scale(1)";

    const sourceKey = event.dataTransfer.getData("text/plain").trim();
    if (!sourceKey || !availableSources.some((source) => source.key === sourceKey)) {
      return;
    }

    const newSlots = [...gridSlots];
    const existingIndex = newSlots.indexOf(sourceKey);
    if (existingIndex !== -1 && existingIndex !== slotIndex) {
      newSlots[existingIndex] = null;
    }

    const targetSource = newSlots[slotIndex];
    if (targetSource !== null && targetSource !== sourceKey) {
      if (existingIndex !== -1) {
        newSlots[existingIndex] = targetSource;
      } else {
        const emptyIndex = newSlots.findIndex(
          (slot, index) => slot === null && index !== slotIndex,
        );
        if (emptyIndex !== -1) newSlots[emptyIndex] = targetSource;
      }
    }

    newSlots[slotIndex] = sourceKey;
    setGridSlots(newSlots);
  };

  const clearSlot = (index: number) => {
    const newSlots = [...gridSlots];
    newSlots[index] = null;
    setGridSlots(newSlots);
  };

  const removeSourceFromGrid = (sourceKey: string) => {
    setGridSlots((currentSlots) =>
      currentSlots.map((slot) => (slot === sourceKey ? null : slot)),
    );
  };

  const addSourceToGrid = (sourceKey: string) => {
    const newSlots = [...gridSlots];
    const emptyIndex = newSlots.findIndex((slot) => slot === null);
    if (emptyIndex !== -1) {
      const existingIndex = newSlots.indexOf(sourceKey);
      if (existingIndex !== -1) newSlots[existingIndex] = null;
      newSlots[emptyIndex] = sourceKey;
      setGridSlots(newSlots);
    } else {
      void alertInfo("تمام اسلات‌ها پر هستند. لطفاً یک اسلات را خالی کنید.");
    }
  };

  const glassStyle = {
    background: theme === "dark" ? "rgba(16, 18, 27, 0.8)" : "rgba(255, 255, 255, 0.8)",
    backdropFilter: "blur(20px)",
    border: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.05)",
  };

  const sidebarStyle = {
    background: theme === "dark" ? "rgba(16, 18, 27, 0.95)" : "rgba(255, 255, 255, 0.95)",
    backdropFilter: "blur(20px)",
    borderRight: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.05)", // Right border for left sidebar
  };

  return (
    <Layout title="🎥 دیوار ویدیویی" subtitle="مدیریت و مشاهده زنده دوربین‌ها و ویدئوهای ثابت" showHeader={true} showFooter={true}>
      <div style={{ display: "flex", height: "100%", gap: "16px", position: "relative" }}>
        {/* Left Sidebar - Video Source List */}
        {isSidebarOpen && (
          <div
            style={{
              ...sidebarStyle,
              width: "320px",
              flexShrink: 0,
              borderRadius: "16px",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              height: "100%",
              maxHeight: "100%",
            }}
          >
            {/* Sidebar Header */}
            <div
              style={{
                padding: "16px",
                borderBottom: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.1)",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <h3
                  style={{
                    fontSize: "1rem",
                    fontWeight: "700",
                    color: theme === "dark" ? "#e2e8f0" : "#1e293b",
                    margin: 0,
                  }}
                >
                  🎥 منابع ویدیویی
                </h3>
                <span
                  style={{
                    fontSize: "var(--app-font-size-xs)",
                    color: theme === "dark" ? "#94a3b8" : "#64748b",
                    background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
                    padding: "2px 10px",
                    borderRadius: "12px",
                  }}
                >
                  {availableSources.length} عدد
                </span>
              </div>

              {/* Search */}
              <div style={{ position: "relative" }}>
                <span
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: theme === "dark" ? "#64748b" : "#94a3b8",
                  }}
                >
                  🔍
                </span>
                <input
                  type="text"
                  placeholder="جستجوی دوربین یا ویدئو..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 36px 8px 12px",
                    background: theme === "dark" ? "rgba(0, 0, 0, 0.3)" : "rgba(0, 0, 0, 0.05)",
                    border: `1px solid ${theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
                    borderRadius: "10px",
                    color: theme === "dark" ? "#e2e8f0" : "#1e293b",
                    fontSize: "0.85rem",
                    outline: "none",
                    transition: "all 0.2s ease",
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = "rgba(var(--accent-rgb), 0.5)";
                    e.currentTarget.style.boxShadow = "0 0 0 3px rgba(var(--accent-rgb), 0.1)";
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: "8px",
                  fontSize: "var(--app-font-size-sm)",
                  color: theme === "dark" ? "#94a3b8" : "#64748b",
                }}
              >
                <span>{assignedSourceKeys.length} منبع در دیوار</span>
                <span>اسلات‌های خالی: {Math.max(0, gridLayout - gridSlots.slice(0, gridLayout).filter((sourceKey) => sourceKey !== null).length)}</span>
              </div>
            </div>

            {/* Video Source List - Scrollable */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "8px",
                minHeight: 0,
              }}
            >
              {!isLoadingSources && sourceLoadError && availableSources.length > 0 && (
                <div
                  style={{
                    margin: "0 0 8px",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    background: "rgba(245, 158, 11, 0.12)",
                    border: "1px solid rgba(245, 158, 11, 0.3)",
                    color: theme === "dark" ? "#fcd34d" : "#b45309",
                    fontSize: "var(--app-font-size-sm)",
                    lineHeight: 1.7,
                  }}
                >
                  بخشی از منابع همگام نشد: {sourceLoadError}
                </div>
              )}
              {isLoadingSources ? (
                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    color: theme === "dark" ? "#64748b" : "#94a3b8",
                  }}
                >
                  <div style={{ fontSize: "2rem", marginBottom: "10px" }}>⏳</div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "500" }}>در حال دریافت منابع ویدیویی…</div>
                </div>
              ) : sourceLoadError && availableSources.length === 0 ? (
                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    color: "#ef4444",
                  }}
                >
                  <div style={{ fontSize: "2rem", marginBottom: "10px" }}>⚠️</div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "500", marginBottom: "12px" }}>{sourceLoadError}</div>
                  <button
                    type="button"
                    onClick={() => void fetchSources(true)}
                    style={{
                      border: "none",
                      borderRadius: "8px",
                      padding: "6px 12px",
                      background: "var(--accent)",
                      color: "white",
                      cursor: "pointer",
                    }}
                  >
                    تلاش مجدد
                  </button>
                </div>
              ) : filteredSources.length === 0 ? (
                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    color: theme === "dark" ? "#64748b" : "#94a3b8",
                  }}
                >
                  <div style={{ fontSize: "2.5rem", marginBottom: "10px", opacity: 0.5 }}>🔍</div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "500" }}>دوربین یا ویدئویی یافت نشد</div>
                </div>
              ) : (
                filteredSources.map((source) => {
                  const sourceKey = source.key;
                  const isAssigned = assignedSourceKeys.includes(sourceKey);
                  const slotIndex = isAssigned ? gridSlots.indexOf(sourceKey) : -1;

                  return (
                    <div
                      key={source.key}
                      draggable={true}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", String(sourceKey));
                        handleDragStart(e, sourceKey);
                      }}
                      onClick={() => {
                        if (isAssigned) {
                          removeSourceFromGrid(sourceKey);
                        } else {
                          addSourceToGrid(sourceKey);
                        }
                      }}
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        marginBottom: "4px",
                        background: isAssigned ? (theme === "dark" ? "rgba(16, 185, 129, 0.15)" : "rgba(16, 185, 129, 0.1)") : theme === "dark" ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.02)",
                        border: isAssigned ? `1px solid ${theme === "dark" ? "rgba(16, 185, 129, 0.3)" : "rgba(16, 185, 129, 0.3)"}` : `1px solid ${theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"}`,
                        cursor: "grab",
                        transition: "all 0.2s ease",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = isAssigned ? (theme === "dark" ? "rgba(16, 185, 129, 0.25)" : "rgba(16, 185, 129, 0.15)") : theme === "dark" ? "rgba(var(--accent-rgb), 0.1)" : "rgba(var(--accent-rgb), 0.05)";
                        e.currentTarget.style.transform = "translateX(-3px)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = isAssigned ? (theme === "dark" ? "rgba(16, 185, 129, 0.15)" : "rgba(16, 185, 129, 0.1)") : theme === "dark" ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.02)";
                        e.currentTarget.style.transform = "translateX(0)";
                      }}
                    >
                      {/* Drag Handle */}
                      <div
                        style={{
                          cursor: "grab",
                          color: theme === "dark" ? "#64748b" : "#94a3b8",
                          fontSize: "1rem",
                          padding: "2px",
                          userSelect: "none",
                        }}
                      >
                        ⋮⋮
                      </div>

                      {/* Status Icon */}
                      <div
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "8px",
                          background: isAssigned ? "linear-gradient(135deg, #10b981, #059669)" : "linear-gradient(135deg, rgba(var(--accent-rgb), 0.2), rgba(var(--accent-rgb), 0.1))",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "1rem",
                          flexShrink: 0,
                        }}
                      >
                        {isAssigned ? "✓" : source.type === "camera" ? "📹" : "🎞️"}
                      </div>

                      {/* Source Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: "600",
                            fontSize: "0.85rem",
                            color: isAssigned ? (theme === "dark" ? "#6ee7b7" : "#059669") : theme === "dark" ? "#e2e8f0" : "#1e293b",
                            marginBottom: "2px",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {source.name}
                        </div>
                        <div
                          style={{
                            fontSize: "var(--app-font-size-sm)",
                            color: theme === "dark" ? "#94a3b8" : "#64748b",
                          }}
                        >
                          {isAssigned
                            ? `اسلات #${slotIndex + 1}`
                            : `${playableSourceTypeLabel(source.type)} · ${
                                source.tasks.length > 0
                                  ? source.tasks.join("، ")
                                  : "پخش بدون پردازش"
                              }`}
                        </div>
                      </div>

                      {/* Action button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isAssigned) {
                            removeSourceFromGrid(sourceKey);
                          } else {
                            addSourceToGrid(sourceKey);
                          }
                        }}
                        style={{
                          padding: "4px 10px",
                          borderRadius: "6px",
                          border: "none",
                          background: isAssigned ? "rgba(239, 68, 68, 0.15)" : "rgba(var(--accent-rgb), 0.15)",
                          color: isAssigned ? "#ef4444" : "var(--accent)",
                          cursor: "pointer",
                          fontSize: "var(--app-font-size-xs)",
                          fontWeight: "600",
                          transition: "all 0.2s ease",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "scale(1.05)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "scale(1)";
                        }}
                      >
                        {isAssigned ? "✕ حذف" : "➕ افزودن"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sidebar Footer */}
            <div
              style={{
                padding: "12px 16px",
                borderTop: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.1)",
                flexShrink: 0,
                fontSize: "var(--app-font-size-sm)",
                color: theme === "dark" ? "#94a3b8" : "#64748b",
                textAlign: "center",
              }}
            >
              💡 برای افزودن، بکشید یا کلیک کنید
            </div>
          </div>
        )}

        {/* Main Content - Video Grid (on the right) */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "16px", minWidth: 0 }}>
          {/* Top Controls */}
          <div style={{ ...glassStyle, borderRadius: "16px", padding: "12px 16px", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", flexShrink: 0 }}>
            {/* Layout Toggles */}
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <span
                style={{
                  color: theme === "dark" ? "#94a3b8" : "#64748b",
                  fontSize: "var(--app-font-size-sm)",
                  fontWeight: "600",
                  whiteSpace: "nowrap",
                  marginRight: "4px",
                }}
              >
                چیدمان:
              </span>
              {([1, 4, 9, 16] as const).map((size) => {
                const isActive = gridLayout === size;
                return (
                  <button
                    key={size}
                    onClick={() => setGridLayout(size)}
                    title={`${Math.sqrt(size)}×${Math.sqrt(size)} Grid`}
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "10px",
                      border: isActive ? "1px solid rgba(var(--accent-rgb), 0.5)" : `1px solid ${theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: isActive ? "var(--accent-gradient)" : theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                      transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
                      boxShadow: isActive ? "0 4px 14px rgba(var(--accent-rgb), 0.4), inset 0 1px 0 rgba(255,255,255,0.2)" : "none",
                      transform: isActive ? "scale(1.05)" : "scale(1)",
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = theme === "dark" ? "rgba(var(--accent-rgb), 0.15)" : "rgba(var(--accent-rgb), 0.08)";
                        e.currentTarget.style.transform = "scale(1.05)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)";
                        e.currentTarget.style.transform = "scale(1)";
                      }
                    }}
                  >
                    <GridIcon size={size} isActive={isActive} color={theme === "dark" ? "#94a3b8" : "#64748b"} activeColor="#ffffff" />
                  </button>
                );
              })}
            </div>

            <div style={{ flex: 1 }} />

            {/* Sidebar Toggle Button */}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              style={{
                padding: "8px 14px",
                background: isSidebarOpen ? (theme === "dark" ? "rgba(var(--accent-rgb), 0.2)" : "rgba(var(--accent-rgb), 0.1)") : theme === "dark" ? "rgba(16, 185, 129, 0.2)" : "rgba(16, 185, 129, 0.1)",
                border: `1px solid ${isSidebarOpen ? (theme === "dark" ? "rgba(var(--accent-rgb), 0.3)" : "rgba(var(--accent-rgb), 0.3)") : theme === "dark" ? "rgba(16, 185, 129, 0.3)" : "rgba(16, 185, 129, 0.3)"}`,
                borderRadius: "10px",
                cursor: "pointer",
                color: isSidebarOpen ? ("var(--accent)") : theme === "dark" ? "#6ee7b7" : "#059669",
                fontSize: "0.85rem",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.3s ease",
              }}
            >
              {isSidebarOpen ? "◀ بستن لیست" : "▶ باز کردن لیست"}
              <span style={{ fontSize: "1rem" }}>{isSidebarOpen ? "📋" : "📹"}</span>
            </button>
          </div>

          {/* Video Grid */}
          <div
            style={{
              flex: 1,
              display: "grid",
              gridTemplateColumns: `repeat(${Math.sqrt(gridLayout)}, 1fr)`,
              gridTemplateRows: `repeat(${Math.sqrt(gridLayout)}, 1fr)`,
              gap: "12px",
              minHeight: 0,
            }}
          >
            {Array.from({ length: gridLayout }).map((_, index) => {
              const sourceKey = gridSlots[index];
              const source = sourceKey !== null ? availableSources.find((item) => item.key === sourceKey) : null;

              return (
                <div
                  key={index}
                  className="video-slot"
                  data-index={index}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  style={{
                    position: "relative",
                    borderRadius: "12px",
                    overflow: "hidden",
                    border: sourceKey === null ? `2px dashed ${theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}` : "2px solid transparent",
                    background: sourceKey === null ? (theme === "dark" ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)") : "rgba(15, 15, 26, 0.8)",
                    transition: "all 0.3s ease",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {sourceKey !== null && source ? (
                    <VideoPlayer
                      sourceId={source.runtimeSourceId}
                      sourceKey={source.key}
                      title={source.name}
                      isSpotlight={gridLayout === 1}
                      onRemove={() => clearSlot(index)}
                    />
                  ) : (
                    <div style={{ color: theme === "dark" ? "#475569" : "#94a3b8", textAlign: "center", fontSize: "0.85rem", pointerEvents: "none" }}>
                      <div style={{ fontSize: "2rem", marginBottom: "8px", opacity: 0.5 }}>📥</div>
                      <p>منبع ویدیویی را اینجا رها کنید</p>
                      <p style={{ fontSize: "var(--app-font-size-xs)", marginTop: "4px", opacity: 0.7 }}>اسلات #{index + 1}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}
