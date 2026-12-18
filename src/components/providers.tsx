"use client";

import React from "react";
import { I18nProvider } from "@/context/i18n-context";
import { AuthProvider } from "@/context/auth-context";
import { StoreProvider } from "@/context/store-context";
import { ToastProvider } from "@/context/toast-context";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ToastProvider>
        <AuthProvider>
          <StoreProvider>{children}</StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
