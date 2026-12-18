"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Layers,
  Users,
  Wallet,
  CalendarCheck,
  KanbanSquare,
  KeyRound,
  LogOut,
  X,
} from "lucide-react";
import { CodizLogo } from "@/components/brand/codiz-logo";
import { Badge } from "@/components/ui/primitives";
import { getNavItemsForRole, type NavKey } from "@/config/navigation";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { cn } from "@/lib/utils";

const NAV_ICONS: Record<NavKey, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  cohorts: Layers,
  students: Users,
  finance: Wallet,
  sessions: CalendarCheck,
  tasks: KanbanSquare,
};

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenChangePassword: () => void;
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
  onOpenChangePassword,
}: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { t, locale } = useI18n();

  if (!user) return null;

  const items = getNavItemsForRole(user.role);

  const sidebarContent = (
    <div className="codiz-gradient relative flex h-full flex-col overflow-hidden text-white">
      {/* Subtle ambient dot texture */}
      <div className="codiz-hero-grid pointer-events-none absolute inset-0 opacity-25" />

      {/* Brand Header */}
      <div className="relative z-10 flex items-center justify-between border-b border-white/10 px-5 py-5">
        <CodizLogo
          size="md"
          variant="light"
          showTagline
          tagline={t.brand.tagline}
        />
        <button
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="cursor-pointer rounded-xl p-1.5 text-purple-200 transition hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="relative z-10 flex-1 space-y-1.5 overflow-y-auto px-3.5 py-5">
        {items.map((item) => {
          const Icon = NAV_ICONS[item.key];
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const roleBadge = item.badgeByRole?.[user.role];

          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                "group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-white text-brand-900 shadow-lg shadow-black/20"
                  : "text-purple-100/80 hover:bg-white/10 hover:text-white"
              )}
            >
              <span className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                    isActive
                      ? "bg-brand-100 text-brand-800"
                      : "bg-white/8 text-purple-200 group-hover:bg-white/15 group-hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                </span>
                <span className={cn(isActive && "font-semibold")}>
                  {t.nav[item.key]}
                </span>
              </span>

              {roleBadge === "viewOnly" && (
                <Badge
                  variant="neutral"
                  className={cn(
                    "border-0 px-2 py-0.5 text-[10px]",
                    isActive
                      ? "bg-brand-100 text-brand-800"
                      : "bg-white/15 text-purple-100"
                  )}
                >
                  {t.common.viewOnly}
                </Badge>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Profile Footer */}
      <div className="relative z-10 border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-3.5 py-3 backdrop-blur-md">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-fuchsia-500 text-xs font-bold text-white shadow-sm">
            {user.avatarInitials}
            <span className="absolute -end-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#34034d] bg-emerald-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {locale === "ar" ? user.nameAr : user.name}
            </p>
            <p className="truncate text-xs text-purple-200/80">
              {t.roles[user.role]}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenChangePassword();
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-purple-100 transition hover:bg-white/15"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{t.changePassword.button}</span>
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-purple-100 transition hover:bg-white/15"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.common.logout}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-72 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-brand-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
