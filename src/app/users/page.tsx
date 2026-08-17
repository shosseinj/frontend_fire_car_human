"use client";

import { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { ICellRendererParams } from "ag-grid-community";
import { ShieldCheck } from "lucide-react";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import { TableActionButton, TableActionGroup } from "../components/ui/TableActionButton";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import { useTheme } from "../providers/ThemeProvider";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { alertSuccess, confirmApp, toastApiError } from "../utils/alerts";
import { buildUrl, URLs } from "../config/urls";
import { normalizeApiPage } from "../utils/apiResponse";
import { formatBrowserLocalDateTime } from "../utils/dateUtils";
import { readApiResponseError } from "../utils/apiError";
import type { ManagedUser } from "../types/permissions";

const UserModal = dynamic(() => import("../components/modals/UserModal"), { ssr: false });
const ChangePasswordModal = dynamic(() => import("../components/modals/ChangePasswordModal"), { ssr: false });

type UserRow = ManagedUser & { created_at: string };
type EditModalState = { user: UserRow; initialTab: "info" | "permissions" };

const normalizeUserRow = (value: UserRow): UserRow => ({
  ...value,
  email: value.email ?? null,
  full_name: value.full_name ?? null,
  permissions: Array.isArray(value.permissions) ? value.permissions.filter((item): item is string => typeof item === "string") : [],
});

export default function UsersPage() {
  const { theme } = useTheme();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editModal, setEditModal] = useState<EditModalState | null>(null);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);

  const fetchUsers = useCallback<AGGridServerSideFetch<UserRow>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    try {
      if (!isDerivedRequest) setLoading(true);
      const response = await authFetch(buildUrl(URLs.fastapi.auth.users, {
        search: request.quickFilter || undefined,
        skip: request.skip,
        limit: request.limit,
      }), { signal: request.signal });
      if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت لیست کاربران");
      const page = normalizeApiPage<UserRow>(response, await response.json(), ["users"]);
      const rows = page.items.map(normalizeUserRow);
      if (!isDerivedRequest) { setUsers(rows); setTotalUsers(page.total); }
      return { rows, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      if (!isDerivedRequest) toastApiError(error, "خطا در دریافت لیست کاربران");
      throw error;
    } finally {
      if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
    }
  }, []);

  const refreshUsers = useCallback(async () => { setServerSideRefreshKey((current) => current + 1); }, []);

  const handleChangePassword = async (formData: { old_password: string; new_password: string; confirm_new_password: string }) => {
    try {
      const response = await authFetch(URLs.fastapi.auth.changePassword, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password: formData.old_password, new_password: formData.new_password, confirm_password: formData.confirm_new_password }),
      });
      if (!response.ok) throw await readApiResponseError(response, "خطا در تغییر رمز عبور");
      void alertSuccess("رمز عبور با موفقیت تغییر کرد! لطفاً دوباره وارد شوید.", "تغییر رمز موفق");
      window.setTimeout(() => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.href = "/auth/login";
      }, 3000);
      return true;
    } catch (error: unknown) {
      toastApiError(error, "خطا در تغییر رمز عبور");
      throw error;
    }
  };

  const handleDeleteUser = useCallback(async (target: UserRow) => {
    const confirmed = await confirmApp(`آیا از حذف کاربر "${target.username}" اطمینان دارید؟`);
    if (!confirmed) return;
    try {
      const response = await authFetch(URLs.fastapi.auth.deleteUser(target.id), { method: "DELETE" });
      if (!response.ok) throw await readApiResponseError(response, "خطا در حذف کاربر");
      await refreshUsers();
      void alertSuccess(`کاربر "${target.username}" با موفقیت حذف شد!`, "حذف موفق");
    } catch (error: unknown) {
      toastApiError(error, "خطا در حذف کاربر");
    }
  }, [refreshUsers]);

  const columns = useMemo<AGGridColumn<UserRow>[]>(() => [
    { field: "id", headerName: "شناسه", width: 80, filter: true, sortable: true },
    { field: "username", headerName: "نام کاربری", width: 150, filter: true, sortable: true },
    { field: "full_name", headerName: "نام کامل", width: 180, filter: true, sortable: true, valueFormatter: ({ value }) => String(value ?? "") },
    { field: "email", headerName: "ایمیل", width: 220, filter: true, sortable: true, valueFormatter: ({ value }) => String(value ?? "") },
    {
      field: "permissions",
      headerName: "دسترسی‌ها",
      width: 130,
      filter: false,
      sortable: false,
      cellRenderer: (params: ICellRendererParams<UserRow>) => {
        const count = params.data?.permissions?.length ?? 0;
        return <span title={params.data?.permissions?.join("، ") || "بدون دسترسی"}>{count > 0 ? `${count} مجوز` : "بدون مجوز"}</span>;
      },
    },
    {
      field: "is_active",
      headerName: "وضعیت",
      width: 100,
      filter: true,
      sortable: true,
      cellRenderer: (params: ICellRendererParams<UserRow>) => params.value ? <span style={{ color: "#22c55e" }}>🟢 فعال</span> : <span style={{ color: "#ef4444" }}>🔴 غیرفعال</span>,
    },
    {
      field: "created_at_jalali",
      headerName: "تاریخ ایجاد",
      width: 180,
      filter: true,
      sortable: true,
      fieldType: "date",
      valueFormatter: ({ value }) => formatBrowserLocalDateTime(value, { placeholder: "", options: { year: "numeric", month: "numeric", day: "numeric" } }),
    },
    {
      field: "actions",
      headerName: "عملیات",
      width: 150,
      filter: false,
      sortable: false,
      pinned: "left",
      cellRenderer: (params: ICellRendererParams<UserRow>) => {
        const target = params.data;
        if (!target) return null;
        const isSelf = currentUser?.id === target.id;
        const selfMessage = "امکان تغییر دسترسی‌های حساب خودتان از این بخش وجود ندارد";
        return (
          <TableActionGroup>
            <TableActionButton action="edit" label="ویرایش کاربر" onClick={() => setEditModal({ user: target, initialTab: "info" })} disabled={isSelf} title={isSelf ? selfMessage : "ویرایش کاربر و دسترسی‌ها"} />
            <TableActionButton action="edit" label="دسترسی‌ها" icon={<ShieldCheck aria-hidden="true" />} onClick={() => setEditModal({ user: target, initialTab: "permissions" })} disabled={isSelf} title={isSelf ? selfMessage : "مدیریت دسترسی‌های کاربر"} />
            <TableActionButton action="delete" onClick={() => void handleDeleteUser(target)} disabled={isSelf} title={isSelf ? "امکان حذف حساب کاربری خودتان وجود ندارد" : "حذف کاربر"} />
          </TableActionGroup>
        );
      },
    },
  ], [currentUser?.id, handleDeleteUser]);

  const isDark = theme === "dark";

  return (
    <Layout title="👥 مدیریت کاربران" subtitle="ایجاد کاربران و مدیریت دسترسی‌های سامانه" showHeader showFooter>
      <style>{`.hover-effect:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.2)}`}</style>
      <div style={{ width: "100%", flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "6px", height: "100%" }}>
        <div style={{ background: isDark ? "rgba(16,18,27,.7)" : "rgba(255,255,255,.95)", backdropFilter: "blur(12px)", border: isDark ? "1px solid rgba(255,255,255,.1)" : "1px solid rgba(0,0,0,.1)", borderRadius: "16px", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "10px 12px", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", flexWrap: "wrap", gap: "12px", flexShrink: 0 }}>
              <div><h2 style={{ fontSize: "1.3rem", fontWeight: "700", color: "var(--accent)", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}><span>📋</span><span>لیست کاربران</span></h2><p style={{ fontSize: ".85rem", color: isDark ? "#94a3b8" : "#64748b", marginTop: "4px" }}>مجموعاً {totalUsers} کاربر در سیستم ثبت شده است</p></div>
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <button onClick={() => setIsChangePasswordModalOpen(true)} className="hover-effect" style={{ padding: "12px 24px", background: "linear-gradient(135deg,#f59e0b,#d97706)", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: ".95rem", display: "flex", alignItems: "center", gap: "8px" }}><span>🔑</span><span>تغییر رمز عبور</span></button>
                <button onClick={() => setIsCreateModalOpen(true)} className="hover-effect" style={{ padding: "12px 24px", background: "linear-gradient(135deg,#10b981,#059669)", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: ".95rem", display: "flex", alignItems: "center", gap: "8px" }}><span>➕</span><span>افزودن کاربر جدید</span></button>
              </div>
            </div>
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              <AGGridTable<UserRow>
                data={users}
                columns={columns}
                getRowId={(row) => row.id}
                title=""
                loading={loading}
                lang="fa"
                withPagination
                pageSize={20}
                rowModelType="serverSide"
                serverSideFetch={fetchUsers}
                serverSideOptions={{ pageSize: 20, maxPageSize: 200 }}
                serverSideRefreshKey={serverSideRefreshKey}
                estimatedRowCount={totalUsers}
                cacheBlockSize={20}
                maxBlocksInCache={2}
                pageSizeOptions={[10,20,50,100]}
                withSearch
                withExcelExport
                withCsvExport
                withRefresh
                withColumnFit
                withSidebar
                withGrouping
                withSelection={false}
                withStats={false}
                rowHeight={42}
                headerHeight={34}
                className="flex-1 min-h-0"
                onRefresh={refreshUsers}
                storageKey="users-table"
                autoPersistColumnState
                autoRestoreColumnState
                themeMode={isDark ? "dark" : "light"}
                visualDensity="compact"
                designVariant="minimal"
              />
            </div>
          </div>
        </div>
      </div>

      {isCreateModalOpen ? <UserModal isOpen mode="create" initialTab="info" onClose={() => setIsCreateModalOpen(false)} onChanged={refreshUsers} /> : null}
      {editModal ? <UserModal isOpen mode="edit" user={editModal.user} initialTab={editModal.initialTab} onClose={() => setEditModal(null)} onChanged={refreshUsers} /> : null}
      {isChangePasswordModalOpen ? <ChangePasswordModal isOpen onClose={() => setIsChangePasswordModalOpen(false)} onSubmit={handleChangePassword} /> : null}
    </Layout>
  );
}
