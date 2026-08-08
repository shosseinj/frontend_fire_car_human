"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import VideoPlayer from "../components/video/VideoPlayer";
import NormalVideoPlayer from "../components/video/NormalVideoPlayer";
import { useTheme } from "../providers/ThemeProvider";
import type { SourceVideoRecord } from "../types/videoSource";
import { fetchSourceVideoRecords } from "../services/sourceVideoApi";

// Inline Grid Icon renderer
function GridIcon({ size, isActive, color, activeColor }: { size: number; isActive: boolean; color: string; activeColor: string }) {
  const cols = Math.sqrt(size);
  const cellSize = cols >= 8 ? 2 : size > 16 ? 3 : size === 16 ? 4 : 5;
  const gap = cols >= 5 ? 1 : size === 16 ? 1.5 : 2;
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

const getLayoutForVideoCount = (count: number) => {
  const side = Math.max(1, Math.ceil(Math.sqrt(Math.max(1, count))));
  return side * side;
};

const getLayoutOptions = (cameraCount: number, currentLayout: number) => {
  const maxSide = Math.max(4, Math.ceil(Math.sqrt(Math.max(cameraCount, currentLayout, 1))));
  return Array.from({ length: maxSide }, (_, index) => (index + 1) ** 2);
};

export function NormalVideoWallView() {
  const { theme } = useTheme();
  const [cameras, setCameras] = useState<SourceVideoRecord[]>([]);
  const [gridLayout, setGridLayout] = useState(4);
  const [gridSlots, setGridSlots] = useState<(number | null)[]>(Array(16).fill(null));
  const [searchQuery, setSearchQuery] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoadingCameras, setIsLoadingCameras] = useState(true);
  const [cameraLoadError, setCameraLoadError] = useState<string | null>(null);
  const [normalStreamBackend, setNormalStreamBackend] = useState<"gpu" | "fall back">("gpu");
  const hasInitializedGridRef = useRef(false);
  const activeCameraRequestRef = useRef<AbortController | null>(null);

  const fetchCameras = useCallback(async (showLoading = false) => {
    activeCameraRequestRef.current?.abort();
    const controller = new AbortController();
    activeCameraRequestRef.current = controller;
    if (showLoading) setIsLoadingCameras(true);

    try {
      const nextCameras = await fetchSourceVideoRecords({
        cache: "no-store",
        signal: controller.signal,
      });
      // The normal wall is a playback view, not an AI-task view. Keep every
      // registered source (camera + static video, including tasks=[] play-only).
      const simpleCameras = nextCameras;
      const enabledCameras = simpleCameras.filter((camera) => camera.enabled);
      const enabledCameraIds = new Set(enabledCameras.map((camera) => camera.id));
      const shouldInitializeGrid = !hasInitializedGridRef.current;
      hasInitializedGridRef.current = true;

      setCameras(simpleCameras);
      setCameraLoadError(null);
      setGridSlots((previousSlots) => {
        const nextSlots = previousSlots.map((cameraId) => (cameraId !== null && enabledCameraIds.has(cameraId) ? cameraId : null));

        const gridIsEmpty = nextSlots.every((slot) => slot === null);
        if (shouldInitializeGrid && gridIsEmpty) {
          const initializedSlots: (number | null)[] = [...nextSlots];
          enabledCameras.slice(0, 4).forEach((camera, index) => {
            initializedSlots[index] = camera.id;
          });
          return initializedSlots;
        }

        return nextSlots;
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Failed to fetch cameras", error);
      setCameraLoadError("خطا در دریافت منابع ویدیویی");
    } finally {
      if (activeCameraRequestRef.current === controller) {
        activeCameraRequestRef.current = null;
        if (showLoading) setIsLoadingCameras(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchCameras(true);
    return () => activeCameraRequestRef.current?.abort();
  }, [fetchCameras]);


  useEffect(() => {
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") void fetchCameras(false);
    }, 15_000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void fetchCameras(false);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(refreshInterval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchCameras]);

  const availableCameras = useMemo(() => cameras.filter((camera) => camera.enabled), [cameras]);
  const normalizedSearchQuery = searchQuery.trim().toLocaleLowerCase("fa");
  const filteredCameras = useMemo(() => availableCameras.filter((camera) => camera.name.toLocaleLowerCase("fa").includes(normalizedSearchQuery)), [availableCameras, normalizedSearchQuery]);

  const assignedCameraIds = useMemo(() => gridSlots.slice(0, gridLayout).filter((cameraId): cameraId is number => cameraId !== null), [gridLayout, gridSlots]);

  const gridSideCount = Math.max(1, Math.ceil(Math.sqrt(gridLayout)));
  const gridGap = gridLayout >= 25 ? 4 : gridLayout >= 16 ? 5 : gridLayout >= 9 ? 6 : 8;
  const layoutOptions = getLayoutOptions(availableCameras.length, gridLayout);

  // ─── Drag and Drop Handlers ──────────────────────────────

  const handleDragStart = (e: React.DragEvent, cameraId: number) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(cameraId));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const target = e.currentTarget as HTMLElement;
    target.style.background = theme === "dark" ? "rgba(var(--accent-rgb), 0.15)" : "rgba(var(--accent-rgb), 0.08)";
    target.style.borderColor = "rgba(var(--accent-rgb), 0.6)";
    target.style.transform = "scale(1.02)";
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement;
    const index = parseInt(target.getAttribute("data-index") || "0");
    const cameraId = gridSlots[index];
    target.style.background = cameraId === null ? (theme === "dark" ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)") : "rgba(15, 15, 26, 0.8)";
    target.style.borderColor = cameraId === null ? (theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)") : "transparent";
    target.style.transform = "scale(1)";
  };

  const handleDrop = (e: React.DragEvent, slotIndex: number) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.style.background = "";
    target.style.borderColor = "";
    target.style.transform = "scale(1)";

    const dragData = e.dataTransfer.getData("text/plain");
    if (!dragData) return;

    const cameraId = Number(dragData);
    if (!Number.isInteger(cameraId) || cameraId <= 0) return;
    if (!availableCameras.some((camera) => camera.id === cameraId)) return;
    if (slotIndex < 0 || slotIndex >= gridLayout) return;

    setGridSlots((previousSlots) => {
      const nextSlots = [...previousSlots];
      const visibleSlots = nextSlots.slice(0, gridLayout);
      const existingIndex = visibleSlots.indexOf(cameraId);
      const targetCameraId = nextSlots[slotIndex];

      // Dragging an already active camera onto another slot swaps the two slots.
      if (existingIndex !== -1 && existingIndex !== slotIndex) {
        nextSlots[existingIndex] = targetCameraId;
      }

      // Dragging a new camera onto an occupied slot replaces that camera.
      nextSlots[slotIndex] = cameraId;

      // No camera may remain active outside the selected layout capacity.
      for (let index = gridLayout; index < nextSlots.length; index += 1) {
        nextSlots[index] = null;
      }

      return nextSlots;
    });
  };

  const clearSlot = (index: number) => {
    if (index < 0 || index >= gridLayout) return;

    setGridSlots((previousSlots) => {
      const nextSlots = [...previousSlots];
      nextSlots[index] = null;
      return nextSlots;
    });
  };

  const removeCameraFromGrid = (cameraId: number) => {
    setGridSlots((previousSlots) => previousSlots.map((slotCameraId, index) => (index < gridLayout && slotCameraId === cameraId ? null : slotCameraId)));
  };

  const addCameraToGrid = (cameraId: number) => {
    setGridSlots((previousSlots) => {
      const nextSlots = [...previousSlots];
      const visibleSlots = nextSlots.slice(0, gridLayout);
      const existingIndex = visibleSlots.indexOf(cameraId);

      if (existingIndex !== -1) {
        return nextSlots;
      }

      const emptyIndex = visibleSlots.findIndex((slotCameraId) => slotCameraId === null);

      if (emptyIndex !== -1) {
        nextSlots[emptyIndex] = cameraId;
      } else {
        // When the layout is full, the newly selected camera replaces
        // the last visible slot. In the 1-camera layout this replaces slot #1.
        nextSlots[gridLayout - 1] = cameraId;
      }

      // Keep the number of active cameras strictly limited to gridLayout.
      for (let index = gridLayout; index < nextSlots.length; index += 1) {
        nextSlots[index] = null;
      }

      return nextSlots;
    });
  };

  const handleGridLayoutChange = (nextLayout: number) => {
    setGridLayout(nextLayout);
    setGridSlots((previousSlots) => {
      const nextLength = Math.max(16, nextLayout, previousSlots.length);
      return Array.from({ length: nextLength }, (_, index) =>
        index < nextLayout ? (previousSlots[index] ?? null) : null,
      );
    });
  };

  const handleAutoArrangeVideos = () => {
    const nextLayout = getLayoutForVideoCount(availableCameras.length);
    const nextLength = Math.max(16, nextLayout);
    const nextSlots: (number | null)[] = Array(nextLength).fill(null);
    availableCameras.forEach((camera, index) => {
      if (index < nextLayout) nextSlots[index] = camera.id;
    });
    setGridLayout(nextLayout);
    setGridSlots(nextSlots);
    if (availableCameras.length > 0) setIsSidebarOpen(false);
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

  const content = (
    <>
      <div style={{ display: "flex", height: "100%", minHeight: 0, gap: "10px", position: "relative", overflow: "hidden" }}>
        {/* Left Sidebar - Camera List */}
        {isSidebarOpen && (
          <div
            style={{
              ...sidebarStyle,
              width: "280px",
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
                  📹 منابع تصویری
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
                  {availableCameras.length} عدد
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
                  placeholder="جستجوی منبع تصویری..."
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
                <span>{assignedCameraIds.length} منبع در دیوار</span>
                <span>اسلات‌های خالی: {Math.max(0, gridLayout - gridSlots.slice(0, gridLayout).filter((cameraId) => cameraId !== null).length)}</span>
              </div>
            </div>

            {/* Camera List - Scrollable */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "8px",
                minHeight: 0,
              }}
            >
              {isLoadingCameras ? (
                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    color: theme === "dark" ? "#64748b" : "#94a3b8",
                  }}
                >
                  <div style={{ fontSize: "2rem", marginBottom: "10px" }}>⏳</div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "500" }}>در حال دریافت منابع تصویری…</div>
                </div>
              ) : cameraLoadError && availableCameras.length === 0 ? (
                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    color: "#ef4444",
                  }}
                >
                  <div style={{ fontSize: "2rem", marginBottom: "10px" }}>⚠️</div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "500", marginBottom: "12px" }}>{cameraLoadError}</div>
                  <button
                    type="button"
                    onClick={() => void fetchCameras(true)}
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
              ) : filteredCameras.length === 0 ? (
                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    color: theme === "dark" ? "#64748b" : "#94a3b8",
                  }}
                >
                  <div style={{ fontSize: "2.5rem", marginBottom: "10px", opacity: 0.5 }}>🔍</div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "500" }}>منبع تصویری یافت نشد</div>
                </div>
              ) : (
                filteredCameras.map((camera) => {
                  const cameraId = camera.id;
                  const isAssigned = assignedCameraIds.includes(cameraId);
                  const slotIndex = isAssigned ? gridSlots.indexOf(cameraId) : -1;

                  return (
                    <div
                      key={camera.id}
                      draggable={true}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", String(cameraId));
                        handleDragStart(e, cameraId);
                      }}
                      onClick={() => {
                        if (isAssigned) {
                          removeCameraFromGrid(cameraId);
                        } else {
                          addCameraToGrid(cameraId);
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
                        {isAssigned ? "✓" : "🎥"}
                      </div>

                      {/* Camera Info */}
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
                          {camera.name}
                        </div>
                        <div
                          style={{
                            fontSize: "var(--app-font-size-sm)",
                            color: theme === "dark" ? "#94a3b8" : "#64748b",
                          }}
                        >
                          {isAssigned ? `اسلات #${slotIndex + 1}` : camera.tasks.length > 0 ? camera.tasks.join("، ") : "پخش بدون پردازش"}
                        </div>
                      </div>

                      {/* Action button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isAssigned) {
                            removeCameraFromGrid(cameraId);
                          } else {
                            addCameraToGrid(cameraId);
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
              💡 برای افزودن منبع، بکشید یا کلیک کنید
            </div>
          </div>
        )}

        {/* Main Content - Video Grid (on the right) */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px", minWidth: 0, minHeight: 0, overflow: "hidden" }}>
          {/* Top Controls */}
          <div style={{ ...glassStyle, borderRadius: "12px", padding: "8px 10px", display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", flexShrink: 0 }}>
            {/* Layout Toggles */}
            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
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
              {layoutOptions.map((size) => {
                const isActive = gridLayout === size;
                return (
                  <button
                    key={size}
                    onClick={() => handleGridLayoutChange(size)}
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

            <button
              type="button"
              onClick={handleAutoArrangeVideos}
              disabled={availableCameras.length === 0}
              title="همه ویدیوهای فعال را در کوچک‌ترین چیدمان مناسب قرار می‌دهد"
              style={{
                minHeight: "38px",
                padding: "7px 13px",
                borderRadius: "10px",
                border: "1px solid rgba(var(--accent-rgb), 0.34)",
                background: "rgba(var(--accent-rgb), 0.11)",
                color: "var(--accent)",
                cursor: availableCameras.length === 0 ? "not-allowed" : "pointer",
                fontSize: "0.8rem",
                fontWeight: 800,
                opacity: availableCameras.length === 0 ? 0.5 : 1,
                whiteSpace: "nowrap",
              }}
            >
              ✨ چیدن خودکار ویدیوها
            </button>

            <div
              role="group"
              aria-label="روش پخش ویدیوی عادی"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "4px",
                borderRadius: "10px",
                border: `1px solid ${theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
                background: theme === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.025)",
              }}
            >
              {(
                [
                  ["gpu", "⚡ GPU", "پیش‌فرض؛ Live Branch بدون AI"],
                  ["fall back", "🖥️ Fall back", "جایگزین؛ WebSocket بدون AI"],
                ] as const
              ).map(([mode, label, title]) => {
                const active = normalStreamBackend === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setNormalStreamBackend(mode)}
                    title={title}
                    style={{
                      minHeight: "34px",
                      padding: "6px 11px",
                      borderRadius: "8px",
                      border: active ? "1px solid rgba(var(--accent-rgb), 0.45)" : "1px solid transparent",
                      background: active ? "var(--accent-gradient)" : "transparent",
                      color: active ? "#fff" : theme === "dark" ? "#cbd5e1" : "#475569",
                      cursor: "pointer",
                      fontSize: "0.78rem",
                      fontWeight: 800,
                      boxShadow: active ? "0 4px 12px rgba(var(--accent-rgb), 0.25)" : "none",
                    }}
                  >
                    {label}
                    {mode === "gpu" ? " · پیش‌فرض" : " · جایگزین"}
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
                color: isSidebarOpen ? "var(--accent)" : theme === "dark" ? "#6ee7b7" : "#059669",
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
              gridTemplateColumns: `repeat(${gridSideCount}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${gridSideCount}, minmax(0, 1fr))`,
              justifyContent: "stretch",
              alignContent: "stretch",
              gap: `${gridGap}px`,
              minHeight: 0,
              minWidth: 0,
              overflow: "hidden",
            }}
          >
            {Array.from({ length: gridLayout }).map((_, index) => {
              const cameraId = gridSlots[index];
              const camera = cameraId !== null ? availableCameras.find((camera) => camera.id === cameraId) : null;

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
                    boxSizing: "border-box",
                    width: "100%",
                    height: "100%",
                    minWidth: 0,
                    minHeight: 0,
                    borderRadius: "12px",
                    overflow: "hidden",
                    border: cameraId === null ? `2px dashed ${theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}` : "2px solid transparent",
                    background: cameraId === null ? (theme === "dark" ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)") : "rgba(15, 15, 26, 0.8)",
                    transition: "all 0.3s ease",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {cameraId !== null && camera ? (
                    <div
                      className={`square-video-content layout-${gridLayout}`}
                      style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        overflow: "hidden",
                      }}
                    >
                      {normalStreamBackend === "gpu" ? (
                        <>
                          <NormalVideoPlayer sourceUri={camera.source_id} title={camera.name} isSpotlight={gridLayout === 1} />
                          <button
                            type="button"
                            className="gpu-slot-remove"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              clearSlot(index);
                            }}
                            aria-label={`حذف ${camera.name} از دیوار ویدیویی`}
                            title="حذف از اسلات"
                          >
                            ×
                          </button>
                        </>
                      ) : (
                        <VideoPlayer streamMode="simple" routeBase="/simple-video-wall" cameraId={camera.source_id} title={camera.name} isSpotlight={gridLayout === 1} onRemove={() => clearSlot(index)} />
                      )}
                    </div>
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

      <style jsx global>{`
        .square-video-content,
        .square-video-content > :first-child {
          width: 100% !important;
          height: 100% !important;
          min-width: 0 !important;
          min-height: 0 !important;
        }

        .gpu-slot-remove {
          position: absolute !important;
          top: 5px !important;
          right: 5px !important;
          z-index: 20 !important;
          display: grid !important;
          place-items: center !important;
          width: 22px !important;
          height: 22px !important;
          min-width: 22px !important;
          min-height: 22px !important;
          padding: 0 !important;
          border: 1px solid rgba(255, 255, 255, 0.14) !important;
          border-radius: 6px !important;
          background: rgba(2, 6, 23, 0.54) !important;
          color: rgba(255, 255, 255, 0.88) !important;
          font:
            700 15px/1 Arial,
            sans-serif !important;
          cursor: pointer !important;
          opacity: 0.68;
          backdrop-filter: blur(5px);
          transition:
            opacity 140ms ease,
            background 140ms ease,
            transform 140ms ease;
        }

        .gpu-slot-remove:hover,
        .gpu-slot-remove:focus-visible {
          opacity: 1;
          background: rgba(220, 38, 38, 0.88) !important;
          transform: scale(1.04);
          outline: none;
        }

        .square-video-content video,
        .square-video-content canvas,
        .square-video-content img {
          width: 100% !important;
          height: 100% !important;
          object-fit: contain !important;
        }
      `}</style>
    </>
  );

  return content;
}
