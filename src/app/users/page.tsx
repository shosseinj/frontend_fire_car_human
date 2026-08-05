// src/app/users/page.tsx
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import { TableActionButton } from "../components/ui/TableActionButton";
import { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import { useTheme } from "../providers/ThemeProvider";
import { authFetch } from "../providers/AuthProvider";
import { alertSuccess, confirmApp, toastError } from "../utils/alerts";
import { buildUrl, URLs } from "../config/urls";
import { normalizeApiPage } from "../utils/apiResponse";
import { formatBrowserLocalDateTime } from "../utils/dateUtils";
import { isSuperuserRole, roleLabel } from "../utils/permissions";

const UserModal = dynamic(() => import("../components/modals/UserModal"), { ssr: false });
const ChangePasswordModal = dynamic(() => import("../components/modals/ChangePasswordModal"), { ssr: false });

type User = {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
};

export default function UsersPage() {
  const { theme } = useTheme();
  const [users, setUsers] = useState<User[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const usersById = useMemo(() => new Map(users.map((user: User) => [user.id, user] as const)), [users]);
  const [loading, setLoading] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false); // Add this state

  const fetchUsers = useCallback<AGGridServerSideFetch<User>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    try {
      if (!isDerivedRequest) setLoading(true);
      const response = await authFetch(
        buildUrl(URLs.fastapi.auth.users, {
          search: request.quickFilter || undefined,
          skip: request.skip,
          limit: request.limit,
        }),
        { signal: request.signal },
      );
      if (!response.ok) throw new Error("Failed to fetch users");
      const page = normalizeApiPage<User>(response, await response.json(), ["users"]);
      if (!isDerivedRequest) {
        setUsers(page.items);
        setTotalUsers(page.total);
      }
      return { rows: page.items, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      if (!isDerivedRequest) toastError("خطا در دریافت لیست کاربران", "خطا");
      throw error;
    } finally {
      if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
    }
  }, []);

  const refreshUsers = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  const handleCreateUser = async (formData: any) => {
    try {
      const response = await authFetch(URLs.fastapi.auth.createUser, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const err = await response.json();
        throw err;
      }

      await refreshUsers();
      void alertSuccess("کاربر با موفقیت ایجاد شد!", "ثبت موفق");
      return true;
    } catch (err: any) {
      console.error("Create user error:", err);
      throw err;
    }
  };

  // Add this handler for changing password
  const handleChangePassword = async (formData: { old_password: string; new_password: string; confirm_new_password: string }) => {
    try {
      const response = await authFetch(URLs.fastapi.auth.changePassword, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: formData.old_password,
          new_password: formData.new_password,
          confirm_password: formData.confirm_new_password,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw err;
      }

      void alertSuccess("رمز عبور با موفقیت تغییر کرد! لطفاً دوباره وارد شوید.", "تغییر رمز موفق");

      // Optional: Clear tokens and redirect to login after 3 seconds
      setTimeout(() => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.href = "/auth/login";
      }, 3000);

      return true;
    } catch (err: any) {
      console.error("Change password error:", err);
      throw err;
    }
  };

  const handleToggleRole = async (user: User) => {
    const newRole = user.role === "admin" ? "user" : "admin";
    try {
      const response = await authFetch(URLs.fastapi.auth.updateUserRole(user.id, newRole), {
        method: "PUT",
      });
      if (!response.ok) throw new Error("Failed to update role");
      await refreshUsers();
      void alertSuccess(`نقش کاربر "${user.username}" به ${newRole} تغییر کرد!`, "تغییر نقش موفق");
    } catch (err) {
      toastError("خطا در تغییر نقش کاربر", "خطا");
    }
  };

  const handleDeleteUser = async (userId: number, username: string) => {
    const confirmed = await confirmApp(`آیا از حذف کاربر "${username}" اطمینان دارید؟`);
    if (!confirmed) return;
    try {
      const response = await authFetch(URLs.fastapi.auth.deleteUser(userId), {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete user");
      await refreshUsers();
      void alertSuccess(`کاربر "${username}" با موفقیت حذف شد!`, "حذف موفق");
    } catch (err) {
      toastError("خطا در حذف کاربر", "خطا");
    }
  };

  // ============================================================
  // تعریف ستون‌ها با AGGridColumn و JSX
  // ============================================================
  const columns: AGGridColumn<User>[] = [
    {
      field: "id",
      headerName: "شناسه",
      width: 80,
      filter: true,
      sortable: true,
    },
    {
      field: "username",
      headerName: "نام کاربری",
      width: 150,
      filter: true,
      sortable: true,
    },
    {
      field: "full_name",
      headerName: "نام کامل",
      width: 180,
      filter: true,
      sortable: true,
    },
    {
      field: "email",
      headerName: "ایمیل",
      width: 220,
      filter: true,
      sortable: true,
    },
    {
      field: "role",
      headerName: "نقش",
      width: 120,
      filter: true,
      sortable: true,
      cellRenderer: (params: any) => {
        const role = params.value;
        if (isSuperuserRole(role) || role === "admin") {
          return <span style={{ color: "#f59e0b" }}>👑 {roleLabel(role)}</span>;
        }
        return <span style={{ color: "var(--accent)" }}>👤 {roleLabel(role)}</span>;
      },
    },
    {
      field: "is_active",
      headerName: "وضعیت",
      width: 100,
      filter: true,
      sortable: true,
      cellRenderer: (params: any) => {
        return params.value ? <span style={{ color: "#22c55e" }}>🟢 فعال</span> : <span style={{ color: "#ef4444" }}>🔴 غیرفعال</span>;
      },
    },
    {
      field: "created_at",
      headerName: "تاریخ ایجاد",
      width: 180,
      filter: true,
      sortable: true,
      fieldType: "date",
      valueFormatter: (params: any) =>
        formatBrowserLocalDateTime(params.value, {
          placeholder: "",
          options: { year: "numeric", month: "numeric", day: "numeric" },
        }),
    },
    {
      field: "actions",
      headerName: "عملیات",
      width: 210,
      filter: false,
      sortable: false,
      pinned: "left",
      cellRenderer: (params: any) => {
        const user = params.data as User;
        if (!user) return null;
        const isSuperuser = isSuperuserRole(user.role);

        if (isSuperuser) {
          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
              }}
            >
              <span style={{ color: "#94a3b8", fontSize: "var(--app-font-size-sm)" }}>🔒 غیرقابل تغییر</span>
            </div>
          );
        }

        return (
          <div
            style={{
              display: "flex",
              gap: "8px",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
            }}
          >
            <button
              className="toggle-role-btn"
              data-user-id={user.id}
              style={{
                background: "rgba(245, 158, 11, 0.1)",
                border: "none",
                borderRadius: "8px",
                padding: "6px 12px",
                color: "#f59e0b",
                cursor: "pointer",
                fontFamily: "var(--app-font-family)",
                fontSize: "var(--app-font-size-sm)",
              }}
            >
              {user.role === "admin" ? "👤 تبدیل به کاربر" : "👑 تبدیل به ادمین"}
            </button>
            <TableActionButton action="delete" className="delete-user-btn" data-user-id={user.id} data-username={user.username} />
          </div>
        );
      },
    },
  ];

  // Handle button clicks in grid
  useEffect(() => {
    const handleGridClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      if (target.classList.contains("toggle-role-btn")) {
        const userId = Number(target.getAttribute("data-user-id"));
        const user = usersById.get(userId);
        if (user) handleToggleRole(user);
      }

      if (target.classList.contains("delete-user-btn")) {
        const userId = Number(target.getAttribute("data-user-id"));
        const username = target.getAttribute("data-username") || "";
        handleDeleteUser(userId, username);
      }
    };

    document.addEventListener("click", handleGridClick);
    return () => document.removeEventListener("click", handleGridClick);
  }, [usersById]);

  const isDark = theme === "dark";

  return (
    <Layout title="👥 مدیریت کاربران" subtitle="ایجاد و مدیریت کاربران سیستم" showHeader={true} showFooter={true}>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          .hover-effect:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
          }
          .fade-in {
            animation: slideIn 0.3s ease-out;
          }
          @keyframes slideIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>

      <div
        style={{
          width: "100%",
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          height: "100%",
        }}
      >
        <div
          style={{
            background: isDark ? "rgba(16, 18, 27, 0.7)" : "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(12px)",
            border: isDark ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.1)",
            borderRadius: "16px",
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              padding: "10px 12px",
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
                flexWrap: "wrap",
                gap: "12px",
                flexShrink: 0,
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: "1.3rem",
                    fontWeight: "700",
                    color: isDark ? "var(--accent)" : "var(--accent)",
                    margin: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>📋</span>
                  <span>لیست کاربران</span>
                </h2>
                <p
                  style={{
                    fontSize: "0.85rem",
                    color: isDark ? "#94a3b8" : "#64748b",
                    marginTop: "4px",
                  }}
                >
                  مجموعاً {totalUsers} کاربر در سیستم ثبت شده است
                </p>
              </div>

              {/* Buttons - Added Change Password button */}
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <button
                  onClick={() => setIsChangePasswordModalOpen(true)}
                  className="hover-effect"
                  style={{
                    padding: "12px 24px",
                    background: "linear-gradient(135deg, #f59e0b, #d97706)",
                    color: "white",
                    border: "none",
                    borderRadius: "12px",
                    cursor: "pointer",
                    fontWeight: "600",
                    fontSize: "0.95rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>🔑</span>
                  <span>تغییر رمز عبور</span>
                </button>
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="hover-effect"
                  style={{
                    padding: "12px 24px",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "white",
                    border: "none",
                    borderRadius: "12px",
                    cursor: "pointer",
                    fontWeight: "600",
                    fontSize: "0.95rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>➕</span>
                  <span>افزودن کاربر جدید</span>
                </button>
              </div>
            </div>

            {/* Messages */}

            {/* Grid */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <AGGridTable<User>
                data={users}
                columns={columns}
                getRowId={(row) => row.id}
                title=""
                loading={loading}
                lang="fa"
                withPagination={true}
                pageSize={20}
                rowModelType="serverSide"
                serverSideFetch={fetchUsers}
                serverSideOptions={{ pageSize: 20, maxPageSize: 200 }}
                serverSideRefreshKey={serverSideRefreshKey}
                estimatedRowCount={totalUsers}
                cacheBlockSize={20}
                maxBlocksInCache={2}
                pageSizeOptions={[10, 20, 50, 100]}
                withSearch={true}
                withExcelExport={true}
                withCsvExport={true}
                withRefresh={true}
                withColumnFit={true}
                withSidebar={true}
                withGrouping={true}
                withSelection={false}
                withStats={false}
                rowHeight={42}
                headerHeight={34}
                className="flex-1 min-h-0"
                onRefresh={refreshUsers}
                storageKey="users-table"
                autoPersistColumnState={true}
                autoRestoreColumnState={true}
                themeMode={isDark ? "dark" : "light"}
                visualDensity="compact"
                designVariant="minimal"
              />
            </div>
          </div>
        </div>
      </div>

      {isCreateModalOpen && <UserModal isOpen onClose={() => setIsCreateModalOpen(false)} onSubmit={handleCreateUser} />}

      {/* Add ChangePasswordModal */}
      {isChangePasswordModalOpen && <ChangePasswordModal isOpen onClose={() => setIsChangePasswordModalOpen(false)} onSubmit={handleChangePassword} />}
    </Layout>
  );
}
