"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ChangePasswordModal } from "@/components/auth/change-password-modal";
import { BrandedLoader } from "@/components/layout/branded-loader";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const isFullWidthBoard = pathname.startsWith("/tasks");

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return <BrandedLoader />;
  }

  const mustChange = Boolean(user.mustChangePassword);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenChangePassword={() => setChangePasswordOpen(true)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobile={() => setMobileOpen(true)} />
        <main
          className={cn(
            "w-full flex-1",
            isFullWidthBoard
              ? "max-w-none p-0"
              : "mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"
          )}
        >
          {children}
        </main>
      </div>

      <ChangePasswordModal
        open={mustChange || changePasswordOpen}
        required={mustChange}
        onClose={() => setChangePasswordOpen(false)}
      />
    </div>
  );
}
