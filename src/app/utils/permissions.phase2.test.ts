import { describe, expect, it } from "vitest";

import {
  canCreateBuildings,
  canDeleteBuildings,
  canEditBuildings,
  canReadBuildings,
  canDeleteRooms,
  canManageUsers,
  hasPermission,
  isFullAccessUser,
} from "./permissions";
import { canAccessRoute } from "./routePermissions";

describe("phase 2 effective permission checks", () => {
  it("keeps create/read independent from edit/delete", () => {
    const user = { permissions: ["buildings.create", "buildings.read"] };
    expect(canReadBuildings(user)).toBe(true);
    expect(canCreateBuildings(user)).toBe(true);
    expect(canEditBuildings(user)).toBe(false);
    expect(canDeleteBuildings(user)).toBe(false);
  });

  it("treats backend wildcard as full access", () => {
    const user = { permissions: ["*"] };
    expect(isFullAccessUser(user)).toBe(true);
    expect(hasPermission(user, "auth.manage")).toBe(true);
    expect(canDeleteBuildings(user)).toBe(true);
  });

  it("does not turn a legacy admin role into authorization", () => {
    const user = { role: "admin", permissions: [] };
    expect(canManageUsers(user)).toBe(false);
    expect(canEditBuildings(user)).toBe(false);
  });

  it("keeps resource pages reachable for create/edit/delete-only grants without inventing a read dependency", () => {
    expect(canAccessRoute({ permissions: ["buildings.create"] }, "/buildings")).toBe(true);
    expect(canAccessRoute({ permissions: ["sections.edit"] }, "/section")).toBe(true);
    expect(canAccessRoute({ permissions: ["cameras.delete"] }, "/cameras")).toBe(true);
    expect(canAccessRoute({ permissions: ["personnel.create"] }, "/create-person")).toBe(true);
  });

  it("protects direct routes with the same permission keys used by navigation", () => {
    const buildingsOnly = { permissions: ["buildings.read"] };
    expect(canAccessRoute(buildingsOnly, "/buildings")).toBe(true);
    expect(canAccessRoute(buildingsOnly, "/buildings/12")).toBe(true);
    expect(canAccessRoute(buildingsOnly, "/users")).toBe(false);
    expect(canAccessRoute(buildingsOnly, "/cameras")).toBe(false);
    expect(canAccessRoute(buildingsOnly, "/visual-map")).toBe(false);
    expect(canAccessRoute(buildingsOnly, "/settings")).toBe(true);
  });

  it("requires broadcast.read for the live logs route while keeping REST log pages on application.read", () => {
    expect(canAccessRoute({ permissions: ["broadcast.read"] }, "/logs")).toBe(true);
    expect(canAccessRoute({ permissions: ["application.read"] }, "/logs")).toBe(false);
    expect(canAccessRoute({ permissions: ["application.read"] }, "/logs-table")).toBe(true);
  });

  it("requires all data dependencies for the visual map", () => {
    const mapReader = { permissions: ["buildings.read", "sections.read", "cameras.read"] };
    expect(canAccessRoute(mapReader, "/visual-map")).toBe(true);
    expect(canAccessRoute({ permissions: ["buildings.read", "cameras.read"] }, "/visual-map")).toBe(false);
  });

  it("keeps room deletion aligned with application.system rather than application.manage", () => {
    expect(canDeleteRooms({ permissions: ["application.manage"] })).toBe(false);
    expect(canDeleteRooms({ permissions: ["application.system"] })).toBe(true);
  });

  it("keeps import result visibility aligned with the backend read permission", () => {
    expect(canAccessRoute({ permissions: ["application.read"] }, "/import-results")).toBe(true);
    expect(canAccessRoute({ permissions: ["application.manage"] }, "/import-results")).toBe(false);
  });
});
