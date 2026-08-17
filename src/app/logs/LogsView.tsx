"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import PersonCard from "../components/panels/PersonCard";
import { useDetections, type DetectionPerson } from "../components/hooks/useDetections";
import { useEffectiveConfidenceThresholds } from "../components/hooks/useEffectiveConfidenceThresholds";
import {
  beginDetectionStoreMutation,
  completeDetectionStoreMutation,
  rollbackDetectionStoreMutation,
  type Detection,
  type DetectionMutationToken,
} from "../components/hooks/useVideoStream";
import { useTheme } from "../providers/ThemeProvider";
import { useRouter } from "next/navigation";
import { URLs } from "../config/urls";
import { authFetch, useAuth } from "../providers/AuthProvider";
import ComboBox from "../components/ui/ComboBox";
import { alertInfo } from "../utils/alerts";
import {
  buildDetectionPatchFromLogResponse,
  buildLogCategoryUpdatePayload,
  buildOptimisticDetectionPatch,
  updateLogPerson,
} from "../utils/logReclassification";
import { formatConfidenceThreshold } from "../utils/logConfidence";
import { resolvePersonSelection } from "../utils/logPersonSelection";
import { canManageApplication, canReadPersonnel, permissionDeniedMessage } from "../utils/permissions";

const LogDetailModal = dynamic(() => import("../components/modals/LogDetailModal"), {
  ssr: false,
});

type LogCategory = "left" | "middle" | "right";
type ManualTarget = Exclude<LogCategory, "middle">;

type Personnel = {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
};

type DetectionLog = DetectionPerson;

type DragPayload = {
  person: DetectionLog;
  category: LogCategory;
};

const isLogCategory = (value: unknown): value is LogCategory =>
  value === "left" || value === "middle" || value === "right";

const isManualTarget = (value: LogCategory): value is ManualTarget =>
  value !== "middle";

const parseDragPayload = (rawValue: string): DragPayload => {
  const parsed: unknown = JSON.parse(rawValue);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("داده کارت کشیده‌شده معتبر نیست.");
  }

  const payload = parsed as Partial<DragPayload>;
  if (
    !payload.person ||
    typeof payload.person !== "object" ||
    typeof payload.person.id !== "number" ||
    !isLogCategory(payload.category)
  ) {
    throw new Error("اطلاعات کارت کشیده‌شده ناقص است.");
  }

  return payload as DragPayload;
};

export function LogsView() {
  const [personnelList, setPersonnelList] = useState<Personnel[]>([]);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<number>(0);
  const [userChangedPersonnelSelection, setUserChangedPersonnelSelection] = useState(false);
  const [isPersonnelLoading, setIsPersonnelLoading] = useState(false);
  const [personnelLoadError, setPersonnelLoadError] = useState<string | null>(null);
  const [isConfirmingDrop, setIsConfirmingDrop] = useState(false);
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const canReclassifyLogs = canManageApplication(user);
  const canLoadPersonnel = canReadPersonnel(user);

  const {
    leftLogs,
    middleLogs,
    rightLogs,
    isLoading,
    error: logsError,
    refresh: refreshLogs,
  } = useDetections();
  const { thresholds } = useEffectiveConfidenceThresholds(null);
  const [activeTab, setActiveTab] = useState<LogCategory | "all">("all");
  const [isDragging, setIsDragging] = useState(false);
  const [dragError, setDragError] = useState<string | null>(null);

  // Detail modal state
  const [selectedLogDetail, setSelectedLogDetail] = useState<DetectionLog | null>(null);

  // Local state for drag-and-drop
  const [draggedItem, setDraggedItem] = useState<DetectionLog | null>(null);

  // Personnel selection modal state
  const [showNationalCodeModal, setShowNationalCodeModal] = useState(false);
  const [pendingDrop, setPendingDrop] = useState<{
    person: DetectionLog;
    targetCategory: LogCategory;
  } | null>(null);

  const handlePersonClick = (
    personName: string,
    logId?: number,
    personnelId?: number,
  ) => {
    const params = new URLSearchParams();
    if (logId) params.set("logId", logId.toString());
    if (personnelId) params.set("personnel_id", personnelId.toString());
    router.push(
      `/person/${encodeURIComponent(personName)}${params.toString() ? `?${params.toString()}` : ""}`,
    );
  };

  const handleShowDetails = (
    person: React.ComponentProps<typeof PersonCard>["person"],
  ) => {
    // LogDetailModal owns GET /api/v1/logs/{log_id}, including loading, retry, and media hydration.
    setSelectedLogDetail(person as DetectionLog);
  };

  const handleCloseDetails = () => {
    setSelectedLogDetail(null);
  };

  // Drag handlers
  const handleDragStart = (e: React.DragEvent, person: DetectionLog, category: LogCategory) => {
    if (!canReclassifyLogs) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", JSON.stringify({ person, category }));
    setDraggedItem(person);
    setIsDragging(true);

    // Add a slight delay to show the drag effect
    setTimeout(() => {
      const target = e.target as HTMLElement;
      target.style.opacity = "0.5";
    }, 0);
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setIsDragging(false);
    setDraggedItem(null);
    const target = e.target as HTMLElement;
    target.style.opacity = "1";

    // Remove drag ghost
    const ghost = document.querySelector(".drag-ghost");
    if (ghost) ghost.remove();
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!canReclassifyLogs) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (
    e: React.DragEvent,
    targetCategory: ManualTarget,
  ) => {
    e.preventDefault();
    if (!canReclassifyLogs) {
      setDragError(permissionDeniedMessage);
      return;
    }
    setIsDragging(false);

    let mutationToken: DetectionMutationToken | null = null;
    try {
      const { person, category: sourceCategory } = parseDragPayload(
        e.dataTransfer.getData("text/plain"),
      );

      if (sourceCategory === targetCategory) {
        setDraggedItem(null);
        return;
      }

      if (targetCategory === "left") {
        if (!canLoadPersonnel) {
          setDragError("برای انتساب لاگ به فرد، مجوز مشاهده پرسنل لازم است.");
          setDraggedItem(null);
          return;
        }
        setPendingDrop({ person, targetCategory });
        setSelectedPersonnelId(0);
        setUserChangedPersonnelSelection(false);
        setShowNationalCodeModal(true);
        setDraggedItem(null);
        return;
      }

      const fallback = person as Detection;
      mutationToken = beginDetectionStoreMutation(
        person.id,
        buildOptimisticDetectionPatch({
          fallback,
          classification: "unknown",
          personnelId: null,
        }),
        fallback,
      );
      const updated = await updateLogPerson(
        person.id,
        buildLogCategoryUpdatePayload("unknown"),
      );
      completeDetectionStoreMutation(
        mutationToken,
        buildDetectionPatchFromLogResponse(updated, {
          fallback,
          classification: "unknown",
          personnelId: null,
        }),
      );
      setDragError(null);
      setDraggedItem(null);
    } catch (error) {
      rollbackDetectionStoreMutation(mutationToken);
      console.error("Drop error:", error);
      setDragError(
        error instanceof Error && error.message
          ? error.message
          : "خطا در به‌روزرسانی تشخیص.",
      );
      setDraggedItem(null);
    }
  };

  const columns = [
    {
      key: "left" as LogCategory,
      title: "تشخیص قطعی",
      icon: "🟢",
      color: "#10b981",
      data: leftLogs,
      description: `اطمینان ≥ ${formatConfidenceThreshold(thresholds.highLevel)}`,
    },
    {
      key: "middle" as LogCategory,
      title: "تشخیص احتمالی",
      icon: "🟡",
      color: "#f59e0b",
      data: middleLogs,
      description: `${formatConfidenceThreshold(thresholds.lowLevel)} < اطمینان < ${formatConfidenceThreshold(thresholds.highLevel)}`,
    },
    {
      key: "right" as LogCategory,
      title: "ناشناس مطلق",
      icon: "🔴",
      color: "#ef4444",
      data: rightLogs,
      description: `اطمینان < ${formatConfidenceThreshold(thresholds.lowLevel)}`,
    },
  ];

  const glassStyle = {
    background: theme === "dark" ? "rgba(16, 18, 27, 0.8)" : "rgba(255, 255, 255, 0.8)",
    backdropFilter: "blur(20px)",
    border: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.05)",
    boxShadow: theme === "dark" ? "0 20px 40px rgba(0,0,0,0.3)" : "0 20px 40px rgba(0,0,0,0.05)",
  };
  useEffect(() => {
    if (!canReclassifyLogs || !canLoadPersonnel) {
      setPersonnelList([]);
      setPersonnelLoadError(null);
      setIsPersonnelLoading(false);
      return;
    }

    const fetchPersonnel = async () => {
      setIsPersonnelLoading(true);
      setPersonnelLoadError(null);
      try {
        const response = await authFetch(
          `${URLs.fastapi.personnel}/?skip=0&limit=1000`,
          { cache: "no-store" },
        );
        if (!response.ok) {
          throw new Error(`خطا در دریافت لیست پرسنل (${response.status})`);
        }
        const data: unknown = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("ساختار پاسخ لیست پرسنل معتبر نیست.");
        }
        setPersonnelList(data as Personnel[]);
      } catch (error) {
        console.error("Failed to load personnel for log reassignment:", error);
        setPersonnelLoadError(
          error instanceof Error && error.message
            ? error.message
            : "خطا در دریافت لیست پرسنل.",
        );
      } finally {
        setIsPersonnelLoading(false);
      }
    };
    void fetchPersonnel();
  }, [canLoadPersonnel, canReclassifyLogs]);

  // Map personnel to ComboBox options
  const personnelOptions = personnelList.map((p) => ({
    value: p.id,
    label: `${p.fname} ${p.lname} (${p.national_code})`,
  }));

  const effectiveSelectedPersonnelId = pendingDrop
    ? resolvePersonSelection({
        log: pendingDrop.person,
        personnelList,
        currentSelection: selectedPersonnelId,
        userChangedSelection: userChangedPersonnelSelection,
      })
    : selectedPersonnelId;


  const content = (
    <>
      {/* Error notification */}
      {dragError && (
        <div
          style={{
            backgroundColor: "#ef4444",
            color: "white",
            padding: "12px 20px",
            borderRadius: "12px",
            marginBottom: "16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{dragError}</span>
          <button
            onClick={() => setDragError(null)}
            style={{
              background: "transparent",
              border: "none",
              color: "white",
              cursor: "pointer",
              fontSize: "1.2rem",
            }}
          >
            ✕
          </button>
        </div>
      )}
      {logsError && (
        <div
          style={{
            backgroundColor: theme === "dark" ? "rgba(245, 158, 11, 0.18)" : "#fffbeb",
            color: theme === "dark" ? "#fcd34d" : "#92400e",
            border: "1px solid rgba(245, 158, 11, 0.35)",
            padding: "12px 20px",
            borderRadius: "12px",
            marginBottom: "16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
          }}
          role="alert"
        >
          <span>{logsError}</span>
          <button
            type="button"
            onClick={() => void refreshLogs()}
            style={{
              border: "none",
              borderRadius: "8px",
              padding: "7px 14px",
              background: "#f59e0b",
              color: "#111827",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            تلاش مجدد
          </button>
        </div>
      )}

      {/* Top Filter Tabs */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
        {[
          { key: "all", label: "همه موارد", icon: "📊" },
          { key: "left", label: "تشخیص قوی", icon: "🟢", color: "#10b981" },
          { key: "middle", label: "تشخیص متوسط", icon: "🟡", color: "#f59e0b" },
          { key: "right", label: "تشخیص ضعیف", icon: "🔴", color: "#ef4444" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as LogCategory | "all")}
            style={{
              padding: "10px 20px",
              borderRadius: "12px",
              border: "none",
              cursor: "pointer",
              fontWeight: "600",
              fontSize: "0.9rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              transition: "all 0.3s ease",
              background: activeTab === tab.key ? (theme === "dark" ? "rgba(var(--accent-rgb), 0.2)" : "rgba(var(--accent-rgb), 0.1)") : theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
              color: activeTab === tab.key ? (theme === "dark" ? "var(--accent)" : "var(--accent)") : theme === "dark" ? "#94a3b8" : "#64748b",
              boxShadow: activeTab === tab.key ? "0 4px 12px rgba(var(--accent-rgb), 0.2)" : "none",
              borderLeft: tab.color && activeTab === tab.key ? `3px solid ${tab.color}` : "3px solid transparent",
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Columns Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: activeTab === "all" ? "repeat(3, 1fr)" : "1fr",
          gap: "20px",
          height: "calc(100vh - 220px)",
          minHeight: "600px",
          transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        {columns.map((col) => {
          if (activeTab !== "all" && activeTab !== col.key) return null;

          return (
            <div
              key={col.key}
              style={{
                ...glassStyle,
                borderRadius: "20px",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                height: "100%",
                position: "relative",
                transition: "all 0.3s ease",
                ...(isDragging && {
                  borderColor: col.color,
                  borderWidth: "2px",
                  borderStyle: "dashed",
                  opacity: 1,
                }),
              }}
              onDragOver={(e) => {
                if (canReclassifyLogs && isManualTarget(col.key)) handleDragOver(e);
              }}
              onDrop={(e) => {
                if (canReclassifyLogs && isManualTarget(col.key)) void handleDrop(e, col.key);
              }}
            >
              {/* Drop zone indicator when dragging */}
              {canReclassifyLogs && isDragging && (
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: `${col.color}15`,
                    pointerEvents: "none",
                    zIndex: 5,
                    borderRadius: "20px",
                    border: `2px dashed ${col.color}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.2rem",
                    color: col.color,
                    fontWeight: "600",
                    backdropFilter: "blur(4px)",
                  }}
                >
                  <span style={{ background: "rgba(0,0,0,0.7)", padding: "12px 24px", borderRadius: "12px" }}>
                    {col.key === "middle"
                      ? "بخش نامطمئن فقط به‌صورت خودکار تعیین می‌شود"
                      : "رها کنید"}
                  </span>
                </div>
              )}

              {/* Column Header */}
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: `1px solid ${col.color}30`,
                  background: `linear-gradient(135deg, ${col.color}15, transparent)`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexShrink: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontSize: "1.5rem" }}>{col.icon}</span>
                  <div>
                    <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: col.color, margin: 0 }}>{col.title}</h3>
                    <span style={{ fontSize: "var(--app-font-size-sm)", color: theme === "dark" ? "#94a3b8" : "#64748b" }}>{col.description}</span>
                  </div>
                </div>
                <span
                  style={{
                    background: `${col.color}20`,
                    color: col.color,
                    padding: "4px 12px",
                    borderRadius: "20px",
                    fontSize: "0.8rem",
                    fontWeight: "700",
                  }}
                >
                  {col.data.length} مورد
                </span>
              </div>

              {/* Column Content */}
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  overflowX: "hidden",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  minHeight: 0,
                }}
              >
                {isLoading && col.data.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "40px", color: theme === "dark" ? "#64748b" : "#94a3b8" }}>در حال بارگذاری...</div>
                ) : col.data.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "40px", color: theme === "dark" ? "#64748b" : "#94a3b8" }}>
                    <div style={{ fontSize: "2rem", marginBottom: "10px", opacity: 0.5 }}>📭</div>
                    <p>موردی یافت نشد</p>
                  </div>
                ) : (
                  col.data.map((person) => (
                    <div
                      key={person.id}
                      draggable={canReclassifyLogs}
                      onDragStart={(e) => handleDragStart(e, person, col.key)}
                      onDragEnd={handleDragEnd}
                      style={{
                        cursor: canReclassifyLogs ? "grab" : "default",
                        flexShrink: 0,
                        transition: "all 0.3s ease",
                        opacity: draggedItem?.id === person.id ? 0.5 : 1,
                        transform: draggedItem?.id === person.id ? "scale(0.95)" : "scale(1)",
                      }}
                    >
                      <PersonCard person={person} onClick={canLoadPersonnel ? handlePersonClick : undefined} onShowDetails={handleShowDetails} scale={0.9} imageWidth={160} />
                    </div>
                  ))
                )}
              </div>

              {/* Drag hint */}
              {canReclassifyLogs && !isDragging && col.data.length > 0 && (
                <div
                  style={{
                    padding: "8px",
                    textAlign: "center",
                    fontSize: "var(--app-font-size-sm)",
                    color: theme === "dark" ? "#64748b" : "#94a3b8",
                    borderTop: `1px solid ${col.color}15`,
                    opacity: 0.6,
                  }}
                >
                  🔄 برای جابجایی کارت را بکشید
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedLogDetail && (
        <LogDetailModal
          isOpen
          log={selectedLogDetail}
          onClose={handleCloseDetails}
          title="جزئیات کامل لاگ"
        />
      )}

      {/* National Code Modal */}
      {canReclassifyLogs && canLoadPersonnel && showNationalCodeModal && pendingDrop && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2000,
          }}
        >
          <div
            style={{
              ...glassStyle,
              padding: "24px",
              borderRadius: "16px",
              width: "400px",
              maxWidth: "90vw",
              direction: "rtl",
            }}
          >
            <h3 style={{ margin: "0 0 16px 0", textAlign: "center", color: theme === "dark" ? "#fff" : "#000" }}>انتخاب پرسنل</h3>
            <p style={{ marginBottom: "16px", color: theme === "dark" ? "#cbd5e1" : "#475569", textAlign: "center" }}>لطفاً فرد مورد نظر را از لیست پرسنل انتخاب کنید:</p>

            {/* ✅ Replace the old input with ComboBox */}
            <ComboBox
              options={personnelOptions}
              value={effectiveSelectedPersonnelId}
              onChange={(value) => {
                setSelectedPersonnelId(value);
                setUserChangedPersonnelSelection(true);
              }}
              placeholder="انتخاب پرسنل..."
              icon="👤"
              width="100%"
              loading={isPersonnelLoading}
              disabled={isConfirmingDrop}
              error={personnelLoadError ?? undefined}
              emptyMessage="پرسنلی برای انتخاب یافت نشد"
              ariaLabel="انتخاب پرسنل برای ثبت لاگ"
            />

            <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginTop: "20px" }}>
              <button
                onClick={() => {
                  setShowNationalCodeModal(false);
                  setPendingDrop(null);
                  setSelectedPersonnelId(0); // Reset selection
                  setUserChangedPersonnelSelection(false);
                }}
                disabled={isConfirmingDrop}
                style={{
                  padding: "8px 20px",
                  background: "#ef4444",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: isConfirmingDrop ? "not-allowed" : "pointer",
                  opacity: isConfirmingDrop ? 0.65 : 1,
                }}
              >
                انصراف
              </button>
              <button
                onClick={async () => {
                  if (!canReclassifyLogs || !canLoadPersonnel) {
                    setDragError(permissionDeniedMessage);
                    return;
                  }
                  if (!effectiveSelectedPersonnelId) {
                    void alertInfo("لطفاً یک فرد را از لیست انتخاب کنید.");
                    return;
                  }

                  const selectedPerson = personnelList.find(
                    (p) => p.id === effectiveSelectedPersonnelId,
                  );
                  if (!selectedPerson) return;

                  setIsConfirmingDrop(true);
                  const fallback = pendingDrop.person as Detection;
                  const selectedFullName = `${selectedPerson.fname} ${selectedPerson.lname}`.trim();
                  const mutationToken = beginDetectionStoreMutation(
                    pendingDrop.person.id,
                    buildOptimisticDetectionPatch({
                      fallback,
                      classification: "known",
                      nationalCode: selectedPerson.national_code,
                      personnelId: selectedPerson.id,
                      fullName: selectedFullName,
                    }),
                    fallback,
                  );
                  try {
                    const updated = await updateLogPerson(
                      pendingDrop.person.id,
                      buildLogCategoryUpdatePayload(
                        "known",
                        selectedPerson.national_code,
                      ),
                    );
                    completeDetectionStoreMutation(
                      mutationToken,
                      buildDetectionPatchFromLogResponse(updated, {
                        fallback,
                        classification: "known",
                        personnelId: selectedPerson.id,
                        fullNameFallback: selectedFullName,
                      }),
                    );
                    setDragError(null);
                  } catch (err) {
                    rollbackDetectionStoreMutation(mutationToken);
                    console.error("Modal submit error:", err);
                    setDragError(
                      err instanceof Error && err.message
                        ? err.message
                        : "خطا در ثبت انتخاب.",
                    );
                  } finally {
                    setIsConfirmingDrop(false);
                    setShowNationalCodeModal(false);
                    setPendingDrop(null);
                    setSelectedPersonnelId(0); // Reset selection
                    setUserChangedPersonnelSelection(false);
                  }
                }}
                disabled={isConfirmingDrop || isPersonnelLoading || Boolean(personnelLoadError)}
                style={{
                  padding: "8px 20px",
                  background: "#10b981",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor:
                    isConfirmingDrop || isPersonnelLoading || personnelLoadError
                      ? "not-allowed"
                      : "pointer",
                  opacity:
                    isConfirmingDrop || isPersonnelLoading || personnelLoadError
                      ? 0.65
                      : 1,
                }}
              >
                {isConfirmingDrop ? "در حال ثبت..." : "تأیید"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return content;
}
