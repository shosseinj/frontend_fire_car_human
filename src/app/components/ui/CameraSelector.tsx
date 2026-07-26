// src/app/components/ui/CameraSelector.tsx

"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../providers/ThemeProvider";
import type { PlayableSourceType } from "../../types/playableSource";

interface SourceOption {
  id: string;
  name: string;
  location: string;
  type: PlayableSourceType;
}

interface CameraSelectorProps {
  availableSources: SourceOption[];
  selectedSourceIds: string[];
  onSelectionChange: (selectedIds: string[]) => void;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  maxSelection?: number;
}

export default function CameraSelector({
  availableSources,
  selectedSourceIds,
  onSelectionChange,
  isOpen,
  onOpenChange,
  maxSelection = 32,
}: CameraSelectorProps) {
  const { theme } = useTheme();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [showLimitWarning, setShowLimitWarning] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        onOpenChange(false);
      }
    };

    if (isOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    if (!showLimitWarning) return;
    const timer = setTimeout(() => setShowLimitWarning(false), 2000);
    return () => clearTimeout(timer);
  }, [showLimitWarning]);

  const handleToggleSource = (sourceId: string) => {
    if (selectedSourceIds.includes(sourceId)) {
      if (selectedSourceIds.length > 1) {
        onSelectionChange(selectedSourceIds.filter((id) => id !== sourceId));
      }
      return;
    }

    if (selectedSourceIds.length >= maxSelection) {
      setShowLimitWarning(true);
      onSelectionChange([...selectedSourceIds.slice(1), sourceId]);
      return;
    }

    onSelectionChange([...selectedSourceIds, sourceId]);
  };

  const handleSelectAll = () => {
    onSelectionChange(
      availableSources.slice(0, maxSelection).map((source) => source.id),
    );
  };

  const handleDeselectAll = () => {
    if (availableSources.length > 0) {
      onSelectionChange([availableSources[0].id]);
    }
  };

  const textColors = {
    primary: theme === "dark" ? "#ffffff" : "#1e293b",
    secondary: theme === "dark" ? "#94a3b8" : "#64748b",
    accent: "var(--accent)",
    border:
      theme === "dark"
        ? "rgba(255, 255, 255, 0.1)"
        : "rgba(0, 0, 0, 0.1)",
    hover:
      theme === "dark"
        ? "rgba(255, 255, 255, 0.05)"
        : "rgba(0, 0, 0, 0.05)",
    success: "#10b981",
    warning: "#f59e0b",
  };

  const glassStyle = {
    background:
      theme === "dark"
        ? "rgba(16, 18, 27, 0.95)"
        : "rgba(255, 255, 255, 0.98)",
    backdropFilter: "blur(12px)",
    border: `1px solid ${textColors.border}`,
    boxShadow:
      theme === "dark"
        ? "0 20px 60px rgba(0, 0, 0, 0.5)"
        : "0 20px 60px rgba(0, 0, 0, 0.15)",
  };

  const isAtMaxSelection = selectedSourceIds.length >= maxSelection;

  return (
    <div ref={dropdownRef} style={{ position: "relative", width: "100%" }}>
      <button
        ref={buttonRef}
        onClick={() => onOpenChange(!isOpen)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "10px 20px",
          background:
            theme === "dark"
              ? "rgba(var(--accent-rgb), 0.15)"
              : "rgba(var(--accent-rgb), 0.1)",
          backdropFilter: "blur(10px)",
          border: `1px solid ${
            isAtMaxSelection ? textColors.warning : textColors.accent
          }`,
          borderRadius: "12px",
          color: isAtMaxSelection ? textColors.warning : textColors.accent,
          fontSize: "0.9rem",
          fontWeight: "500",
          cursor: "pointer",
          transition: "all 0.2s ease",
          width: "100%",
        }}
        onMouseEnter={(event) => {
          event.currentTarget.style.background =
            theme === "dark"
              ? "rgba(var(--accent-rgb), 0.25)"
              : "rgba(var(--accent-rgb), 0.15)";
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.background =
            theme === "dark"
              ? "rgba(var(--accent-rgb), 0.15)"
              : "rgba(var(--accent-rgb), 0.1)";
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span>🎥</span>
          <span>
            انتخاب منابع ویدیویی ({selectedSourceIds.length}/{maxSelection})
          </span>
        </div>
        <span
          style={{
            transform: isOpen ? "rotate(180deg)" : "none",
            transition: "transform 0.2s",
          }}
        >
          ▼
        </span>
      </button>

      {showLimitWarning && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(245, 158, 11, 0.95)",
            color: "#fff",
            padding: "6px 12px",
            borderRadius: "8px",
            fontSize: "var(--app-font-size-xs)",
            whiteSpace: "nowrap",
            zIndex: 10001,
            animation: "fadeInOut 2s ease-in-out",
            pointerEvents: "none",
          }}
        >
          ⚠️ حداکثر {maxSelection} منبع قابل انتخاب است
        </div>
      )}

      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            left: 0,
            right: 0,
            width: "100%",
            ...glassStyle,
            borderRadius: "12px",
            padding: "12px",
            zIndex: 10000,
            maxHeight: "400px",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingBottom: "10px",
              marginBottom: "10px",
              borderBottom: `1px solid ${textColors.border}`,
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <span
              style={{
                color: textColors.primary,
                fontWeight: "600",
                fontSize: "0.9rem",
              }}
            >
              دوربین‌ها و ویدئوهای ثابت (حداکثر {maxSelection})
            </span>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={handleSelectAll}
                style={{
                  background: "none",
                  border: "none",
                  color: textColors.accent,
                  fontSize: "var(--app-font-size-sm)",
                  cursor: "pointer",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.background = textColors.hover;
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.background = "none";
                }}
              >
                انتخاب {maxSelection} مورد اول
              </button>
              <button
                onClick={handleDeselectAll}
                style={{
                  background: "none",
                  border: "none",
                  color: textColors.secondary,
                  fontSize: "var(--app-font-size-sm)",
                  cursor: "pointer",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.background = textColors.hover;
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.background = "none";
                }}
              >
                حذف همه
              </button>
            </div>
          </div>

          <div
            style={{
              overflowY: "auto",
              maxHeight: "300px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
              gap: "4px",
            }}
          >
            {availableSources.length === 0 ? (
              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "24px 12px",
                  color: textColors.secondary,
                  textAlign: "center",
                  fontSize: "0.85rem",
                }}
              >
                هیچ دوربین یا ویدئوی ثابتی برای نمایش وجود ندارد
              </div>
            ) : (
              availableSources.map((source) => {
                const isSelected = selectedSourceIds.includes(source.id);
                const isDisabled = !isSelected && isAtMaxSelection;
                const sourceIcon = source.type === "camera" ? "📹" : "🎞️";
                const sourceLabel =
                  source.type === "camera" ? "دوربین" : "ویدئوی ثابت";

                return (
                  <label
                    key={source.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "10px 12px",
                      cursor: isDisabled ? "not-allowed" : "pointer",
                      borderRadius: "8px",
                      transition: "background 0.2s",
                      opacity: isDisabled ? 0.5 : 1,
                      background: isSelected
                        ? theme === "dark"
                          ? "rgba(var(--accent-rgb), 0.1)"
                          : "rgba(var(--accent-rgb), 0.05)"
                        : "none",
                    }}
                    onMouseEnter={(event) => {
                      if (!isDisabled) {
                        event.currentTarget.style.background = textColors.hover;
                      }
                    }}
                    onMouseLeave={(event) => {
                      if (!isDisabled && !isSelected) {
                        event.currentTarget.style.background = "none";
                      } else if (!isDisabled && isSelected) {
                        event.currentTarget.style.background =
                          theme === "dark"
                            ? "rgba(var(--accent-rgb), 0.1)"
                            : "rgba(var(--accent-rgb), 0.05)";
                      }
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSource(source.id)}
                      disabled={isDisabled}
                      style={{
                        width: "18px",
                        height: "18px",
                        cursor: isDisabled ? "not-allowed" : "pointer",
                        accentColor: textColors.accent,
                      }}
                    />
                    <span aria-hidden="true" style={{ fontSize: "1rem" }}>
                      {sourceIcon}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          color: textColors.primary,
                          fontSize: "0.85rem",
                          fontWeight: "500",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {source.name}
                      </div>
                      <div
                        style={{
                          color: textColors.secondary,
                          fontSize: "var(--app-font-size-sm)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {sourceLabel} · {source.location}
                      </div>
                    </div>
                    {isSelected && (
                      <span style={{ color: textColors.success, fontSize: "0.8rem" }}>
                        ✓
                      </span>
                    )}
                    {!isSelected && isAtMaxSelection && (
                      <span
                        style={{
                          color: textColors.warning,
                          fontSize: "var(--app-font-size-sm)",
                        }}
                        title="حداکثر تعداد منابع انتخاب شده"
                      >
                        🔒
                      </span>
                    )}
                  </label>
                );
              })
            )}
          </div>

          <div
            style={{
              marginTop: "10px",
              paddingTop: "10px",
              borderTop: `1px solid ${textColors.border}`,
              fontSize: "var(--app-font-size-sm)",
              color: isAtMaxSelection
                ? textColors.warning
                : textColors.secondary,
              textAlign: "center",
            }}
          >
            {isAtMaxSelection ? (
              <span>
                ⚠️ حداکثر {maxSelection} منبع انتخاب شده است. برای انتخاب جدید،
                یکی از منابع قبلی حذف می‌شود.
              </span>
            ) : (
              <span>
                حداقل یک منبع و حداکثر {maxSelection} منبع قابل انتخاب است
              </span>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeInOut {
          0% { opacity: 0; transform: translateX(-50%) translateY(-10px); }
          15% { opacity: 1; transform: translateX(-50%) translateY(0); }
          85% { opacity: 1; transform: translateX(-50%) translateY(0); }
          100% { opacity: 0; transform: translateX(-50%) translateY(-10px); }
        }
      `}</style>
    </div>
  );
}
