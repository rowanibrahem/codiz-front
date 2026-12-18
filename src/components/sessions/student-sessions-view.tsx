"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MessageSquareText,
  Star,
  Video,
  XCircle,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { useI18n } from "@/context/i18n-context";
import { formatApiError } from "@/lib/api-client";
import { sessionsService } from "@/services/sessions-service";
import { formatDate } from "@/lib/utils";
import type { AttendanceStatus } from "@/types";
import type { StudentMySessionsResponse } from "@/types/sessions";

const STATUS_BADGE: Record<
  AttendanceStatus,
  "success" | "warning" | "neutral" | "danger"
> = {
  present: "success",
  late: "warning",
  excused: "neutral",
  absent: "danger",
};

export function StudentSessionsView() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<StudentMySessionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMySessions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await sessionsService.getMySessions();
      setData(res);
    } catch (err) {
      setError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadMySessions();
  }, [loadMySessions]);

  if (loading) {
    return (
      <Card className="overflow-hidden">
        <TableSkeleton rows={5} cols={3} />
      </Card>
    );
  }

  if (error) {
    return (
      <InlineAlert
        message={error}
        onRetry={() => void loadMySessions()}
        retryLabel={t.common.retry}
      />
    );
  }

  if (!data) return null;

  const statCards = [
    {
      label: t.modules.sessions.kpi.myAttendanceRate,
      value: `${data.summary.rate}%`,
      icon: CalendarCheck,
      iconClass: "bg-brand-50 text-brand-700",
    },
    {
      label: t.modules.sessions.kpi.presentCount,
      value: String(data.summary.present),
      icon: CheckCircle2,
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: t.modules.sessions.kpi.lateCount,
      value: String(data.summary.late),
      icon: Clock,
      iconClass: "bg-amber-50 text-amber-600",
    },
    {
      label: t.modules.sessions.kpi.absentCount,
      value: String(data.summary.absent),
      icon: XCircle,
      iconClass: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {t.modules.sessions.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.sessions.studentSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {data.cohort && (
            <span className="rounded-xl border border-[#e4dff0] bg-white px-3.5 py-1.5 font-medium text-brand-900 shadow-2xs">
              {locale === "ar" ? data.cohort.nameAr : data.cohort.name}
            </span>
          )}
          {data.mentor && (
            <span className="rounded-xl border border-[#e4dff0] bg-white px-3.5 py-1.5 shadow-2xs">
              {t.roles.mentor}:{" "}
              <strong className="font-semibold text-slate-900">
                {locale === "ar" ? data.mentor.nameAr : data.mentor.name}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Elevated KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} interactive className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.iconClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Sessions Feed */}
      <div className="space-y-4">
        {data.sessions.length === 0 ? (
          <Card className="py-12 text-center text-sm text-slate-500">
            {t.common.noResults}
          </Card>
        ) : (
          data.sessions.map((session) => {
            const record = session.myAttendance;

            return (
              <Card key={session.id} interactive className="p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-bold text-slate-900">
                        {locale === "ar" ? session.titleAr : session.title}
                      </h2>
                      {record ? (
                        <Badge variant={STATUS_BADGE[record.status]} dot>
                          {t.modules.sessions.status[record.status]}
                        </Badge>
                      ) : (
                        <Badge variant="brand" dot>
                          {t.common.upcoming}
                        </Badge>
                      )}
                    </div>
                    <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-brand-500" />
                      {formatDate(session.date, locale)}
                    </p>
                  </div>

                  {/* Links */}
                  <div className="flex flex-wrap items-center gap-2">
                    {session.recordingUrl && (
                      <a
                        href={session.recordingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>{t.modules.sessions.actions.recording}</span>
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </a>
                    )}
                    {session.materialsUrl && (
                      <a
                        href={session.materialsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/40"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>{t.modules.sessions.actions.materials}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Highlighted Mentor Feedback Callout */}
                <div className="mt-4 rounded-2xl border border-brand-200/70 border-s-[3px] border-s-brand-600 bg-brand-50/35 px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-900">
                      <MessageSquareText className="h-3.5 w-3.5 text-brand-600" />
                      {t.modules.sessions.sheet.mentorFeedbackTitle}
                    </span>

                    {record?.rating && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200/80 tabular-nums">
                        {Array.from({ length: record.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="h-3 w-3 fill-amber-400 text-amber-400"
                          />
                        ))}
                        <span className="ms-1">{record.rating}/5</span>
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {record?.feedback ? (
                      record.feedback
                    ) : (
                      <span className="text-xs text-slate-400">
                        {t.modules.sessions.sheet.noFeedbackYet}
                      </span>
                    )}
                  </p>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
