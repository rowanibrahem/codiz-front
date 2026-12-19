"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Info, Palette, Plus, Search } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import {
  DraggableTaskCard,
  TaskCardContent,
} from "@/components/tasks/task-card";
import { TaskDetailDrawer } from "@/components/tasks/task-detail-drawer";
import {
  BOARD_THEMES,
  BOARD_THEME_STORAGE_KEY,
  getBoardTheme,
  type BoardThemeId,
} from "@/components/tasks/board-themes";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { tasksService } from "@/services/tasks-service";
import { cohortsService, studentsService } from "@/services/training-service";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/types";
import type { ApiTaskItem } from "@/types/tasks";
import type { CohortWithStats, StudentListItem } from "@/types/training";

const COLUMNS: Array<{
  id: TaskStatus;
  dotClass: string;
}> = [
  { id: "backlog", dotClass: "bg-slate-300" },
  { id: "todo", dotClass: "bg-sky-400" },
  { id: "in_progress", dotClass: "bg-amber-400" },
  { id: "in_review", dotClass: "bg-fuchsia-400" },
  { id: "done", dotClass: "bg-emerald-400" },
];

const LABEL_PRESETS = [
  "UI",
  "API",
  "Feature",
  "Bug",
  "React",
  "Tailwind",
  "Database",
  "Forms",
];

function PadletColumn({
  id,
  title,
  dotClass,
  count,
  isDarkBoard,
  canQuickAdd,
  restrictedForStudent,
  onQuickAdd,
  children,
}: {
  id: TaskStatus;
  title: string;
  dotClass: string;
  count: number;
  isDarkBoard: boolean;
  canQuickAdd: boolean;
  restrictedForStudent?: boolean;
  onQuickAdd: () => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[540px] w-72 shrink-0 flex-col gap-3 rounded-2xl p-2 transition-colors lg:w-auto lg:min-w-0",
        isOver &&
          !restrictedForStudent &&
          (isDarkBoard
            ? "bg-white/10 ring-2 ring-sky-400/50"
            : "bg-brand-100/40 ring-2 ring-brand-400/50"),
        isOver &&
          restrictedForStudent &&
          "bg-amber-500/15 ring-2 ring-amber-400/60"
      )}
    >
      {/* Padlet-style Floating Glass Header Pill */}
      <div
        className={cn(
          "flex items-center justify-between rounded-2xl border px-4 py-3 backdrop-blur-md shadow-md",
          isDarkBoard
            ? "border-white/15 bg-[#0e152d]/85 text-white"
            : "border-[#e7e3f0] bg-white/95 text-slate-900"
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className={cn("h-2.5 w-2.5 rounded-full", dotClass)} />
          <h2 className="text-sm font-bold tracking-tight">{title}</h2>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums",
            isDarkBoard
              ? "bg-white/12 text-white/90"
              : "bg-slate-100 text-slate-600"
          )}
        >
          {count}
        </span>
      </div>

      {/* Padlet-style Per-Column Quick `+` Bar */}
      {canQuickAdd && (
        <button
          type="button"
          onClick={onQuickAdd}
          aria-label={`Add task to ${title}`}
          className={cn(
            "flex w-full cursor-pointer items-center justify-center rounded-xl border py-2 transition backdrop-blur-md",
            isDarkBoard
              ? "border-white/12 bg-[#0e152d]/55 text-white/75 hover:border-white/30 hover:bg-[#0e152d]/80 hover:text-white"
              : "border-[#e2dcf0] bg-white/80 text-slate-500 hover:border-brand-300 hover:bg-white hover:text-brand-700"
          )}
        >
          <Plus className="h-4 w-4" />
        </button>
      )}

      {/* Cards Stack */}
      <div className="flex flex-1 flex-col gap-3">{children}</div>
    </div>
  );
}

export default function TasksPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const toast = useToast();

  const isStaff = user?.role === "admin" || user?.role === "mentor";
  const isStudent = user?.role === "student";

  // Padlet-inspired Board Wallpaper Theme
  const [themeId, setThemeId] = useState<BoardThemeId>("starry");

  useEffect(() => {
    const saved = window.localStorage.getItem(
      BOARD_THEME_STORAGE_KEY
    ) as BoardThemeId | null;
    if (saved && BOARD_THEMES.some((th) => th.id === saved)) {
      setThemeId(saved);
    }
  }, []);

  const handleSelectTheme = (next: BoardThemeId) => {
    setThemeId(next);
    window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, next);
  };

  const activeTheme = getBoardTheme(themeId);

  const [cohorts, setCohorts] = useState<CohortWithStats[]>([]);
  const [studentEnrollments, setStudentEnrollments] = useState<
    StudentListItem[]
  >([]);
  const [tasks, setTasks] = useState<ApiTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState<string>("all");
  const [myTasksOnly, setMyTasksOnly] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [ruleHint, setRuleHint] = useState<string | null>(null);

  // Create Task modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);
  const [newCohortId, setNewCohortId] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newStatus, setNewStatus] = useState<TaskStatus>("todo");
  const [newPriority, setNewPriority] = useState<TaskPriority>("medium");
  const [newDueDate, setNewDueDate] = useState("2026-12-28");
  const [newLabels, setNewLabels] = useState<string[]>(["Feature"]);
  const [newAssigneeIds, setNewAssigneeIds] = useState<string[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  useEffect(() => {
    cohortsService
      .list()
      .then(setCohorts)
      .catch(() => {});
    if (isStaff) {
      studentsService
        .list()
        .then(setStudentEnrollments)
        .catch(() => {});
    }
  }, [isStaff]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await tasksService.list({
        cohortId: cohortFilter,
        search,
        myTasksOnly,
      });
      setTasks(data);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [cohortFilter, search, myTasksOnly, locale]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTasks();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadTasks]);

  const openCreateTask = (initialColumn: TaskStatus = "todo") => {
    setFormError("");
    setNewCohortId(
      cohortFilter !== "all" ? cohortFilter : (cohorts[0]?.id ?? "")
    );
    setNewStatus(initialColumn);
    setNewAssigneeIds([]);
    setModalOpen(true);
  };

  const showHint = (message: string) => {
    setRuleHint(message);
    setTimeout(() => setRuleHint(null), 3500);
  };

  const handleDragStart = (event: DragStartEvent) => {
    setDraggingTaskId(String(event.active.id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setDraggingTaskId(null);

    if (!over || !user) return;
    const taskId = String(active.id);
    const targetStatus = over.id as TaskStatus;
    const task = tasks.find((tk) => tk.id === taskId);
    if (!task || task.status === targetStatus) return;

    if (isStudent) {
      if (!task.assigneeIds.includes(user.id)) {
        showHint(t.modules.tasks.studentOwnOnlyHint);
        return;
      }
      if (targetStatus === "done") {
        showHint(t.modules.tasks.studentDoneHint);
        return;
      }
    }

    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((tk) =>
        tk.id === taskId ? { ...tk, status: targetStatus } : tk
      )
    );

    try {
      const updated = await tasksService.move(taskId, targetStatus);
      setTasks((prev) =>
        prev.map((tk) => (tk.id === taskId ? updated : tk))
      );
    } catch (err) {
      setTasks(previousTasks);
      toast.error(formatApiError(err, locale));
    }
  };

  const draggingTask = tasks.find((tk) => tk.id === draggingTaskId) ?? null;

  const modalCohortStudents = useMemo(() => {
    const targetCohort = newCohortId || cohorts[0]?.id;
    if (!targetCohort) return [];
    return studentEnrollments
      .filter((e) => e.cohort.id === targetCohort && e.status !== "dropped")
      .map((e) => e.student);
  }, [newCohortId, cohorts, studentEnrollments]);

  const toggleLabel = (label: string) => {
    setNewLabels((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  const toggleAssignee = (studentId: string) => {
    setNewAssigneeIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const targetCohort = newCohortId || cohorts[0]?.id;
    if (!targetCohort || !newTitle.trim() || !user) return;

    setCreating(true);
    try {
      await tasksService.create({
        cohortId: targetCohort,
        title: newTitle.trim(),
        description: newDescription.trim(),
        status: newStatus,
        priority: newPriority,
        labels: newLabels,
        assigneeIds: newAssigneeIds,
        dueDate: newDueDate,
      });

      setNewTitle("");
      setNewDescription("");
      setNewAssigneeIds([]);
      setNewLabels(["Feature"]);
      setModalOpen(false);
      toast.success(
        locale === "ar" ? "تم إنشاء التاسك بنجاح." : "Task created successfully."
      );
      await loadTasks();
    } catch (err) {
      setFormError(formatApiError(err, locale));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="relative flex min-h-[calc(100vh-4rem)] w-full flex-col gap-5 p-4 sm:p-6"
      style={activeTheme.canvasStyle}
    >
      {/* Glass Top Toolbar right on the full-bleed canvas */}
      <div
        className={cn(
          "flex flex-col gap-4 rounded-2xl border p-4 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between",
          activeTheme.isDark
            ? "border-white/15 bg-[#0b1228]/65 text-white shadow-lg shadow-black/20"
            : "border-[#e7e3f0] bg-white/85 text-slate-900 shadow-sm"
        )}
      >
        <div>
          <h1
            className={cn(
              "text-lg font-bold tracking-tight sm:text-xl",
              activeTheme.isDark ? "text-white" : "text-slate-900"
            )}
          >
            {t.modules.tasks.title}
          </h1>
          <p
            className={cn(
              "mt-0.5 text-xs sm:text-sm",
              activeTheme.isDark ? "text-white/70" : "text-slate-500"
            )}
          >
            {t.modules.tasks.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search */}
          <div className="relative w-full sm:w-60">
            <Search
              className={cn(
                "pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2",
                activeTheme.isDark ? "text-white/50" : "text-slate-400"
              )}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.modules.tasks.searchPlaceholder}
              className={cn(
                "w-full rounded-xl border py-2 ps-9 pe-3 text-xs outline-none transition",
                activeTheme.isDark
                  ? "border-white/15 bg-white/10 text-white placeholder:text-white/50 focus:border-white/40 focus:bg-white/15"
                  : "border-[#e4dff0] bg-white text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
              )}
            />
          </div>

          {/* Cohort Filter */}
          {cohorts.length > 1 && (
            <select
              value={cohortFilter}
              onChange={(e) => setCohortFilter(e.target.value)}
              className={cn(
                "rounded-xl border px-3 py-2 text-xs font-medium outline-none transition",
                activeTheme.isDark
                  ? "border-white/15 bg-[#121a35] text-white focus:border-white/40"
                  : "border-[#e4dff0] bg-white text-slate-900 focus:border-brand-600"
              )}
            >
              <option value="all">{t.common.allCohorts}</option>
              {cohorts.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ar" ? c.nameAr : c.name}
                </option>
              ))}
            </select>
          )}

          {/* Student My Tasks toggle */}
          {isStudent && (
            <div
              className={cn(
                "inline-flex items-center rounded-xl border p-1",
                activeTheme.isDark
                  ? "border-white/15 bg-white/10"
                  : "border-[#e4dff0] bg-slate-50"
              )}
            >
              <button
                type="button"
                onClick={() => setMyTasksOnly(false)}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                  !myTasksOnly
                    ? activeTheme.isDark
                      ? "bg-white text-slate-950"
                      : "bg-slate-900 text-white"
                    : activeTheme.isDark
                      ? "text-white/75 hover:text-white"
                      : "text-slate-600 hover:text-slate-900"
                )}
              >
                {t.modules.tasks.allBoardTasks}
              </button>
              <button
                type="button"
                onClick={() => setMyTasksOnly(true)}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                  myTasksOnly
                    ? activeTheme.isDark
                      ? "bg-white text-slate-950"
                      : "bg-slate-900 text-white"
                    : activeTheme.isDark
                      ? "text-white/75 hover:text-white"
                      : "text-slate-600 hover:text-slate-900"
                )}
              >
                {t.modules.tasks.myTasksOnly}
              </button>
            </div>
          )}

          {/* Padlet-style Wallpaper Theme Picker */}
          <div
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5",
              activeTheme.isDark
                ? "border-white/15 bg-white/10"
                : "border-[#e4dff0] bg-white"
            )}
          >
            <Palette
              className={cn(
                "h-3.5 w-3.5",
                activeTheme.isDark ? "text-amber-300" : "text-brand-600"
              )}
            />
            <div className="flex items-center gap-1.5">
              {BOARD_THEMES.map((th) => {
                const active = th.id === themeId;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => handleSelectTheme(th.id)}
                    title={locale === "ar" ? th.labelAr : th.labelEn}
                    className={cn(
                      "h-5.5 w-5.5 cursor-pointer rounded-full border-2 transition-transform hover:scale-110",
                      active
                        ? "scale-110 border-amber-300 ring-2 ring-amber-300/40"
                        : "border-white/70"
                    )}
                    style={{ background: th.swatch }}
                  />
                );
              })}
            </div>
          </div>

          {isStaff && (
            <Button size="sm" onClick={() => openCreateTask("todo")}>
              <Plus className="h-4 w-4" />
              <span>{t.modules.tasks.newTask}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Role Rule Feedback Banner */}
      {ruleHint && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50/95 px-4 py-2.5 text-xs font-semibold text-amber-900 shadow-sm backdrop-blur-md">
          <Info className="h-4 w-4 shrink-0" />
          <span>{ruleHint}</span>
        </div>
      )}

      {loadError && (
        <InlineAlert
          message={loadError}
          onRetry={() => void loadTasks()}
          retryLabel={t.common.retry}
        />
      )}

      {/* Full-Width Columns */}
      <div className="flex-1">
        {loading ? (
          <Card className="overflow-hidden bg-white/90 backdrop-blur-md">
            <TableSkeleton rows={5} cols={5} />
          </Card>
        ) : (
          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={(e) => void handleDragEnd(e)}
          >
            <div className="flex gap-4 overflow-x-auto pb-16 xl:grid xl:grid-cols-5 xl:overflow-x-visible">
              {COLUMNS.map((col) => {
                const colTasks = tasks.filter((tk) => tk.status === col.id);
                return (
                  <PadletColumn
                    key={col.id}
                    id={col.id}
                    title={t.modules.tasks.columns[col.id]}
                    dotClass={col.dotClass}
                    count={colTasks.length}
                    isDarkBoard={activeTheme.isDark}
                    canQuickAdd={isStaff}
                    restrictedForStudent={isStudent && col.id === "done"}
                    onQuickAdd={() => openCreateTask(col.id)}
                  >
                    {colTasks.map((task) => {
                      const canDrag =
                        isStaff ||
                        (Boolean(user) && task.assigneeIds.includes(user!.id));
                      return (
                        <DraggableTaskCard
                          key={task.id}
                          task={task}
                          isDarkBoard={activeTheme.isDark}
                          canDrag={canDrag}
                          onClick={() => setSelectedTaskId(task.id)}
                        />
                      );
                    })}
                  </PadletColumn>
                );
              })}
            </div>

            <DragOverlay>
              {draggingTask ? (
                <div className="w-64">
                  <TaskCardContent
                    task={draggingTask}
                    isDarkBoard={activeTheme.isDark}
                    isDragging
                  />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {/* Padlet-style Floating Warm Amber Publish/Add Button */}
      {isStaff && (
        <button
          type="button"
          onClick={() => openCreateTask("todo")}
          className="fixed end-6 bottom-6 z-30 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-xl shadow-amber-500/30 transition hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-400 active:scale-95"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>{t.modules.tasks.newTask}</span>
        </button>
      )}

      {/* Task Detail Drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        cohorts={cohorts}
        studentEnrollments={studentEnrollments}
        onClose={() => setSelectedTaskId(null)}
        onChanged={() => void loadTasks()}
      />

      {/* Create Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.modules.tasks.form.title}
        subtitle={t.modules.tasks.form.subtitle}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          {formError && <InlineAlert message={formError} />}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.tasks.form.cohort}
              </label>
              <Select
                value={newCohortId}
                onChange={(e) => {
                  setNewCohortId(e.target.value);
                  setNewAssigneeIds([]);
                }}
                required
              >
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "ar" ? c.nameAr : c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.tasks.form.column}
              </label>
              <Select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as TaskStatus)}
              >
                {COLUMNS.map((col) => (
                  <option key={col.id} value={col.id}>
                    {t.modules.tasks.columns[col.id]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.tasks.form.taskTitle}
            </label>
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t.modules.tasks.form.taskTitlePlaceholder}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.tasks.form.description}
            </label>
            <textarea
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder={t.modules.tasks.form.descriptionPlaceholder}
              className="w-full rounded-xl border border-[#e4dff0] bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100/80"
            />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.tasks.form.priority}
              </label>
              <Select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              >
                <option value="low">{t.modules.tasks.priority.low}</option>
                <option value="medium">{t.modules.tasks.priority.medium}</option>
                <option value="high">{t.modules.tasks.priority.high}</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.tasks.form.dueDate}
              </label>
              <Input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Labels */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.tasks.form.labels}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {LABEL_PRESETS.map((label) => {
                const active = newLabels.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleLabel(label)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                      active
                        ? "border-brand-700 bg-brand-50 text-brand-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-Assignees */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.tasks.form.assignees}
            </label>
            {modalCohortStudents.length === 0 ? (
              <p className="text-xs text-slate-400">
                {t.modules.tasks.form.noStudents}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {modalCohortStudents.map((st) => {
                  const selected = newAssigneeIds.includes(st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => toggleAssignee(st.id)}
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
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={creating}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? t.common.saving : t.common.create}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
