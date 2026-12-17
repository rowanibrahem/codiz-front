"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  GitPullRequest,
  MessageSquare,
  Send,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Badge, Button, Input, Select } from "@/components/ui/primitives";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useStore } from "@/context/store-context";
import { cn, formatDate } from "@/lib/utils";
import type { TaskItem, TaskStatus } from "@/types";

const ALL_STATUSES: TaskStatus[] = [
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "done",
];

interface TaskDetailDrawerProps {
  task: TaskItem | null;
  onClose: () => void;
}

export function TaskDetailDrawer({ task, onClose }: TaskDetailDrawerProps) {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const {
    cohorts,
    students,
    enrollments,
    moveTask,
    updateTaskAssignees,
    updateTaskSubmission,
    addTaskComment,
  } = useStore();

  const [submissionInput, setSubmissionInput] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [commentBody, setCommentBody] = useState("");

  useEffect(() => {
    setSubmissionInput(task?.submissionUrl ?? "");
    setReviewNote("");
    setCommentBody("");
  }, [task?.id, task?.submissionUrl]);

  if (!task || !user) return null;

  const isStaff = user.role === "admin" || user.role === "mentor";
  const isAssignedToMe = task.assigneeIds.includes(user.id);
  const canEditStatus = isStaff || isAssignedToMe;

  const cohort = cohorts.find((c) => c.id === task.cohortId);
  const cohortStudentIds = new Set(
    enrollments
      .filter((e) => e.cohortId === task.cohortId)
      .map((e) => e.studentId)
  );
  const cohortStudents = students.filter((s) => cohortStudentIds.has(s.id));

  const handleToggleAssignee = (studentId: string) => {
    if (!isStaff) return;
    const exists = task.assigneeIds.includes(studentId);
    const next = exists
      ? task.assigneeIds.filter((id) => id !== studentId)
      : [...task.assigneeIds, studentId];
    updateTaskAssignees(task.id, next);
  };

  const handleSaveSubmission = (submitForReview: boolean) => {
    updateTaskSubmission(task.id, submissionInput, submitForReview);
    if (submitForReview) {
      addTaskComment(task.id, {
        authorId: user.id,
        authorName: user.name,
        authorNameAr: user.nameAr,
        authorRole: user.role,
        body: submissionInput.trim()
          ? `Submitted deliverable for review: ${submissionInput.trim()}`
          : "Moved task to In Review.",
      });
    }
  };

  const handleMentorDecision = (decision: "approved" | "changes_requested") => {
    if (!isStaff) return;
    if (decision === "approved") {
      moveTask(task.id, "done", false);
      addTaskComment(task.id, {
        authorId: user.id,
        authorName: user.name,
        authorNameAr: user.nameAr,
        authorRole: user.role,
        body:
          reviewNote.trim() ||
          (locale === "ar"
            ? "تم اعتماد التاسك ونقله إلى Done."
            : "Approved and moved to Done."),
        isReviewDecision: "approved",
      });
    } else {
      moveTask(task.id, "in_progress", true);
      addTaskComment(task.id, {
        authorId: user.id,
        authorName: user.name,
        authorNameAr: user.nameAr,
        authorRole: user.role,
        body:
          reviewNote.trim() ||
          (locale === "ar"
            ? "مطلوب بعض التعديلات قبل الاعتماد."
            : "Requested changes before approval."),
        isReviewDecision: "changes_requested",
      });
    }
    setReviewNote("");
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    addTaskComment(task.id, {
      authorId: user.id,
      authorName: user.name,
      authorNameAr: user.nameAr,
      authorRole: user.role,
      body: commentBody.trim(),
    });
    setCommentBody("");
  };

  return (
    <Drawer
      open={Boolean(task)}
      onClose={onClose}
      title={`${task.code} · ${task.title}`}
      subtitle={locale === "ar" ? cohort?.nameAr : cohort?.name}
    >
      <div className="space-y-6">
        {/* Metadata Bar */}
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">
              {t.modules.tasks.drawer.status}
            </label>
            <Select
              value={task.status}
              disabled={!canEditStatus}
              onChange={(e) => {
                const next = e.target.value as TaskStatus;
                if (!isStaff && next === "done") return;
                moveTask(task.id, next);
              }}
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
            {task.description}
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
                    onClick={() => handleToggleAssignee(st.id)}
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
              {task.assigneeIds.length === 0 ? (
                <span className="text-xs text-slate-400">
                  {t.modules.tasks.drawer.unassigned}
                </span>
              ) : (
                task.assigneeIds.map((id) => {
                  const st = students.find((s) => s.id === id);
                  if (!st) return null;
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-900">
                        {st.avatarInitials}
                      </span>
                      {locale === "ar" ? st.nameAr : st.name}
                    </span>
                  );
                })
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
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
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
                  onClick={() => handleSaveSubmission(false)}
                >
                  {t.modules.tasks.drawer.saveLink}
                </Button>
                {task.status !== "in_review" && task.status !== "done" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleSaveSubmission(true)}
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
                onClick={() => handleMentorDecision("approved")}
                className="bg-emerald-700 hover:bg-emerald-600"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t.modules.tasks.drawer.approveDone}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => handleMentorDecision("changes_requested")}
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
                    <div className="flex items-center gap-2">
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
            <Button type="submit" size="sm" variant="secondary">
              <Send className="h-3.5 w-3.5" />
              <span>{t.modules.tasks.drawer.postComment}</span>
            </Button>
          </form>
        </div>
      </div>
    </Drawer>
  );
}
