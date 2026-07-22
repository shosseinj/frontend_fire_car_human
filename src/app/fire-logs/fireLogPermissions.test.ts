import { describe, expect, it } from "vitest";
import { canCreateFireLogs, canManageFireLogs } from "../utils/permissions";

const user = (role: string) => ({ role }) as never;

describe("fire log permissions", () => {
  it("allows admins and superusers to create", () => {
    expect(canCreateFireLogs(user("user"))).toBe(false);
    expect(canCreateFireLogs(user("admin"))).toBe(true);
    expect(canCreateFireLogs(user("superuser"))).toBe(true);
  });

  it("allows only superusers to update and delete", () => {
    expect(canManageFireLogs(user("user"))).toBe(false);
    expect(canManageFireLogs(user("admin"))).toBe(false);
    expect(canManageFireLogs(user("superuser"))).toBe(true);
  });
});
