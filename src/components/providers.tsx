"use client";

import React, { useEffect } from "react";
import { I18nProvider } from "@/context/i18n-context";
import { AuthProvider } from "@/context/auth-context";
import { StoreProvider } from "@/context/store-context";
import { ToastProvider } from "@/context/toast-context";
import { warmupServer } from "@/lib/api-client";

function ServerWarmupEffect() {
  useEffect(() => {
    // 1. Warm up immediately when the app opens (even for already-logged-in users)
    warmupServer(true);

    // 2. Re-warm silently if the user returns to the tab after Render may have slept
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        warmupServer(false);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  return null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ToastProvider>
        <ServerWarmupEffect />
        <AuthProvider>
          <StoreProvider>{children}</StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
