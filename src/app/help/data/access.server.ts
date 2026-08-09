import { cookies } from "next/headers";
import { URLs } from "../../config/urls";
import type { HelpRequiredRole } from "../types";

const normalizeRole = (role: unknown): HelpRequiredRole => {
  const value = String(role ?? "").trim().toLowerCase();
  if (value === "superadmin" || value === "superuser") return "superadmin";
  if (value === "admin") return "admin";
  return "user";
};

/**
 * Resolve the current authenticated role on the server before Help content is
 * serialized to the browser. Failure is intentionally fail-closed to `user`
 * so privileged documentation is never exposed because of an auth lookup error.
 */
export const getCurrentHelpRole = async (): Promise<HelpRequiredRole> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token")?.value;
    if (!token) return "user";

    const response = await fetch(URLs.fastapi.auth.me, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!response.ok) return "user";
    const user = (await response.json()) as { role?: unknown };
    return normalizeRole(user.role);
  } catch {
    return "user";
  }
};
