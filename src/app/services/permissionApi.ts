import { buildUrl, URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import type { AccessDefinition, PermissionResource, PermissionScopeType, UserAccessResponse, UserPermissionGrant } from "../types/permissions";
import { parseCameraResponseList } from "../types/camera";
import { parseBuildingResponse, parseSectionResponse } from "../types/location";
import { readApiResponseError } from "../utils/apiError";
import { parsePaginatedResponse } from "../utils/locationApi";
import { normalizeGrants } from "../utils/permissionGrants";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isScopeType = (value: unknown): value is PermissionScopeType => value === "global" || value === "building" || value === "section" || value === "camera";

const parseDefinition = (value: unknown): AccessDefinition | null => {
  if (!isRecord(value) || typeof value.application !== "string" || typeof value.title !== "string") return null;
  const actions = Array.isArray(value.actions) ? value.actions.filter((action): action is string => typeof action === "string" && Boolean(action)) : [];
  const scopeTypes = Array.isArray(value.scope_types) ? value.scope_types.filter(isScopeType) : [];
  if (!actions.length || !scopeTypes.length) return null;
  return { application: value.application, title: value.title, actions, scope_types: scopeTypes };
};

const parseGrant = (value: unknown): UserPermissionGrant | null => {
  if (!isRecord(value) || typeof value.application !== "string" || typeof value.action !== "string" || !isScopeType(value.scope_type) || !Number.isInteger(value.scope_id)) return null;
  return { application: value.application, action: value.action, scope_type: value.scope_type, scope_id: Number(value.scope_id) };
};

export async function fetchAccessDefinitions(signal?: AbortSignal): Promise<AccessDefinition[]> {
  const response = await authFetch(URLs.fastapi.auth.accessDefinitions, { signal });
  if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت ساختار دسترسی‌ها");
  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) throw new Error("پاسخ ساختار دسترسی‌ها معتبر نیست");
  return payload.flatMap((item) => {
    const definition = parseDefinition(item);
    return definition ? [definition] : [];
  });
}

export async function fetchUserAccess(userId: number, signal?: AbortSignal): Promise<UserAccessResponse> {
  const response = await authFetch(URLs.fastapi.auth.userAccess(userId), { signal });
  if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت دسترسی‌های کاربر");
  const payload: unknown = await response.json();
  if (!isRecord(payload) || !Number.isInteger(payload.user_id) || !Array.isArray(payload.grants)) throw new Error("پاسخ دسترسی‌های کاربر معتبر نیست");
  return {
    user_id: Number(payload.user_id),
    grants: normalizeGrants(payload.grants.flatMap((item) => {
      const grant = parseGrant(item);
      return grant ? [grant] : [];
    })),
  };
}

export async function replaceUserAccess(userId: number, grants: UserPermissionGrant[]): Promise<UserAccessResponse> {
  const response = await authFetch(URLs.fastapi.auth.userAccess(userId), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grants: normalizeGrants(grants) }),
  });
  if (!response.ok) throw await readApiResponseError(response, "خطا در ذخیره دسترسی‌های کاربر");
  const payload: unknown = await response.json();
  if (!isRecord(payload) || !Number.isInteger(payload.user_id) || !Array.isArray(payload.grants)) throw new Error("پاسخ ذخیره دسترسی‌ها معتبر نیست");
  return {
    user_id: Number(payload.user_id),
    grants: normalizeGrants(payload.grants.flatMap((item) => {
      const grant = parseGrant(item);
      return grant ? [grant] : [];
    })),
  };
}

export async function fetchPermissionResources(
  scopeType: Exclude<PermissionScopeType, "global">,
  signal?: AbortSignal,
): Promise<PermissionResource[]> {
  if (scopeType === "building") {
    const response = await authFetch(buildUrl(`${URLs.fastapi.buildings}/`, { skip: 0, limit: 1000 }), { signal });
    if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت ساختمان‌ها");
    return parsePaginatedResponse(await response.json(), parseBuildingResponse).items.map((building) => ({
      id: building.id,
      name: building.name,
      scopeType: "building" as const,
    }));
  }
  if (scopeType === "section") {
    const response = await authFetch(buildUrl(`${URLs.fastapi.sections}/`, { skip: 0, limit: 1000 }), { signal });
    if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت بخش‌ها");
    return parsePaginatedResponse(await response.json(), parseSectionResponse).items.map((section) => ({
      id: section.id,
      name: section.name,
      scopeType: "section" as const,
      buildingId: section.building_id,
    }));
  }
  const response = await authFetch(buildUrl(URLs.fastapi.cameras, { skip: 0, limit: 1000 }), { signal });
  if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت دوربین‌ها");
  return parseCameraResponseList(await response.json()).map((camera) => ({
    id: camera.id,
    name: camera.name,
    scopeType: "camera" as const,
    sectionId: camera.section_id,
  }));
}
