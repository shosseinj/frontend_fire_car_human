// src/app/attendance-reports/components/PayrollTab.tsx

"use client";

import { useState, useEffect, useMemo, useCallback, memo, useContext } from "react";
import AGGridTable from "../../components/ui/ag-grid-table";
import { TableActionButton } from "../../components/ui/TableActionButton";
import { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import ComboBox from "../../components/ui/ComboBox";
import {
  usePersonnel,
  usePersonnelCombo,
  useYearMonthDayOptions,
  useCurrentJalali,
  useAbortFetch,
  useAlerts,
} from "../hooks";
import { sharedTableProps, statBarStyle, inputStyle, token } from "../utils/shared";
import { ThemeCtx } from "../utils/shared";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { Card, ActionBtn, FilterGroup, SimpleModal, DeleteModal, formBtnRow, PersonnelCell } from "./UI";
import { persianMonths } from "../../utils/dateUtils";
import { buildEditModalTitle } from "../../utils/editModalTitle";

type PayrollStatus = "paid" | "pending" | "draft";

type GridValueParams<T> = { value?: T };
type GridRowParams<T> = { data?: T };
type PayrollUpdatePayload = Partial<Pick<PayrollRecord, "base_salary" | "overtime_hours" | "bonuses" | "deductions" | "status">>;

const getErrorMessage = (error: unknown) => error instanceof Error ? error.message : "خطای نامشخص";

type PayrollRecord = {
  id: number;
  person: string;
  fname: string;
  lname: string;
  full_name: string;
  year: number;
  month: number;
  month_label: string;
  base_salary: number;
  overtime_hours: number;
  overtime_pay: number;
  bonuses: number;
  deductions: number;
  net_pay: number;
  status: PayrollStatus;
};

const PAYMENT_STATUS: Record<string, { label: string; color: string; icon: string }> = {
  paid: { label: "پرداخت شده", color: "#22c55e", icon: "✅" },
  pending: { label: "در انتظار", color: "#f59e0b", icon: "⏳" },
  draft: { label: "پیش‌نویس", color: "#94a3b8", icon: "📝" },
};

const PayrollTab = memo(() => {
  const { isDark } = useContext(ThemeCtx);
  const currentJalali = useCurrentJalali();
  const [jalaliYear, setJalaliYear] = useState(currentJalali.year);
  const [jalaliMonth, setJalaliMonth] = useState(currentJalali.month);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<number>(0);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selected, setSelected] = useState<PayrollRecord | null>(null);
  const [createPersonnelId, setCreatePersonnelId] = useState<number | null>(null);
  const [createStatus, setCreateStatus] = useState<PayrollStatus>("draft");
  const [editStatus, setEditStatus] = useState<PayrollStatus>("draft");
  const [deleteState, setDeleteState] = useState<{ show: boolean; id: number | null; name: string }>({
    show: false,
    id: null,
    name: "",
  });

  const personnelOptions = usePersonnel();
  const personnelCombo = usePersonnelCombo(personnelOptions);
  const { yearOptions, monthOptions } = useYearMonthDayOptions(currentJalali.year);
  const { showSuccess, showError, AlertsUI } = useAlerts();

  const getPersonnelCode = useCallback(() =>
    selectedPersonnelId === 0
      ? ""
      : personnelOptions.find((p) => p.id === selectedPersonnelId)?.national_code ?? "",
    [selectedPersonnelId, personnelOptions]
  );

  const { data: rawData, loading, refetch } = useAbortFetch<PayrollRecord[]>(
    async (signal) => {
      const params: Record<string, string> = {
        jalali_year: jalaliYear.toString(),
        jalali_month: jalaliMonth.toString(),
      };
      const code = getPersonnelCode();
      if (code) params.personnel_id = code;
      const res = await authFetch(
        `${URLs.fastapi.api}/payroll/monthly?${new URLSearchParams(params)}`,
        { cache: "no-store", signal }
      );
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.detail || "خطا در دریافت");
      }
      const json = await res.json();
      return (json || []).map((r: PayrollRecord) => ({
        ...r,
        month_label: persianMonths[r.month - 1] || `${r.month}`,
      }));
    },
    [jalaliYear, jalaliMonth, getPersonnelCode]
  );

  const data = useMemo(() => rawData ?? [], [rawData]);
  const dataById = useMemo(() => new Map(data.map((record: PayrollRecord) => [record.id, record] as const)), [data]);

  const stats = useMemo(() => {
    if (!data.length) return null;
    return {
      totalPersonnel: data.length,
      totalBaseSalary: data.reduce((s, r) => s + (r.base_salary || 0), 0),
      totalNetPay: data.reduce((s, r) => s + (r.net_pay || 0), 0),
    };
  }, [dataById]);

  const handleCreate = useCallback(
    async (fd: FormData) => {
      const personnelValue = String(fd.get("personnel_id") ?? "").trim();
      if (!personnelValue) {
        showError("انتخاب پرسنل الزامی است");
        return;
      }
      try {
        const res = await authFetch(`${URLs.fastapi.api}/payroll/monthly`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            personnel_id: parseInt(fd.get("personnel_id") as string),
            base_salary: parseInt(fd.get("base_salary") as string),
            overtime_hours: parseFloat(fd.get("overtime_hours") as string) || 0,
            bonuses: parseInt(fd.get("bonuses") as string) || 0,
            deductions: parseInt(fd.get("deductions") as string) || 0,
            status: fd.get("status"),
          }),
        });
        if (!res.ok) {
          const errorData = await res.json().catch(() => ({})) as { detail?: string };
          throw new Error(errorData.detail || "خطا");
        }
        showSuccess("حقوق ثبت شد");
        refetch();
        setIsCreateOpen(false);
      } catch (error: unknown) {
        showError(getErrorMessage(error));
      }
    },
    [showSuccess, showError, refetch]
  );

  const handleUpdate = useCallback(
    async (fd: FormData) => {
      if (!selected) return;
      try {
        const payload: PayrollUpdatePayload = {};
        const numericFields: Array<keyof Pick<PayrollRecord, "base_salary" | "overtime_hours" | "bonuses" | "deductions">> = [
          "base_salary",
          "overtime_hours",
          "bonuses",
          "deductions",
        ];
        numericFields.forEach((field) => {
          const fieldValue = fd.get(field);
          if (fieldValue) payload[field] = Number.parseFloat(String(fieldValue));
        });
        const s = fd.get("status");
        if (s) payload.status = String(s) as PayrollStatus;
        const res = await authFetch(`${URLs.fastapi.api}/payroll/monthly/${selected.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errorData = await res.json().catch(() => ({})) as { detail?: string };
          throw new Error(errorData.detail || "خطا");
        }
        showSuccess("حقوق بروزرسانی شد");
        refetch();
        setIsEditOpen(false);
        setSelected(null);
      } catch (error: unknown) {
        showError(getErrorMessage(error));
      }
    },
    [selected, showSuccess, showError, refetch]
  );

  const handleDelete = useCallback(async () => {
    if (!deleteState.id) return;
    try {
      const res = await authFetch(`${URLs.fastapi.api}/payroll/monthly/${deleteState.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("خطا در حذف");
      showSuccess(`حقوق "${deleteState.name}" حذف شد`);
      refetch();
      setDeleteState({ show: false, id: null, name: "" });
    } catch (error: unknown) {
      showError(getErrorMessage(error));
    }
  }, [deleteState, showSuccess, showError, refetch]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const id = Number(t.getAttribute("data-id"));
      if (t.classList.contains("pr-edit")) {
        const f = dataById.get(id);
        if (f) {
          setSelected(f);
          setEditStatus(f.status);
          setIsEditOpen(true);
        }
      }
      if (t.classList.contains("pr-delete")) {
        const f = dataById.get(id);
        if (f) setDeleteState({ show: true, id: f.id, name: t.getAttribute("data-name") || "" });
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [data]);

  const columns = useMemo<AGGridColumn<PayrollRecord>[]>(
    () => [
      {
        field: "full_name",
        headerName: "پرسنل",
        width: 200,
        filter: true,
        sortable: true,
        cellRenderer: (p: GridRowParams<PayrollRecord>) => (p.data ? <PersonnelCell row={p.data} isDark={isDark} /> : null),
      },
      { field: "month_label", headerName: "ماه", width: 120, filter: true, sortable: true },
      {
        field: "base_salary",
        headerName: "حقوق پایه",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (p: GridValueParams<number>) => p.value?.toLocaleString("fa-IR") || "۰",
      },
      {
        field: "overtime_hours",
        headerName: "اضافه‌کار (ساعت)",
        width: 140,
        filter: true,
        sortable: true,
        valueFormatter: (p: GridValueParams<number>) => p.value?.toFixed(1) || "۰",
      },
      {
        field: "overtime_pay",
        headerName: "مبلغ اضافه‌کار",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (p: GridValueParams<number>) => p.value?.toLocaleString("fa-IR") || "۰",
      },
      {
        field: "bonuses",
        headerName: "پاداش",
        width: 130,
        filter: true,
        sortable: true,
        valueFormatter: (p: GridValueParams<number>) => p.value?.toLocaleString("fa-IR") || "۰",
      },
      {
        field: "deductions",
        headerName: "کسورات",
        width: 130,
        filter: true,
        sortable: true,
        cellStyle: (p: GridValueParams<number>) => ({ color: (p.value ?? 0) > 0 ? "#ef4444" : token.muted }),
        valueFormatter: (p: GridValueParams<number>) => p.value?.toLocaleString("fa-IR") || "۰",
      },
      {
        field: "net_pay",
        headerName: "خالص",
        width: 150,
        filter: true,
        sortable: true,
        cellStyle: (p: GridValueParams<number>) => ({ color: (p.value ?? 0) > 0 ? "#22c55e" : token.muted, fontWeight: 700 }),
        valueFormatter: (p: GridValueParams<number>) => p.value?.toLocaleString("fa-IR") || "۰",
      },
      {
        field: "status",
        headerName: "وضعیت",
        width: 140,
        filter: true,
        sortable: true,
        cellRenderer: (p: GridValueParams<PayrollStatus>) => {
          const status = p.value ?? "draft";
          const info = PAYMENT_STATUS[status] || { label: status, color: "#94a3b8", icon: "❓" };
          return (
            <span style={{ color: info.color, fontWeight: 600 }}>
              {info.icon} {info.label}
            </span>
          );
        },
      },
      {
        field: "id",
        headerName: "عملیات",
        width: 180,
        pinned: "left" as const,
        filter: false,
        sortable: false,
        cellRenderer: (p: GridRowParams<PayrollRecord>) => {
          const row = p.data;
          if (!row) return null;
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
              <TableActionButton action="edit" className="pr-edit" data-id={row.id} />
              <TableActionButton action="delete" className="pr-delete" data-id={row.id} data-name={`${row.full_name} (${row.month_label} ${row.year})`} />
            </div>
          );
        },
      },
    ],
    [isDark]
  );

  const payrollInputs = (defaults?: PayrollRecord) => (
    <>
      {!defaults && (
        <ComboBox<number>
          name="personnel_id"
          options={personnelOptions.map((person) => ({ value: person.id, label: `${person.full_name} (${person.national_code})` }))}
          value={createPersonnelId}
          onChange={setCreatePersonnelId}
          placeholder="انتخاب پرسنل"
          required
          ariaLabel="پرسنل"
        />
      )}
      <input
        type="number"
        name="base_salary"
        defaultValue={defaults?.base_salary}
        placeholder="حقوق پایه *"
        required={!defaults}
        style={inputStyle(isDark)}
      />
      <input
        type="number"
        name="overtime_hours"
        defaultValue={defaults?.overtime_hours}
        step="0.5"
        placeholder="اضافه‌کار (ساعت)"
        style={inputStyle(isDark)}
      />
      <input
        type="number"
        name="bonuses"
        defaultValue={defaults?.bonuses}
        placeholder="پاداش"
        style={inputStyle(isDark)}
      />
      <input
        type="number"
        name="deductions"
        defaultValue={defaults?.deductions}
        placeholder="کسورات"
        style={inputStyle(isDark)}
      />
      <ComboBox<PayrollStatus>
        name="status"
        options={[
          { value: "draft", label: "پیش‌نویس" },
          { value: "pending", label: "در انتظار" },
          { value: "paid", label: "پرداخت شده" },
        ]}
        value={defaults ? editStatus : createStatus}
        onChange={defaults ? setEditStatus : setCreateStatus}
        searchable={false}
        ariaLabel="وضعیت حقوق"
      />
    </>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: token.gap }}>
      {AlertsUI}
      <Card>
        <div
          style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap" as const,
            alignItems: "center",
          }}
        >
          <FilterGroup label="سال:">
            <div style={{ minWidth: "110px", position: "relative", zIndex: 10 }}>
              <ComboBox
                options={yearOptions}
                value={jalaliYear}
                onChange={setJalaliYear}
                placeholder="سال"
                icon="📅"
              />
            </div>
          </FilterGroup>
          <FilterGroup label="ماه:">
            <div style={{ minWidth: "120px", position: "relative", zIndex: 10 }}>
              <ComboBox
                options={monthOptions}
                value={jalaliMonth}
                onChange={setJalaliMonth}
                placeholder="ماه"
                icon="🗓️"
              />
            </div>
          </FilterGroup>
          <FilterGroup label="پرسنل:">
            <div style={{ minWidth: "220px", position: "relative", zIndex: 20 }}>
              <ComboBox
                options={personnelCombo}
                value={selectedPersonnelId}
                onChange={setSelectedPersonnelId}
                placeholder="همه پرسنل"
                icon="👤"
              />
            </div>
          </FilterGroup>
          <ActionBtn
            gradient="linear-gradient(135deg,#10b981,#059669)"
            shadow="rgba(16,185,129,0.30)"
            onClick={() => {
              setCreatePersonnelId(null);
              setCreateStatus("draft");
              setIsCreateOpen(true);
            }}
          >
            ➕ ثبت حقوق
          </ActionBtn>
        </div>
      </Card>

      {stats && (
        <div style={statBarStyle(isDark)}>
          <span style={{ color: token.muted }}>
            👥 پرسنل: <strong style={{ color: "var(--accent)" }}>{stats.totalPersonnel}</strong>
          </span>
          <span style={{ color: token.muted }}>
            💰 حقوق پایه:{" "}
            <strong style={{ color: "var(--accent)" }}>
              {stats.totalBaseSalary.toLocaleString("fa-IR")} ریال
            </strong>
          </span>
          <span style={{ color: token.muted }}>
            ✅ خالص:{" "}
            <strong style={{ color: "#22c55e" }}>
              {stats.totalNetPay.toLocaleString("fa-IR")} ریال
            </strong>
          </span>
        </div>
      )}

      <Card style={{ padding: "12px" }}>
        <AGGridTable<PayrollRecord>
          data={data}
          columns={columns}
          getRowId={(row) => row.id}
          title={`حقوق - ${persianMonths[jalaliMonth - 1]} ${jalaliYear}`}
          loading={loading}
          onRefresh={refetch}
          {...sharedTableProps(isDark, "payroll-tab")}
        />
      </Card>

      <SimpleModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="ثبت حقوق جدید"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCreate(new FormData(e.currentTarget));
          }}
          style={{ display: "flex", flexDirection: "column", gap: "12px" }}
        >
          {payrollInputs()}
          {formBtnRow(
            isDark,
            () => setIsCreateOpen(false),
            "ثبت حقوق",
            "linear-gradient(135deg,#10b981,#059669)"
          )}
        </form>
      </SimpleModal>

      <SimpleModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelected(null);
        }}
        title={selected ? buildEditModalTitle("حقوق", [`${selected.full_name} — ${selected.month_label} ${selected.year.toLocaleString("fa-IR")}`], selected.id) : "ویرایش حقوق"}
      >
        {selected && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleUpdate(new FormData(e.currentTarget));
            }}
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            {payrollInputs(selected)}
            {formBtnRow(
              isDark,
              () => {
                setIsEditOpen(false);
                setSelected(null);
              },
              "بروزرسانی",
              "var(--accent-gradient)"
            )}
          </form>
        )}
      </SimpleModal>

      <DeleteModal
        show={deleteState.show}
        name={deleteState.name}
        entity="حقوق"
        onConfirm={handleDelete}
        onCancel={() => setDeleteState({ show: false, id: null, name: "" })}
      />
    </div>
  );
});

PayrollTab.displayName = "PayrollTab";
export default PayrollTab;