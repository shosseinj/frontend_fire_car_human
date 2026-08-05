"use client";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useVideoStream, type VideoStreamMode } from "../hooks/useVideoStream";
import { useTheme } from "../../providers/ThemeProvider";

interface VideoPlayerProps {
  cameraId: string;
  title: string;
  compact?: boolean;
  isSpotlight?: boolean;
  onClick?: () => void;
  onRemove?: () => void; // NEW: callback to remove from grid
  hideHeader?: boolean;
  streamMode?: VideoStreamMode;
  routeBase?: string;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
}

function VideoPlayer({ cameraId, title, compact = false, isSpotlight = false, onClick, onRemove, hideHeader = false, streamMode = "ai", routeBase = "/videos" }: VideoPlayerProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const previousUrlRef = useRef<string | null>(null);
  const [hasReceivedFrame, setHasReceivedFrame] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0 });
  const { isConnected, isLoading, error, fps, frame, reconnect } = useVideoStream(cameraId, streamMode);
  const { theme } = useTheme();

  // Reset the displayed image when the selected camera changes.
  useEffect(() => {
    setHasReceivedFrame(false);
    if (imgRef.current) {
      imgRef.current.removeAttribute("src");
    }
    if (previousUrlRef.current) {
      URL.revokeObjectURL(previousUrlRef.current);
      previousUrlRef.current = null;
    }
  }, [cameraId]);

  // Render only frames routed to this player by the shared WebSocket manager.
  useEffect(() => {
    if (!frame || frame.sourceId !== cameraId || !imgRef.current) return;

    const url = URL.createObjectURL(frame.blob);
    const previousUrl = previousUrlRef.current;
    previousUrlRef.current = url;
    imgRef.current.src = url;
    setHasReceivedFrame(true);

    if (previousUrl) {
      URL.revokeObjectURL(previousUrl);
    }
  }, [cameraId, frame]);

  useEffect(
    () => () => {
      if (previousUrlRef.current) {
        URL.revokeObjectURL(previousUrlRef.current);
        previousUrlRef.current = null;
      }
    },
    [],
  );

  // Listen for fullscreen change events
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu.visible) {
        setContextMenu({ visible: false, x: 0, y: 0 });
      }
    };
    if (contextMenu.visible) {
      document.addEventListener("click", handleClickOutside);
      document.addEventListener("contextmenu", handleClickOutside);
    }
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("contextmenu", handleClickOutside);
    };
  }, [contextMenu.visible]);

  // Close context menu on Escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setContextMenu({ visible: false, x: 0, y: 0 });
        if (document.fullscreenElement) {
          document.exitFullscreen();
        }
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, []);

  // Right-click handler. Use a compact initial estimate, then measure the
  // rendered menu and clamp it precisely inside the viewport.
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const viewportPadding = 12;
    const estimatedWidth = Math.min(280, window.innerWidth - viewportPadding * 2);
    const estimatedHeight = Math.min(onRemove ? 420 : 360, window.innerHeight - viewportPadding * 2);

    let x = e.clientX;
    let y = e.clientY;

    if (x + estimatedWidth + viewportPadding > window.innerWidth) {
      x = e.clientX - estimatedWidth;
    }
    if (y + estimatedHeight + viewportPadding > window.innerHeight) {
      y = window.innerHeight - estimatedHeight - viewportPadding;
    }

    setContextMenu({
      visible: true,
      x: Math.max(viewportPadding, x),
      y: Math.max(viewportPadding, y),
    });
  }, [onRemove]);

  useLayoutEffect(() => {
    if (!contextMenu.visible || !contextMenuRef.current) return;

    const viewportPadding = 12;
    const rect = contextMenuRef.current.getBoundingClientRect();
    let nextX = contextMenu.x;
    let nextY = contextMenu.y;

    if (rect.right > window.innerWidth - viewportPadding) {
      nextX -= rect.right - (window.innerWidth - viewportPadding);
    }
    if (rect.bottom > window.innerHeight - viewportPadding) {
      nextY -= rect.bottom - (window.innerHeight - viewportPadding);
    }
    if (rect.left < viewportPadding) {
      nextX += viewportPadding - rect.left;
    }
    if (rect.top < viewportPadding) {
      nextY += viewportPadding - rect.top;
    }

    nextX = Math.max(viewportPadding, nextX);
    nextY = Math.max(viewportPadding, nextY);

    if (nextX !== contextMenu.x || nextY !== contextMenu.y) {
      setContextMenu((current) => ({ ...current, x: nextX, y: nextY }));
    }
  }, [contextMenu.visible, contextMenu.x, contextMenu.y]);

  useEffect(() => {
    if (!contextMenu.visible) return;

    const closeMenu = () => setContextMenu({ visible: false, x: 0, y: 0 });
    window.addEventListener("resize", closeMenu);
    window.addEventListener("scroll", closeMenu, true);

    return () => {
      window.removeEventListener("resize", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
    };
  }, [contextMenu.visible]);

  // Fullscreen toggle
  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.error("Fullscreen error:", err);
      });
    } else {
      document.exitFullscreen();
    }
  }, []);

  // Double-click handler for fullscreen
  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFullscreen();
  }, [toggleFullscreen]);

  // Open in new tab
  const openInNewTab = useCallback(() => {
    const url = `${window.location.origin}${routeBase}?camera=${encodeURIComponent(cameraId)}`;
    window.open(url, "_blank");
  }, [cameraId, routeBase]);

  // Copy camera link
  const copyCameraLink = useCallback(() => {
    const url = `${window.location.origin}${routeBase}?camera=${encodeURIComponent(cameraId)}`;
    navigator.clipboard.writeText(url).then(() => {
      // Show brief success feedback
      console.log("✅ Link copied:", url);
    });
  }, [cameraId, routeBase]);

  // Download current frame
  const downloadFrame = useCallback(() => {
    if (!imgRef.current || !imgRef.current.src) return;
    const link = document.createElement("a");
    link.href = imgRef.current.src;
    link.download = `${title.replace(/\s+/g, "_")}_${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [title]);

  type MenuAction = "fullscreen" | "download" | "copy" | "open" | "reconnect" | "remove";
  type MenuItem =
    | { divider: true }
    | {
        icon: string;
        label: string;
        shortcut?: string;
        action: MenuAction;
        danger?: boolean;
        disabled?: boolean;
      };

  const handleMenuAction = useCallback((action: MenuAction) => {
    switch (action) {
      case "fullscreen":
        toggleFullscreen();
        break;
      case "download":
        downloadFrame();
        break;
      case "copy":
        copyCameraLink();
        break;
      case "open":
        openInNewTab();
        break;
      case "reconnect":
        reconnect();
        break;
      case "remove":
        onRemove?.();
        break;
    }
  }, [copyCameraLink, downloadFrame, onRemove, openInNewTab, reconnect, toggleFullscreen]);

  const compactStyles = useMemo(
    () => compact
      ? {
          headerPadding: "4px 8px",
          headerFontSize: "10px",
          titleFontSize: "10px",
          aspectRatio: "16/9" as const,
        }
      : {
          headerPadding: "8px 12px",
          headerFontSize: "13px",
          titleFontSize: "13px",
          aspectRatio: "16/9" as const,
        },
    [compact],
  );

  // Context menu items
  const menuItems = useMemo<MenuItem[]>(() => [
    {
      icon: "⛶",
      label: isFullscreen ? "خروج از تمام صفحه" : "تمام صفحه",
      shortcut: "دابل کلیک",
      action: "fullscreen" as const,
      danger: false,
    },
    {
      icon: "🖼️",
      label: "دانلود فریم فعلی",
      shortcut: "",
      action: "download" as const,
      danger: false,
      disabled: !hasReceivedFrame,
    },
    {
      icon: "🔗",
      label: "کپی لینک دوربین",
      shortcut: "",
      action: "copy" as const,
      danger: false,
    },
    {
      icon: "↗️",
      label: "باز کردن در تب جدید",
      shortcut: "",
      action: "open" as const,
      danger: false,
    },
    { divider: true },
    {
      icon: "↻",
      label: "اتصال مجدد",
      shortcut: "",
      action: "reconnect" as const,
      danger: false,
      disabled: isConnected,
    },
    ...(onRemove
      ? [
          { divider: true },
          {
            icon: "✕",
            label: "حذف از گرید",
            shortcut: "",
            action: "remove" as const,
            danger: true,
          },
        ]
      : []),
  ], [hasReceivedFrame, isConnected, isFullscreen, onRemove]);

  return (
    <>
      <div
        ref={containerRef}
        onClick={onClick}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        style={{
          background: "#0f0f1a",
          borderRadius: compact ? "8px" : "10px",
          overflow: "hidden",
          boxShadow: isSpotlight ? "0 8px 32px rgba(0,0,0,0.4), 0 0 0 2px var(--accent)" : "0 2px 6px rgba(0,0,0,0.2)",
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          cursor: onClick ? "pointer" : "default",
          transition: "all 0.3s ease",
          position: "relative",
        }}
      >
        {/* Header */}
        {!hideHeader && (
        <div
          style={{
            background: isSpotlight ? "var(--accent-gradient)" : "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
            padding: compactStyles.headerPadding,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: compactStyles.headerFontSize,
            flexShrink: 0,
          }}
        >
          <span style={{ fontWeight: 500, color: "#fff", fontSize: compactStyles.titleFontSize }}>
            {isSpotlight ? "⭐ " : "📹 "}
            {compact ? title.split("-")[0] : title}
          </span>
          <div style={{ display: "flex", gap: compact ? "4px" : "8px", alignItems: "center" }}>
            {fps > 0 && !compact && <span style={{ fontSize: "var(--app-font-size-sm)", color: "#4ade80" }}>{fps} fps</span>}
            {isFullscreen && !compact && <span style={{ fontSize: "var(--app-font-size-xs)", color: "#fbbf24" }}>⛶</span>}
            <span
              style={{
                fontSize: compact ? "8px" : "10px",
                color: isConnected ? "#4ade80" : error ? "#ef4444" : "#fbbf24",
                background: "rgba(0,0,0,0.4)",
                padding: compact ? "1px 4px" : "2px 6px",
                borderRadius: "12px",
              }}
            >
              {isConnected ? "●" : isLoading ? "●" : "●"}
            </span>
          </div>
        </div>
        )}

        {/* Keep the complete WebSocket frame visible without crop or artificial zoom. */}
        <div
          style={{
            position: "relative",
            background: "#05060b",
            width: "100%",
            height: "100%",
            flex: 1,
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          {!isConnected && !isLoading ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
                background: "#0a0a0f",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: compact ? "20px" : "32px", opacity: 0.5 }}>📷</div>
              {!compact && <div style={{ color: "#64748b", fontSize: "var(--app-font-size-sm)" }}>{error || "اتصال برقرار نیست"}</div>}
              {!compact && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    reconnect();
                  }}
                  style={{
                    padding: "4px 12px",
                    background: "var(--accent)",
                    border: "none",
                    borderRadius: "6px",
                    color: "white",
                    cursor: "pointer",
                    fontSize: "var(--app-font-size-sm)",
                  }}
                >
                  تلاش مجدد
                </button>
              )}
            </div>
          ) : (
            <img
              ref={imgRef}
              alt={title}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "contain",
                objectPosition: "center center",
                transform: "none",
                background: "#05060b",
                userSelect: "none",
                pointerEvents: "none",
              }}
              draggable={false}
            />
          )}

          {/* Loading Spinner */}
          {isLoading && !hasReceivedFrame && (
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: "rgba(0,0,0,0.7)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: compact ? "16px" : "24px",
                  height: compact ? "16px" : "24px",
                  border: `2px solid rgba(255,255,255,0.2)`,
                  borderTopColor: "var(--accent)",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }}
              />
            </div>
          )}

          {/* Fullscreen indicator overlay */}
          {isFullscreen && (
            <div
              style={{
                position: "absolute",
                top: "12px",
                right: "12px",
                background: "rgba(0,0,0,0.7)",
                backdropFilter: "blur(8px)",
                padding: "6px 12px",
                borderRadius: "20px",
                color: "#fbbf24",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                border: "1px solid rgba(251, 191, 36, 0.3)",
                animation: "fadeIn 0.3s ease",
              }}
            >
              <span>⛶</span>
              <span>تمام صفحه</span>
            </div>
          )}
        </div>

        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          @keyframes fadeIn { 
            from { opacity: 0; transform: translateY(-5px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes menuSlideIn {
            from { 
              opacity: 0; 
              transform: scale(0.95) translateY(-5px);
            }
            to { 
              opacity: 1; 
              transform: scale(1) translateY(0);
            }
          }
        `}</style>
      </div>

      {/* Render the menu in document.body so transformed video-wall containers
          cannot clip or offset its fixed positioning. */}
      {contextMenu.visible && typeof document !== "undefined" &&
        createPortal(
        <div
          ref={contextMenuRef}
          role="menu"
          aria-label={`گزینه‌های دوربین ${title}`}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          style={{
            position: "fixed",
            top: `${contextMenu.y}px`,
            left: `${contextMenu.x}px`,
            width: "min(280px, calc(100vw - 24px))",
            maxWidth: "calc(100vw - 24px)",
            maxHeight: "calc(100dvh - 24px)",
            background: theme === "dark" ? "rgba(17, 24, 39, 0.98)" : "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.1)",
            borderRadius: "12px",
            boxShadow: theme === "dark" ? "0 20px 50px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(var(--accent-rgb), 0.1)" : "0 20px 50px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(var(--accent-rgb), 0.1)",
            zIndex: 100000,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            boxSizing: "border-box",
            animation: "menuSlideIn 0.15s ease-out",
            direction: "rtl",
          }}
        >
          {/* Menu Header */}
          <div
            style={{
              padding: "11px 13px",
              flexShrink: 0,
              borderBottom: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.08)",
              background: theme === "dark" ? "linear-gradient(135deg, rgba(var(--accent-rgb), 0.1), transparent)" : "linear-gradient(135deg, rgba(var(--accent-rgb), 0.05), transparent)",
            }}
          >
            <div
              style={{
                fontSize: "var(--app-font-size-xs)",
                color: theme === "dark" ? "#94a3b8" : "#64748b",
                fontWeight: "700",
                marginBottom: "4px",
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              📹 {title}
            </div>
            <div
              style={{
                fontSize: "var(--app-font-size-sm)",
                color: isConnected ? "#10b981" : "#ef4444",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: isConnected ? "#10b981" : "#ef4444",
                  boxShadow: isConnected ? "0 0 6px #10b981" : "0 0 6px #ef4444",
                }}
              />
              {isConnected ? `آنلاین • ${fps} fps` : "آفلاین"}
            </div>
          </div>

          {/* Menu Items */}
          <div
            style={{
              padding: "6px",
              overflowY: "auto",
              minHeight: 0,
              overscrollBehavior: "contain",
              scrollbarWidth: "thin",
            }}
          >
            {menuItems.map((item: MenuItem, idx: number) => {
              if ("divider" in item && item.divider) {
                return (
                  <div
                    key={`divider-${idx}`}
                    style={{
                      height: "1px",
                      background: theme === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)",
                      margin: "4px 0",
                    }}
                  />
                );
              }

              const menuItem = item as {
                icon: string;
                label: string;
                shortcut?: string;
                action: MenuAction;
                danger?: boolean;
                disabled?: boolean;
              };

              return (
                <button
                  key={idx}
                  role="menuitem"
                  disabled={menuItem.disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMenuAction(menuItem.action);
                    setContextMenu({ visible: false, x: 0, y: 0 });
                  }}
                  style={{
                    width: "100%",
                    minHeight: "40px",
                    padding: "8px 10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    border: "none",
                    background: "transparent",
                    cursor: menuItem.disabled ? "not-allowed" : "pointer",
                    transition: "all 0.15s ease",
                    color: menuItem.disabled ? (theme === "dark" ? "#475569" : "#94a3b8") : menuItem.danger ? "#ef4444" : theme === "dark" ? "#e2e8f0" : "#1e293b",
                    fontSize: "0.8125rem",
                    textAlign: "right",
                    fontFamily: "inherit",
                    borderRadius: "8px",
                    opacity: menuItem.disabled ? 0.5 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!menuItem.disabled) {
                      e.currentTarget.style.background = menuItem.danger ? (theme === "dark" ? "rgba(239, 68, 68, 0.15)" : "rgba(239, 68, 68, 0.1)") : theme === "dark" ? "rgba(var(--accent-rgb), 0.15)" : "rgba(var(--accent-rgb), 0.1)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "0.875rem", width: "18px", textAlign: "center" }}>{menuItem.icon}</span>
                    <span style={{ fontWeight: 500 }}>{menuItem.label}</span>
                  </div>
                  {menuItem.shortcut && (
                    <span
                      style={{
                        fontSize: "var(--app-font-size-2xs)",
                        color: theme === "dark" ? "#64748b" : "#94a3b8",
                        padding: "2px 6px",
                        background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
                        borderRadius: "4px",
                        fontFamily: "monospace",
                      }}
                    >
                      {menuItem.shortcut}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer hint */}
          <div
            style={{
              padding: "8px 12px",
              flexShrink: 0,
              borderTop: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.08)",
              background: theme === "dark" ? "rgba(0, 0, 0, 0.2)" : "rgba(0, 0, 0, 0.02)",
              fontSize: "var(--app-font-size-sm)",
              color: theme === "dark" ? "#64748b" : "#94a3b8",
              textAlign: "center",
            }}
          >
            💡 دابل کلیک برای تمام صفحه • ESC برای خروج
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

VideoPlayer.displayName = "VideoPlayer";

export default memo(VideoPlayer);