import type { PermissionKey, PermissionUser } from "./permissions";
import { hasAllPermissions, hasAnyPermission, hasPermission } from "./permissions";

export type RoutePermissionRule = {
  prefix: string;
  anyOf?: readonly PermissionKey[];
  allOf?: readonly PermissionKey[];
};

const ROUTE_PERMISSION_RULES: readonly RoutePermissionRule[] = [
  { prefix: "/users", anyOf: ["auth.manage"] },
  { prefix: "/buildings", anyOf: ["buildings.read", "buildings.create", "buildings.edit", "buildings.delete"] },
  { prefix: "/section", anyOf: ["sections.read", "sections.create", "sections.edit", "sections.delete"] },
  { prefix: "/cameras", anyOf: ["cameras.read", "cameras.create", "cameras.edit", "cameras.delete"] },
  { prefix: "/visual-map", allOf: ["buildings.read", "sections.read", "cameras.read"] },
  { prefix: "/create-person", anyOf: ["personnel.read", "personnel.create", "personnel.edit", "personnel.delete"] },
  { prefix: "/person/", anyOf: ["personnel.read"] },
  { prefix: "/logs-table", anyOf: ["application.read"] },
  { prefix: "/car-plates", anyOf: ["application.read"] },
  { prefix: "/plate-logs", anyOf: ["application.read"] },
  { prefix: "/fire-logs", anyOf: ["application.read"] },
  { prefix: "/logs", anyOf: ["broadcast.read"] },
  { prefix: "/simple-video-wall", anyOf: ["video_wall.read"] },
  { prefix: "/videos", anyOf: ["broadcast.read"] },
  { prefix: "/import-results", anyOf: ["application.read"] },
  { prefix: "/attendance-reports", anyOf: ["application.read"] },
  { prefix: "/report-center", anyOf: ["application.read"] },
  { prefix: "/holidays", anyOf: ["application.read"] },
  { prefix: "/rooms", anyOf: ["application.read"] },
  { prefix: "/areas", allOf: ["application.read", "cameras.read"] },
  { prefix: "/personnel-requests", anyOf: ["application.read"] },
  { prefix: "/task-management", anyOf: ["cameras.read"] },
  { prefix: "/general-settings", anyOf: ["application.read", "application.manage"] },
  { prefix: "/model-exports", anyOf: ["application.system"] },
  { prefix: "/developer", anyOf: ["application.manage"] },
];

export const getRoutePermissionRule = (pathname: string): RoutePermissionRule | null => {
  const exactFirst = ROUTE_PERMISSION_RULES.find((rule) => pathname === rule.prefix);
  if (exactFirst) return exactFirst;
  return ROUTE_PERMISSION_RULES
    .filter((rule) => pathname.startsWith(rule.prefix.endsWith("/") ? rule.prefix : `${rule.prefix}/`))
    .sort((a, b) => b.prefix.length - a.prefix.length)[0] ?? null;
};

export const canAccessRoute = (user: PermissionUser, pathname: string): boolean => {
  const rule = getRoutePermissionRule(pathname);
  if (!rule) return true;
  if (rule.allOf?.length && !hasAllPermissions(user, rule.allOf)) return false;
  if (!rule.anyOf?.length) return true;
  return rule.anyOf.length === 1 ? hasPermission(user, rule.anyOf[0]) : hasAnyPermission(user, rule.anyOf);
};
