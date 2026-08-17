// src/app/attendance-reports/components/ShiftTab.tsx
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import AGGridTable from "../../components/ui/ag-grid-table";
import { TableActionButton } from "../../components/ui/TableActionButton";
import { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import { URLs } from "../../config/urls";
import { useTheme } from "../../providers/ThemeProvider";
import { authFetch, useAuth } from "../../providers/AuthProvider";
import { canManageApplication, permissionDeniedMessage } from "../../utils/permissions";
import { alertSuccess, confirmApp, toastError } from "../../utils/alerts";
import { token, topBarStyle } from "../utils/shared";

const ShiftModal = dynamic(() => import("../../components/modals/ShiftModal"), { ssr: false });
const ShiftPersonnelModal = dynamic(() => import("../../components/modals/ShiftPersonnelModal"), { ssr: false });
const BulkShiftAssignmentModal = dynamic(() => import("../../components/modals/BulkShiftAssignmentModal"), { ssr: false });

type Shift = {
  id: number;
  shift_name: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  max_minutes_delay: number;
  max_minutes_early: number;
  max_overtime_hours: number;
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
  personnel_count: number;
};

const SHIFT_TYPE_LABELS: Record<string, string> = {
  morning: "صبح",
  evening: "عصر",
  night: "شب",
  remote: "دورکاری",
  flexible: "منعطف",
  rotating: "چرخشی",
};

const DAY_LABELS: Record<string, string> = {
  saturday: "شنبه",
  sunday: "یکشنبه",
  monday: "دوشنبه",
  tuesday: "سه‌شنبه",
  wednesday: "چهارشنبه",
  thursday: "پنجشنبه",
  friday: "جمعه",
};

export default function ShiftTab() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const isDark = theme === "dark";
  const canManage = canManageApplication(user);

  const [shifts, setShifts] = useState<Shift[]>([]);
  const shiftsById = useMemo(() => new Map(shifts.map((shift: Shift) => [shift.id, shift] as const)), [shifts]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");

  const [isPersonnelModalOpen, setIsPersonnelModalOpen] = useState(false);
  const [isBulkAssignmentModalOpen, setIsBulkAssignmentModalOpen] = useState(false);
  const [selectedShiftForPersonnel, setSelectedShiftForPersonnel] = useState<{
    id: number;
    name: string;
  } | null>(null);

  const BASE_URL = URLs.fastapi.api;

  const fetchShifts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await authFetch(`${BASE_URL}/shifts/`);
      if (!response.ok)
        throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      setShifts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching shifts:", err);
      toastError("خطا در دریافت لیست شیفت‌ها", "خطا");
    } finally {
      setLoading(false);
    }
  }, [BASE_URL]);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);

  const handleCreateShift = async (formData: any) => {
    if (!canManage) throw new Error(permissionDeniedMessage);
    try {
      const response = await authFetch(`${BASE_URL}/shifts/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`,
        );
      }
      setIsModalOpen(false);
      await fetchShifts();
      await alertSuccess("شیفت با موفقیت ایجاد شد!", "ثبت موفق");
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "خطا در ایجاد شیفت",
        "خطا",
      );
      throw err;
    }
  };

  const handleUpdateShift = async (formData: any) => {
    if (!canManage) throw new Error(permissionDeniedMessage);
    if (!editingShift) return;
    try {
      const response = await authFetch(
        `${BASE_URL}/shifts/${editingShift.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        },
      );
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`,
        );
      }
      setIsModalOpen(false);
      setEditingShift(null);
      await fetchShifts();
      await alertSuccess("شیفت با موفقیت به‌روزرسانی شد!", "ویرایش موفق");
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "خطا در به‌روزرسانی شیفت",
        "خطا",
      );
      throw err;
    }
  };

  const handleDeleteShift = async (shift: Shift) => {
    if (!canManage) {
      toastError(permissionDeniedMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(
      `آیا از حذف شیفت "${shift.shift_name}" اطمینان دارید؟`,
    );
    if (!confirmed) return;
    try {
      const response = await authFetch(
        `${BASE_URL}/shifts/${shift.id}`,
        {
          method: "DELETE",
        },
      );
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`,
        );
      }
      await fetchShifts();
      await alertSuccess(
        `شیفت "${shift.shift_name}" با موفقیت حذف شد!`,
        "حذف موفق",
      );
    } catch (err) {
      toastError(err instanceof Error ? err.message : "خطا در حذف شیفت", "خطا");
    }
  };

  const openCreateModal = () => {
    if (!canManage) return;
    setModalMode("create");
    setEditingShift(null);
    setIsModalOpen(true);
  };

  const openEditModal = (shift: Shift) => {
    if (!canManage) return;
    setModalMode("edit");
    setEditingShift(shift);
    setIsModalOpen(true);
  };

  const openPersonnelModal = (shift: Shift) => {
    if (!canManage) return;
    setSelectedShiftForPersonnel({ id: shift.id, name: shift.shift_name });
    setIsPersonnelModalOpen(true);
  };

  // Day badge renderer component
  const DayBadgeRenderer = ({ shift }: { shift: Shift }) => {
    const days = Object.keys(DAY_LABELS).filter(
      (key) => shift[key as keyof Shift] === true,
    );

    const sharedContainerStyle = {
      display: "flex",
      width: "100%",
      height: "100%",
      minHeight: 0,
      boxSizing: "border-box" as const,
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
      flexWrap: "wrap" as const,
      padding: "7px 4px",
    };

    if (days.length === 7) {
      return (
        <div style={sharedContainerStyle}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "28px",
              padding: "3px 12px",
              borderRadius: "14px",
              border: "1px solid rgba(var(--accent-rgb), 0.24)",
              background: "rgba(var(--accent-rgb), 0.1)",
              color: isDark ? "#ffffff" : "#000000",
              fontSize: "var(--app-font-size-xs)",
              fontWeight: 700,
            }}
          >
            همه روزها
          </span>
        </div>
      );
    }

    if (days.length === 0) {
      return (
        <div style={sharedContainerStyle}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "28px",
              padding: "3px 12px",
              borderRadius: "14px",
              border: isDark
                ? "1px solid rgba(148, 163, 184, 0.22)"
                : "1px solid rgba(100, 116, 139, 0.2)",
              background: isDark
                ? "rgba(148, 163, 184, 0.08)"
                : "rgba(100, 116, 139, 0.08)",
              color: isDark ? "#ffffff" : "#000000",
              fontSize: "var(--app-font-size-xs)",
              fontWeight: 700,
            }}
          >
            هیچ روزی
          </span>
        </div>
      );
    }

    const dayOrder = [
      "saturday",
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
    ];
    const sortedDays = days.sort(
      (a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b),
    );

    return (
      <div style={sharedContainerStyle}>
        {sortedDays.map((day) => (
          <span
            key={day}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minWidth: "58px",
              height: "26px",
              padding: "2px 9px",
              borderRadius: "13px",
              border: "1px solid rgba(var(--accent-rgb), 0.2)",
              background: "rgba(var(--accent-rgb), 0.08)",
              color: isDark ? "#ffffff" : "#000000",
              fontFamily: "var(--app-font-family)",
              fontSize: "var(--app-font-size-sm)",
              fontWeight: 650,
              whiteSpace: "nowrap",
            }}
          >
            {DAY_LABELS[day]}
          </span>
        ))}
      </div>
    );
  };

  // ============================================================
  // Columns Definition
  // ============================================================
  const columns = useMemo<AGGridColumn<Shift>[]>(
    () => [
      {
        field: "shift_name",
        headerName: "نام شیفت",
        width: 180,
        filter: true,
        sortable: true,
        cellRenderer: (params: any) => {
          const shift = params.data as Shift;
          return (
            <div
              style={{
                fontWeight: "600",
                color: isDark ? "#e2e8f0" : "#1e293b",
                fontSize: "0.8125rem",
              }}
            >
              {shift?.shift_name || "-"}
            </div>
          );
        },
      },
      {
        field: "shift_type",
        headerName: "نوع شیفت",
        width: 150,
        filter: true,
        sortable: true,
        valueGetter: (params: any) => {
          const type = params.data?.shift_type;
          return SHIFT_TYPE_LABELS[type] || type || "-";
        },
        cellRenderer: (params: any) => {
          const type = params.data?.shift_type;
          const label = SHIFT_TYPE_LABELS[type] || type || "-";
          return (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "76px",
                padding: "4px 11px",
                borderRadius: "14px",
                border: "1px solid rgba(var(--accent-rgb), 0.2)",
                background: "rgba(var(--accent-rgb), 0.08)",
                color: isDark ? "#ffffff" : "#000000",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: 700,
              }}
            >
              {label}
            </span>
          );
        },
      },
      {
        field: "start_time",
        headerName: "ساعت شروع",
        width: 120,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          const time = params.value;
          if (!time) return "—";
          return time.substring(0, 5);
        },
        cellRenderer: (params: any) => {
          const time = params.value;
          if (!time) return "—";
          return (
            <span
              style={{
                fontFamily: "monospace",
                fontWeight: "600",
                color: isDark ? "#e2e8f0" : "#334155",
                fontSize: "0.8125rem",
              }}
            >
              {time.substring(0, 5)}
            </span>
          );
        },
      },
      {
        field: "end_time",
        headerName: "ساعت پایان",
        width: 120,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          const time = params.value;
          if (!time) return "—";
          return time.substring(0, 5);
        },
        cellRenderer: (params: any) => {
          const time = params.value;
          if (!time) return "—";
          return (
            <span
              style={{
                fontFamily: "monospace",
                fontWeight: "600",
                color: isDark ? "#e2e8f0" : "#334155",
                fontSize: "0.8125rem",
              }}
            >
              {time.substring(0, 5)}
            </span>
          );
        },
      },
      {
        field: "max_minutes_delay",
        headerName: "حداکثر تأخیر",
        width: 130,
        filter: true,
        sortable: true,
        cellRenderer: (params: any) => {
          const value = params.value;
          if (!value && value !== 0) return "-";
          return (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "76px",
                padding: "3px 9px",
                borderRadius: "12px",
                border: isDark
                  ? "1px solid rgba(148, 163, 184, 0.2)"
                  : "1px solid rgba(100, 116, 139, 0.18)",
                background: isDark
                  ? "rgba(148, 163, 184, 0.07)"
                  : "rgba(100, 116, 139, 0.06)",
                color: isDark ? "#cbd5e1" : "#475569",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: 650,
              }}
            >
              {value} دقیقه
            </span>
          );
        },
      },
      {
        field: "max_minutes_early",
        headerName: "حداکثر زودآمدگی",
        width: 140,
        filter: true,
        sortable: true,
        cellRenderer: (params: any) => {
          const value = params.value;
          if (!value && value !== 0) return "-";
          return (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "76px",
                padding: "3px 9px",
                borderRadius: "12px",
                border: isDark
                  ? "1px solid rgba(148, 163, 184, 0.2)"
                  : "1px solid rgba(100, 116, 139, 0.18)",
                background: isDark
                  ? "rgba(148, 163, 184, 0.07)"
                  : "rgba(100, 116, 139, 0.06)",
                color: isDark ? "#cbd5e1" : "#475569",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: 650,
              }}
            >
              {value} دقیقه
            </span>
          );
        },
      },
      {
        field: "max_overtime_hours",
        headerName: "حداکثر اضافه‌کار",
        width: 150,
        filter: true,
        sortable: true,
        cellRenderer: (params: any) => {
          const value = params.value;
          if (!value && value !== 0) return "-";
          return (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "76px",
                padding: "3px 9px",
                borderRadius: "12px",
                border: isDark
                  ? "1px solid rgba(148, 163, 184, 0.2)"
                  : "1px solid rgba(100, 116, 139, 0.18)",
                background: isDark
                  ? "rgba(148, 163, 184, 0.07)"
                  : "rgba(100, 116, 139, 0.06)",
                color: isDark ? "#cbd5e1" : "#475569",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: 650,
              }}
            >
              {value} ساعت
            </span>
          );
        },
      },
      {
        field: "days",
        headerName: "روزهای کاری",
        width: 340,
        minWidth: 320,
        filter: true,
        sortable: false,
        cellRenderer: (params: any) => {
          const shift = params.data as Shift;
          if (!shift) return "-";
          return <DayBadgeRenderer shift={shift} />;
        },
      },
      {
        field: "personnel_count",
        headerName: "پرسنل",
        width: 110,
        filter: true,
        sortable: true,
        cellRenderer: (params: any) => {
          const count = params.value || 0;
          return (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "62px",
                padding: "3px 9px",
                borderRadius: "12px",
                border: "1px solid rgba(var(--accent-rgb), 0.18)",
                background: "rgba(var(--accent-rgb), 0.07)",
                color: isDark ? "#ffffff" : "#000000",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: 750,
              }}
            >
              {count} نفر
            </span>
          );
        },
      },
      {
        field: "id",
        headerName: "عملیات",
        width: 260,
        pinned: "left" as const,
        filter: false,
        sortable: false,
        cellRenderer: (p: any) => {
          const shift = p.data as Shift;
          if (!shift) return null;
          return (
            <div
              style={{
                display: "flex",
                gap: "6px",
                justifyContent: "center",
                alignItems: "center",
                height: "100%",
              }}
            >
              {canManage && <button
                className="personnel-btn"
                data-id={shift.id}
                data-name={shift.shift_name}
                style={{
                  background: "rgba(139, 92, 246, 0.12)",
                  border: "1px solid rgba(139, 92, 246, 0.2)",
                  borderRadius: "8px",
                  padding: "4px 10px",
                  color: isDark ? "#ffffff" : "#000000",
                  cursor: "pointer",
                  fontSize: "var(--app-font-size-sm)",
                  fontWeight: "500",
                  transition: "all 0.2s ease",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(139, 92, 246, 0.25)";
                  e.currentTarget.style.transform = "scale(1.05)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(139, 92, 246, 0.12)";
                  e.currentTarget.style.transform = "scale(1)";
                }}
              >
                👥 پرسنل
              </button>}
              {canManage && <TableActionButton action="edit" className="edit-btn" data-id={shift.id} />}
              {canManage && <TableActionButton action="delete" className="delete-btn" data-id={shift.id} data-name={shift.shift_name} />}
              {!canManage && <span style={{ color: "var(--text-muted)" }}>—</span>}
            </div>
          );
        },
      },
    ],
    [canManage, isDark],
  );

  // ============================================================
  // Grid click handlers
  // ============================================================
  useEffect(() => {
    const handleGridClick = (e: MouseEvent) => {
      if (!canManage) return;
      const target = e.target as HTMLElement;

      if (target.classList.contains("edit-btn")) {
        const shiftId = target.getAttribute("data-id");
        if (shiftId) {
          const shift = shiftsById.get(Number(shiftId));
          if (shift) openEditModal(shift);
        }
      }

      if (target.classList.contains("delete-btn")) {
        const shiftId = target.getAttribute("data-id");
        if (shiftId) {
          const shift = shiftsById.get(Number(shiftId));
          if (shift) handleDeleteShift(shift);
        }
      }

      if (target.classList.contains("personnel-btn")) {
        const shiftId = target.getAttribute("data-id");
        const shiftName = target.getAttribute("data-name");
        if (shiftId && shiftName) {
          const shift = shiftsById.get(Number(shiftId));
          if (shift) openPersonnelModal(shift);
        }
      }
    };

    document.addEventListener("click", handleGridClick);
    return () => document.removeEventListener("click", handleGridClick);
  }, [canManage, shiftsById]);

  // ============================================================
  // Render
  // ============================================================
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: token.gap,
        height: "100%",
      }}
    >
      {/* هدر داخلی */}
      <div style={topBarStyle(isDark)}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "1.1rem",
                fontWeight: 700,
                color: isDark ? "#f1f5f9" : "#0f172a",
              }}
            >
              📋 لیست شیفت‌ها
            </h2>
            <p style={{ fontSize: "0.8rem", color: token.muted }}>
              مجموعاً {shifts.length} شیفت در سیستم ثبت شده است
            </p>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            {canManage && <button
              type="button"
              onClick={() => setIsBulkAssignmentModalOpen(true)}
              style={{
                padding: "8px 16px",
                background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "0.85rem",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.3s ease",
              }}
            >
              👥 تخصیص گروهی شیفت
            </button>}
            {canManage && <button
              type="button"
              onClick={openCreateModal}
              style={{
                padding: "8px 16px",
                background: "linear-gradient(135deg, #10b981, #059669)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "0.85rem",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.3s ease",
              }}
            >
              ➕ افزودن شیفت جدید
            </button>}
          </div>
        </div>
      </div>

      {/* جدول - با ارتفاع مشخص و flex:1 */}
      <div style={{ flex: 1, minHeight: 0 }}>
        <AGGridTable<Shift>
          data={shifts}
          columns={columns}
          getRowId={(row) => row.id}
          title=""
          loading={loading}
          lang="fa"
          withPagination={true}
          pageSize={20}
          pageSizeOptions={[10, 20, 50, 100]}
          withSearch={true}
          withExcelExport={true}
          withCsvExport={true}
          withRefresh={true}
          withColumnFit={true}
          autoResizeOnContainer={false}
          withSidebar={true}
          withGrouping={true}
          withSelection={false}
          withStats={false}
          rowHeight={78}
          headerHeight={40}
          className="h-full"
          onRefresh={fetchShifts}
          storageKey="shifts-table"
          autoPersistColumnState={true}
          autoRestoreColumnState={true}
          themeMode={isDark ? "dark" : "light"}
          visualDensity="comfortable"
          designVariant="elevated"
        />
      </div>

      {/* Shift Modal */}
      {canManage && isModalOpen && (
        <ShiftModal
          isOpen
          onClose={() => {
            setIsModalOpen(false);
            setEditingShift(null);
          }}
          onSubmit={
            modalMode === "create" ? handleCreateShift : handleUpdateShift
          }
          mode={modalMode}
          initialData={editingShift}
        />
      )}

      {/* Bulk Shift Assignment Modal */}
      {canManage && isBulkAssignmentModalOpen && (
        <BulkShiftAssignmentModal
          isOpen
          onClose={() => setIsBulkAssignmentModalOpen(false)}
          onAssigned={fetchShifts}
        />
      )}

      {/* Shift Personnel Modal */}
      {canManage && selectedShiftForPersonnel && (
        <ShiftPersonnelModal
          isOpen={isPersonnelModalOpen}
          onClose={() => {
            setIsPersonnelModalOpen(false);
            setSelectedShiftForPersonnel(null);
          }}
          shiftId={selectedShiftForPersonnel.id}
          shiftName={selectedShiftForPersonnel.name}
        />
      )}
    </div>
  );
}