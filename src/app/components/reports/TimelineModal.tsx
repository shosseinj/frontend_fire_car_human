// src/components/reports/TimelineModal.tsx
"use client";
import React from "react";
import { useTheme } from "../../providers/ThemeProvider";

// ============================================================
// نوع انعطاف‌پذیر برای پشتیبانی از داده‌های جدید و قدیم
// ============================================================
interface TimelineData {
  person: string;
  full_name: string;
  date_jalali: string;
  first_detection: string | { detection_time: string } | null;
  last_detection: string | { detection_time: string } | null;
  delay_minutes?: number;
  early_leave_minutes?: number;
  overtime_minutes?: number;
  absence_minutes?: number;
}

interface TimelineModalProps {
  data: TimelineData;
  onClose: () => void;
}

const TimelineModal: React.FC<TimelineModalProps> = ({ data, onClose }) => {
  const { theme } = useTheme();

  const TIMELINE_END = 24 * 60; // 24:00
  const WORK_START = "07:00";
  const WORK_END = "15:30";

  const nationalCode = data.person;
  const fullName = data.full_name || "ناشناس";
  const jalaliDate = data.date_jalali;

  // استخراج زمان از شیء یا رشته
  const getDetectionTime = (detection: string | { detection_time: string } | null): string | null => {
    if (!detection) return null;
    if (typeof detection === 'string') return detection;
    return detection.detection_time || null;
  };

  const firstLogTime = getDetectionTime(data.first_detection);
  const lastLogTime = getDetectionTime(data.last_detection);

  // Parse time string to total minutes
  const parseTime = (timeStr: string) => {
    if (!timeStr) return null;
    const parts = timeStr.split(":");
    if (parts.length < 2) return null;
    const hours = parseInt(parts[0]);
    const minutes = parseInt(parts[1]);
    if (isNaN(hours) || isNaN(minutes)) return null;
    return { hours, minutes, totalMinutes: hours * 60 + minutes };
  };

  const workStartTime = { hours: 7, minutes: 0, totalMinutes: 7 * 60 };
  const workEndTime = { hours: 15, minutes: 30, totalMinutes: 15 * 60 + 30 };

  const firstLog = firstLogTime ? parseTime(firstLogTime) : null;
  const lastLog = lastLogTime ? parseTime(lastLogTime) : null;

  const hasEarlyArrival = firstLog && firstLog.totalMinutes < workStartTime.totalMinutes;
  const earlyMinutes = hasEarlyArrival ? workStartTime.totalMinutes - firstLog.totalMinutes : 0;

  const hasOvertime = lastLog && lastLog.totalMinutes > workEndTime.totalMinutes;
  const overtimeMinutes = hasOvertime ? lastLog.totalMinutes - workEndTime.totalMinutes : 0;

  const hasNoLogs = !firstLog && !lastLog;

  const getPresenceTime = (): string => {
    if (firstLog && lastLog) {
      const totalMinutes = lastLog.totalMinutes - firstLog.totalMinutes;
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return `${hours}:${String(minutes).padStart(2, "0")}`;
    }
    return "---";
  };

  const getPositionPercentage = (totalMinutes: number) => (totalMinutes / TIMELINE_END) * 100;

  const formatTimeDisplay = (timeStr: string) => {
    if (!timeStr) return "";
    const parts = timeStr.split(":");
    if (parts.length < 2) return timeStr;
    return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
  };

  const minutesToTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`;
  };

  const timeMarkers = [];
  for (let hour = 0; hour <= 24; hour += 3) {
    timeMarkers.push({ hour, minutes: hour * 60, label: `${hour.toString().padStart(2, "0")}:00` });
  }

  const glassStyle = {
    background: theme === "dark" ? "rgba(16, 18, 27, 0.95)" : "rgba(255, 255, 255, 0.98)",
    backdropFilter: "blur(12px)",
    border: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.1)",
    boxShadow: theme === "dark" ? "0 20px 60px rgba(0, 0, 0, 0.5)" : "0 20px 60px rgba(0, 0, 0, 0.15)",
  };

  const textColors = {
    primary: theme === "dark" ? "#ffffff" : "#1e293b",
    secondary: theme === "dark" ? "#94a3b8" : "#64748b",
    accent: theme === "dark" ? "var(--accent)" : "var(--accent)",
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 999999,
        direction: "rtl",
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "1200px",
          maxWidth: "95%",
          borderRadius: "20px",
          padding: "24px",
          ...glassStyle,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px",
            paddingBottom: "16px",
            borderBottom: `1px solid ${theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
          }}
        >
          <div>
            <h2 style={{ fontSize: "1.3rem", fontWeight: "700", color: textColors.primary, margin: "0 0 4px 0" }}>
              {fullName}
            </h2>
            <p style={{ fontSize: "0.9rem", color: textColors.secondary, margin: 0 }}>
              کد ملی: {nationalCode} | تاریخ: {jalaliDate}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "1.5rem",
              cursor: "pointer",
              color: textColors.secondary,
              padding: "0 8px",
            }}
          >
            ×
          </button>
        </div>

        {/* Timeline Container */}
        <div style={{ padding: "20px 0" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "8px",
              color: textColors.secondary,
              fontSize: "0.8rem",
            }}
          >
            <span>نیمه شب (۰۰:۰۰)</span>
            <span>شروع کار (۰۷:۰۰)</span>
            <span>پایان کار (۱۵:۳۰)</span>
            <span>نیمه شب (۲۴:۰۰)</span>
          </div>

          {/* Main Timeline Bar */}
          <div
            style={{
              position: "relative",
              height: "60px",
              background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
              borderRadius: "30px",
              overflow: "visible",
              marginBottom: "16px",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: "var(--accent-gradient)",
                opacity: 0.15,
                borderRadius: "30px",
              }}
            />

            {hasEarlyArrival && firstLog && (
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  right: `${getPositionPercentage(firstLog.totalMinutes)}%`,
                  width: `${getPositionPercentage(workStartTime.totalMinutes) - getPositionPercentage(firstLog.totalMinutes)}%`,
                  background: "#f59e0b",
                  opacity: 0.35,
                  borderTopRightRadius: "30px",
                  borderBottomRightRadius: "30px",
                }}
              />
            )}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                right: `${getPositionPercentage(workStartTime.totalMinutes)}%`,
                width: `${getPositionPercentage(workEndTime.totalMinutes) - getPositionPercentage(workStartTime.totalMinutes)}%`,
                background: "var(--accent)",
                opacity: 0.25,
              }}
            />
            {hasOvertime && lastLog && (
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  right: `${getPositionPercentage(workEndTime.totalMinutes)}%`,
                  width: `${getPositionPercentage(lastLog.totalMinutes) - getPositionPercentage(workEndTime.totalMinutes)}%`,
                  background: "#059669",
                  opacity: 0.4,
                  borderTopLeftRadius: lastLog.totalMinutes >= TIMELINE_END ? "30px" : "0",
                  borderBottomLeftRadius: lastLog.totalMinutes >= TIMELINE_END ? "30px" : "0",
                }}
              />
            )}

            {firstLog && (
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  right: `${getPositionPercentage(firstLog.totalMinutes)}%`,
                  transform: "translate(50%, -50%)",
                  width: "16px",
                  height: "16px",
                  background: "#22c55e",
                  borderRadius: "50%",
                  boxShadow: "0 0 0 4px rgba(34, 197, 94, 0.3)",
                  zIndex: 2,
                }}
              />
            )}
            {lastLog && (
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  right: `${getPositionPercentage(lastLog.totalMinutes)}%`,
                  transform: "translate(50%, -50%)",
                  width: "16px",
                  height: "16px",
                  background: "#ef4444",
                  borderRadius: "50%",
                  boxShadow: "0 0 0 4px rgba(239, 68, 68, 0.3)",
                  zIndex: 2,
                }}
              />
            )}

            {firstLog && lastLog && (
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  right: `${getPositionPercentage(firstLog.totalMinutes)}%`,
                  width: `${getPositionPercentage(lastLog.totalMinutes) - getPositionPercentage(firstLog.totalMinutes)}%`,
                  height: "4px",
                  background: "linear-gradient(90deg, #22c55e, #ef4444)",
                  transform: "translateY(-50%)",
                  zIndex: 1,
                  borderRadius: "2px",
                }}
              />
            )}

            {hasNoLogs && (
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  color: textColors.secondary,
                  fontSize: "0.8rem",
                  background: theme === "dark" ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.7)",
                  padding: "4px 12px",
                  borderRadius: "20px",
                  whiteSpace: "nowrap",
                }}
              >
                بدون ثبت ورود/خروج
              </div>
            )}
          </div>

          {/* Time markers */}
          <div style={{ position: "relative", height: "80px", marginBottom: "24px" }}>
            {timeMarkers.map((marker) => (
              <div
                key={marker.hour}
                style={{
                  position: "absolute",
                  right: `${getPositionPercentage(marker.minutes)}%`,
                  transform: "translateX(50%)",
                  textAlign: "center",
                }}
              >
                <div style={{ width: "2px", height: "8px", background: textColors.secondary, margin: "0 auto 4px" }} />
                <span style={{ fontSize: "var(--app-font-size-sm)", color: textColors.secondary }}>{marker.label}</span>
              </div>
            ))}

            <div
              style={{
                position: "absolute",
                right: `${getPositionPercentage(workStartTime.totalMinutes)}%`,
                transform: "translateX(50%)",
                textAlign: "center",
                top: "20px",
              }}
            >
              <div style={{ width: "2px", height: "12px", background: "var(--accent)", margin: "0 auto 4px" }} />
              <span style={{ fontSize: "var(--app-font-size-xs)", color: "var(--accent)", fontWeight: "600" }}>{WORK_START}</span>
            </div>
            <div
              style={{
                position: "absolute",
                right: `${getPositionPercentage(workEndTime.totalMinutes)}%`,
                transform: "translateX(50%)",
                textAlign: "center",
                top: "20px",
              }}
            >
              <div style={{ width: "2px", height: "12px", background: "var(--accent)", margin: "0 auto 4px" }} />
              <span style={{ fontSize: "var(--app-font-size-2xs)", color: "var(--accent)", fontWeight: "600" }}>{WORK_END}</span>
            </div>

            {firstLog && firstLogTime && (
              <div
                style={{
                  position: "absolute",
                  right: `${getPositionPercentage(firstLog.totalMinutes)}%`,
                  transform: "translateX(50%)",
                  textAlign: "center",
                  top: "45px",
                }}
              >
                <span
                  style={{
                    fontSize: "var(--app-font-size-sm)",
                    color: hasEarlyArrival ? "#f59e0b" : "#22c55e",
                    fontWeight: "600",
                    whiteSpace: "nowrap",
                    background: theme === "dark" ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.9)",
                    padding: "2px 8px",
                    borderRadius: "12px",
                    border: `1px solid ${hasEarlyArrival ? "#f59e0b30" : "#22c55e30"}`,
                  }}
                >
                  {hasEarlyArrival ? "ورود زودهنگام" : "ورود"} {formatTimeDisplay(firstLogTime)}
                </span>
              </div>
            )}
            {lastLog && lastLogTime && (
              <div
                style={{
                  position: "absolute",
                  right: `${getPositionPercentage(lastLog.totalMinutes)}%`,
                  transform: "translateX(50%)",
                  textAlign: "center",
                  top: "65px",
                }}
              >
                <span
                  style={{
                    fontSize: "var(--app-font-size-sm)",
                    color: "#ef4444",
                    fontWeight: "600",
                    whiteSpace: "nowrap",
                    background: theme === "dark" ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.9)",
                    padding: "2px 8px",
                    borderRadius: "12px",
                    border: "1px solid #ef444430",
                  }}
                >
                  خروج {formatTimeDisplay(lastLogTime)}
                </span>
              </div>
            )}
          </div>

          {/* Info Cards - Now includes Delay, Early Leave, Overtime, Absence */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "16px",
              marginTop: "24px",
            }}
          >
            <div
              style={{
                padding: "16px",
                background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.02)",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "0.8rem", color: textColors.secondary, marginBottom: "8px" }}>ساعت کاری</div>
              <div style={{ fontSize: "1.1rem", fontWeight: "700", color: textColors.accent }}>
                {WORK_START} - {WORK_END}
              </div>
            </div>
            <div
              style={{
                padding: "16px",
                background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.02)",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "0.8rem", color: textColors.secondary, marginBottom: "8px" }}>ساعت حضور</div>
              <div style={{ fontSize: "1.1rem", fontWeight: "700", color: "#22c55e" }}>{getPresenceTime()}</div>
            </div>
            <div
              style={{
                padding: "16px",
                background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.02)",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "0.8rem", color: textColors.secondary, marginBottom: "8px" }}>تاخیر</div>
              <div
                style={{
                  fontSize: "1.1rem",
                  fontWeight: "700",
                  color: (data.delay_minutes || 0) > 0 ? "#ef4444" : textColors.secondary,
                }}
              >
                {minutesToTime(data.delay_minutes || 0)}
              </div>
            </div>
            <div
              style={{
                padding: "16px",
                background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.02)",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "0.8rem", color: textColors.secondary, marginBottom: "8px" }}>تعجیل</div>
              <div
                style={{
                  fontSize: "1.1rem",
                  fontWeight: "700",
                  color: (data.early_leave_minutes || 0) > 0 ? "#f59e0b" : textColors.secondary,
                }}
              >
                {minutesToTime(data.early_leave_minutes || 0)}
              </div>
            </div>
            <div
              style={{
                padding: "16px",
                background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.02)",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "0.8rem", color: textColors.secondary, marginBottom: "8px" }}>اضافه کاری</div>
              <div
                style={{
                  fontSize: "1.1rem",
                  fontWeight: "700",
                  color: (data.overtime_minutes || 0) > 0 ? "#059669" : textColors.secondary,
                }}
              >
                {minutesToTime(data.overtime_minutes || 0)}
              </div>
            </div>
            <div
              style={{
                padding: "16px",
                background: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.02)",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "0.8rem", color: textColors.secondary, marginBottom: "8px" }}>غیبت</div>
              <div
                style={{
                  fontSize: "1.1rem",
                  fontWeight: "700",
                  color: (data.absence_minutes || 0) > 0 ? "#ef4444" : textColors.secondary,
                }}
              >
                {minutesToTime(data.absence_minutes || 0)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimelineModal;