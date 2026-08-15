import { describe, expect, it, vi } from "vitest";

import type { UserPermissionGrant } from "../types/permissions";
import { runUserCreationWorkflow } from "./userCreationWorkflow";

const payload = {
  username: "operator_1",
  password: "Strong#123",
  confirm_password: "Strong#123",
  email: null,
  full_name: "Operator One",
};
const created = { message: "ok", user_id: 42, username: "operator_1" };
const grants: UserPermissionGrant[] = [
  { application: "buildings", action: "read", scope_type: "global", scope_id: 0 },
];

describe("user creation permission workflow", () => {
  it("creates only the user when no grants were selected", async () => {
    const createUser = vi.fn().mockResolvedValue(created);
    const savePermissions = vi.fn();
    const wait = vi.fn();

    const result = await runUserCreationWorkflow(payload, [], { createUser, savePermissions, wait });

    expect(result.status).toBe("created-without-permissions");
    expect(createUser).toHaveBeenCalledTimes(1);
    expect(savePermissions).not.toHaveBeenCalled();
    expect(wait).not.toHaveBeenCalled();
  });

  it("waits briefly and saves grants using the user_id returned by POST", async () => {
    const events: string[] = [];
    const result = await runUserCreationWorkflow(payload, grants, {
      createUser: async () => { events.push("post"); return created; },
      wait: async (milliseconds) => { events.push(`wait:${milliseconds}`); },
      savePermissions: async (userId) => { events.push(`put:${userId}`); },
    });

    expect(result.status).toBe("created-with-permissions");
    expect(events).toEqual(["post", "wait:300", "put:42"]);
  });

  it("never attempts permission saving when user creation fails", async () => {
    const savePermissions = vi.fn();
    await expect(runUserCreationWorkflow(payload, grants, {
      createUser: async () => { throw new Error("create failed"); },
      savePermissions,
      wait: vi.fn(),
    })).rejects.toThrow("create failed");
    expect(savePermissions).not.toHaveBeenCalled();
  });

  it("returns a recoverable partial result when permission saving fails without creating another user", async () => {
    const createUser = vi.fn().mockResolvedValue(created);
    const result = await runUserCreationWorkflow(payload, grants, {
      createUser,
      wait: async () => undefined,
      savePermissions: async () => { throw new Error("access failed"); },
    });

    expect(result.status).toBe("permissions-pending");
    expect(result.created.user_id).toBe(42);
    expect(createUser).toHaveBeenCalledTimes(1);
  });
});
