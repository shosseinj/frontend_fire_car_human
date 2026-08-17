"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { URLs } from "../config/urls";

export type User = {
  id: number;
  username: string;
  email?: string | null;
  full_name?: string | null;
  role?: string;
  is_active: boolean;
  permissions: string[];
  profilePicture?: string;
};

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => Promise<boolean>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  refreshToken: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

const AUTH_SESSION_CLEARED_EVENT = "app:auth-session-cleared";
let refreshPromise: Promise<string> | null = null;
const inFlightGetRequests = new Map<string, Promise<Response>>();

const readAccessToken = (): string | null => {
  if (typeof document !== "undefined") {
    const cookieToken = document.cookie.match(/auth-token=([^;]+)/)?.[1];
    if (cookieToken) return cookieToken;
  }
  return typeof window !== "undefined"
    ? window.localStorage.getItem("access_token")
    : null;
};

const writeAccessToken = (accessToken: string, nextRefreshToken?: string | null) => {
  if (typeof window !== "undefined") {
    window.localStorage.setItem("access_token", accessToken);
    if (nextRefreshToken) {
      window.localStorage.setItem("refresh_token", nextRefreshToken);
    }
  }
  if (typeof document !== "undefined") {
    document.cookie = `auth-token=${accessToken}; path=/; max-age=86400; SameSite=Lax`;
  }
};

export const clearAuthStorage = () => {
  inFlightGetRequests.clear();
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("access_token");
    window.localStorage.removeItem("refresh_token");
    window.localStorage.removeItem("auth-token");
    window.dispatchEvent(new Event(AUTH_SESSION_CLEARED_EVENT));
  }
  if (typeof document !== "undefined") {
    document.cookie = "auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
  }
};

export const getAuthHeaders = () => {
  const token = typeof window !== "undefined"
    ? window.localStorage.getItem("access_token")
    : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const requestFreshAccessToken = async (): Promise<string> => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshTokenValue = typeof window !== "undefined"
      ? window.localStorage.getItem("refresh_token")
      : null;
    if (!refreshTokenValue) throw new Error("No refresh token");

    const response = await fetch(URLs.fastapi.auth.refresh, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshTokenValue }),
    });
    if (!response.ok) throw new Error("Refresh failed");

    const data = await response.json() as {
      access_token?: unknown;
      refresh_token?: unknown;
    };
    if (typeof data.access_token !== "string" || !data.access_token) {
      throw new Error("Refresh response did not contain an access token");
    }
    writeAccessToken(
      data.access_token,
      typeof data.refresh_token === "string" ? data.refresh_token : null,
    );
    return data.access_token;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
};

const buildAuthenticatedHeaders = (
  options: RequestInit,
  token: string | null,
): Headers => {
  const headers = new Headers(options.headers);

  // Never set Content-Type manually for FormData. The browser must generate
  // multipart/form-data together with its boundary; keeping application/json
  // here makes FastAPI reject UploadFile/Form fields with HTTP 422.
  const hasFormDataBody =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  if (hasFormDataBody) {
    headers.delete("Content-Type");
  }

  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
};

const executeAuthenticatedRequest = async (
  url: string,
  options: RequestInit,
  retryCount: number,
): Promise<Response> => {
  const token = typeof window !== "undefined"
    ? window.localStorage.getItem("access_token")
    : null;
  const headers = buildAuthenticatedHeaders(options, token);

  let response = await fetch(url, { ...options, headers });
  if (response.status !== 401 || retryCount >= 2 || typeof window === "undefined") {
    return response;
  }

  try {
    const newToken = await requestFreshAccessToken();
    const retryHeaders = buildAuthenticatedHeaders(options, newToken);
    response = await fetch(url, { ...options, headers: retryHeaders });
    return response;
  } catch (error) {
    clearAuthStorage();
    window.location.href = "/auth/login";
    throw error;
  }
};

const createInFlightRequestKey = (url: string, options: RequestInit): string => {
  const headers = [...new Headers(options.headers).entries()]
    .filter(([name]) => name.toLowerCase() !== "authorization")
    .sort(([left], [right]) => left.localeCompare(right));
  const token = typeof window !== "undefined"
    ? window.localStorage.getItem("access_token") ?? ""
    : "";
  return JSON.stringify([token, url, headers, options.cache ?? "default", options.credentials ?? "same-origin"]);
};

// Fetch wrapper with shared refresh and concurrent GET request deduplication.
export const authFetch = async (
  url: string,
  options: RequestInit = {},
  retryCount = 0,
): Promise<Response> => {
  const method = (options.method ?? "GET").toUpperCase();
  const canShareRequest = method === "GET" && !options.signal && options.body == null;
  if (!canShareRequest) {
    return executeAuthenticatedRequest(url, options, retryCount);
  }

  const requestKey = createInFlightRequestKey(url, options);
  let request = inFlightGetRequests.get(requestKey);
  if (!request) {
    request = executeAuthenticatedRequest(url, options, retryCount)
      .finally(() => {
        inFlightGetRequests.delete(requestKey);
      });
    inFlightGetRequests.set(requestKey, request);
  }

  // Every consumer receives an independent body stream.
  return (await request).clone();
};

const normalizeUser = (value: Record<string, unknown>): User => ({
  id: Number(value.id),
  username: String(value.username ?? ""),
  email: typeof value.email === "string" ? value.email : null,
  full_name: typeof value.full_name === "string" ? value.full_name : null,
  role: typeof value.role === "string" ? value.role : undefined,
  is_active: Boolean(value.is_active),
  permissions: Array.isArray(value.permissions)
    ? value.permissions.filter((permission): permission is string => typeof permission === "string")
    : [],
  profilePicture: typeof value.profile_picture === "string"
    ? value.profile_picture
    : "",
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      await requestFreshAccessToken();
      return true;
    } catch (error) {
      console.error("Token refresh error:", error);
      return false;
    }
  }, []);

  const fetchUserProfile = useCallback(async (): Promise<boolean> => {
    const token = readAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return false;
    }

    try {
      const response = await authFetch(URLs.fastapi.auth.me, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) {
        clearAuthStorage();
        setUser(null);
        return false;
      }

      const payload = await response.json() as Record<string, unknown>;
      setUser(normalizeUser(payload));
      return true;
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
      clearAuthStorage();
      setUser(null);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUserProfile();
  }, [fetchUserProfile]);

  useEffect(() => {
    if (!user) return;
    const refreshInterval = window.setInterval(() => {
      void refreshToken().then((success: boolean) => {
        if (!success) {
          setUser(null);
          clearAuthStorage();
        }
      });
    }, 10 * 60 * 1000);
    return () => window.clearInterval(refreshInterval);
  }, [refreshToken, user]);

  const login = useCallback(async (
    username: string,
    password: string,
  ): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await fetch(URLs.fastapi.auth.login, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!response.ok) return false;

      const data = await response.json() as {
        access_token?: unknown;
        refresh_token?: unknown;
      };
      if (typeof data.access_token !== "string" || !data.access_token) {
        return false;
      }
      writeAccessToken(
        data.access_token,
        typeof data.refresh_token === "string" ? data.refresh_token : null,
      );
      return await fetchUserProfile();
    } catch (error) {
      console.error("Login error:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchUserProfile]);

  const updateUser = useCallback(async (data: Partial<User>): Promise<boolean> => {
    const token = readAccessToken();
    if (!token || !user) return false;
    setIsLoading(true);
    try {
      const response = await authFetch(URLs.fastapi.auth.me, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) return false;
      const updatedData = await response.json() as Partial<User>;
      setUser((current: User | null) => current ? { ...current, ...updatedData } : null);
      return true;
    } catch (error) {
      console.error("Update user error:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const changePassword = useCallback(async (
    currentPassword: string,
    newPassword: string,
  ): Promise<boolean> => {
    const token = readAccessToken();
    if (!token) return false;
    setIsLoading(true);
    try {
      const response = await authFetch(URLs.fastapi.auth.changePassword, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: newPassword,
        }),
      });
      return response.ok;
    } catch (error) {
      console.error("Change password error:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const refreshTokenValue = typeof window !== "undefined"
      ? window.localStorage.getItem("refresh_token")
      : null;
    if (refreshTokenValue) {
      try {
        await fetch(URLs.fastapi.auth.logout, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshTokenValue }),
        });
      } catch (error) {
        console.error("Backend logout error:", error);
      }
    }
    setUser(null);
    clearAuthStorage();
  }, []);

  const contextValue = useMemo<AuthContextType>(() => ({
    user,
    isLoading,
    login,
    logout,
    updateUser,
    changePassword,
    refreshToken,
  }), [
    user,
    isLoading,
    login,
    logout,
    updateUser,
    changePassword,
    refreshToken,
  ]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}
