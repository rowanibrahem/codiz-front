"use client";

import React from "react";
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
import { useStore } from "@/context/store-context";
import { computeEnrollmentTotals } from "@/data/mock-data";
import { getNavItemsForRole, type NavKey } from "@/config/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";

function ProgressRing({
  percent,
  label,
}: {
  percent: number;
  label: string;
}) {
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
          {clamped >= 80 ? "On Track" : clamped >= 50 ? "In Progress" : "Getting Started"}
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
  cohorts: {
    icon: Layers,
    iconBg: "bg-brand-50",
    iconColor: "text-brand-700",
  },
  students: {
    icon: Users,
    iconBg: "bg-sky-50",
    iconColor: "text-sky-600",
  },
  finance: {
    icon: Wallet,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
  sessions: {
    icon: CalendarCheck,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
  },
  tasks: {
    icon: KanbanSquare,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
  },
};

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const { cohorts, enrollments, sessions, tasks } = useStore();

  if (!user) return null;

  const displayName = locale === "ar" ? user.nameAr : user.name;
  const subtitle =
    user.role === "admin"
      ? t.overview.adminSubtitle
      : user.role === "mentor"
        ? t.overview.mentorSubtitle
        : t.overview.studentSubtitle;

  const totalNet = enrollments.reduce(
    (sum, enr) => sum + computeEnrollmentTotals(enr).netPrice,
    0
  );
  const totalCollected = enrollments.reduce(
    (sum, enr) => sum + computeEnrollmentTotals(enr).totalPaid,
    0
  );
  const totalRemaining = enrollments.reduce(
    (sum, enr) => sum + computeEnrollmentTotals(enr).remaining,
    0
  );
  const collectionRate =
    totalNet > 0 ? Math.round((totalCollected / totalNet) * 100) : 0;

  const studentEnrollment =
    enrollments.find((e) => e.studentId === user.id) ?? enrollments[0];
  const studentTotals = studentEnrollment
    ? computeEnrollmentTotals(studentEnrollment)
    : { netPrice: 0, totalPaid: 0, remaining: 0, percentPaid: 0 };

  const mentorCohortIds = new Set(
    cohorts.filter((c) => c.mentorId === user.id).map((c) => c.id)
  );
  const mentorSessions = sessions.filter((s) => mentorCohortIds.has(s.cohortId));
  const mentorAttendanceStats = mentorSessions.reduce(
    (acc, ses) => {
      for (const a of ses.attendance) {
        acc.total += 1;
        if (a.status === "present" || a.status === "late") acc.attended += 1;
      }
      return acc;
    },
    { attended: 0, total: 0 }
  );
  const mentorAvgAttendance =
    mentorAttendanceStats.total > 0
      ? Math.round(
          (mentorAttendanceStats.attended / mentorAttendanceStats.total) * 100
        )
      : 100;

  const studentCohortSessions = studentEnrollment
    ? sessions.filter((s) => s.cohortId === studentEnrollment.cohortId)
    : [];
  const studentAttendanceStats = studentCohortSessions.reduce(
    (acc, ses) => {
      const rec = ses.attendance.find(
        (a) => a.studentId === studentEnrollment?.studentId
      );
      if (!rec) return acc;
      acc.total += 1;
      if (rec.status === "present" || rec.status === "late") acc.attended += 1;
      return acc;
    },
    { attended: 0, total: 0 }
  );
  const studentAttendanceRate =
    studentAttendanceStats.total > 0
      ? Math.round(
          (studentAttendanceStats.attended / studentAttendanceStats.total) * 100
        )
      : 100;

  const myTasks = tasks.filter((tk) => tk.assigneeIds.includes(user.id));
  const myDoneTasks = myTasks.filter((tk) => tk.status === "done");
  const reviewQueueTasks = tasks.filter(
    (tk) =>
      tk.status === "in_review" &&
      (user.role === "admin" || mentorCohortIds.has(tk.cohortId))
  );

  const heroRing =
    user.role === "admin"
      ? {
          percent: collectionRate,
          label: t.modules.finance.kpi.collectionRate,
        }
      : user.role === "mentor"
        ? {
            percent: mentorAvgAttendance,
            label: t.overview.stats.avgAttendance,
          }
        : {
            percent: studentAttendanceRate,
            label: t.overview.stats.attendanceRate,
          };

  const stats =
    user.role === "admin"
      ? [
          {
            label: t.overview.stats.activeStudents,
            value: String(enrollments.length),
            icon: Users,
            iconClass: "bg-brand-50 text-brand-700",
          },
          {
            label: t.overview.stats.totalCollected,
            value: formatCurrency(totalCollected, locale),
            icon: Wallet,
            iconClass: "bg-emerald-50 text-emerald-600",
          },
          {
            label: t.overview.stats.remainingBalance,
            value: formatCurrency(totalRemaining, locale),
            icon: AlertCircle,
            iconClass: "bg-amber-50 text-amber-600",
          },
          {
            label: t.overview.stats.activeCohorts,
            value: String(cohorts.filter((c) => c.status === "active").length),
            icon: Layers,
            iconClass: "bg-sky-50 text-sky-600",
          },
        ]
      : user.role === "mentor"
        ? [
            {
              label: t.overview.stats.assignedStudents,
              value: String(
                enrollments.filter((e) => e.mentorId === user.id).length
              ),
              icon: Users,
              iconClass: "bg-brand-50 text-brand-700",
            },
            {
              label: t.overview.stats.pendingReviews,
              value: String(reviewQueueTasks.length),
              icon: GitPullRequest,
              iconClass: "bg-amber-50 text-amber-600",
            },
            {
              label: t.overview.stats.avgAttendance,
              value: `${mentorAvgAttendance}%`,
              icon: CalendarCheck,
              iconClass: "bg-emerald-50 text-emerald-600",
            },
            {
              label: t.overview.stats.upcomingSessions,
              value: String(
                mentorSessions.filter((s) => s.attendance.length === 0).length
              ),
              icon: Clock,
              iconClass: "bg-sky-50 text-sky-600",
            },
          ]
        : [
            {
              label: t.overview.stats.amountPaid,
              value: formatCurrency(studentTotals.totalPaid, locale),
              icon: Wallet,
              iconClass: "bg-emerald-50 text-emerald-600",
            },
            {
              label: t.overview.stats.myRemaining,
              value: formatCurrency(studentTotals.remaining, locale),
              icon: AlertCircle,
              iconClass: "bg-amber-50 text-amber-600",
            },
            {
              label: t.overview.stats.attendanceRate,
              value: `${studentAttendanceRate}%`,
              icon: CalendarCheck,
              iconClass: "bg-brand-50 text-brand-700",
            },
            {
              label: t.overview.stats.completedTasks,
              value: `${myDoneTasks.length}/${myTasks.length}`,
              icon: CheckCircle2,
              iconClass: "bg-indigo-50 text-indigo-600",
            },
          ];

  const moduleLinks = getNavItemsForRole(user.role).filter(
    (item): item is typeof item & { key: Exclude<NavKey, "overview"> } =>
      item.key !== "overview"
  );

  const moduleCount = (key: Exclude<NavKey, "overview">): string => {
    if (key === "cohorts") return String(cohorts.length);
    if (key === "students") return String(enrollments.length);
    if (key === "sessions") return String(sessions.length);
    if (key === "tasks") return String(tasks.length);
    return `${collectionRate}%`;
  };

  const relevantSessions =
    user.role === "student"
      ? studentCohortSessions
      : user.role === "mentor"
        ? mentorSessions
        : sessions;
  const nextSession =
    relevantSessions.find((s) => s.attendance.length === 0) ??
    relevantSessions[0];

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
          {nextSession && (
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
                {locale === "ar" ? nextSession.titleAr : nextSession.title}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-brand-600" />
                  {formatDate(nextSession.date, locale)}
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

          {user.role === "student" && studentEnrollment && (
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
                  style={{ width: `${studentTotals.percentPaid}%` }}
                />
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>{t.overview.coursePrice}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(studentEnrollment.basePrice, locale)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{t.overview.discountApplied}</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    -{formatCurrency(studentEnrollment.discountAmount, locale)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm font-bold">
                  <span className="text-slate-800">{t.overview.remaining}</span>
                  <span className="text-brand-800 tabular-nums">
                    {formatCurrency(studentTotals.remaining, locale)}
                  </span>
                </div>
              </div>
            </Card>
          )}

          {user.role !== "student" && reviewQueueTasks.length > 0 && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  {t.overview.stats.pendingReviews}
                </h2>
                <Badge variant="warning" dot>
                  {reviewQueueTasks.length}
                </Badge>
              </div>
              <div className="mt-3 space-y-2">
                {reviewQueueTasks.slice(0, 3).map((task) => (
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

      {/* Cohort Announcements */}
      <AnnouncementsPanel />
    </div>
  );
}
