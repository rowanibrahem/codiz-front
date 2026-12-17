"use client";

import React from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  Calendar,
  GitPullRequest,
  MessageSquare,
  AlertTriangle,
} from "lucide-react";
import { useI18n } from "@/context/i18n-context";
import { cn, formatDate } from "@/lib/utils";
import type { StudentProfile, TaskItem, TaskPriority } from "@/types";

const PRIORITY_DOT: Record<TaskPriority, string> = {
  high: "bg-rose-500",
  medium: "bg-amber-500",
  low: "bg-slate-400",
};

const PRIORITY_BORDER: Record<TaskPriority, string> = {
  high: "border-s-rose-500",
  medium: "border-s-amber-400",
  low: "border-s-slate-300",
};

const LABEL_COLORS: Record<string, string> = {
  UI: "bg-brand-50 text-brand-700 border-brand-200/70",
  API: "bg-sky-50 text-sky-700 border-sky-200/70",
  Feature: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  Bug: "bg-rose-50 text-rose-700 border-rose-200/70",
  React: "bg-cyan-50 text-cyan-700 border-cyan-200/70",
  Tailwind: "bg-teal-50 text-teal-700 border-teal-200/70",
  Database: "bg-indigo-50 text-indigo-700 border-indigo-200/70",
  Forms: "bg-amber-50 text-amber-700 border-amber-200/70",
};

interface TaskCardContentProps {
  task: TaskItem;
  assignees: StudentProfile[];
  isDragging?: boolean;
  canDrag?: boolean;
  onClick?: () => void;
}

export function TaskCardContent({
  task,
  assignees,
  isDragging = false,
  canDrag = true,
  onClick,
}: TaskCardContentProps) {
  const { t, locale } = useI18n();

  return (
    <div
      onClick={onClick}
      className={cn(
        "group rounded-2xl border border-[#e7e3f0] border-s-[3px] bg-white p-3.5 text-start transition-all duration-150",
        PRIORITY_BORDER[task.priority],
        canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
        isDragging
          ? "rotate-[1deg] border-brand-400 shadow-xl ring-2 ring-brand-200/70"
          : "shadow-[0_2px_8px_-3px_rgba(30,0,46,0.06)] hover:-translate-y-0.5 hover:border-brand-300/80 hover:shadow-md"
      )}
    >
      {/* Top Row: Code + Priority + Changes Requested */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium text-slate-400">
          {task.code}
        </span>

        <div className="flex items-center gap-1.5">
          {task.needsChanges && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-amber-200/80">
              <AlertTriangle className="h-2.5 w-2.5" />
              {t.modules.tasks.badges.changesRequested}
            </span>
          )}
          <span
            title={t.modules.tasks.priority[task.priority]}
            className="inline-flex items-center gap-1 text-[11px] text-slate-500"
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                PRIORITY_DOT[task.priority]
              )}
            />
          </span>
        </div>
      </div>

      {/* Title */}
      <p className="mt-2 text-[13px] leading-snug font-medium text-slate-900">
        {task.title}
      </p>

      {/* Labels */}
      {task.labels.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1">
          {task.labels.map((label) => (
            <span
              key={label}
              className={cn(
                "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                LABEL_COLORS[label] ??
                  "border-slate-200 bg-slate-50 text-slate-600"
              )}
            >
              {label}
            </span>
          ))}
        </div>
      )}

      {/* Footer Meta */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="flex items-center gap-2.5 text-[11px] text-slate-400 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatDate(task.dueDate, locale)}
          </span>
          {task.submissionUrl && (
            <span
              title={t.modules.tasks.badges.prAttached}
              className="inline-flex items-center text-emerald-600"
            >
              <GitPullRequest className="h-3.5 w-3.5" />
            </span>
          )}
          {task.comments.length > 0 && (
            <span className="inline-flex items-center gap-0.5 text-slate-500">
              <MessageSquare className="h-3 w-3" />
              {task.comments.length}
            </span>
          )}
        </div>

        {/* Assignee Avatars */}
        <div className="flex -space-x-1.5 rtl:space-x-reverse">
          {assignees.slice(0, 3).map((st) => (
            <span
              key={st.id}
              title={locale === "ar" ? st.nameAr : st.name}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-brand-100 text-[10px] font-semibold text-brand-900"
            >
              {st.avatarInitials}
            </span>
          ))}
          {assignees.length > 3 && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-slate-100 text-[10px] font-semibold text-slate-600">
              +{assignees.length - 3}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface DraggableTaskCardProps {
  task: TaskItem;
  assignees: StudentProfile[];
  canDrag: boolean;
  onClick: () => void;
}

export function DraggableTaskCard({
  task,
  assignees,
  canDrag,
  onClick,
}: DraggableTaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      disabled: !canDrag,
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(isDragging && "opacity-35")}
    >
      <TaskCardContent
        task={task}
        assignees={assignees}
        canDrag={canDrag}
        onClick={onClick}
      />
    </div>
  );
}
