"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  GitPullRequest,
  MessageSquare,
  Send,
  Trash2,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Badge, Button, Input, Select } from "@/components/ui/primitives";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { tasksService } from "@/services/tasks-service";
import { cn, formatDate } from "@/lib/utils";
import type { TaskStatus } from "@/types";
import type { ApiTaskItem } from "@/types/tasks";
import type { CohortWithStats, StudentListItem } from "@/types/training";

const ALL_STATUSES: TaskStatus[] = [
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "done",
];

interface TaskDetailDrawerProps {
  taskId: string | null;
  cohorts: CohortWithStats[];
  studentEnrollments: StudentListItem[];
  onClose: () => void;
  onChanged: () => void;
}

export function TaskDetailDrawer({
  taskId,
  cohorts,
  studentEnrollments,
  onClose,
  onChanged,
}: TaskDetailDrawerProps) {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [task, setTask] = useState<ApiTaskItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [submissionInput, setSubmissionInput] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [busy, setBusy] = useState(false);

  const fetchTask = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    setLoadError("");
    try {
      const detail = await tasksService.getDetail(taskId);
      setTask(detail);
      setSubmissionInput(detail.submissionUrl ?? "");
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [taskId, locale]);

  useEffect(() => {
    if (taskId) {
      setReviewNote("");
      setCommentBody("");
      void fetchTask();
    } else {
      setTask(null);
    }
  }, [taskId, fetchTask]);

  if (!user) return null;

  const isStaff = user.role === "admin" || user.role === "mentor";
  const isAssignedToMe = task ? task.assigneeIds.includes(user.id) : false;
  const canEditStatus = isStaff || isAssignedToMe;

  const cohort = cohorts.find((c) => c.id === task?.cohortId);
  const cohortStudents = task
    ? studentEnrollments
        .filter((e) => e.cohort.id === task.cohortId && e.status !== "dropped")
        .map((e) => e.student)
    : [];

  const handleStatusChange = async (next: TaskStatus) => {
    if (!task) return;
    if (!isStaff && next === "done") return;
    setBusy(true);
    try {
      const updated = await tasksService.move(task.id, next);
      setTask(updated);
      onChanged();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAssignee = async (studentId: string) => {
    if (!isStaff || !task) return;
    const exists = task.assigneeIds.includes(studentId);
    const next = exists
      ? task.assigneeIds.filter((id) => id !== studentId)
      : [...task.assigneeIds, studentId];
    setBusy(true);
    try {
      const updated = await tasksService.update(task.id, { assigneeIds: next });
      setTask(updated);
      onChanged();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSubmission = async (submitForReview: boolean) => {
    if (!task) return;
    setBusy(true);
    try {
      const updated = await tasksService.updateSubmission(task.id, {
        submissionUrl: submissionInput.trim() || null,
        submitForReview,
      });
      setTask(updated);
      setSubmissionInput(updated.submissionUrl ?? "");
      toast.success(
        submitForReview
          ? locale === "ar"
            ? "تم إرسال التاسك للمراجعة."
            : "Task submitted for review."
          : locale === "ar"
            ? "تم حفظ رابط التسليم."
            : "Submission link saved."
      );
      onChanged();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setBusy(false);
    }
  };

  const handleMentorDecision = async (
    decision: "approved" | "changes_requested"
  ) => {
    if (!isStaff || !task) return;
    setBusy(true);
    try {
      const res = await tasksService.review(task.id, {
        decision,
        note: reviewNote.trim() || undefined,
      });
      setTask(res.task);
      setReviewNote("");
      toast.success(
        decision === "approved"
          ? locale === "ar"
            ? "تم اعتماد التاسك ونقله إلى Done."
            : "Task approved and moved to Done."
          : locale === "ar"
            ? "تم طلب تعديلات وإرجاع التاسك."
            : "Changes requested."
      );
      onChanged();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setBusy(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !commentBody.trim()) return;
    setBusy(true);
    try {
      const comment = await tasksService.addComment(task.id, commentBody.trim());
      setTask((prev) =>
        prev
          ? {
              ...prev,
              comments: [...prev.comments, comment],
              commentsCount: (prev.commentsCount ?? prev.comments.length) + 1,
            }
          : prev
      );
      setCommentBody("");
      onChanged();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!task || !window.confirm(t.common.confirmDelete)) return;
    setBusy(true);
    try {
      await tasksService.remove(task.id);
      toast.success(
        locale === "ar" ? "تم حذف التاسك بنجاح." : "Task deleted."
      );
      onClose();
      onChanged();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer
      open={Boolean(taskId)}
      onClose={onClose}
      title={task ? `${task.code} · ${task.title}` : t.modules.tasks.title}
      subtitle={locale === "ar" ? cohort?.nameAr : cohort?.name}
    >
      {loading ? (
        <TableSkeleton rows={5} cols={2} />
      ) : loadError ? (
        <InlineAlert
          message={loadError}
          onRetry={() => void fetchTask()}
          retryLabel={t.common.retry}
        />
      ) : !task ? null : (
        <div className="space-y-6">
          {/* Metadata Bar */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500">
                {t.modules.tasks.drawer.status}
              </label>
              <Select
                value={task.status}
                disabled={!canEditStatus || busy}
                onChange={(e) =>
                  void handleStatusChange(e.target.value as TaskStatus)
                }
                className="h-8 py-1 text-xs"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st} disabled={!isStaff && st === "done"}>
                    {t.modules.tasks.columns[st]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-medium text-slate-500">
                {t.modules.tasks.drawer.priority}
              </p>
              <div className="pt-1">
                <Badge
                  variant={
                    task.priority === "high"
                      ? "danger"
                      : task.priority === "medium"
                        ? "warning"
                        : "neutral"
                  }
                  dot
                >
                  {t.modules.tasks.priority[task.priority]}
                </Badge>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-medium text-slate-500">
                {t.modules.tasks.drawer.dueDate}
              </p>
              <p className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-slate-800 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {formatDate(task.dueDate, locale)}
              </p>
            </div>
          </div>

          {/* Changes Requested Banner */}
          {task.needsChanges && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t.modules.tasks.badges.changesRequested}</span>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase">
              {t.modules.tasks.drawer.description}
            </h3>
            <p className="rounded-xl border border-slate-200/80 bg-white p-3.5 text-sm leading-relaxed text-slate-700">
              {task.description || "—"}
            </p>
          </div>

          {/* Assignees */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 uppercase">
              {t.modules.tasks.drawer.assignees}
            </h3>
            {isStaff ? (
              <div className="flex flex-wrap gap-1.5">
                {cohortStudents.map((st) => {
                  const selected = task.assigneeIds.includes(st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleAssignee(st.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                        selected
                          ? "border-brand-700 bg-brand-50 text-brand-900"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-900">
                        {st.avatarInitials}
                      </span>
                      <span>{locale === "ar" ? st.nameAr : st.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {task.assignees.length === 0 ? (
                  <span className="text-xs text-slate-400">
                    {t.modules.tasks.drawer.unassigned}
                  </span>
                ) : (
                  task.assignees.map((st) => (
                    <span
                      key={st.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-900">
                        {st.avatarInitials}
                      </span>
                      {locale === "ar" ? st.nameAr : st.name}
                    </span>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Deliverable / PR Link Section */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <GitPullRequest className="h-4 w-4 text-brand-700" />
                <span>{t.modules.tasks.drawer.submissionTitle}</span>
              </h3>
              {task.submissionUrl && (
                <a
                  href={task.submissionUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                >
                  <span>{t.modules.tasks.drawer.openSubmission}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {canEditStatus ? (
              <div className="space-y-2.5">
                <Input
                  type="url"
                  value={submissionInput}
                  onChange={(e) => setSubmissionInput(e.target.value)}
                  placeholder={t.modules.tasks.drawer.submissionPlaceholder}
                  dir="ltr"
                />
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => void handleSaveSubmission(false)}
                  >
                    {t.modules.tasks.drawer.saveLink}
                  </Button>
                  {task.status !== "in_review" && task.status !== "done" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleSaveSubmission(true)}
                    >
                      {t.modules.tasks.drawer.submitForReview}
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {task.submissionUrl ?? t.modules.tasks.drawer.noSubmission}
              </p>
            )}
          </div>

          {/* Mentor Review Decision Panel */}
          {isStaff && task.status !== "done" && (
            <div className="space-y-3 rounded-xl border border-brand-200/80 bg-brand-50/40 p-4">
              <h3 className="text-xs font-semibold text-brand-900">
                {t.modules.tasks.drawer.mentorReviewTitle}
              </h3>
              <Input
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={t.modules.tasks.drawer.reviewNotePlaceholder}
                className="bg-white text-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleMentorDecision("approved")}
                  className="bg-emerald-700 hover:bg-emerald-600"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{t.modules.tasks.drawer.approveDone}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void handleMentorDecision("changes_requested")}
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  <span>{t.modules.tasks.drawer.requestChanges}</span>
                </Button>
              </div>
            </div>
          )}

          {/* Comments & Activity Thread */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <MessageSquare className="h-4 w-4 text-slate-400" />
              <span>{t.modules.tasks.drawer.commentsTitle}</span>
              <span className="text-slate-400 tabular-nums">
                ({task.comments.length})
              </span>
            </h3>

            {task.comments.length === 0 ? (
              <p className="py-3 text-xs text-slate-400">
                {t.modules.tasks.drawer.noComments}
              </p>
            ) : (
              <div className="space-y-2.5">
                {task.comments.map((cmt) => (
                  <div
                    key={cmt.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {locale === "ar" ? cmt.authorNameAr : cmt.authorName}
                        </span>
                        <Badge variant="neutral" className="text-[10px]">
                          {t.roles[cmt.authorRole]}
                        </Badge>
                        {cmt.isReviewDecision === "approved" && (
                          <Badge variant="success" className="text-[10px]">
                            {t.modules.tasks.badges.approved}
                          </Badge>
                        )}
                        {cmt.isReviewDecision === "changes_requested" && (
                          <Badge variant="warning" className="text-[10px]">
                            {t.modules.tasks.badges.changesRequested}
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {formatDate(cmt.createdAt, locale)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {cmt.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Add Comment Form */}
            <form onSubmit={handlePostComment} className="flex gap-2">
              <Input
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder={t.modules.tasks.drawer.commentPlaceholder}
                className="flex-1 text-xs"
              />
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                disabled={busy}
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t.modules.tasks.drawer.postComment}</span>
              </Button>
            </form>
          </div>

          {/* Delete Task (Admin / Mentor) */}
          {isStaff && (
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDeleteTask()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.common.delete}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
