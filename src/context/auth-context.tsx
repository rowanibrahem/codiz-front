"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { DEMO_USERS } from "@/data/mock-data";
import type { Role, User } from "@/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => boolean;
  loginAsRole: (role: Role) => void;
  switchRole: (role: Role) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = "codiz_demo_user_role";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedRole = window.localStorage.getItem(STORAGE_KEY) as Role | null;
    if (savedRole && savedRole in DEMO_USERS) {
      setUser(DEMO_USERS[savedRole]);
    }
    setIsLoading(false);
  }, []);

  const persistRole = (role: Role) => {
    setUser(DEMO_USERS[role]);
    window.localStorage.setItem(STORAGE_KEY, role);
  };

  const login = (email: string, password: string): boolean => {
    if (!email.trim() || !password.trim()) return false;

    const normalized = email.trim().toLowerCase();
    if (normalized.includes("mentor")) {
      persistRole("mentor");
      return true;
    }
    if (normalized.includes("student")) {
      persistRole("student");
      return true;
    }
    persistRole("admin");
    return true;
  };

  const loginAsRole = (role: Role) => {
    persistRole(role);
  };

  const switchRole = (role: Role) => {
    persistRole(role);
  };

  const logout = () => {
    setUser(null);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, loginAsRole, switchRole, logout }}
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
