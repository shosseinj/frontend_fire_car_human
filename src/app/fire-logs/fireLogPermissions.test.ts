import { describe, expect, it } from "vitest";
import { canCreateFireLogs, canManageFireLogs } from "../utils/permissions";

const user = (...permissions: string[]) => ({ permissions });

describe("fire log permissions", () => {
  it("requires application.manage to create", () => {
    expect(canCreateFireLogs(user("application.read"))).toBe(false);
    expect(canCreateFireLogs(user("application.manage"))).toBe(true);
    expect(canCreateFireLogs(user("*"))).toBe(true);
  });

  it("requires application.system to update and delete", () => {
    expect(canManageFireLogs(user("application.manage"))).toBe(false);
    expect(canManageFireLogs(user("application.system"))).toBe(true);
    expect(canManageFireLogs(user("*"))).toBe(true);
  });
});
