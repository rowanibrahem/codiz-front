"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Users, Wallet } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { useI18n } from "@/context/i18n-context";
import { formatApiError } from "@/lib/api-client";
import { financeService } from "@/services/finance-service";
import { formatCurrency } from "@/lib/utils";
import type { MentorEarningsResponse } from "@/types/finance";

export function MentorEarningsView() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<MentorEarningsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEarnings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await financeService.getMyEarnings();
      setData(res);
    } catch (err) {
      setError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadEarnings();
  }, [loadEarnings]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {t.accounts.mentorEarningsTitle}
        </h1>
      </div>

      {loading ? (
        <Card className="overflow-hidden">
          <TableSkeleton rows={2} cols={3} />
        </Card>
      ) : error ? (
        <InlineAlert
          message={error}
          onRetry={() => void loadEarnings()}
          retryLabel={t.common.retry}
        />
      ) : data ? (
        <Card className="overflow-hidden">
          <div className="codiz-gradient relative overflow-hidden rounded-2xl p-6 text-white sm:p-8">
            <div className="codiz-hero-grid pointer-events-none absolute inset-0 opacity-25" />
            <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                  <Wallet className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm text-purple-100">
                    {t.accounts.mentorEarningsNote}
                  </p>
                  <p className="mt-3 text-3xl font-bold tabular-nums sm:text-4xl">
                    {formatCurrency(data.mentorShare, locale)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
                  <p className="text-xs text-purple-200/80">
                    {t.modules.finance.kpi.collected}
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {formatCurrency(data.totalStudentsCollected, locale)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
                  <p className="flex items-center gap-1 text-xs text-purple-200/80">
                    <Users className="h-3.5 w-3.5" />
                    <span>{t.overview.stats.assignedStudents}</span>
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {data.studentsCount}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
