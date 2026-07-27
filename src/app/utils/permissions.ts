import type { User } from "../providers/AuthProvider";

export type CanonicalUserRole = "user" | "admin" | "superadmin";
export type UserRole =
  | CanonicalUserRole
  | "viewer"
  | "operator"
  | "superuser"
  | string
  | null
  | undefined;

const roleAliases: Record<string, CanonicalUserRole> = {
  viewer: "user",
  operator: "user",
  user: "user",
  admin: "admin",
  superuser: "superadmin",
  superadmin: "superadmin",
};

const roleRank: Record<CanonicalUserRole, number> = {
  user: 1,
  admin: 2,
  superadmin: 3,
};

export const normalizeUserRole = (role: UserRole): CanonicalUserRole | null => {
  const normalized = String(role ?? "").trim().toLowerCase();
  return roleAliases[normalized] ?? null;
};

export const getRoleRank = (role: UserRole) => {
  const normalized = normalizeUserRole(role);
  return normalized ? roleRank[normalized] : 0;
};

export const hasRoleAtLeast = (
  role: UserRole,
  requiredRole: UserRole,
) => {
  const normalizedRequired = normalizeUserRole(requiredRole);
  if (!normalizedRequired) return false;
  return getRoleRank(role) >= roleRank[normalizedRequired];
};

export const isAdminRole = (role: UserRole) => hasRoleAtLeast(role, "admin");
export const isSuperuserRole = (role: UserRole) => normalizeUserRole(role) === "superadmin";
export const isSuperadminRole = isSuperuserRole;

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

export const adminOnlyMessage = "برای انجام این عملیات به نقش ادمین یا سوپرادمین نیاز دارید.";
export const superuserOnlyMessage = "برای انجام این عملیات به نقش سوپرادمین نیاز دارید.";
export const readOnlyRoleMessage = "شما دسترسی مشاهده دارید؛ عملیات مدیریتی برای نقش شما محدود شده است.";

export const roleLabel = (role: UserRole) => {
  switch (normalizeUserRole(role)) {
    case "superadmin":
      return "سوپرادمین";
    case "admin":
      return "ادمین";
    case "user":
      return "کاربر";
    default:
      return "نامشخص";
  }
};
