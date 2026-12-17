"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  CheckCheck,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Plus,
  Search,
  Star,
  Trash2,
  Video,
} from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { StudentSessionsView } from "@/components/sessions/student-sessions-view";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useStore } from "@/context/store-context";
import { exportToCsv } from "@/lib/export";
import { cn, formatDate } from "@/lib/utils";
import type { AttendanceStatus, SessionAttendanceRecord } from "@/types";

const ATTENDANCE_OPTIONS: AttendanceStatus[] = [
  "present",
  "late",
  "excused",
  "absent",
];

const ACTIVE_STATUS_STYLE: Record<AttendanceStatus, string> = {
  present: "bg-emerald-600 text-white border-emerald-600",
  late: "bg-amber-500 text-white border-amber-500",
  excused: "bg-slate-700 text-white border-slate-700",
  absent: "bg-rose-600 text-white border-rose-600",
};

export default function SessionsPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const {
    cohorts,
    students,
    enrollments,
    sessions,
    addSession,
    updateSessionLinks,
    saveSessionAttendance,
    deleteSession,
  } = useStore();

  const isMentor = user?.role === "mentor";

  // Cohorts visible to current user
  const visibleCohorts = useMemo(() => {
    if (isMentor) {
      return cohorts.filter((c) => c.mentorId === user?.id);
    }
    return cohorts;
  }, [cohorts, isMentor, user?.id]);

  const visibleCohortIds = useMemo(
    () => new Set(visibleCohorts.map((c) => c.id)),
    [visibleCohorts]
  );

  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  // Draft attendance map for the selected session
  const [draftMap, setDraftMap] = useState<
    Record<string, SessionAttendanceRecord>
  >({});
  const [justSaved, setJustSaved] = useState(false);

  // Edit links inline state
  const [editingLinks, setEditingLinks] = useState(false);
  const [recordingInput, setRecordingInput] = useState("");
  const [materialsInput, setMaterialsInput] = useState("");

  // New session modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [newCohortId, setNewCohortId] = useState(visibleCohorts[0]?.id ?? "");
  const [newTitle, setNewTitle] = useState("");
  const [newTitleAr, setNewTitleAr] = useState("");
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newRecordingUrl, setNewRecordingUrl] = useState("");
  const [newMaterialsUrl, setNewMaterialsUrl] = useState("");

  const scopedSessions = useMemo(() => {
    return sessions
      .filter((s) => visibleCohortIds.has(s.cohortId))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [sessions, visibleCohortIds]);

  const filteredSessions = useMemo(() => {
    return scopedSessions.filter((s) => {
      if (cohortFilter !== "all" && s.cohortId !== cohortFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matches =
          s.title.toLowerCase().includes(q) ||
          s.titleAr.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [scopedSessions, cohortFilter, search]);

  // Auto-select first session if none selected or current no longer in list
  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = filteredSessions.find((s) => s.id === selectedSessionId);
      if (found) return found;
    }
    return filteredSessions[0] ?? null;
  }, [filteredSessions, selectedSessionId]);

  // Enrolled students for the active session's cohort (exclude dropped students)
  const cohortStudents = useMemo(() => {
    if (!activeSession) return [];
    const enrs = enrollments.filter(
      (e) => e.cohortId === activeSession.cohortId && e.status !== "dropped"
    );
    return enrs
      .map((enr) => students.find((st) => st.id === enr.studentId))
      .filter((st): st is NonNullable<typeof st> => Boolean(st));
  }, [activeSession, enrollments, students]);

  // Sync draft attendance & links whenever selected session changes
  useEffect(() => {
    if (!activeSession) return;
    const nextMap: Record<string, SessionAttendanceRecord> = {};
    for (const student of cohortStudents) {
      const existing = activeSession.attendance.find(
        (a) => a.studentId === student.id
      );
      nextMap[student.id] = existing ?? {
        studentId: student.id,
        status: "present",
        feedback: "",
      };
    }
    setDraftMap(nextMap);
    setRecordingInput(activeSession.recordingUrl ?? "");
    setMaterialsInput(activeSession.materialsUrl ?? "");
    setEditingLinks(false);
    setJustSaved(false);
  }, [activeSession, cohortStudents]);

  // KPI metrics
  const kpis = useMemo(() => {
    const total = scopedSessions.length;
    const logged = scopedSessions.filter((s) => s.attendance.length > 0).length;
    const upcoming = total - logged;

    let attended = 0;
    let totalRecords = 0;
    for (const s of scopedSessions) {
      for (const a of s.attendance) {
        totalRecords += 1;
        if (a.status === "present" || a.status === "late") attended += 1;
      }
    }
    const avgRate =
      totalRecords > 0 ? Math.round((attended / totalRecords) * 100) : 0;

    return { total, logged, upcoming, avgRate };
  }, [scopedSessions]);

  if (user?.role === "student") {
    return <StudentSessionsView />;
  }

  const updateStudentDraft = (
    studentId: string,
    patch: Partial<SessionAttendanceRecord>
  ) => {
    setJustSaved(false);
    setDraftMap((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] ?? { studentId, status: "present" }),
        ...patch,
      },
    }));
  };

  const handleMarkAllPresent = () => {
    setJustSaved(false);
    setDraftMap((prev) => {
      const next = { ...prev };
      for (const st of cohortStudents) {
        next[st.id] = {
          ...(next[st.id] ?? { studentId: st.id }),
          status: "present",
        };
      }
      return next;
    });
  };

  const handleSaveAttendance = () => {
    if (!activeSession) return;
    const records: SessionAttendanceRecord[] = cohortStudents.map((st) => {
      const rec = draftMap[st.id];
      return {
        studentId: st.id,
        status: rec?.status ?? "present",
        feedback: rec?.feedback?.trim() || undefined,
        rating: rec?.rating,
      };
    });
    saveSessionAttendance(activeSession.id, records);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
  };

  const handleSaveLinks = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    updateSessionLinks(activeSession.id, {
      recordingUrl: recordingInput,
      materialsUrl: materialsInput,
    });
    setEditingLinks(false);
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCohort = newCohortId || visibleCohorts[0]?.id;
    if (!targetCohort || !newTitle.trim()) return;

    const id = addSession({
      cohortId: targetCohort,
      title: newTitle,
      titleAr: newTitleAr,
      date: newDate,
      recordingUrl: newRecordingUrl,
      materialsUrl: newMaterialsUrl,
    });

    setSelectedSessionId(id);
    setNewTitle("");
    setNewTitleAr("");
    setNewRecordingUrl("");
    setNewMaterialsUrl("");
    setModalOpen(false);
  };

  const handleExportSessionCsv = () => {
    if (!activeSession) return;
    const headers = [
      t.modules.students.table.student,
      t.modules.students.form.email,
      t.common.status,
      t.modules.sessions.sheet.ratingLabel,
      t.modules.sessions.sheet.mentorFeedbackTitle,
    ];
    const rows = cohortStudents.map((st) => {
      const rec = draftMap[st.id];
      return [
        locale === "ar" ? st.nameAr : st.name,
        st.email,
        rec ? t.modules.sessions.status[rec.status] : t.modules.sessions.status.pending,
        rec?.rating ?? "",
        rec?.feedback ?? "",
      ];
    });
    exportToCsv(`codiz-attendance-${activeSession.date}.csv`, headers, rows);
  };

  const activeCohort = cohorts.find((c) => c.id === activeSession?.cohortId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {t.modules.sessions.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.sessions.subtitle}
          </p>
        </div>

        <Button
          onClick={() => {
            setNewCohortId(visibleCohorts[0]?.id ?? "");
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>{t.modules.sessions.newSession}</span>
        </Button>
      </div>

      {/* Unified Hairline KPI Strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 divide-y divide-slate-100 lg:grid-cols-4 lg:divide-x lg:divide-y-0 rtl:lg:divide-x-reverse">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.sessions.kpi.totalSessions}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {kpis.total}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.sessions.kpi.loggedSessions}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {kpis.logged}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.sessions.kpi.upcomingSessions}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-brand-800 tabular-nums">
              {kpis.upcoming}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.sessions.kpi.avgAttendance}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
              {kpis.avgRate}%
            </p>
          </div>
        </div>
      </Card>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.modules.sessions.searchPlaceholder}
            className="ps-9"
          />
        </div>

        <Select
          value={cohortFilter}
          onChange={(e) => setCohortFilter(e.target.value)}
          className="w-full sm:w-52"
        >
          <option value="all">{t.common.allCohorts}</option>
          {visibleCohorts.map((c) => (
            <option key={c.id} value={c.id}>
              {locale === "ar" ? c.nameAr : c.name}
            </option>
          ))}
        </Select>
      </div>

      {/* Master-Detail Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left/Start: Sessions List */}
        <Card className="overflow-hidden lg:col-span-4">
          <div className="divide-y divide-slate-100">
            {filteredSessions.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-slate-500">
                {t.common.noResults}
              </div>
            ) : (
              filteredSessions.map((session) => {
                const cohort = cohorts.find((c) => c.id === session.cohortId);
                const isSelected = activeSession?.id === session.id;
                const presentOrLate = session.attendance.filter(
                  (a) => a.status === "present" || a.status === "late"
                ).length;
                const isLogged = session.attendance.length > 0;

                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => setSelectedSessionId(session.id)}
                    className={cn(
                      "flex w-full cursor-pointer flex-col gap-2 px-4 py-4 text-start transition",
                      isSelected
                        ? "bg-brand-50/60 ring-1 ring-inset ring-brand-200"
                        : "hover:bg-slate-50"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {locale === "ar" ? session.titleAr : session.title}
                      </p>
                      {isLogged ? (
                        <Badge variant="success" className="shrink-0 tabular-nums">
                          {presentOrLate}/{session.attendance.length}
                        </Badge>
                      ) : (
                        <Badge variant="neutral" className="shrink-0">
                          {t.modules.sessions.status.pending}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{locale === "ar" ? cohort?.nameAr : cohort?.name}</span>
                      <span className="tabular-nums">
                        {formatDate(session.date, locale)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Right/End: Fast Attendance & Feedback Sheet */}
        <Card className="overflow-hidden lg:col-span-8">
          {!activeSession ? (
            <div className="flex h-full min-h-[320px] items-center justify-center p-8 text-center text-sm text-slate-500">
              {t.modules.sessions.sheet.selectPrompt}
            </div>
          ) : (
            <div className="flex h-full flex-col">
              {/* Session Sheet Header */}
              <div className="border-b border-slate-100 p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {locale === "ar"
                        ? activeSession.titleAr
                        : activeSession.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>
                        {locale === "ar"
                          ? activeCohort?.nameAr
                          : activeCohort?.name}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(activeSession.date, locale)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeSession.recordingUrl && (
                      <a
                        href={activeSession.recordingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Video className="h-3.5 w-3.5 text-slate-500" />
                        <span>{t.modules.sessions.actions.recording}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    )}
                    {activeSession.materialsUrl && (
                      <a
                        href={activeSession.materialsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <FileText className="h-3.5 w-3.5 text-slate-500" />
                        <span>{t.modules.sessions.actions.materials}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setEditingLinks((prev) => !prev)}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>{t.modules.sessions.actions.editLinks}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={handleExportSessionCsv}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{t.common.exportCsv}</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(t.common.confirmDelete)) {
                          deleteSession(activeSession.id);
                          setSelectedSessionId(null);
                        }
                      }}
                      title={t.common.delete}
                      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Inline Links Editor */}
                {editingLinks && (
                  <form
                    onSubmit={handleSaveLinks}
                    className="mt-4 grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2"
                  >
                    <Input
                      value={recordingInput}
                      onChange={(e) => setRecordingInput(e.target.value)}
                      placeholder={t.modules.sessions.form.recordingUrl}
                    />
                    <Input
                      value={materialsInput}
                      onChange={(e) => setMaterialsInput(e.target.value)}
                      placeholder={t.modules.sessions.form.materialsUrl}
                    />
                    <div className="flex justify-end gap-2 sm:col-span-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingLinks(false)}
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

              {/* Toolbar */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-5 py-2.5">
                <span className="text-xs font-medium text-slate-600">
                  {t.modules.sessions.sheet.studentsInCohort} (
                  <span className="tabular-nums">{cohortStudents.length}</span>)
                </span>
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-brand-700 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>{t.modules.sessions.actions.markAllPresent}</span>
                </button>
              </div>

              {/* Attendance & Feedback Rows */}
              <div className="flex-1 divide-y divide-slate-100">
                {cohortStudents.length === 0 ? (
                  <div className="px-5 py-12 text-center text-sm text-slate-500">
                    {t.modules.sessions.sheet.noStudentsInCohort}
                  </div>
                ) : (
                  cohortStudents.map((student) => {
                    const draft = draftMap[student.id] ?? {
                      studentId: student.id,
                      status: "present" as AttendanceStatus,
                      feedback: "",
                    };

                    return (
                      <div key={student.id} className="space-y-3 p-5">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          {/* Student Identity */}
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800">
                              {student.avatarInitials}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900">
                                {locale === "ar" ? student.nameAr : student.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {student.email}
                              </p>
                            </div>
                          </div>

                          {/* 4-state Fast Attendance Segmented Pills */}
                          <div className="inline-flex flex-wrap items-center gap-1">
                            {ATTENDANCE_OPTIONS.map((opt) => {
                              const active = draft.status === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    updateStudentDraft(student.id, { status: opt })
                                  }
                                  className={cn(
                                    "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                                    active
                                      ? ACTIVE_STATUS_STYLE[opt]
                                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                  )}
                                >
                                  {t.modules.sessions.status[opt]}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Inline Feedback + Compact Rating */}
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                          <Input
                            value={draft.feedback ?? ""}
                            onChange={(e) =>
                              updateStudentDraft(student.id, {
                                feedback: e.target.value,
                              })
                            }
                            placeholder={
                              t.modules.sessions.sheet.feedbackPlaceholder
                            }
                            className="flex-1 bg-slate-50/50 text-xs"
                          />

                          <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                            <span className="me-1 text-[11px] text-slate-400">
                              {t.modules.sessions.sheet.ratingLabel}
                            </span>
                            {([1, 2, 3, 4, 5] as const).map((score) => {
                              const filled = (draft.rating ?? 0) >= score;
                              return (
                                <button
                                  key={score}
                                  type="button"
                                  onClick={() =>
                                    updateStudentDraft(student.id, {
                                      rating:
                                        draft.rating === score ? undefined : score,
                                    })
                                  }
                                  className="cursor-pointer p-0.5"
                                  aria-label={`Rate ${score}`}
                                >
                                  <Star
                                    className={cn(
                                      "h-3.5 w-3.5 transition",
                                      filled
                                        ? "fill-amber-400 text-amber-400"
                                        : "text-slate-300 hover:text-amber-300"
                                    )}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Sticky Footer Save Bar */}
              {cohortStudents.length > 0 && (
                <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/80 px-5 py-3.5">
                  <div>
                    {justSaved && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <Check className="h-4 w-4" />
                        {t.modules.sessions.actions.saved}
                      </span>
                    )}
                  </div>
                  <Button onClick={handleSaveAttendance}>
                    {t.modules.sessions.actions.saveAttendance}
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Create Session Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.modules.sessions.form.title}
        subtitle={t.modules.sessions.form.subtitle}
      >
        <form onSubmit={handleCreateSession} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.sessions.form.cohort}
              </label>
              <Select
                value={newCohortId}
                onChange={(e) => setNewCohortId(e.target.value)}
                required
              >
                {visibleCohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "ar" ? c.nameAr : c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.sessions.form.date}
              </label>
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.sessions.form.titleEn}
            </label>
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Session 07: Server Actions & Forms"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.sessions.form.titleAr}
            </label>
            <Input
              value={newTitleAr}
              onChange={(e) => setNewTitleAr(e.target.value)}
              placeholder="مثال: سيشن 07: الـ Server Actions والنماذج"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.sessions.form.recordingUrl}
              </label>
              <Input
                type="url"
                value={newRecordingUrl}
                onChange={(e) => setNewRecordingUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.sessions.form.materialsUrl}
              </label>
              <Input
                type="url"
                value={newMaterialsUrl}
                onChange={(e) => setNewMaterialsUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.common.create}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
