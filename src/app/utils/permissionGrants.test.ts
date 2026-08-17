import { describe, expect, it } from "vitest";

import type { AccessDefinition, UserPermissionGrant } from "../types/permissions";
import {
  enableGlobalGrant,
  normalizeGrants,
  removeActionGrants,
  replaceActionScopes,
} from "./permissionGrants";

const cameraDefinition: AccessDefinition = {
  application: "cameras",
  title: "دوربین‌ها",
  actions: ["read", "edit"],
  scope_types: ["global", "building", "section", "camera"],
};

describe("permission grant normalization", () => {
  it("deduplicates grants and keeps multiple scoped resources", () => {
    const grants: UserPermissionGrant[] = [
      { application: "cameras", action: "read", scope_type: "camera", scope_id: 15 },
      { application: "cameras", action: "read", scope_type: "camera", scope_id: 12 },
      { application: "cameras", action: "read", scope_type: "section", scope_id: 4 },
      { application: "cameras", action: "read", scope_type: "camera", scope_id: 12 },
    ];

    expect(normalizeGrants(grants, [cameraDefinition])).toEqual([
      { application: "cameras", action: "read", scope_type: "section", scope_id: 4 },
      { application: "cameras", action: "read", scope_type: "camera", scope_id: 12 },
      { application: "cameras", action: "read", scope_type: "camera", scope_id: 15 },
    ]);
  });

  it("keeps a valid global grant at scope id zero and removes redundant child scopes", () => {
    expect(normalizeGrants([
      { application: "cameras", action: "read", scope_type: "global", scope_id: 0 },
      { application: "cameras", action: "read", scope_type: "camera", scope_id: 12 },
    ], [cameraDefinition])).toEqual([
      { application: "cameras", action: "read", scope_type: "global", scope_id: 0 },
    ]);
  });

  it("drops invalid global/resource scope ids", () => {
    expect(normalizeGrants([
      { application: "cameras", action: "read", scope_type: "global", scope_id: 3 },
      { application: "cameras", action: "read", scope_type: "camera", scope_id: 0 },
    ], [cameraDefinition])).toEqual([]);
  });

  it("removing an action removes every scope for that application/action", () => {
    const grants = replaceActionScopes([], "cameras", "read", "camera", [12, 15]);
    expect(removeActionGrants(grants, "cameras", "read")).toEqual([]);
  });

  it("switching to global removes restricted grants for that action", () => {
    const restricted = replaceActionScopes([], "cameras", "read", "camera", [12, 15]);
    expect(enableGlobalGrant(restricted, "cameras", "read")).toEqual([
      { application: "cameras", action: "read", scope_type: "global", scope_id: 0 },
    ]);
  });
});
