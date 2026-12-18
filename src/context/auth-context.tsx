"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ApiError, getStoredToken, setStoredToken } from "@/lib/api-client";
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
    setStoredToken(null);
    setToken(null);
    setUser(null);
    if (expired) {
      setSessionExpired(true);
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const stored = getStoredToken();
    if (!stored) {
      setUser(null);
      setToken(null);
      return null;
    }

    try {
      const data = await authService.me(stored);
      setToken(stored);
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
    setStoredToken(data.token);
    setToken(data.token);

    // Fetch /me to also hydrate cohortId for students
    try {
      const meData = await authService.me(data.token);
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
    try {
      if (getStoredToken()) {
        await authService.logout();
      }
    } catch {
      // Stateless logout: discard token locally even if network fails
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
