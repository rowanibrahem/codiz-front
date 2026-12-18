"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Wallet } from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { financeService } from "@/services/finance-service";
import { cohortsService, mentorsService } from "@/services/training-service";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PayoutType } from "@/types";
import type { MentorPayoutsResponse } from "@/types/finance";
import type { CohortWithStats, MentorWithStats } from "@/types/training";

export function MentorPayoutsPanel() {
  const { t, locale } = useI18n();
  const toast = useToast();

  const [data, setData] = useState<MentorPayoutsResponse | null>(null);
  const [mentors, setMentors] = useState<MentorWithStats[]>([]);
  const [cohorts, setCohorts] = useState<CohortWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [payPayoutId, setPayPayoutId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Add agreement form
  const [mentorId, setMentorId] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [type, setType] = useState<PayoutType>("fixed");
  const [agreedAmount, setAgreedAmount] = useState("8000");
  const [initialPaid, setInitialPaid] = useState("0");
  const [note, setNote] = useState("");

  // Record payout payment form
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [payoutsData, mentorsData, cohortsData] = await Promise.all([
        financeService.getMentorPayouts(),
        mentorsService.list(),
        cohortsService.list(),
      ]);
      setData(payoutsData);
      setMentors(mentorsData);
      setCohorts(cohortsData);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openAddModal = () => {
    setFormError("");
    setMentorId(mentors[0]?.id ?? "");
    setCohortId(cohorts[0]?.id ?? "");
    setType("fixed");
    setAgreedAmount("8000");
    setInitialPaid("0");
    setNote("");
    setAddOpen(true);
  };

  const handleAddAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!mentorId || !cohortId) return;

    setSubmitting(true);
    try {
      await financeService.createMentorPayout({
        mentorId,
        cohortId,
        type,
        agreedAmount: Number(agreedAmount) || 0,
        paidAmount: Number(initialPaid) || 0,
        note: note.trim() || undefined,
      });
      setAddOpen(false);
      toast.success(
        locale === "ar"
          ? "تم إضافة اتفاق مستحقات المينتور بنجاح."
          : "Mentor payout agreement added."
      );
      await loadAll();
    } catch (err) {
      setFormError(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payPayoutId) return;
    setFormError("");
    const amt = Number(payAmount);
    if (!amt || amt <= 0) return;

    setSubmitting(true);
    try {
      await financeService.payMentorPayout(payPayoutId, {
        amount: amt,
        note: payNote.trim() || undefined,
      });
      setPayPayoutId(null);
      toast.success(
        locale === "ar" ? "تم تسجيل الدفعة للمينتور بنجاح." : "Payout recorded."
      );
      await loadAll();
    } catch (err) {
      setFormError(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      await financeService.deleteMentorPayout(id);
      toast.success(
        locale === "ar" ? "تم حذف الاتفاق بنجاح." : "Payout agreement deleted."
      );
      await loadAll();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  if (loading) {
    return (
      <Card className="overflow-hidden">
        <TableSkeleton rows={4} cols={6} />
      </Card>
    );
  }

  if (loadError) {
    return (
      <InlineAlert
        message={loadError}
        onRetry={() => void loadAll()}
        retryLabel={t.common.retry}
      />
    );
  }

  const summary = data?.summary ?? {
    studentCollected: 0,
    totalMentorPaid: 0,
    totalMentorRemaining: 0,
    netProfit: 0,
  };
  const payouts = data?.payouts ?? [];

  return (
    <div className="space-y-6">
      {/* Profit & Payouts KPI Strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 divide-y divide-slate-100 lg:grid-cols-4 lg:divide-x lg:divide-y-0 rtl:lg:divide-x-reverse">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.finance.kpi.collected}
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(summary.studentCollected, locale)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.payouts.totalMentorPaid}
            </p>
            <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">
              {formatCurrency(summary.totalMentorPaid, locale)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.payouts.mentorDues}
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(summary.totalMentorRemaining, locale)}
            </p>
          </div>
          <div className="bg-emerald-50/40 p-5">
            <p className="text-xs font-semibold text-emerald-800">
              {t.payouts.netProfit}
            </p>
            <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
              {formatCurrency(summary.netProfit, locale)}
            </p>
          </div>
        </div>
      </Card>

      {/* Action Bar */}
      <div className="flex justify-end">
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          <span>{t.payouts.addPayout}</span>
        </Button>
      </div>

      {/* Payouts Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3 text-start">{t.roles.mentor}</th>
                <th className="px-4 py-3 text-start">
                  {t.modules.finance.table.cohort}
                </th>
                <th className="px-4 py-3 text-start">{t.payouts.agreed}</th>
                <th className="px-4 py-3 text-start">{t.payouts.paid}</th>
                <th className="px-4 py-3 text-start">{t.payouts.remaining}</th>
                <th className="px-4 py-3 text-start">{t.payouts.lastPaid}</th>
                <th className="px-5 py-3 text-end">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payouts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    {t.common.noResults}
                  </td>
                </tr>
              ) : (
                payouts.map((mp) => {
                  const mentor =
                    mp.mentor ?? mentors.find((m) => m.id === mp.mentorId);
                  const cohort =
                    mp.cohort ?? cohorts.find((c) => c.id === mp.cohortId);
                  const remaining =
                    mp.remaining ?? Math.max(0, mp.agreedAmount - mp.paidAmount);

                  return (
                    <tr key={mp.id} className="hover:bg-brand-50/20">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {locale === "ar" ? mentor?.nameAr : mentor?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {mp.type === "fixed"
                            ? t.payouts.typeFixed
                            : t.payouts.typePerSession}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {locale === "ar" ? cohort?.nameAr : cohort?.name}
                      </td>
                      <td className="px-4 py-4 font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(mp.agreedAmount, locale)}
                      </td>
                      <td className="px-4 py-4 font-semibold text-emerald-700 tabular-nums">
                        {formatCurrency(mp.paidAmount, locale)}
                      </td>
                      <td className="px-4 py-4 font-semibold text-slate-900 tabular-nums">
                        {remaining === 0 ? (
                          <Badge variant="success" dot>
                            {t.modules.finance.status.paid}
                          </Badge>
                        ) : (
                          formatCurrency(remaining, locale)
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500 tabular-nums">
                        {mp.lastPaidDate
                          ? formatDate(mp.lastPaidDate, locale)
                          : "—"}
                      </td>
                      <td className="px-5 py-4 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {remaining > 0 && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setFormError("");
                                setPayPayoutId(mp.id);
                                setPayAmount(String(remaining));
                                setPayNote("");
                              }}
                            >
                              <Wallet className="h-3.5 w-3.5" />
                              <span>{t.payouts.recordPayout}</span>
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(mp.id)}
                            title={t.common.delete}
                            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Mentor Payout Agreement Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={t.payouts.formTitle}
        subtitle={t.payouts.formSubtitle}
      >
        <form onSubmit={handleAddAgreement} className="space-y-4">
          {formError && <InlineAlert message={formError} />}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.roles.mentor}
              </label>
              <Select
                value={mentorId}
                onChange={(e) => setMentorId(e.target.value)}
                required
              >
                {mentors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {locale === "ar" ? m.nameAr : m.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.finance.table.cohort}
              </label>
              <Select
                value={cohortId}
                onChange={(e) => setCohortId(e.target.value)}
                required
              >
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "ar" ? c.nameAr : c.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.common.status}
              </label>
              <Select
                value={type}
                onChange={(e) => setType(e.target.value as PayoutType)}
              >
                <option value="fixed">{t.payouts.typeFixed}</option>
                <option value="per_session">{t.payouts.typePerSession}</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.payouts.agreed}
              </label>
              <Input
                type="number"
                min={0}
                value={agreedAmount}
                onChange={(e) => setAgreedAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.payouts.paid}
              </label>
              <Input
                type="number"
                min={0}
                value={initialPaid}
                onChange={(e) => setInitialPaid(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.finance.table.note}
            </label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="..."
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAddOpen(false)}
              disabled={submitting}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? t.common.saving : t.common.create}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record Payout Payment Modal */}
      <Modal
        open={Boolean(payPayoutId)}
        onClose={() => setPayPayoutId(null)}
        title={t.payouts.recordPayout}
      >
        <form onSubmit={handleRecordPayout} className="space-y-4">
          {formError && <InlineAlert message={formError} />}

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.payouts.amountToPay}
            </label>
            <Input
              type="number"
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.finance.table.note}
            </label>
            <Input
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="InstaPay ref..."
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPayPayoutId(null)}
              disabled={submitting}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? t.common.saving : t.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
