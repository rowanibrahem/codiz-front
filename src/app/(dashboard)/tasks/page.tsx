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
import { Info, Plus, Search } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import {
  DraggableTaskCard,
  TaskCardContent,
} from "@/components/tasks/task-card";
import { TaskDetailDrawer } from "@/components/tasks/task-detail-drawer";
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
  topBarClass: string;
}> = [
  { id: "backlog", dotClass: "bg-slate-400", topBarClass: "border-t-slate-300" },
  { id: "todo", dotClass: "bg-sky-500", topBarClass: "border-t-sky-400" },
  { id: "in_progress", dotClass: "bg-amber-500", topBarClass: "border-t-amber-400" },
  { id: "in_review", dotClass: "bg-brand-600", topBarClass: "border-t-brand-500" },
  { id: "done", dotClass: "bg-emerald-500", topBarClass: "border-t-emerald-500" },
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

function KanbanColumn({
  id,
  title,
  dotClass,
  topBarClass,
  count,
  restrictedForStudent,
  children,
}: {
  id: TaskStatus;
  title: string;
  dotClass: string;
  topBarClass: string;
  count: number;
  restrictedForStudent?: boolean;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[540px] w-72 shrink-0 flex-col rounded-2xl border border-[#e7e3f0] border-t-[3px] bg-[#f1eff7]/80 transition-colors lg:w-auto lg:min-w-0",
        topBarClass,
        isOver && !restrictedForStudent && "border-brand-400 bg-brand-50/50",
        isOver && restrictedForStudent && "border-amber-400 bg-amber-50/50"
      )}
    >
      <div className="flex items-center justify-between border-b border-slate-200/70 px-3.5 py-3">
        <div className="flex items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full", dotClass)} />
          <h2 className="text-xs font-semibold text-slate-800">{title}</h2>
        </div>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200/80 tabular-nums">
          {count}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-2.5">{children}</div>
    </div>
  );
}

export default function TasksPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const toast = useToast();

  const isStaff = user?.role === "admin" || user?.role === "mentor";
  const isStudent = user?.role === "student";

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

    // Optimistic update + rollback on error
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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {t.modules.tasks.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.tasks.subtitle}
          </p>
        </div>

        {isStaff && (
          <Button
            onClick={() => {
              setFormError("");
              setNewCohortId(cohorts[0]?.id ?? "");
              setNewAssigneeIds([]);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>{t.modules.tasks.newTask}</span>
          </Button>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.modules.tasks.searchPlaceholder}
              className="ps-9"
            />
          </div>

          {cohorts.length > 1 && (
            <Select
              value={cohortFilter}
              onChange={(e) => setCohortFilter(e.target.value)}
              className="w-full sm:w-48"
            >
              <option value="all">{t.common.allCohorts}</option>
              {cohorts.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ar" ? c.nameAr : c.name}
                </option>
              ))}
            </Select>
          )}
        </div>

        {isStudent && (
          <div className="inline-flex w-fit items-center rounded-xl border border-[#e4dff0] bg-white p-1">
            <button
              type="button"
              onClick={() => setMyTasksOnly(false)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition",
                !myTasksOnly
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {t.modules.tasks.allBoardTasks}
            </button>
            <button
              type="button"
              onClick={() => setMyTasksOnly(true)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition",
                myTasksOnly
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {t.modules.tasks.myTasksOnly}
            </button>
          </div>
        )}
      </div>

      {/* Role Rule Feedback Banner */}
      {ruleHint && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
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

      {/* Kanban Board */}
      {loading ? (
        <Card className="overflow-hidden">
          <TableSkeleton rows={5} cols={5} />
        </Card>
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={(e) => void handleDragEnd(e)}
        >
          <div className="flex gap-3.5 overflow-x-auto pb-4 lg:grid lg:grid-cols-5 lg:overflow-x-visible">
            {COLUMNS.map((col) => {
              const colTasks = tasks.filter((tk) => tk.status === col.id);
              return (
                <KanbanColumn
                  key={col.id}
                  id={col.id}
                  title={t.modules.tasks.columns[col.id]}
                  dotClass={col.dotClass}
                  topBarClass={col.topBarClass}
                  count={colTasks.length}
                  restrictedForStudent={isStudent && col.id === "done"}
                >
                  {colTasks.map((task) => {
                    const canDrag =
                      isStaff ||
                      (Boolean(user) && task.assigneeIds.includes(user!.id));
                    return (
                      <DraggableTaskCard
                        key={task.id}
                        task={task}
                        canDrag={canDrag}
                        onClick={() => setSelectedTaskId(task.id)}
                      />
                    );
                  })}
                </KanbanColumn>
              );
            })}
          </div>

          <DragOverlay>
            {draggingTask ? (
              <div className="w-64">
                <TaskCardContent task={draggingTask} isDragging />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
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
