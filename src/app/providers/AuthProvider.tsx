"use client";
import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { URLs } from "../config/urls";

export type User = {
  id: number;
  username: string;
  email?: string;
  full_name?: string;
  role: string;
  is_active: boolean;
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

// Token refresh state
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
};

const addRefreshSubscriber = (callback: (token: string) => void) => {
  refreshSubscribers.push(callback);
};


export const clearAuthStorage = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("auth-token");
  }
  if (typeof document !== "undefined") {
    document.cookie = "auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
  }
};

// Helper to get auth headers
export const getAuthHeaders = () => {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Enhanced fetch wrapper with auto-refresh
export const authFetch = async (url: string, options: RequestInit = {}, retryCount = 0): Promise<Response> => {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const makeRequest = () => fetch(url, { ...options, headers });
  let response = await makeRequest();

  // If unauthorized (401) and we haven't retried too many times
  if (response.status === 401 && retryCount < 2) {
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshTokenValue = localStorage.getItem("refresh_token");
        if (!refreshTokenValue) {
          throw new Error("No refresh token");
        }

        // FIX: Pass refresh_token as a query parameter, not in the body
        const separator = URLs.fastapi.auth.refresh.includes("?") ? "&" : "?";
        const refreshUrl = `${URLs.fastapi.auth.refresh}${separator}refresh_token=${encodeURIComponent(refreshTokenValue)}`;

        const refreshResponse = await fetch(refreshUrl, {
          method: "POST",
        });

        if (refreshResponse.ok) {
          const data = await refreshResponse.json();
          const newToken = data.access_token;
          localStorage.setItem("access_token", newToken);
          if (data.refresh_token) {
            localStorage.setItem("refresh_token", data.refresh_token);
          }
          document.cookie = `auth-token=${newToken}; path=/; max-age=86400; SameSite=Lax`;
          onRefreshed(newToken);
          isRefreshing = false;

          // Retry the original request with new token
          const newHeaders = new Headers(options.headers);
          newHeaders.set("Authorization", `Bearer ${newToken}`);
          response = await fetch(url, { ...options, headers: newHeaders });
        } else {
          throw new Error("Refresh failed");
        }
      } catch (error) {
        isRefreshing = false;
        // Refresh failed - redirect to login
        if (typeof window !== "undefined") {
          clearAuthStorage();
          window.location.href = "/auth/login";
        }
        throw error;
      }
    } else {
      // Wait for refresh to complete
      await new Promise<void>((resolve) => {
        addRefreshSubscriber(() => resolve());
      });
      // Retry with new token
      const newToken = localStorage.getItem("access_token");
      const newHeaders = new Headers(options.headers);
      if (newToken) {
        newHeaders.set("Authorization", `Bearer ${newToken}`);
      }
      response = await fetch(url, { ...options, headers: newHeaders });
    }
  }
  return response;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const getToken = () => {
    const match = document.cookie.match(/auth-token=([^;]+)/);
    return match ? match[1] : localStorage.getItem("access_token");
  };

  const setTokenCookie = (token: string) => {
    document.cookie = `auth-token=${token}; path=/; max-age=86400; SameSite=Lax`;
  };

  const clearTokenCookie = () => {
    clearAuthStorage();
  };

  const refreshToken = async (): Promise<boolean> => {
    const refreshTokenValue = localStorage.getItem("refresh_token");
    if (!refreshTokenValue) return false;
    try {
      // FIX: Pass refresh_token as a query parameter
      const separator = URLs.fastapi.auth.refresh.includes("?") ? "&" : "?";
      const refreshUrl = `${URLs.fastapi.auth.refresh}${separator}refresh_token=${encodeURIComponent(refreshTokenValue)}`;

      const response = await fetch(refreshUrl, {
        method: "POST",
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem("access_token", data.access_token);
        if (data.refresh_token) {
          localStorage.setItem("refresh_token", data.refresh_token);
        }
        setTokenCookie(data.access_token);
        return true;
      }
      return false;
    } catch (error) {
      console.error("Token refresh error:", error);
      return false;
    }
  };

  const fetchUserProfile = async () => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    try {
      const response = await authFetch(URLs.fastapi.auth.me, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      if (response.ok) {
        const userData = await response.json();
        setUser({
          id: userData.id,
          username: userData.username,
          email: userData.email,
          full_name: userData.full_name,
          role: userData.role,
          is_active: userData.is_active,
          profilePicture: userData.profile_picture || "",
        });
      } else {
        clearTokenCookie();
        setUser(null);
      }
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
      clearTokenCookie();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-refresh token periodically (every 10 minutes)
  useEffect(() => {
    const refreshInterval = setInterval(
      async () => {
        const token = getToken();
        if (token && user) {
          const success = await refreshToken();
          if (!success && user) {
            // If refresh fails and user exists, clear the local session immediately.
            setUser(null);
            clearAuthStorage();
          }
        }
      },
      10 * 60 * 1000,
    ); // Refresh every 10 minutes

    return () => clearInterval(refreshInterval);
    // Periodic refresh should track the current user only; refreshToken reads latest storage values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchUserProfile();
    }, 0);
    return () => window.clearTimeout(timeoutId);
    // fetchUserProfile intentionally runs once on provider mount to hydrate the session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await fetch(URLs.fastapi.auth.login, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("refresh_token", data.refresh_token);
        setTokenCookie(data.access_token);
        await fetchUserProfile();
        return true;
      }
      return false;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const updateUser = async (data: Partial<User>): Promise<boolean> => {
    const token = getToken();
    if (!token || !user) return false;
    setIsLoading(true);
    try {
      const response = await authFetch(URLs.fastapi.auth.me, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        const updatedData = await response.json();
        setUser((prev) => (prev ? { ...prev, ...updatedData } : null));
        return true;
      }
      return false;
    } catch (error) {
      console.error("Update user error:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<boolean> => {
    const token = getToken();
    if (!token) return false;
    setIsLoading(true);
    try {
      const response = await authFetch(URLs.fastapi.auth.changePassword, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          old_password: currentPassword,
          new_password: newPassword,
          confirm_new_password: newPassword,
        }),
      });
      return response.ok;
    } catch (error) {
      console.error("Change password error:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // FIX: Properly invalidate the token on the backend before clearing local state
  const logout = async () => {
    const refreshTokenValue = localStorage.getItem("refresh_token");
    if (refreshTokenValue) {
      try {
        const separator = URLs.fastapi.auth.logout.includes("?") ? "&" : "?";
        const logoutUrl = `${URLs.fastapi.auth.logout}${separator}refresh_token=${encodeURIComponent(refreshTokenValue)}`;
        await fetch(logoutUrl, { method: "POST" });
      } catch (error) {
        console.error("Backend logout error:", error);
      }
    }
    setUser(null);
    clearAuthStorage();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        updateUser,
        changePassword,
        refreshToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
