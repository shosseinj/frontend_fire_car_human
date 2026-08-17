import { cookies } from "next/headers";
import { URLs } from "../../config/urls";

/** Resolve the effective backend permission keys before Help content is serialized. */
export const getCurrentHelpPermissions = async (): Promise<string[]> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;
    if (!token) return [];

    const response = await fetch(URLs.fastapi.auth.me, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!response.ok) return [];
    const user = (await response.json()) as { permissions?: unknown };
    return Array.isArray(user.permissions)
      ? user.permissions.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};
