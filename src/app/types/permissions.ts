export type PermissionScopeType = "global" | "building" | "section" | "camera";

export type UserPermissionGrant = {
  application: string;
  action: string;
  scope_type: PermissionScopeType;
  scope_id: number;
};

export type AccessDefinition = {
  application: string;
  title: string;
  actions: string[];
  scope_types: PermissionScopeType[];
};

export type UserAccessResponse = {
  user_id: number;
  grants: UserPermissionGrant[];
};

export type ManagedUser = {
  id: number;
  username: string;
  email?: string | null;
  full_name?: string | null;
  is_active: boolean;
  created_at?: string;
  permissions: string[];
  role?: string;
};

export type PermissionResource = {
  id: number;
  name: string;
  scopeType: Exclude<PermissionScopeType, "global">;
  buildingId?: number | null;
  sectionId?: number | null;
};
