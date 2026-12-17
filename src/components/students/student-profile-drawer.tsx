"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  ExternalLink,
  GitPullRequest,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Star,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Badge, Button, Input, Select } from "@/components/ui/primitives";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useStore } from "@/context/store-context";
import { computeEnrollmentTotals } from "@/data/mock-data";
import { buildWhatsAppReminderUrl } from "@/lib/export";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { AttendanceStatus, StudentStatus } from "@/types";

const STATUS_VARIANTS: Record<
  StudentStatus,
  "success" | "warning" | "danger" | "brand"
> = {
  active: "success",
  frozen: "warning",
  dropped: "danger",
  graduated: "brand",
};

const ATT_VARIANTS: Record<
  AttendanceStatus,
  "success" | "warning" | "neutral" | "danger"
> = {
  present: "success",
  late: "warning",
  excused: "neutral",
  absent: "danger",
};

interface StudentProfileDrawerProps {
  enrollmentId: string | null;
  onClose: () => void;
}

export function StudentProfileDrawer({
  enrollmentId,
  onClose,
}: StudentProfileDrawerProps) {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const {
    enrollments,
    students,
    cohorts,
    mentors,
    sessions,
    tasks,
    updateStudent,
    updateEnrollmentStatus,
  } = useStore();

  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState<"finance" | "attendance" | "tasks">("finance");
  const [editing, setEditing] = useState(false);

  const enrollment = enrollments.find((e) => e.id === enrollmentId) ?? null;
  const student = students.find((s) => s.id === enrollment?.studentId) ?? null;
  const cohort = cohorts.find((c) => c.id === enrollment?.cohortId) ?? null;
  const mentor = mentors.find((m) => m.id === enrollment?.mentorId) ?? null;

  const [nameInput, setNameInput] = useState("");
  const [nameArInput, setNameArInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");

  useEffect(() => {
    if (student) {
      setNameInput(student.name);
      setNameArInput(student.nameAr);
      setEmailInput(student.email);
      setPhoneInput(student.phone);
    }
    setEditing(false);
    setTab("finance");
  }, [student?.id, enrollmentId]);

  const studentSessions = useMemo(() => {
    if (!enrollment) return [];
    return sessions
      .filter((s) => s.cohortId === enrollment.cohortId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [sessions, enrollment]);

  const attendanceSummary = useMemo(() => {
    if (!enrollment) return { rate: 100, present: 0, late: 0, absent: 0 };
    let present = 0;
    let late = 0;
    let absent = 0;
    let logged = 0;
    for (const s of studentSessions) {
      const rec = s.attendance.find((a) => a.studentId === enrollment.studentId);
      if (!rec) continue;
      logged += 1;
      if (rec.status === "present") present += 1;
      else if (rec.status === "late") late += 1;
      else if (rec.status === "absent") absent += 1;
    }
    const rate = logged > 0 ? Math.round(((present + late) / logged) * 100) : 100;
    return { rate, present, late, absent };
  }, [studentSessions, enrollment]);

  const studentTasks = useMemo(() => {
    if (!enrollment) return [];
    return tasks.filter((tk) => tk.assigneeIds.includes(enrollment.studentId));
  }, [tasks, enrollment]);

  if (!enrollment || !student) return null;

  const calc = computeEnrollmentTotals(enrollment);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !emailInput.trim()) return;
    updateStudent(student.id, {
      name: nameInput.trim(),
      nameAr: nameArInput.trim() || nameInput.trim(),
      email: emailInput.trim().toLowerCase(),
      phone: phoneInput.trim(),
    });
    setEditing(false);
  };

  const whatsappUrl = buildWhatsAppReminderUrl({
    phone: student.phone,
    studentName: locale === "ar" ? student.nameAr : student.name,
    cohortName: locale === "ar" ? (cohort?.nameAr ?? "") : (cohort?.name ?? ""),
    remainingFormatted: formatCurrency(calc.remaining, locale),
    dueDate: enrollment.nextDueDate,
    locale,
  });

  return (
    <Drawer
      open={Boolean(enrollment)}
      onClose={onClose}
      title={locale === "ar" ? student.nameAr : student.name}
      subtitle={`${locale === "ar" ? cohort?.nameAr : cohort?.name} · ${t.roles.mentor}: ${locale === "ar" ? mentor?.nameAr : mentor?.name}`}
    >
      <div className="space-y-5">
        {/* Identity + Status Card */}
        <div className="rounded-2xl border border-[#e7e3f0] bg-[#faf9fd] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-brand-500 text-sm font-bold text-white">
                {student.avatarInitials}
              </span>
              <div className="space-y-0.5 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {student.email}
                </p>
                <p className="flex items-center gap-1.5" dir="ltr">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {student.phone}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isAdmin ? (
                <Select
                  value={enrollment.status}
                  onChange={(e) =>
                    updateEnrollmentStatus(
                      enrollment.id,
                      e.target.value as StudentStatus
                    )
                  }
                  className="h-8 w-32 py-1 text-xs"
                >
                  <option value="active">{t.studentStatus.active}</option>
                  <option value="frozen">{t.studentStatus.frozen}</option>
                  <option value="dropped">{t.studentStatus.dropped}</option>
                  <option value="graduated">{t.studentStatus.graduated}</option>
                </Select>
              ) : (
                <Badge variant={STATUS_VARIANTS[enrollment.status]} dot>
                  {t.studentStatus[enrollment.status]}
                </Badge>
              )}

              {isAdmin && !editing && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setEditing(true)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{t.student360.editStudent}</span>
                </Button>
              )}
            </div>
          </div>

          {editing && (
            <form
              onSubmit={handleSaveEdit}
              className="mt-4 grid gap-2.5 border-t border-slate-200/80 pt-3.5 sm:grid-cols-2"
            >
              <Input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t.modules.students.form.fullNameEn}
                required
              />
              <Input
                value={nameArInput}
                onChange={(e) => setNameArInput(e.target.value)}
                placeholder={t.modules.students.form.fullNameAr}
              />
              <Input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={t.modules.students.form.email}
                required
              />
              <Input
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder={t.modules.students.form.phone}
                required
              />
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setEditing(false)}
                >
                  {t.common.cancel}
                </Button>
                <Button type="submit" size="sm">
                  {t.common.save}
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* 360 Tabs */}
        <div className="flex items-center gap-1 rounded-xl border border-[#e7e3f0] bg-[#f4f2f9] p-1">
          {(
            [
              { key: "finance", label: t.student360.tabFinance },
              { key: "attendance", label: t.student360.tabAttendance },
              { key: "tasks", label: t.student360.tabTasks },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                tab === item.key
                  ? "bg-white text-brand-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* TAB 1: Finance */}
        {tab === "finance" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] text-slate-500">
                  {t.modules.finance.table.courseFee}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                  {formatCurrency(enrollment.basePrice, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] text-slate-500">
                  {t.modules.finance.table.discount}
                </p>
                <p className="mt-1 text-sm font-bold text-emerald-700 tabular-nums">
                  -{formatCurrency(enrollment.discountAmount, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] text-slate-500">
                  {t.modules.finance.table.paid}
                </p>
                <p className="mt-1 text-sm font-bold text-emerald-700 tabular-nums">
                  {formatCurrency(calc.totalPaid, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] text-slate-500">
                  {t.modules.finance.table.remaining}
                </p>
                <p className="mt-1 text-sm font-bold text-brand-800 tabular-nums">
                  {formatCurrency(calc.remaining, locale)}
                </p>
              </div>
            </div>

            {calc.remaining > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <div className="flex items-center gap-2 text-xs">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-600">{t.student360.nextDueDate}:</span>
                  <strong className="font-semibold text-slate-900 tabular-nums">
                    {enrollment.nextDueDate
                      ? formatDate(enrollment.nextDueDate, locale)
                      : t.student360.noDueDate}
                  </strong>
                  {calc.isOverdue && (
                    <Badge variant="danger" dot>
                      {t.student360.overdue}
                    </Badge>
                  )}
                </div>

                {isAdmin && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{t.student360.whatsappRemind}</span>
                  </a>
                )}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-500 uppercase">
                {t.modules.finance.drawer.historyTitle}
              </h3>
              {enrollment.payments.length === 0 ? (
                <p className="rounded-xl border border-slate-200/80 py-6 text-center text-xs text-slate-400">
                  {t.modules.finance.drawer.noPayments}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                  {enrollment.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(p.amount, locale)} ·{" "}
                          <span className="font-normal text-slate-500">
                            {t.modules.finance.methods[p.method]}
                          </span>
                        </p>
                        <p className="mt-0.5 text-slate-500">
                          {formatDate(p.date, locale)}
                          {p.note ? ` · ${p.note}` : ""}
                        </p>
                      </div>
                      <Badge variant="success">
                        {t.modules.finance.status.paid}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Attendance & Feedback */}
        {tab === "attendance" && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2.5 text-center">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] text-slate-500">
                  {t.modules.sessions.kpi.myAttendanceRate}
                </p>
                <p className="mt-1 text-base font-bold text-brand-800 tabular-nums">
                  {attendanceSummary.rate}%
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] text-slate-500">
                  {t.modules.sessions.kpi.presentCount}
                </p>
                <p className="mt-1 text-base font-bold text-emerald-700 tabular-nums">
                  {attendanceSummary.present}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] text-slate-500">
                  {t.modules.sessions.kpi.lateCount}
                </p>
                <p className="mt-1 text-base font-bold text-amber-600 tabular-nums">
                  {attendanceSummary.late}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] text-slate-500">
                  {t.modules.sessions.kpi.absentCount}
                </p>
                <p className="mt-1 text-base font-bold text-rose-600 tabular-nums">
                  {attendanceSummary.absent}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {studentSessions.map((ses) => {
                const rec = ses.attendance.find(
                  (a) => a.studentId === student.id
                );
                return (
                  <div
                    key={ses.id}
                    className="rounded-xl border border-slate-200/80 bg-white p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">
                        {locale === "ar" ? ses.titleAr : ses.title}
                      </p>
                      {rec ? (
                        <Badge variant={ATT_VARIANTS[rec.status]} dot>
                          {t.modules.sessions.status[rec.status]}
                        </Badge>
                      ) : (
                        <Badge variant="neutral">
                          {t.modules.sessions.status.pending}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                      {formatDate(ses.date, locale)}
                    </p>
                    {rec?.feedback && (
                      <div className="mt-2.5 flex items-start justify-between gap-2 rounded-lg bg-brand-50/50 px-3 py-2 text-xs text-slate-700">
                        <p>{rec.feedback}</p>
                        {rec.rating && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-amber-600">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {rec.rating}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Tasks */}
        {tab === "tasks" && (
          <div className="space-y-2.5">
            {studentTasks.length === 0 ? (
              <div className="rounded-xl border border-slate-200/80 py-8 text-center text-xs text-slate-400">
                {t.student360.noTasksAssigned}
              </div>
            ) : (
              studentTasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-slate-200/80 bg-white p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-slate-400">
                        {task.code}
                      </span>
                      <p className="text-xs font-semibold text-slate-900">
                        {task.title}
                      </p>
                    </div>
                    <Badge
                      variant={
                        task.status === "done"
                          ? "success"
                          : task.status === "in_review"
                            ? "brand"
                            : "neutral"
                      }
                      dot
                    >
                      {t.modules.tasks.columns[task.status]}
                    </Badge>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="tabular-nums">
                      {formatDate(task.dueDate, locale)}
                    </span>
                    {task.submissionUrl ? (
                      <a
                        href={task.submissionUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                      >
                        <GitPullRequest className="h-3 w-3" />
                        <span>{t.modules.tasks.drawer.openSubmission}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      task.needsChanges && (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <AlertCircle className="h-3 w-3" />
                          {t.modules.tasks.badges.changesRequested}
                        </span>
                      )
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}
