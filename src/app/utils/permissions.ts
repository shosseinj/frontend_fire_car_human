import type { User } from "../providers/AuthProvider";

export type UserRole = "user" | "admin" | "superuser" | string | null | undefined;

const roleRank: Record<string, number> = {
  viewer: 1,
  user: 1,
  operator: 2,
  admin: 3,
  superuser: 3,
};

export const getRoleRank = (role: UserRole) => roleRank[String(role ?? "").toLowerCase()] ?? 0;

export const hasRoleAtLeast = (
  role: UserRole,
  requiredRole: "viewer" | "user" | "operator" | "admin" | "superuser",
) => getRoleRank(role) >= roleRank[requiredRole];

export const isAdminRole = (role: UserRole) => hasRoleAtLeast(role, "admin");
export const isSuperuserRole = (role: UserRole) => hasRoleAtLeast(role, "superuser");

export const canManageUsers = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);
export const canManageSystemSettings = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);

// Backend-compatible write permissions. Read access remains available to authenticated users.
export const canManageBuildings = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);
export const canDeleteBuildings = canManageBuildings;

export const canManageSections = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);
export const canDeleteSections = canManageSections;

export const canManageRooms = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);
export const canDeleteRooms = canManageRooms;
export const canManageRoomAccess = canManageRooms;

export const canManageCameras = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);
export const canDeleteCameras = canManageCameras;

export const canManageHolidays = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);

export const canAccessModelExports = (user: Pick<User, "role"> | null | undefined) => isSuperuserRole(user?.role);
export const canManageModelExports = canAccessModelExports;

export const canManageCarPlates = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);
export const canDeleteCarPlates = (user: Pick<User, "role"> | null | undefined) => isSuperuserRole(user?.role);

export const canCreatePlateLogs = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);
export const canManagePlateLogs = (user: Pick<User, "role"> | null | undefined) => isSuperuserRole(user?.role);

export const canCreateFireLogs = (user: Pick<User, "role"> | null | undefined) => isAdminRole(user?.role);
export const canManageFireLogs = (user: Pick<User, "role"> | null | undefined) => isSuperuserRole(user?.role);

export const adminOnlyMessage = "برای انجام این عملیات به نقش مدیر یا ابرمدیر نیاز دارید.";
export const superuserOnlyMessage = "برای حذف این مورد به نقش مدیر نیاز دارید.";
export const readOnlyRoleMessage = "شما دسترسی مشاهده دارید؛ عملیات مدیریتی برای نقش شما محدود شده است.";

export const roleLabel = (role: UserRole) => {
  switch (String(role ?? "").toLowerCase()) {
    case "superuser":
    case "admin":
      return "مدیر";
    case "operator":
      return "اپراتور";
    case "viewer":
    case "user":
      return "مشاهده‌گر";
    default:
      return "نامشخص";
  }
};
