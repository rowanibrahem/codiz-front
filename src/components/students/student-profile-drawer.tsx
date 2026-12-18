"use client";

import React, { useCallback, useEffect, useState } from "react";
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
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { studentsService } from "@/services/training-service";
import { buildWhatsAppReminderUrl } from "@/lib/export";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { AttendanceStatus, StudentStatus } from "@/types";
import type { Student360Profile } from "@/types/training";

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
  onUpdated?: () => void;
}

export function StudentProfileDrawer({
  enrollmentId,
  onClose,
  onUpdated,
}: StudentProfileDrawerProps) {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const toast = useToast();

  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState<"finance" | "attendance" | "tasks">("finance");
  const [profile, setProfile] = useState<Student360Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [nameArInput, setNameArInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");

  const fetchProfile = useCallback(async () => {
    if (!enrollmentId) return;
    setLoading(true);
    setLoadError("");
    try {
      const data = await studentsService.getProfile(enrollmentId);
      setProfile(data);
      setNameInput(data.student.name);
      setNameArInput(data.student.nameAr);
      setEmailInput(data.student.email);
      setPhoneInput(data.student.phone ?? "");
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [enrollmentId, locale]);

  useEffect(() => {
    if (enrollmentId) {
      setTab("finance");
      setEditing(false);
      setEditError("");
      void fetchProfile();
    } else {
      setProfile(null);
    }
  }, [enrollmentId, fetchProfile]);

  const handleStatusChange = async (nextStatus: StudentStatus) => {
    if (!enrollmentId) return;
    try {
      await studentsService.update(enrollmentId, { status: nextStatus });
      toast.success(
        locale === "ar"
          ? "تم تحديث حالة الطالب بنجاح."
          : "Student status updated."
      );
      await fetchProfile();
      onUpdated?.();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollmentId || !nameInput.trim() || !emailInput.trim()) return;
    setEditError("");
    setSaving(true);
    try {
      await studentsService.update(enrollmentId, {
        name: nameInput.trim(),
        nameAr: nameArInput.trim() || nameInput.trim(),
        email: emailInput.trim().toLowerCase(),
        phone: phoneInput.trim(),
      });
      setEditing(false);
      toast.success(
        locale === "ar"
          ? "تم تحديث بيانات الطالب بنجاح."
          : "Student details updated."
      );
      await fetchProfile();
      onUpdated?.();
    } catch (err) {
      setEditError(formatApiError(err, locale));
    } finally {
      setSaving(false);
    }
  };

  const title = profile
    ? locale === "ar"
      ? profile.student.nameAr
      : profile.student.name
    : t.student360.title;

  const subtitle = profile
    ? `${locale === "ar" ? profile.cohort.nameAr : profile.cohort.name} · ${t.roles.mentor}: ${locale === "ar" ? profile.mentor.nameAr : profile.mentor.name}`
    : undefined;

  return (
    <Drawer
      open={Boolean(enrollmentId)}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
    >
      {loading ? (
        <TableSkeleton rows={5} cols={2} />
      ) : loadError ? (
        <InlineAlert
          message={loadError}
          onRetry={() => void fetchProfile()}
          retryLabel={t.common.retry}
        />
      ) : !profile ? null : (
        <div className="space-y-5">
          {/* Identity + Status Card */}
          <div className="rounded-2xl border border-[#e7e3f0] bg-[#faf9fd] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-brand-500 text-sm font-bold text-white">
                  {profile.student.avatarInitials}
                </span>
                <div className="space-y-0.5 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {profile.student.email}
                  </p>
                  {profile.student.phone && (
                    <p className="flex items-center gap-1.5" dir="ltr">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {profile.student.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isAdmin ? (
                  <Select
                    value={profile.enrollment.status}
                    onChange={(e) =>
                      void handleStatusChange(e.target.value as StudentStatus)
                    }
                    className="h-8 w-32 py-1 text-xs"
                  >
                    <option value="active">{t.studentStatus.active}</option>
                    <option value="frozen">{t.studentStatus.frozen}</option>
                    <option value="dropped">{t.studentStatus.dropped}</option>
                    <option value="graduated">{t.studentStatus.graduated}</option>
                  </Select>
                ) : (
                  <Badge variant={STATUS_VARIANTS[profile.enrollment.status]} dot>
                    {t.studentStatus[profile.enrollment.status]}
                  </Badge>
                )}

                {isAdmin && !editing && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditError("");
                      setEditing(true);
                    }}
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
                className="mt-4 space-y-3 border-t border-slate-200/80 pt-3.5"
              >
                {editError && <InlineAlert message={editError} />}
                <div className="grid gap-2.5 sm:grid-cols-2">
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
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setEditing(false)}
                    disabled={saving}
                  >
                    {t.common.cancel}
                  </Button>
                  <Button type="submit" size="sm" disabled={saving}>
                    {saving ? t.common.saving : t.common.save}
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
                    {formatCurrency(profile.financeSummary.basePrice, locale)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                  <p className="text-[11px] text-slate-500">
                    {t.modules.finance.table.discount}
                  </p>
                  <p className="mt-1 text-sm font-bold text-emerald-700 tabular-nums">
                    -{formatCurrency(profile.financeSummary.discountAmount, locale)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                  <p className="text-[11px] text-slate-500">
                    {t.modules.finance.table.paid}
                  </p>
                  <p className="mt-1 text-sm font-bold text-emerald-700 tabular-nums">
                    {formatCurrency(profile.financeSummary.totalPaid, locale)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                  <p className="text-[11px] text-slate-500">
                    {t.modules.finance.table.remaining}
                  </p>
                  <p className="mt-1 text-sm font-bold text-brand-800 tabular-nums">
                    {formatCurrency(profile.financeSummary.remaining, locale)}
                  </p>
                </div>
              </div>

              {profile.financeSummary.remaining > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                  <div className="flex items-center gap-2 text-xs">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-600">
                      {t.student360.nextDueDate}:
                    </span>
                    <strong className="font-semibold text-slate-900 tabular-nums">
                      {profile.enrollment.nextDueDate
                        ? formatDate(profile.enrollment.nextDueDate, locale)
                        : t.student360.noDueDate}
                    </strong>
                    {profile.financeSummary.isOverdue && (
                      <Badge variant="danger" dot>
                        {t.student360.overdue}
                      </Badge>
                    )}
                  </div>

                  {isAdmin && profile.student.phone && (
                    <a
                      href={buildWhatsAppReminderUrl({
                        phone: profile.student.phone,
                        studentName:
                          locale === "ar"
                            ? profile.student.nameAr
                            : profile.student.name,
                        cohortName:
                          locale === "ar"
                            ? profile.cohort.nameAr
                            : profile.cohort.name,
                        remainingFormatted: formatCurrency(
                          profile.financeSummary.remaining,
                          locale
                        ),
                        dueDate: profile.enrollment.nextDueDate ?? undefined,
                        locale,
                      })}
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
                {profile.payments.length === 0 ? (
                  <p className="rounded-xl border border-slate-200/80 py-6 text-center text-xs text-slate-400">
                    {t.modules.finance.drawer.noPayments}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                    {profile.payments.map((p) => (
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
                    {profile.attendanceSummary.rate}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                  <p className="text-[11px] text-slate-500">
                    {t.modules.sessions.kpi.presentCount}
                  </p>
                  <p className="mt-1 text-base font-bold text-emerald-700 tabular-nums">
                    {profile.attendanceSummary.present}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                  <p className="text-[11px] text-slate-500">
                    {t.modules.sessions.kpi.lateCount}
                  </p>
                  <p className="mt-1 text-base font-bold text-amber-600 tabular-nums">
                    {profile.attendanceSummary.late}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                  <p className="text-[11px] text-slate-500">
                    {t.modules.sessions.kpi.absentCount}
                  </p>
                  <p className="mt-1 text-base font-bold text-rose-600 tabular-nums">
                    {profile.attendanceSummary.absent}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {profile.sessions.length === 0 ? (
                  <p className="rounded-xl border border-slate-200/80 py-6 text-center text-xs text-slate-400">
                    {t.common.noResults}
                  </p>
                ) : (
                  profile.sessions.map((ses) => (
                    <div
                      key={ses.id}
                      className="rounded-xl border border-slate-200/80 bg-white p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">
                          {locale === "ar" ? ses.titleAr : ses.title}
                        </p>
                        {ses.attendanceStatus ? (
                          <Badge
                            variant={ATT_VARIANTS[ses.attendanceStatus]}
                            dot
                          >
                            {t.modules.sessions.status[ses.attendanceStatus]}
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
                      {ses.feedback && (
                        <div className="mt-2.5 flex items-start justify-between gap-2 rounded-lg bg-brand-50/50 px-3 py-2 text-xs text-slate-700">
                          <p>{ses.feedback}</p>
                          {ses.rating && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-amber-600">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {ses.rating}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Tasks */}
          {tab === "tasks" && (
            <div className="space-y-2.5">
              {profile.tasks.length === 0 ? (
                <div className="rounded-xl border border-slate-200/80 py-8 text-center text-xs text-slate-400">
                  {t.student360.noTasksAssigned}
                </div>
              ) : (
                profile.tasks.map((task) => (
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
      )}
    </Drawer>
  );
}
