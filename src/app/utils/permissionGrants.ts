import type { AccessDefinition, PermissionScopeType, UserPermissionGrant } from "../types/permissions";

const scopeOrder: Record<PermissionScopeType, number> = {
  global: 0,
  building: 1,
  section: 2,
  camera: 3,
};

export const permissionActionKey = (application: string, action: string) => `${application}.${action}`;
export const grantKey = (grant: UserPermissionGrant) => `${grant.application}.${grant.action}:${grant.scope_type}:${grant.scope_id}`;

export function getActionGrants(grants: UserPermissionGrant[], application: string, action: string): UserPermissionGrant[] {
  return grants.filter((grant) => grant.application === application && grant.action === action);
}

export function removeActionGrants(grants: UserPermissionGrant[], application: string, action: string): UserPermissionGrant[] {
  return grants.filter((grant) => grant.application !== application || grant.action !== action);
}

export function enableGlobalGrant(grants: UserPermissionGrant[], application: string, action: string): UserPermissionGrant[] {
  return normalizeGrants([
    ...removeActionGrants(grants, application, action),
    { application, action, scope_type: "global", scope_id: 0 },
  ]);
}

export function replaceActionScopes(
  grants: UserPermissionGrant[],
  application: string,
  action: string,
  scopeType: Exclude<PermissionScopeType, "global">,
  scopeIds: number[],
): UserPermissionGrant[] {
  const preserved = grants.filter(
    (grant) => grant.application !== application || grant.action !== action || (grant.scope_type !== "global" && grant.scope_type !== scopeType),
  );
  const next = scopeIds
    .filter((scopeId) => Number.isInteger(scopeId) && scopeId > 0)
    .map<UserPermissionGrant>((scopeId) => ({ application, action, scope_type: scopeType, scope_id: scopeId }));
  return normalizeGrants([...preserved, ...next]);
}

export function removeActionScopeType(
  grants: UserPermissionGrant[],
  application: string,
  action: string,
  scopeType: PermissionScopeType,
): UserPermissionGrant[] {
  return grants.filter((grant) => grant.application !== application || grant.action !== action || grant.scope_type !== scopeType);
}

export function normalizeGrants(grants: UserPermissionGrant[], definitions?: AccessDefinition[]): UserPermissionGrant[] {
  const definitionMap = definitions ? new Map(definitions.map((definition) => [definition.application, definition] as const)) : null;
  const unique = new Map<string, UserPermissionGrant>();

  for (const grant of grants) {
    if (!grant.application || !grant.action) continue;
    if (!(["global", "building", "section", "camera"] as string[]).includes(grant.scope_type)) continue;
    if (grant.scope_type === "global" && grant.scope_id !== 0) continue;
    if (grant.scope_type !== "global" && (!Number.isInteger(grant.scope_id) || grant.scope_id < 1)) continue;

    const definition = definitionMap?.get(grant.application);
    if (definition) {
      if (!definition.actions.includes(grant.action)) continue;
      if (!definition.scope_types.includes(grant.scope_type)) continue;
    } else if (definitionMap) {
      continue;
    }
    unique.set(grantKey(grant), { ...grant });
  }

  const actionGroups = new Map<string, UserPermissionGrant[]>();
  for (const grant of unique.values()) {
    const key = permissionActionKey(grant.application, grant.action);
    const group = actionGroups.get(key) ?? [];
    group.push(grant);
    actionGroups.set(key, group);
  }

  const result: UserPermissionGrant[] = [];
  for (const group of actionGroups.values()) {
    const global = group.find((grant) => grant.scope_type === "global");
    if (global) result.push(global);
    else result.push(...group);
  }

  return result.sort((left, right) =>
    left.application.localeCompare(right.application) ||
    left.action.localeCompare(right.action) ||
    scopeOrder[left.scope_type] - scopeOrder[right.scope_type] ||
    left.scope_id - right.scope_id,
  );
}

export function grantsEqual(left: UserPermissionGrant[], right: UserPermissionGrant[]): boolean {
  const a = normalizeGrants(left).map(grantKey);
  const b = normalizeGrants(right).map(grantKey);
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
