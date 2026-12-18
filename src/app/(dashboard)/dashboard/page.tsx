"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  GitPullRequest,
  KanbanSquare,
  Layers,
  Users,
  Wallet,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { AnnouncementsPanel } from "@/components/dashboard/announcements-panel";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { getNavItemsForRole, type NavKey } from "@/config/navigation";
import { cohortsService, studentsService } from "@/services/training-service";
import { financeService } from "@/services/finance-service";
import { sessionsService } from "@/services/sessions-service";
import { tasksService } from "@/services/tasks-service";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { FinanceKpiSummary, StudentBillingResponse } from "@/types/finance";
import type { ApiTaskItem } from "@/types/tasks";

function ProgressRing({ percent, label }: { percent: number; label: string }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
      <div className="relative h-20 w-20 shrink-0">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="7"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="#c084fc"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-base font-bold text-white tabular-nums">
          {clamped}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-purple-200/85">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-white">
          {clamped >= 80
            ? "On Track"
            : clamped >= 50
              ? "In Progress"
              : "Getting Started"}
        </p>
      </div>
    </div>
  );
}

const MODULE_VISUALS: Record<
  Exclude<NavKey, "overview">,
  {
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    iconColor: string;
  }
> = {
  cohorts: { icon: Layers, iconBg: "bg-brand-50", iconColor: "text-brand-700" },
  students: { icon: Users, iconBg: "bg-sky-50", iconColor: "text-sky-600" },
  finance: { icon: Wallet, iconBg: "bg-emerald-50", iconColor: "text-emerald-600" },
  sessions: { icon: CalendarCheck, iconBg: "bg-amber-50", iconColor: "text-amber-600" },
  tasks: { icon: KanbanSquare, iconBg: "bg-indigo-50", iconColor: "text-indigo-600" },
};

interface OverviewState {
  cohortsCount: number;
  activeCohortsCount: number;
  studentsCount: number;
  sessionsCount: number;
  upcomingSessionsCount: number;
  avgAttendanceRate: number;
  tasksCount: number;
  myTasksTotal: number;
  myTasksDone: number;
  reviewQueue: ApiTaskItem[];
  nextSession: { title: string; titleAr: string; date: string } | null;
  financeSummary: FinanceKpiSummary | null;
  studentBilling: StudentBillingResponse | null;
}

const INITIAL_STATE: OverviewState = {
  cohortsCount: 0,
  activeCohortsCount: 0,
  studentsCount: 0,
  sessionsCount: 0,
  upcomingSessionsCount: 0,
  avgAttendanceRate: 0,
  tasksCount: 0,
  myTasksTotal: 0,
  myTasksDone: 0,
  reviewQueue: [],
  nextSession: null,
  financeSummary: null,
  studentBilling: null,
};

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const [data, setData] = useState<OverviewState>(INITIAL_STATE);

  const loadOverview = useCallback(async () => {
    if (!user) return;
    try {
      if (user.role === "admin") {
        const [cohorts, students, finSummary, sessRes, tasks] =
          await Promise.all([
            cohortsService.list().catch(() => []),
            studentsService.list().catch(() => []),
            financeService.getSummary().catch(() => null),
            sessionsService.list().catch(() => null),
            tasksService.list().catch(() => []),
          ]);
        const nextSes =
          sessRes?.sessions.find((s) => !s.isLogged) ??
          sessRes?.sessions[0] ??
          null;
        setData({
          cohortsCount: cohorts.length,
          activeCohortsCount: cohorts.filter((c) => c.status === "active").length,
          studentsCount: students.length,
          sessionsCount: sessRes?.summary.total ?? 0,
          upcomingSessionsCount: sessRes?.summary.upcoming ?? 0,
          avgAttendanceRate: sessRes?.summary.avgRate ?? 0,
          tasksCount: tasks.length,
          myTasksTotal: 0,
          myTasksDone: 0,
          reviewQueue: tasks.filter((tk) => tk.status === "in_review"),
          nextSession: nextSes
            ? {
                title: nextSes.title,
                titleAr: nextSes.titleAr,
                date: nextSes.date,
              }
            : null,
          financeSummary: finSummary,
          studentBilling: null,
        });
      } else if (user.role === "mentor") {
        const [cohorts, students, sessRes, tasks] = await Promise.all([
          cohortsService.list().catch(() => []),
          studentsService.list().catch(() => []),
          sessionsService.list().catch(() => null),
          tasksService.list().catch(() => []),
        ]);
        const nextSes =
          sessRes?.sessions.find((s) => !s.isLogged) ??
          sessRes?.sessions[0] ??
          null;
        setData({
          cohortsCount: cohorts.length,
          activeCohortsCount: cohorts.filter((c) => c.status === "active").length,
          studentsCount: students.length,
          sessionsCount: sessRes?.summary.total ?? 0,
          upcomingSessionsCount: sessRes?.summary.upcoming ?? 0,
          avgAttendanceRate: sessRes?.summary.avgRate ?? 0,
          tasksCount: tasks.length,
          myTasksTotal: 0,
          myTasksDone: 0,
          reviewQueue: tasks.filter((tk) => tk.status === "in_review"),
          nextSession: nextSes
            ? {
                title: nextSes.title,
                titleAr: nextSes.titleAr,
                date: nextSes.date,
              }
            : null,
          financeSummary: null,
          studentBilling: null,
        });
      } else {
        const [billing, mySess, myTasks] = await Promise.all([
          financeService.getMyBilling().catch(() => null),
          sessionsService.getMySessions().catch(() => null),
          tasksService.list({ myTasksOnly: true }).catch(() => []),
        ]);
        const nextSes =
          mySess?.sessions.find((s) => !s.myAttendance) ??
          mySess?.sessions[0] ??
          null;
        setData({
          cohortsCount: 1,
          activeCohortsCount: 1,
          studentsCount: 0,
          sessionsCount: mySess?.sessions.length ?? 0,
          upcomingSessionsCount:
            mySess?.sessions.filter((s) => !s.myAttendance).length ?? 0,
          avgAttendanceRate: mySess?.summary.rate ?? 100,
          tasksCount: myTasks.length,
          myTasksTotal: myTasks.length,
          myTasksDone: myTasks.filter((tk) => tk.status === "done").length,
          reviewQueue: [],
          nextSession: nextSes
            ? {
                title: nextSes.title,
                titleAr: nextSes.titleAr,
                date: nextSes.date,
              }
            : null,
          financeSummary: null,
          studentBilling: billing,
        });
      }
    } catch {
      // Non-blocking overview fallback
    }
  }, [user]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (!user) return null;

  const displayName = locale === "ar" ? user.nameAr : user.name;
  const subtitle =
    user.role === "admin"
      ? t.overview.adminSubtitle
      : user.role === "mentor"
        ? t.overview.mentorSubtitle
        : t.overview.studentSubtitle;

  const heroRing =
    user.role === "admin"
      ? {
          percent: data.financeSummary?.collectionRate ?? 0,
          label: t.modules.finance.kpi.collectionRate,
        }
      : user.role === "mentor"
        ? {
            percent: data.avgAttendanceRate,
            label: t.overview.stats.avgAttendance,
          }
        : {
            percent: data.avgAttendanceRate,
            label: t.overview.stats.attendanceRate,
          };

  const stats =
    user.role === "admin"
      ? [
          {
            label: t.overview.stats.activeStudents,
            value: String(data.studentsCount),
            icon: Users,
            iconClass: "bg-brand-50 text-brand-700",
          },
          {
            label: t.overview.stats.totalCollected,
            value: formatCurrency(
              data.financeSummary?.totalCollected ?? 0,
              locale
            ),
            icon: Wallet,
            iconClass: "bg-emerald-50 text-emerald-600",
          },
          {
            label: t.overview.stats.remainingBalance,
            value: formatCurrency(
              data.financeSummary?.totalRemaining ?? 0,
              locale
            ),
            icon: AlertCircle,
            iconClass: "bg-amber-50 text-amber-600",
          },
          {
            label: t.overview.stats.activeCohorts,
            value: String(data.activeCohortsCount),
            icon: Layers,
            iconClass: "bg-sky-50 text-sky-600",
          },
        ]
      : user.role === "mentor"
        ? [
            {
              label: t.overview.stats.assignedStudents,
              value: String(data.studentsCount),
              icon: Users,
              iconClass: "bg-brand-50 text-brand-700",
            },
            {
              label: t.overview.stats.pendingReviews,
              value: String(data.reviewQueue.length),
              icon: GitPullRequest,
              iconClass: "bg-amber-50 text-amber-600",
            },
            {
              label: t.overview.stats.avgAttendance,
              value: `${data.avgAttendanceRate}%`,
              icon: CalendarCheck,
              iconClass: "bg-emerald-50 text-emerald-600",
            },
            {
              label: t.overview.stats.upcomingSessions,
              value: String(data.upcomingSessionsCount),
              icon: Clock,
              iconClass: "bg-sky-50 text-sky-600",
            },
          ]
        : [
            {
              label: t.overview.stats.amountPaid,
              value: formatCurrency(data.studentBilling?.totalPaid ?? 0, locale),
              icon: Wallet,
              iconClass: "bg-emerald-50 text-emerald-600",
            },
            {
              label: t.overview.stats.myRemaining,
              value: formatCurrency(data.studentBilling?.remaining ?? 0, locale),
              icon: AlertCircle,
              iconClass: "bg-amber-50 text-amber-600",
            },
            {
              label: t.overview.stats.attendanceRate,
              value: `${data.avgAttendanceRate}%`,
              icon: CalendarCheck,
              iconClass: "bg-brand-50 text-brand-700",
            },
            {
              label: t.overview.stats.completedTasks,
              value: `${data.myTasksDone}/${data.myTasksTotal}`,
              icon: CheckCircle2,
              iconClass: "bg-indigo-50 text-indigo-600",
            },
          ];

  const moduleLinks = getNavItemsForRole(user.role).filter(
    (item): item is typeof item & { key: Exclude<NavKey, "overview"> } =>
      item.key !== "overview"
  );

  const moduleCount = (key: Exclude<NavKey, "overview">): string => {
    if (key === "cohorts") return String(data.cohortsCount);
    if (key === "students") return String(data.studentsCount);
    if (key === "sessions") return String(data.sessionsCount);
    if (key === "tasks") return String(data.tasksCount);
    if (user.role === "admin") {
      return `${data.financeSummary?.collectionRate ?? 0}%`;
    }
    if (user.role === "student") {
      return `${data.studentBilling?.percentPaid ?? 0}%`;
    }
    return "50%";
  };

  return (
    <div className="space-y-6">
      {/* Modern Branded Welcome Hero */}
      <div className="codiz-gradient relative overflow-hidden rounded-3xl p-6 text-white shadow-lg shadow-brand-950/15 sm:p-7">
        <div className="codiz-hero-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="pointer-events-none absolute -top-20 -end-20 h-64 w-64 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-purple-100 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {t.roles[user.role]}
            </span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t.overview.welcome}, {displayName}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-purple-100/80">
              {subtitle}
            </p>
          </div>

          <ProgressRing percent={heroRing.percent} label={heroRing.label} />
        </div>
      </div>

      {/* Elevated KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} interactive className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${stat.iconClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Workspace Modules Launchpad */}
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {t.overview.quickModules}
            </h2>
            <span className="text-xs font-medium text-slate-400">
              {moduleLinks.length}
            </span>
          </div>

          <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
            {moduleLinks.map((item) => {
              const badge = item.badgeByRole?.[user.role];
              const visual = MODULE_VISUALS[item.key];
              const Icon = visual.icon;

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e7e3f0] bg-[#fcfbfe] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:bg-white hover:shadow-md hover:shadow-brand-900/5"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${visual.iconBg} ${visual.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-slate-900">
                          {t.nav[item.key]}
                        </span>
                        {badge === "viewOnly" && (
                          <Badge variant="neutral">{t.common.viewOnly}</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {t.overview.openModule} · {moduleCount(item.key)}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-700 rtl:group-hover:-translate-x-0.5" />
                </Link>
              );
            })}
          </div>
        </Card>

        {/* Right Spotlight Column */}
        <div className="space-y-4">
          {data.nextSession && (
            <Card interactive className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  {t.overview.upcomingSessionCard}
                </h2>
                <Badge variant="brand" dot>
                  {t.common.upcoming}
                </Badge>
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">
                {locale === "ar"
                  ? data.nextSession.titleAr
                  : data.nextSession.title}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-brand-600" />
                  {formatDate(data.nextSession.date, locale)}
                </span>
                <Link
                  href="/sessions"
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  {t.overview.openModule}
                </Link>
              </div>
            </Card>
          )}

          {user.role === "student" && data.studentBilling && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  {t.overview.financialSummary}
                </h2>
                <Link
                  href="/finance"
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  {t.overview.openModule}
                </Link>
              </div>

              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-brand-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-800 to-brand-500 transition-all"
                  style={{ width: `${data.studentBilling.percentPaid}%` }}
                />
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>{t.overview.coursePrice}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(data.studentBilling.basePrice, locale)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{t.overview.discountApplied}</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    -{formatCurrency(data.studentBilling.discountAmount, locale)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm font-bold">
                  <span className="text-slate-800">{t.overview.remaining}</span>
                  <span className="text-brand-800 tabular-nums">
                    {formatCurrency(data.studentBilling.remaining, locale)}
                  </span>
                </div>
              </div>
            </Card>
          )}

          {user.role !== "student" && data.reviewQueue.length > 0 && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  {t.overview.stats.pendingReviews}
                </h2>
                <Badge variant="warning" dot>
                  {data.reviewQueue.length}
                </Badge>
              </div>
              <div className="mt-3 space-y-2">
                {data.reviewQueue.slice(0, 3).map((task) => (
                  <Link
                    key={task.id}
                    href="/tasks"
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs transition hover:border-brand-200 hover:bg-brand-50/40"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] text-slate-400">
                        {task.code}
                      </span>
                      <p className="truncate font-semibold text-slate-800">
                        {task.title}
                      </p>
                    </div>
                    <GitPullRequest className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Cohort Announcements (Live API) */}
      <AnnouncementsPanel />
    </div>
  );
}
