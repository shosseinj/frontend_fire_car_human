export type PermissionKey =
  | "application.read"
  | "application.manage"
  | "application.system"
  | "auth.manage"
  | "buildings.create"
  | "buildings.read"
  | "buildings.edit"
  | "buildings.delete"
  | "sections.create"
  | "sections.read"
  | "sections.edit"
  | "sections.delete"
  | "cameras.create"
  | "cameras.read"
  | "cameras.edit"
  | "cameras.delete"
  | "personnel.create"
  | "personnel.read"
  | "personnel.edit"
  | "personnel.delete"
  | "broadcast.read"
  | "video_wall.read"
  | "results.read"
  | string;

export type PermissionUser = { permissions?: readonly string[]; role?: string | null } | null | undefined;

const normalizePermission = (permission: string) => permission.trim().toLowerCase();

export const userPermissions = (user: PermissionUser): Set<string> =>
  new Set((user?.permissions ?? []).map(normalizePermission).filter(Boolean));

export const isFullAccessUser = (user: PermissionUser): boolean =>
  userPermissions(user).has("*");

export const hasPermission = (user: PermissionUser, permission: PermissionKey): boolean => {
  const permissions = userPermissions(user);
  return permissions.has("*") || permissions.has(normalizePermission(permission));
};

export const hasAnyPermission = (
  user: PermissionUser,
  permissions: readonly PermissionKey[],
): boolean => permissions.some((permission) => hasPermission(user, permission));

export const hasAllPermissions = (
  user: PermissionUser,
  permissions: readonly PermissionKey[],
): boolean => permissions.every((permission) => hasPermission(user, permission));

export const hasApplicationPermission = (user: PermissionUser, application: string): boolean => {
  const permissions = userPermissions(user);
  if (permissions.has("*")) return true;
  const prefix = `${application.trim().toLowerCase()}.`;
  return [...permissions].some((permission) => permission.startsWith(prefix));
};

// Resource permissions. These intentionally answer only whether the user has the
// action somewhere. Exact row/scope authorization remains authoritative on the backend.
export const canReadBuildings = (user: PermissionUser) => hasPermission(user, "buildings.read");
export const canCreateBuildings = (user: PermissionUser) => hasPermission(user, "buildings.create");
export const canEditBuildings = (user: PermissionUser) => hasPermission(user, "buildings.edit");
export const canDeleteBuildings = (user: PermissionUser) => hasPermission(user, "buildings.delete");
export const canManageBuildings = (user: PermissionUser) => hasAnyPermission(user, ["buildings.create", "buildings.edit"]);

export const canReadSections = (user: PermissionUser) => hasPermission(user, "sections.read");
export const canCreateSections = (user: PermissionUser) => hasPermission(user, "sections.create");
export const canEditSections = (user: PermissionUser) => hasPermission(user, "sections.edit");
export const canDeleteSections = (user: PermissionUser) => hasPermission(user, "sections.delete");
export const canManageSections = (user: PermissionUser) => hasAnyPermission(user, ["sections.create", "sections.edit"]);

export const canReadCameras = (user: PermissionUser) => hasPermission(user, "cameras.read");
export const canCreateCameras = (user: PermissionUser) => hasPermission(user, "cameras.create");
export const canEditCameras = (user: PermissionUser) => hasPermission(user, "cameras.edit");
export const canDeleteCameras = (user: PermissionUser) => hasPermission(user, "cameras.delete");
export const canManageCameras = (user: PermissionUser) => hasAnyPermission(user, ["cameras.create", "cameras.edit"]);

export const canReadPersonnel = (user: PermissionUser) => hasPermission(user, "personnel.read");
export const canCreatePersonnel = (user: PermissionUser) => hasPermission(user, "personnel.create");
export const canEditPersonnel = (user: PermissionUser) => hasPermission(user, "personnel.edit");
export const canDeletePersonnel = (user: PermissionUser) => hasPermission(user, "personnel.delete");

export const canManageUsers = (user: PermissionUser) => hasPermission(user, "auth.manage");
export const canReadApplication = (user: PermissionUser) => hasPermission(user, "application.read");
export const canManageApplication = (user: PermissionUser) => hasPermission(user, "application.manage");
export const canSystemApplication = (user: PermissionUser) => hasPermission(user, "application.system");
export const canManageSystemSettings = canManageApplication;

export const canViewBroadcast = (user: PermissionUser) => hasPermission(user, "broadcast.read");
export const canViewVideoWall = (user: PermissionUser) => hasPermission(user, "video_wall.read");
export const canViewResults = (user: PermissionUser) => hasPermission(user, "results.read");

// Generic application-backed features retained from the old role helper.
export const canManageRooms = canManageApplication;
export const canDeleteRooms = canSystemApplication;
export const canManageRoomAccess = canManageApplication;
export const canManageHolidays = canManageApplication;
export const canAccessModelExports = canSystemApplication;
export const canManageModelExports = canSystemApplication;
export const canManageCarPlates = canManageApplication;
export const canDeleteCarPlates = canSystemApplication;
export const canCreatePlateLogs = canManageApplication;
export const canEditPlateLogs = canManageApplication;
export const canDeletePlateLogs = canSystemApplication;
// Temporary compatibility alias: callers should prefer the action-specific helpers above.
export const canManagePlateLogs = canEditPlateLogs;
export const canCreateFireLogs = canManageApplication;
export const canManageFireLogs = canSystemApplication;

export const permissionDeniedMessage = "شما مجوز لازم برای انجام این عملیات را ندارید.";
export const readOnlyPermissionMessage = "شما فقط مجوز مشاهده دارید؛ عملیات مدیریتی برای این بخش در دسترس نیست.";
export const adminOnlyMessage = permissionDeniedMessage;
export const superuserOnlyMessage = permissionDeniedMessage;
export const readOnlyRoleMessage = readOnlyPermissionMessage;

// Legacy exports remain temporarily so unrelated components compile during the
// permission migration. They are no longer used as authorization decisions.
export type CanonicalUserRole = "user" | "admin" | "superadmin";
export type UserRole = CanonicalUserRole | "viewer" | "operator" | "superuser" | string | null | undefined;
const roleAliases: Record<string, CanonicalUserRole> = {
  viewer: "user", operator: "user", user: "user", admin: "admin", superuser: "superadmin", superadmin: "superadmin",
};
const roleRank: Record<CanonicalUserRole, number> = { user: 1, admin: 2, superadmin: 3 };
export const normalizeUserRole = (role: UserRole): CanonicalUserRole | null => roleAliases[String(role ?? "").trim().toLowerCase()] ?? null;
export const getRoleRank = (role: UserRole) => { const normalized = normalizeUserRole(role); return normalized ? roleRank[normalized] : 0; };
export const hasRoleAtLeast = (role: UserRole, requiredRole: UserRole) => { const required = normalizeUserRole(requiredRole); return required ? getRoleRank(role) >= roleRank[required] : false; };
export const isAdminRole = (role: UserRole) => hasRoleAtLeast(role, "admin");
export const isSuperuserRole = (role: UserRole) => normalizeUserRole(role) === "superadmin";
export const isSuperadminRole = isSuperuserRole;

export const roleLabel = (role: UserRole) => {
  switch (normalizeUserRole(role)) {
    case "superadmin": return "سوپرادمین";
    case "admin": return "ادمین";
    case "user": return "کاربر";
    default: return "کاربر";
  }
};

export const accessLevelLabel = (user: PermissionUser): string => {
  if (isFullAccessUser(user)) return "دسترسی کامل";
  const count = userPermissions(user).size;
  return count > 0 ? `${count.toLocaleString("fa-IR")} مجوز فعال` : "بدون مجوز";
};
