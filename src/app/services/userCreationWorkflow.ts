import type { UserPermissionGrant } from "../types/permissions";
import { normalizeGrants } from "../utils/permissionGrants";

export type CreateManagedUserPayload = {
  username: string;
  password: string;
  confirm_password: string;
  email?: string | null;
  full_name?: string | null;
};

export type CreatedManagedUser = {
  message: string;
  user_id: number;
  username: string;
};

export type UserCreationStage = "creating-user" | "saving-permissions";

export type UserCreationWorkflowResult =
  | {
      status: "created-without-permissions";
      created: CreatedManagedUser;
    }
  | {
      status: "created-with-permissions";
      created: CreatedManagedUser;
    }
  | {
      status: "permissions-pending";
      created: CreatedManagedUser;
      error: unknown;
    };

type UserCreationWorkflowDependencies = {
  createUser: (payload: CreateManagedUserPayload) => Promise<CreatedManagedUser>;
  savePermissions: (userId: number, grants: UserPermissionGrant[]) => Promise<unknown>;
  wait?: (milliseconds: number) => Promise<void>;
  onStageChange?: (stage: UserCreationStage) => void;
};

const defaultWait = (milliseconds: number) =>
  new Promise<void>((resolve) => globalThis.setTimeout(resolve, milliseconds));

/**
 * Creates the identity first and only then assigns access using the returned
 * user_id. Once identity creation succeeds, permission failures are returned as
 * a recoverable partial result and this function never attempts another POST.
 */
export async function runUserCreationWorkflow(
  payload: CreateManagedUserPayload,
  grants: UserPermissionGrant[],
  dependencies: UserCreationWorkflowDependencies,
  permissionDelayMs = 300,
): Promise<UserCreationWorkflowResult> {
  dependencies.onStageChange?.("creating-user");
  const created = await dependencies.createUser(payload);

  const normalizedGrants = normalizeGrants(grants);
  if (normalizedGrants.length === 0) {
    return { status: "created-without-permissions", created };
  }

  dependencies.onStageChange?.("saving-permissions");
  await (dependencies.wait ?? defaultWait)(permissionDelayMs);

  try {
    await dependencies.savePermissions(created.user_id, normalizedGrants);
    return { status: "created-with-permissions", created };
  } catch (error: unknown) {
    return { status: "permissions-pending", created, error };
  }
}
