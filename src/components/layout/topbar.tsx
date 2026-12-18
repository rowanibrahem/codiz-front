"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  Languages,
  Menu,
  Shield,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import type { Role } from "@/types";

interface TopbarProps {
  onOpenMobile: () => void;
}

const ROLE_ICON: Record<Role, React.ComponentType<{ className?: string }>> = {
  admin: Shield,
  mentor: UserCheck,
  student: GraduationCap,
};

export function Topbar({ onOpenMobile }: TopbarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t, toggleLocale } = useI18n();

  if (!user) return null;

  const RoleIcon = ROLE_ICON[user.role];

  const currentSection = pathname.startsWith("/cohorts")
    ? t.nav.cohorts
    : pathname.startsWith("/students")
      ? t.nav.students
      : pathname.startsWith("/finance")
        ? t.nav.finance
        : pathname.startsWith("/sessions")
          ? t.nav.sessions
          : pathname.startsWith("/tasks")
            ? t.nav.tasks
            : t.nav.overview;

  return (
    <header className="glass-surface sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#e7e3f0]/80 px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          aria-label="Open menu"
          className="cursor-pointer rounded-xl border border-[#e4dff0] bg-white p-2 text-slate-700 shadow-2xs transition hover:border-brand-300 hover:bg-brand-50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden items-center gap-2 text-sm sm:flex">
          <span className="font-semibold text-brand-800">{t.brand.name}</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900">{currentSection}</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Verified Role Badge */}
        <div
          title={user.email}
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200/80 bg-brand-50/70 px-3 py-1.5 text-xs font-semibold text-brand-900"
        >
          <RoleIcon className="h-3.5 w-3.5 text-brand-700" />
          <span>{t.roles[user.role]}</span>
        </div>

        <button
          onClick={toggleLocale}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4dff0] bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
        >
          <Languages className="h-4 w-4 text-brand-600" />
          <span>{t.common.switchLanguage}</span>
        </button>
      </div>
    </header>
  );
}
