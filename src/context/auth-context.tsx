"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  AUTH_EXPIRED_EVENT,
  ApiError,
  clearStoredTokens,
  getStoredRefreshToken,
  getStoredToken,
  setStoredRefreshToken,
  setStoredToken,
} from "@/lib/api-client";
import { authService } from "@/services/auth-service";
import type { User } from "@/types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  sessionExpired: boolean;
  clearSessionExpired: () => void;
  login: (email: string, password: string) => Promise<User>;
  refreshUser: () => Promise<User | null>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const clearAuth = useCallback((expired = false) => {
    clearStoredTokens();
    setToken(null);
    setUser(null);
    if (expired) {
      setSessionExpired(true);
    }
  }, []);

  // Listen for global refresh-token expiry triggered from apiFetch
  useEffect(() => {
    const handleExpired = () => {
      clearAuth(true);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, [clearAuth]);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const storedAccess = getStoredToken();
    const storedRefresh = getStoredRefreshToken();

    if (!storedAccess && !storedRefresh) {
      setUser(null);
      setToken(null);
      return null;
    }

    try {
      // If access token expired, apiFetch automatically calls /auth/refresh and retries /auth/me
      const data = await authService.me(storedAccess ?? undefined);
      setToken(getStoredToken());
      setUser(data.user);
      return data.user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearAuth(true);
      } else {
        clearAuth(false);
      }
      return null;
    }
  }, [clearAuth]);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshUser();
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    setSessionExpired(false);
    const data = await authService.login(email, password);
    const accessToken = data.accessToken ?? data.token;
    setStoredToken(accessToken);
    setStoredRefreshToken(data.refreshToken ?? null);
    setToken(accessToken);

    // Fetch /me to also hydrate cohortId for students
    try {
      const meData = await authService.me(accessToken);
      setUser(meData.user);
      return meData.user;
    } catch {
      setUser(data.user);
      return data.user;
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<User> => {
    const data = await authService.changePassword(currentPassword, newPassword);
    setUser((prev) => ({
      ...(prev ?? data.user),
      ...data.user,
      mustChangePassword: false,
    }));
    return data.user;
  };

  const logout = async () => {
    const currentRefresh = getStoredRefreshToken();
    try {
      if (getStoredToken() || currentRefresh) {
        await authService.logout(currentRefresh);
      }
    } catch {
      // Stateless/best-effort logout: always discard tokens locally
    } finally {
      clearAuth(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        sessionExpired,
        clearSessionExpired: () => setSessionExpired(false),
        login,
        refreshUser,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
