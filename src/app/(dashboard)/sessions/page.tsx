"use client";

import React, { useCallback, useEffect, useState } from "react";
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
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { StudentSessionsView } from "@/components/sessions/student-sessions-view";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { sessionsService } from "@/services/sessions-service";
import { cohortsService } from "@/services/training-service";
import { exportToCsv } from "@/lib/export";
import { cn, formatDate } from "@/lib/utils";
import type { AttendanceStatus } from "@/types";
import type {
  SessionDetailResponse,
  SessionListItem,
  SessionsListResponse,
} from "@/types/sessions";
import type { CohortWithStats } from "@/types/training";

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

interface DraftRecord {
  studentId: string;
  status: AttendanceStatus;
  feedback: string;
  rating?: number | null;
}

export default function SessionsPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const toast = useToast();

  const isStaff = user?.role === "admin" || user?.role === "mentor";

  const [cohorts, setCohorts] = useState<CohortWithStats[]>([]);
  const [listData, setListData] = useState<SessionsListResponse>({
    summary: { total: 0, logged: 0, upcoming: 0, avgRate: 0 },
    sessions: [],
  });
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );

  // Selected session detail & roster
  const [detail, setDetail] = useState<SessionDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Draft attendance map
  const [draftMap, setDraftMap] = useState<Record<string, DraftRecord>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Edit links inline state
  const [editingLinks, setEditingLinks] = useState(false);
  const [recordingInput, setRecordingInput] = useState("");
  const [materialsInput, setMaterialsInput] = useState("");
  const [savingLinks, setSavingLinks] = useState(false);

  // New session modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [newCohortId, setNewCohortId] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newTitleAr, setNewTitleAr] = useState("");
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newRecordingUrl, setNewRecordingUrl] = useState("");
  const [newMaterialsUrl, setNewMaterialsUrl] = useState("");

  useEffect(() => {
    if (!isStaff) return;
    cohortsService
      .list()
      .then(setCohorts)
      .catch(() => {});
  }, [isStaff]);

  const loadSessions = useCallback(async () => {
    if (!isStaff) return;
    setLoadingList(true);
    setListError("");
    try {
      const res = await sessionsService.list({
        cohortId: cohortFilter,
        search,
      });
      setListData(res);
      setSelectedSessionId((prev) => {
        if (prev && res.sessions.some((s) => s.id === prev)) return prev;
        return res.sessions[0]?.id ?? null;
      });
    } catch (err) {
      setListError(formatApiError(err, locale));
    } finally {
      setLoadingList(false);
    }
  }, [isStaff, cohortFilter, search, locale]);

  useEffect(() => {
    if (!isStaff) return;
    const timer = setTimeout(() => {
      void loadSessions();
    }, 200);
    return () => clearTimeout(timer);
  }, [isStaff, loadSessions]);

  const loadSessionDetail = useCallback(
    async (sessionId: string) => {
      setLoadingDetail(true);
      setDetailError("");
      setJustSaved(false);
      setEditingLinks(false);
      try {
        const res = await sessionsService.getDetail(sessionId);
        setDetail(res);
        setRecordingInput(res.session.recordingUrl ?? "");
        setMaterialsInput(res.session.materialsUrl ?? "");

        const nextDraft: Record<string, DraftRecord> = {};
        for (const row of res.roster) {
          nextDraft[row.student.id] = {
            studentId: row.student.id,
            status: row.attendance?.status ?? "present",
            feedback: row.attendance?.feedback ?? "",
            rating: row.attendance?.rating ?? null,
          };
        }
        setDraftMap(nextDraft);
      } catch (err) {
        setDetailError(formatApiError(err, locale));
      } finally {
        setLoadingDetail(false);
      }
    },
    [locale]
  );

  useEffect(() => {
    if (!isStaff || !selectedSessionId) {
      setDetail(null);
      return;
    }
    void loadSessionDetail(selectedSessionId);
  }, [isStaff, selectedSessionId, loadSessionDetail]);

  if (user?.role === "student") {
    return <StudentSessionsView />;
  }

  const updateStudentDraft = (
    studentId: string,
    patch: Partial<DraftRecord>
  ) => {
    setJustSaved(false);
    setDraftMap((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] ?? {
          studentId,
          status: "present",
          feedback: "",
          rating: null,
        }),
        ...patch,
      },
    }));
  };

  const handleMarkAllPresent = () => {
    if (!detail) return;
    setJustSaved(false);
    setDraftMap((prev) => {
      const next = { ...prev };
      for (const row of detail.roster) {
        next[row.student.id] = {
          ...(next[row.student.id] ?? {
            studentId: row.student.id,
            feedback: "",
            rating: null,
          }),
          status: "present",
        };
      }
      return next;
    });
  };

  const handleSaveAttendance = async () => {
    if (!detail) return;
    setSavingAttendance(true);
    try {
      const records = detail.roster.map((row) => {
        const d = draftMap[row.student.id];
        return {
          studentId: row.student.id,
          status: d?.status ?? "present",
          feedback: d?.feedback.trim() || null,
          rating: d?.rating ?? null,
        };
      });
      await sessionsService.saveAttendance(detail.session.id, records);
      setJustSaved(true);
      toast.success(
        locale === "ar"
          ? "تم حفظ الحضور والفيدباك بنجاح."
          : "Attendance and feedback saved."
      );
      await loadSessions();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleSaveLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSavingLinks(true);
    try {
      await sessionsService.update(detail.session.id, {
        recordingUrl: recordingInput.trim() || null,
        materialsUrl: materialsInput.trim() || null,
      });
      setEditingLinks(false);
      toast.success(
        locale === "ar" ? "تم تحديث لينكات السيشن." : "Session links updated."
      );
      await Promise.all([
        loadSessionDetail(detail.session.id),
        loadSessions(),
      ]);
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setSavingLinks(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    const targetCohort = newCohortId || cohorts[0]?.id;
    if (!targetCohort || !newTitle.trim()) return;

    setCreating(true);
    try {
      const created = await sessionsService.create({
        cohortId: targetCohort,
        title: newTitle.trim(),
        titleAr: newTitleAr.trim() || newTitle.trim(),
        date: newDate,
        recordingUrl: newRecordingUrl.trim() || null,
        materialsUrl: newMaterialsUrl.trim() || null,
      });
      setNewTitle("");
      setNewTitleAr("");
      setNewRecordingUrl("");
      setNewMaterialsUrl("");
      setModalOpen(false);
      toast.success(
        locale === "ar" ? "تم إضافة السيشن بنجاح." : "Session scheduled."
      );
      await loadSessions();
      if (created?.id) setSelectedSessionId(created.id);
    } catch (err) {
      setCreateError(formatApiError(err, locale));
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      await sessionsService.remove(sessionId);
      setSelectedSessionId(null);
      setDetail(null);
      toast.success(
        locale === "ar" ? "تم حذف السيشن بنجاح." : "Session deleted."
      );
      await loadSessions();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  const handleExportSessionCsv = () => {
    if (!detail) return;
    const headers = [
      t.modules.students.table.student,
      t.modules.students.form.email,
      t.common.status,
      t.modules.sessions.sheet.ratingLabel,
      t.modules.sessions.sheet.mentorFeedbackTitle,
    ];
    const rows = detail.roster.map((row) => {
      const rec = draftMap[row.student.id];
      return [
        locale === "ar" ? row.student.nameAr : row.student.name,
        row.student.email,
        rec
          ? t.modules.sessions.status[rec.status]
          : t.modules.sessions.status.pending,
        rec?.rating ?? "",
        rec?.feedback ?? "",
      ];
    });
    exportToCsv(`codiz-attendance-${detail.session.date}.csv`, headers, rows);
  };

  const activeSessionSummary: SessionListItem | undefined =
    listData.sessions.find((s) => s.id === detail?.session.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {t.modules.sessions.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.sessions.subtitle}
          </p>
        </div>

        <Button
          onClick={() => {
            setCreateError("");
            setNewCohortId(cohorts[0]?.id ?? "");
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
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {listData.summary.total}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.sessions.kpi.loggedSessions}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {listData.summary.logged}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.sessions.kpi.upcomingSessions}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-brand-800 tabular-nums">
              {listData.summary.upcoming}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.sessions.kpi.avgAttendance}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
              {listData.summary.avgRate}%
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
          {cohorts.map((c) => (
            <option key={c.id} value={c.id}>
              {locale === "ar" ? c.nameAr : c.name}
            </option>
          ))}
        </Select>
      </div>

      {listError && (
        <InlineAlert
          message={listError}
          onRetry={() => void loadSessions()}
          retryLabel={t.common.retry}
        />
      )}

      {/* Master-Detail Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left/Start: Sessions List */}
        <Card className="overflow-hidden lg:col-span-4">
          {loadingList ? (
            <TableSkeleton rows={4} cols={1} />
          ) : (
            <div className="divide-y divide-slate-100">
              {listData.sessions.length === 0 ? (
                <div className="px-5 py-12 text-center text-sm text-slate-500">
                  {t.common.noResults}
                </div>
              ) : (
                listData.sessions.map((session) => {
                  const isSelected = selectedSessionId === session.id;
                  const cohortObj =
                    session.cohort ??
                    cohorts.find((c) => c.id === session.cohortId);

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
                        {session.isLogged ? (
                          <Badge
                            variant="success"
                            className="shrink-0 tabular-nums"
                          >
                            {session.presentOrLateCount}/
                            {session.attendanceCount}
                          </Badge>
                        ) : (
                          <Badge variant="neutral" className="shrink-0">
                            {t.modules.sessions.status.pending}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {locale === "ar"
                            ? cohortObj?.nameAr
                            : cohortObj?.name}
                        </span>
                        <span className="tabular-nums">
                          {formatDate(session.date, locale)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </Card>

        {/* Right/End: Fast Attendance & Feedback Sheet */}
        <Card className="overflow-hidden lg:col-span-8">
          {loadingDetail ? (
            <TableSkeleton rows={5} cols={2} />
          ) : detailError ? (
            <div className="p-5">
              <InlineAlert
                message={detailError}
                onRetry={() =>
                  selectedSessionId && void loadSessionDetail(selectedSessionId)
                }
                retryLabel={t.common.retry}
              />
            </div>
          ) : !detail ? (
            <div className="flex h-full min-h-[320px] items-center justify-center p-8 text-center text-sm text-slate-500">
              {t.modules.sessions.sheet.selectPrompt}
            </div>
          ) : (
            <div className="flex h-full flex-col">
              {/* Session Sheet Header */}
              <div className="border-b border-slate-100 p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {locale === "ar"
                        ? detail.session.titleAr
                        : detail.session.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>
                        {locale === "ar"
                          ? (detail.session.cohort?.nameAr ??
                            activeSessionSummary?.cohort?.nameAr)
                          : (detail.session.cohort?.name ??
                            activeSessionSummary?.cohort?.name)}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(detail.session.date, locale)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {detail.session.recordingUrl && (
                      <a
                        href={detail.session.recordingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Video className="h-3.5 w-3.5 text-slate-500" />
                        <span>{t.modules.sessions.actions.recording}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    )}
                    {detail.session.materialsUrl && (
                      <a
                        href={detail.session.materialsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
                      onClick={() => void handleDeleteSession(detail.session.id)}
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
                      type="url"
                      value={recordingInput}
                      onChange={(e) => setRecordingInput(e.target.value)}
                      placeholder={t.modules.sessions.form.recordingUrl}
                    />
                    <Input
                      type="url"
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
                        disabled={savingLinks}
                      >
                        {t.common.cancel}
                      </Button>
                      <Button type="submit" size="sm" disabled={savingLinks}>
                        {savingLinks ? t.common.saving : t.common.save}
                      </Button>
                    </div>
                  </form>
                )}
              </div>

              {/* Toolbar */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-5 py-2.5">
                <span className="text-xs font-medium text-slate-600">
                  {t.modules.sessions.sheet.studentsInCohort} (
                  <span className="tabular-nums">{detail.roster.length}</span>)
                </span>
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>{t.modules.sessions.actions.markAllPresent}</span>
                </button>
              </div>

              {/* Attendance & Feedback Rows */}
              <div className="flex-1 divide-y divide-slate-100">
                {detail.roster.length === 0 ? (
                  <div className="px-5 py-12 text-center text-sm text-slate-500">
                    {t.modules.sessions.sheet.noStudentsInCohort}
                  </div>
                ) : (
                  detail.roster.map(({ student }) => {
                    const draft = draftMap[student.id] ?? {
                      studentId: student.id,
                      status: "present" as AttendanceStatus,
                      feedback: "",
                      rating: null,
                    };

                    return (
                      <div key={student.id} className="space-y-3 p-5">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800">
                              {student.avatarInitials}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900">
                                {locale === "ar" ? student.nameAr : student.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {student.email}
                              </p>
                            </div>
                          </div>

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
                                    "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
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

                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                          <Input
                            value={draft.feedback}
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

                          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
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
                                        draft.rating === score ? null : score,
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
              {detail.roster.length > 0 && (
                <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/80 px-5 py-3.5">
                  <div>
                    {justSaved && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <Check className="h-4 w-4" />
                        {t.modules.sessions.actions.saved}
                      </span>
                    )}
                  </div>
                  <Button
                    onClick={() => void handleSaveAttendance()}
                    disabled={savingAttendance}
                  >
                    {savingAttendance
                      ? t.common.saving
                      : t.modules.sessions.actions.saveAttendance}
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
          {createError && <InlineAlert message={createError} />}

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
                {cohorts.map((c) => (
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
