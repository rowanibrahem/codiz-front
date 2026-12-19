"use client";

import React from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  GitPullRequest,
  GripVertical,
  MessageSquare,
} from "lucide-react";
import { useI18n } from "@/context/i18n-context";
import { cn, formatDate } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/types";
import type { ApiTaskItem } from "@/types/tasks";

const DARK_CARD_TONE_BY_STATUS: Record<TaskStatus, string> = {
  backlog:
    "bg-[#161926]/92 border-white/12 hover:border-white/25",
  todo:
    "bg-gradient-to-br from-[#0e2a4d]/95 to-[#101c36]/95 border-sky-400/20 hover:border-sky-300/45",
  in_progress:
    "bg-gradient-to-br from-[#2b1a3d]/95 to-[#171229]/95 border-amber-400/25 hover:border-amber-300/50",
  in_review:
    "bg-gradient-to-br from-[#351152]/95 to-[#1d0b33]/95 border-fuchsia-400/25 hover:border-fuchsia-300/50",
  done:
    "bg-gradient-to-br from-[#093d24]/95 to-[#07261a]/95 border-emerald-400/25 hover:border-emerald-300/50",
};

const LIGHT_CARD_TONE_BY_STATUS: Record<TaskStatus, string> = {
  backlog: "bg-white border-[#e7e3f0] border-s-[3px] border-s-slate-400",
  todo: "bg-white border-[#e7e3f0] border-s-[3px] border-s-sky-500",
  in_progress: "bg-white border-[#e7e3f0] border-s-[3px] border-s-amber-500",
  in_review: "bg-white border-[#e7e3f0] border-s-[3px] border-s-brand-600",
  done: "bg-white border-[#e7e3f0] border-s-[3px] border-s-emerald-500",
};

const PRIORITY_DOT: Record<TaskPriority, string> = {
  high: "bg-rose-400",
  medium: "bg-amber-400",
  low: "bg-slate-400",
};

const DARK_LABEL_COLORS: Record<string, string> = {
  UI: "bg-purple-500/20 text-purple-200 border-purple-400/30",
  API: "bg-sky-500/20 text-sky-200 border-sky-400/30",
  Feature: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  Bug: "bg-rose-500/25 text-rose-200 border-rose-400/35",
  React: "bg-cyan-500/20 text-cyan-200 border-cyan-400/30",
  Tailwind: "bg-teal-500/20 text-teal-200 border-teal-400/30",
  Database: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30",
  Forms: "bg-amber-500/20 text-amber-200 border-amber-400/30",
};

const LIGHT_LABEL_COLORS: Record<string, string> = {
  UI: "bg-brand-50 text-brand-700 border-brand-200/70",
  API: "bg-sky-50 text-sky-700 border-sky-200/70",
  Feature: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  Bug: "bg-rose-50 text-rose-700 border-rose-200/70",
  React: "bg-cyan-50 text-cyan-700 border-cyan-200/70",
  Tailwind: "bg-teal-50 text-teal-700 border-teal-200/70",
  Database: "bg-indigo-50 text-indigo-700 border-indigo-200/70",
  Forms: "bg-amber-50 text-amber-700 border-amber-200/70",
};

function extractDomain(url?: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "link";
  }
}

interface TaskCardContentProps {
  task: ApiTaskItem;
  isDarkBoard?: boolean;
  isDragging?: boolean;
  canDrag?: boolean;
  onClick?: () => void;
}

export function TaskCardContent({
  task,
  isDarkBoard = true,
  isDragging = false,
  canDrag = true,
  onClick,
}: TaskCardContentProps) {
  const { t, locale } = useI18n();
  const assignees = task.assignees ?? [];
  const commentsCount = task.commentsCount ?? task.comments?.length ?? 0;
  const domain = extractDomain(task.submissionUrl);

  return (
    <div
      onClick={onClick}
      className={cn(
        "group relative rounded-2xl border p-4 text-start backdrop-blur-md transition-all duration-200",
        isDarkBoard
          ? DARK_CARD_TONE_BY_STATUS[task.status]
          : LIGHT_CARD_TONE_BY_STATUS[task.status],
        canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
        isDragging
          ? "rotate-[1.5deg] scale-[1.02] shadow-2xl ring-2 ring-amber-400/70"
          : isDarkBoard
            ? "shadow-[0_8px_22px_-8px_rgba(0,0,0,0.55)] hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(0,0,0,0.65)]"
            : "shadow-[0_2px_8px_-3px_rgba(30,0,46,0.06)] hover:-translate-y-0.5 hover:shadow-md"
      )}
    >
      {/* Top Row: Grip + Code + Priority + Changes Requested */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {canDrag && (
            <GripVertical
              className={cn(
                "h-3.5 w-3.5 shrink-0 opacity-45 transition group-hover:opacity-90",
                isDarkBoard ? "text-white" : "text-slate-400"
              )}
            />
          )}
          <span
            className={cn(
              "font-mono text-[11px] font-semibold tracking-wide",
              isDarkBoard ? "text-white/60" : "text-slate-400"
            )}
          >
            {task.code}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {task.needsChanges && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                isDarkBoard
                  ? "bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40"
                  : "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
              )}
            >
              <AlertTriangle className="h-2.5 w-2.5" />
              {t.modules.tasks.badges.changesRequested}
            </span>
          )}
          <span
            title={t.modules.tasks.priority[task.priority]}
            className={cn(
              "h-2.5 w-2.5 rounded-full ring-2",
              PRIORITY_DOT[task.priority],
              isDarkBoard ? "ring-white/15" : "ring-slate-100"
            )}
          />
        </div>
      </div>

      {/* Title */}
      <h3
        className={cn(
          "mt-2 text-sm leading-snug font-bold",
          isDarkBoard ? "text-white" : "text-slate-900"
        )}
      >
        {task.title}
      </h3>

      {/* Padlet-style Description Preview */}
      {task.description && (
        <p
          className={cn(
            "mt-1.5 line-clamp-2 text-xs leading-relaxed",
            isDarkBoard ? "text-white/70" : "text-slate-500"
          )}
        >
          {task.description}
        </p>
      )}

      {/* Padlet-style Link / Deliverable Preview Banner */}
      {domain && task.submissionUrl && (
        <a
          href={task.submissionUrl}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold transition",
            isDarkBoard
              ? "border-white/15 bg-black/30 text-emerald-300 hover:bg-black/45"
              : "border-emerald-200/80 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/80"
          )}
        >
          <span className="flex items-center gap-1.5 truncate">
            <GitPullRequest className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-mono">{domain}</span>
          </span>
          <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
        </a>
      )}

      {/* Labels */}
      {task.labels.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {task.labels.map((label) => (
            <span
              key={label}
              className={cn(
                "inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] font-semibold",
                isDarkBoard
                  ? (DARK_LABEL_COLORS[label] ??
                      "border-white/15 bg-white/10 text-white/80")
                  : (LIGHT_LABEL_COLORS[label] ??
                      "border-slate-200 bg-slate-50 text-slate-600")
              )}
            >
              {label}
            </span>
          ))}
        </div>
      )}

      {/* Footer Meta */}
      <div
        className={cn(
          "mt-3.5 flex items-center justify-between gap-2 border-t pt-2.5",
          isDarkBoard ? "border-white/10" : "border-slate-100"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2.5 text-[11px] tabular-nums",
            isDarkBoard ? "text-white/60" : "text-slate-400"
          )}
        >
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatDate(task.dueDate, locale)}
          </span>
          {commentsCount > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-1",
                isDarkBoard ? "text-white/75" : "text-slate-500"
              )}
            >
              <MessageSquare className="h-3 w-3" />
              {commentsCount}
            </span>
          )}
        </div>

        {/* Assignee Avatars */}
        <div className="flex -space-x-1.5 rtl:space-x-reverse">
          {assignees.slice(0, 3).map((st) => (
            <span
              key={st.id}
              title={locale === "ar" ? st.nameAr : st.name}
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold shadow-xs",
                isDarkBoard
                  ? "border-[#14172b] bg-gradient-to-br from-brand-400 to-fuchsia-500 text-white"
                  : "border-white bg-brand-100 text-brand-900"
              )}
            >
              {st.avatarInitials}
            </span>
          ))}
          {assignees.length > 3 && (
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold",
                isDarkBoard
                  ? "border-[#14172b] bg-white/15 text-white"
                  : "border-white bg-slate-100 text-slate-600"
              )}
            >
              +{assignees.length - 3}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface DraggableTaskCardProps {
  task: ApiTaskItem;
  isDarkBoard: boolean;
  canDrag: boolean;
  onClick: () => void;
}

export function DraggableTaskCard({
  task,
  isDarkBoard,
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
      className={cn(isDragging && "opacity-30")}
    >
      <TaskCardContent
        task={task}
        isDarkBoard={isDarkBoard}
        canDrag={canDrag}
        onClick={onClick}
      />
    </div>
  );
}
