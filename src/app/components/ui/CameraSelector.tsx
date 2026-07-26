// src/app/components/ui/CameraSelector.tsx

"use client";

import { useState, useEffect, useRef } from "react";
import { useTheme } from "../../providers/ThemeProvider";

interface Camera {
  id: string;
  name: string;
  location: string;
}

interface CameraSelectorProps {
  availableCameras: Camera[];
  selectedCameraIds: string[];
  onSelectionChange: (selectedIds: string[]) => void;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  maxSelection?: number;
}

export default function CameraSelector({ availableCameras, selectedCameraIds, onSelectionChange, isOpen, onOpenChange, maxSelection = 32 }: CameraSelectorProps) {
  const { theme } = useTheme();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [showLimitWarning, setShowLimitWarning] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onOpenChange]);

  // Hide warning after 2 seconds
  useEffect(() => {
    if (showLimitWarning) {
      const timer = setTimeout(() => {
        setShowLimitWarning(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [showLimitWarning]);

  const handleToggleCamera = (cameraId: string) => {
    if (selectedCameraIds.includes(cameraId)) {
      // Deselect camera
      if (selectedCameraIds.length > 1) {
        onSelectionChange(selectedCameraIds.filter((id) => id !== cameraId));
      }
      // Don't allow deselecting the last camera
    } else {
      // Select new camera
      if (selectedCameraIds.length >= maxSelection) {
        // Show warning and auto-unselect the first selected camera
        setShowLimitWarning(true);
        // Remove the first selected camera and add the new one
        const newSelection = [...selectedCameraIds.slice(1), cameraId];
        onSelectionChange(newSelection);
      } else {
        onSelectionChange([...selectedCameraIds, cameraId]);
      }
    }
  };

  const handleSelectAll = () => {
    // Select up to maxSelection cameras
    const camerasToSelect = availableCameras.slice(0, maxSelection).map((cam) => cam.id);
    onSelectionChange(camerasToSelect);
  };

  const handleDeselectAll = () => {
    // Keep at least one camera selected
    if (availableCameras.length > 0) {
      onSelectionChange([availableCameras[0].id]);
    }
  };

  const textColors = {
    primary: theme === "dark" ? "#ffffff" : "#1e293b",
    secondary: theme === "dark" ? "#94a3b8" : "#64748b",
    accent: "var(--accent)",
    border: theme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
    hover: theme === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.05)",
    success: "#10b981",
    warning: "#f59e0b",
    danger: "#ef4444",
  };

  const glassStyle = {
    background: theme === "dark" ? "rgba(16, 18, 27, 0.95)" : "rgba(255, 255, 255, 0.98)",
    backdropFilter: "blur(12px)",
    border: `1px solid ${textColors.border}`,
    boxShadow: theme === "dark" ? "0 20px 60px rgba(0, 0, 0, 0.5)" : "0 20px 60px rgba(0, 0, 0, 0.15)",
  };

  const isAtMaxSelection = selectedCameraIds.length >= maxSelection;

  return (
    <div ref={dropdownRef} style={{ position: "relative", width: "100%" }}>
      {/* Toggle Button - Full Width */}
      <button
        ref={buttonRef}
        onClick={() => onOpenChange(!isOpen)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "10px 20px",
          background: theme === "dark" ? "rgba(var(--accent-rgb), 0.15)" : "rgba(var(--accent-rgb), 0.1)",
          backdropFilter: "blur(10px)",
          border: `1px solid ${isAtMaxSelection ? textColors.warning : textColors.accent}`,
          borderRadius: "12px",
          color: isAtMaxSelection ? textColors.warning : textColors.accent,
          fontSize: "0.9rem",
          fontWeight: "500",
          cursor: "pointer",
          transition: "all 0.2s ease",
          width: "100%",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = theme === "dark" ? "rgba(var(--accent-rgb), 0.25)" : "rgba(var(--accent-rgb), 0.15)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = theme === "dark" ? "rgba(var(--accent-rgb), 0.15)" : "rgba(var(--accent-rgb), 0.1)";
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span>🎥</span>
          <span>
            انتخاب دوربین‌ها ({selectedCameraIds.length}/{maxSelection})
          </span>
        </div>
        <span style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▼</span>
      </button>

      {/* Warning Tooltip */}
      {showLimitWarning && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: "50%",
            transform: "translateX(-50%)",
            background: theme === "dark" ? "rgba(245, 158, 11, 0.95)" : "rgba(245, 158, 11, 0.95)",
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
          ⚠️ حداکثر {maxSelection} دوربین قابل انتخاب است
        </div>
      )}

      {/* Dropdown - Full width below the button */}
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
          {/* Header with actions */}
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
            <span style={{ color: textColors.primary, fontWeight: "600", fontSize: "0.9rem" }}>انتخاب دوربین‌ها (حداکثر {maxSelection})</span>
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
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = textColors.hover;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "none";
                }}
              >
                انتخاب {maxSelection} تای اول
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
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = textColors.hover;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "none";
                }}
              >
                حذف همه
              </button>
            </div>
          </div>

          {/* Camera List - Grid layout */}
          <div
            style={{
              overflowY: "auto",
              maxHeight: "300px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
              gap: "4px",
            }}
          >
            {availableCameras.map((camera, index) => {
              const isSelected = selectedCameraIds.includes(camera.id);
              const isDisabled = !isSelected && isAtMaxSelection;

              return (
                <label
                  key={camera.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "10px 12px",
                    cursor: isDisabled ? "not-allowed" : "pointer",
                    borderRadius: "8px",
                    transition: "background 0.2s",
                    opacity: isDisabled ? 0.5 : 1,
                    background: isSelected ? (theme === "dark" ? "rgba(var(--accent-rgb), 0.1)" : "rgba(var(--accent-rgb), 0.05)") : "none",
                  }}
                  onMouseEnter={(e) => {
                    if (!isDisabled) {
                      e.currentTarget.style.background = textColors.hover;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isDisabled && !isSelected) {
                      e.currentTarget.style.background = "none";
                    } else if (!isDisabled && isSelected) {
                      e.currentTarget.style.background = theme === "dark" ? "rgba(var(--accent-rgb), 0.1)" : "rgba(var(--accent-rgb), 0.05)";
                    }
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleCamera(camera.id)}
                    disabled={isDisabled}
                    style={{
                      width: "18px",
                      height: "18px",
                      cursor: isDisabled ? "not-allowed" : "pointer",
                      accentColor: textColors.accent,
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ color: textColors.primary, fontSize: "0.85rem", fontWeight: "500" }}>{camera.name}</div>
                    <div style={{ color: textColors.secondary, fontSize: "var(--app-font-size-sm)" }}>{camera.location}</div>
                  </div>
                  {isSelected && <span style={{ color: textColors.success, fontSize: "0.8rem" }}>✓</span>}
                  {!isSelected && isAtMaxSelection && (
                    <span style={{ color: textColors.warning, fontSize: "var(--app-font-size-sm)" }} title="حداکثر تعداد دوربین انتخاب شده">
                      🔒
                    </span>
                  )}
                </label>
              );
            })}
          </div>

          {/* Footer info */}
          <div
            style={{
              marginTop: "10px",
              paddingTop: "10px",
              borderTop: `1px solid ${textColors.border}`,
              fontSize: "var(--app-font-size-sm)",
              color: isAtMaxSelection ? textColors.warning : textColors.secondary,
              textAlign: "center",
            }}
          >
            {isAtMaxSelection ? <span>⚠️ حداکثر {maxSelection} دوربین انتخاب شده است. برای انتخاب جدید، یکی از دوربین‌های قبلی حذف می‌شود.</span> : <span>حداقل یک دوربین و حداکثر {maxSelection} دوربین قابل انتخاب است</span>}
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
