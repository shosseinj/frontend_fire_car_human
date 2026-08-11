"use client";

import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import AGGridTable from "../../components/ui/ag-grid-table";
import type { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import { TableActionButton, TableActionGroup } from "../../components/ui/TableActionButton";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { alertSuccess, confirmApp, toastError } from "../../utils/alerts";
import { Card, SimpleModal } from "./UI";
import { ThemeCtx, token, topBarStyle } from "../utils/shared";

export type EmployeeType = {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  include_in_attendance_reports: boolean;
  personnel_count: number;
  created_at: string;
  updated_at: string;
  created_at_jalali?: string;
  updated_at_jalali?: string | null;
};

type EmployeeTypeForm = {
  name: string;
  description: string;
  is_active: boolean;
  include_in_attendance_reports: boolean;
};

const EMPTY_FORM: EmployeeTypeForm = {
  name: "",
  description: "",
  is_active: true,
  include_in_attendance_reports: false,
};

const readResponseError = async (response: Response, fallback: string) => {
  const payload: unknown = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object") return fallback;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail)) {
    const messages = detail.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const message = (item as { msg?: unknown }).msg;
      return typeof message === "string" ? [message] : [];
    });
    if (messages.length) return messages.join("، ");
  }
  return fallback;
};

export default function EmployeeTypesTab() {
  const { isDark } = useContext(ThemeCtx);
  const [items, setItems] = useState<EmployeeType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EmployeeType | null>(null);
  const [form, setForm] = useState<EmployeeTypeForm>(EMPTY_FORM);

  const fetchEmployeeTypes = useCallback(async () => {
    try {
      setLoading(true);
      const response = await authFetch(`${URLs.fastapi.employeeTypes}/`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(await readResponseError(response, "خطا در دریافت انواع افراد"));
      }
      const payload: unknown = await response.json();
      setItems(Array.isArray(payload) ? (payload as EmployeeType[]) : []);
    } catch (error) {
      console.error("Error fetching employee types:", error);
      toastError(error instanceof Error ? error.message : "خطا در دریافت انواع افراد", "خطا");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEmployeeTypes();
  }, [fetchEmployeeTypes]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (item: EmployeeType) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description ?? "",
      is_active: item.is_active,
      include_in_attendance_reports: item.include_in_attendance_reports,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingItem(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      toastError("نام نوع استخدام الزامی است", "خطا");
      return;
    }

    try {
      setSaving(true);
      const isEdit = Boolean(editingItem);
      const url = isEdit ? URLs.fastapi.employeeTypeById(editingItem!.id) : `${URLs.fastapi.employeeTypes}/`;
      const response = await authFetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name,
          description: form.description.trim() || null,
          is_active: form.is_active,
          include_in_attendance_reports: form.include_in_attendance_reports,
        }),
      });
      if (!response.ok) {
        throw new Error(await readResponseError(response, isEdit ? "خطا در ویرایش نوع استخدام" : "خطا در ایجاد نوع استخدام"));
      }

      closeModal();
      await fetchEmployeeTypes();
      await alertSuccess(isEdit ? "نوع استخدام با موفقیت ویرایش شد." : "نوع استخدام با موفقیت ایجاد شد.", isEdit ? "ویرایش موفق" : "ثبت موفق");
    } catch (error) {
      console.error("Error saving employee type:", error);
      toastError(error instanceof Error ? error.message : "خطا در ذخیره نوع استخدام", "خطا");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: EmployeeType) => {
    const confirmed = await confirmApp(`آیا از حذف نوع استخدام «${item.name}» اطمینان دارید؟`);
    if (!confirmed) return;

    try {
      const response = await authFetch(URLs.fastapi.employeeTypeById(item.id), {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(await readResponseError(response, "خطا در حذف نوع استخدام"));
      }
      await fetchEmployeeTypes();
      await alertSuccess(`نوع استخدام «${item.name}» با موفقیت حذف شد.`, "حذف موفق");
    } catch (error) {
      console.error("Error deleting employee type:", error);
      toastError(error instanceof Error ? error.message : "خطا در حذف نوع استخدام", "خطا");
    }
  };

  const columns = useMemo<AGGridColumn<EmployeeType>[]>(
    () => [
      {
        field: "name",
        headerName: "نام نوع استخدام",
        minWidth: 180,
        flex: 1,
        filter: true,
        sortable: true,
      },
      {
        field: "description",
        headerName: "توضیحات",
        minWidth: 220,
        flex: 1.4,
        filter: true,
        sortable: true,
        valueFormatter: ({ value }) => value || "—",
      },
      {
        field: "is_active",
        headerName: "وضعیت",
        width: 120,
        filter: true,
        sortable: true,
        valueGetter: ({ data }) => (data?.is_active ? "فعال" : "غیرفعال"),
        cellRenderer: ({ data }: { data?: EmployeeType }) => (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minWidth: 70,
              padding: "4px 10px",
              borderRadius: 999,
              fontWeight: 700,
              fontSize: "var(--app-font-size-xs)",
              color: data?.is_active ? "#16a34a" : "#64748b",
              background: data?.is_active ? "rgba(34,197,94,.12)" : "rgba(100,116,139,.12)",
            }}
          >
            {data?.is_active ? "فعال" : "غیرفعال"}
          </span>
        ),
      },
      {
        field: "include_in_attendance_reports",
        headerName: "گزارش حضور و غیاب",
        width: 165,
        filter: true,
        sortable: true,
        valueGetter: ({ data }) => (data?.include_in_attendance_reports ? "محاسبه شود" : "محاسبه نشود"),
        cellRenderer: ({ data }: { data?: EmployeeType }) => <span style={{ fontWeight: 700 }}>{data?.include_in_attendance_reports ? "✅ محاسبه شود" : "— محاسبه نشود"}</span>,
      },
      {
        field: "personnel_count",
        headerName: "تعداد کارکنان",
        width: 135,
        filter: "agNumberColumnFilter",
        sortable: true,
      },
      {
        field: "updated_at_jalali",
        headerName: "آخرین ویرایش",
        minWidth: 165,
        sortable: true,
        valueGetter: ({ data }) => data?.updated_at_jalali || data?.created_at_jalali || "—",
      },
      {
        field: "id",
        headerName: "عملیات",
        width: 120,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }: { data?: EmployeeType }) =>
          data ? (
            <TableActionGroup>
              <TableActionButton action="edit" onClick={() => openEditModal(data)} />
              <TableActionButton action="delete" onClick={() => void handleDelete(data)} title={data.personnel_count > 0 ? "حذف فقط در صورت نداشتن پرسنل وابسته ممکن است" : "حذف"} />
            </TableActionGroup>
          ) : null,
      },
    ],
    [],
  );

  const fieldStyle = {
    width: "100%",
    borderRadius: 10,
    border: isDark ? "1px solid rgba(255,255,255,.14)" : "1px solid rgba(15,23,42,.16)",
    background: isDark ? "rgba(255,255,255,.05)" : "rgba(248,250,252,.9)",
    color: isDark ? "#f8fafc" : "#0f172a",
    padding: "9px 11px",
    fontFamily: "inherit",
    fontSize: "var(--app-font-size-sm)",
    outline: "none",
    boxSizing: "border-box" as const,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: token.gap, height: "100%", minHeight: 0 }}>
      <div style={topBarStyle(isDark)}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%" }}>
          <div>
            <div style={{ fontWeight: 800, color: isDark ? "#fff" : "#0f172a" }}>مدیریت انواع افراد</div>
            <div style={{ color: token.muted, fontSize: "var(--app-font-size-xs)", marginTop: 2 }}>نوع‌های قابل انتخاب در ثبت و ویرایش کارکنان و نحوه ورود آن‌ها به گزارش حضور و غیاب</div>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            style={{
              border: 0,
              borderRadius: 10,
              padding: "8px 16px",
              background: "var(--accent-gradient)",
              color: "#fff",
              fontWeight: 800,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            + نوع استخدام جدید
          </button>
        </div>
      </div>

      <Card style={{ padding: 12, flex: 1, minHeight: 0 }}>
        <AGGridTable<EmployeeType>
          data={items}
          columns={columns}
          getRowId={(row) => row.id}
          loading={loading}
          withSearch
          withRefresh
          withColumnFit
          withSidebar
          withGrouping
          withExcelExport
          withCsvExport
          withStats={false}
          rowHeight={52}
          headerHeight={40}
          className="h-full"
          onRefresh={fetchEmployeeTypes}
          storageKey="employee-types-tab-table"
          autoPersistColumnState
          autoRestoreColumnState
          themeMode={isDark ? "dark" : "light"}
          visualDensity="comfortable"
          designVariant="elevated"
        />
      </Card>

      <SimpleModal isOpen={isModalOpen} onClose={closeModal} title={editingItem ? "✏️ ویرایش نوع استخدام" : "➕ ایجاد نوع استخدام"}>
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }} dir="rtl">
          <label style={{ display: "grid", gap: 6, fontWeight: 700, color: isDark ? "#f8fafc" : "#0f172a" }}>
            نام نوع استخدام
            <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} maxLength={200} required disabled={saving} style={fieldStyle} placeholder="مثلاً کارمند، پیمانکار یا مهمان" />
          </label>

          <label style={{ display: "grid", gap: 6, fontWeight: 700, color: isDark ? "#f8fafc" : "#0f172a" }}>
            توضیحات
            <textarea
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              disabled={saving}
              rows={4}
              style={{ ...fieldStyle, resize: "vertical", minHeight: 92 }}
              placeholder="توضیح اختیاری درباره این نوع استخدام"
            />
          </label>

          <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer", color: isDark ? "#f8fafc" : "#0f172a", fontWeight: 700 }}>
            <input type="checkbox" checked={form.is_active} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} disabled={saving} />
            فعال باشد و در انتخاب نوع استخدام قابل استفاده باشد
          </label>

          <label style={{ display: "flex", alignItems: "flex-start", gap: 9, cursor: "pointer", color: isDark ? "#f8fafc" : "#0f172a", fontWeight: 700 }}>
            <input type="checkbox" checked={form.include_in_attendance_reports} onChange={(event) => setForm((current) => ({ ...current, include_in_attendance_reports: event.target.checked }))} disabled={saving} style={{ marginTop: 3 }} />
            <span>
              در گزارش‌های حضور و غیاب محاسبه شود
              <small style={{ display: "block", color: token.muted, fontWeight: 500, marginTop: 3 }}>افراد این نوع در محاسبات و خروجی‌های حضور و غیاب لحاظ می‌شوند.</small>
            </span>
          </label>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={closeModal}
              disabled={saving}
              style={{
                padding: "8px 18px",
                borderRadius: 9,
                border: isDark ? "1px solid rgba(255,255,255,.16)" : "1px solid rgba(15,23,42,.16)",
                background: "transparent",
                color: isDark ? "#fff" : "#0f172a",
                cursor: saving ? "not-allowed" : "pointer",
                fontWeight: 700,
              }}
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: "8px 18px",
                borderRadius: 9,
                border: 0,
                background: "var(--accent-gradient)",
                color: "#fff",
                cursor: saving ? "not-allowed" : "pointer",
                fontWeight: 800,
                opacity: saving ? 0.65 : 1,
              }}
            >
              {saving ? "در حال ذخیره..." : editingItem ? "ذخیره تغییرات" : "ایجاد نوع استخدام"}
            </button>
          </div>
        </form>
      </SimpleModal>
    </div>
  );
}
