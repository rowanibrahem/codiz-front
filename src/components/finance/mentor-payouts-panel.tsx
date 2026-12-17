"use client";

import React, { useMemo, useState } from "react";
import { Plus, Trash2, Wallet } from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { useI18n } from "@/context/i18n-context";
import { useStore } from "@/context/store-context";
import { computeEnrollmentTotals } from "@/data/mock-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PayoutType } from "@/types";

export function MentorPayoutsPanel() {
  const { t, locale } = useI18n();
  const {
    mentors,
    cohorts,
    enrollments,
    mentorPayouts,
    addMentorPayout,
    recordMentorPayoutPayment,
    deleteMentorPayout,
  } = useStore();

  const [addOpen, setAddOpen] = useState(false);
  const [payPayoutId, setPayPayoutId] = useState<string | null>(null);

  // Add agreement form
  const [mentorId, setMentorId] = useState(mentors[0]?.id ?? "");
  const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [type, setType] = useState<PayoutType>("fixed");
  const [agreedAmount, setAgreedAmount] = useState("8000");
  const [initialPaid, setInitialPaid] = useState("0");
  const [note, setNote] = useState("");

  // Record payout payment form
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");

  const metrics = useMemo(() => {
    const studentCollected = enrollments.reduce(
      (sum, enr) => sum + computeEnrollmentTotals(enr).totalPaid,
      0
    );
    const totalMentorPaid = mentorPayouts.reduce(
      (sum, mp) => sum + mp.paidAmount,
      0
    );
    const totalMentorRemaining = mentorPayouts.reduce(
      (sum, mp) => sum + Math.max(0, mp.agreedAmount - mp.paidAmount),
      0
    );
    const netProfit = studentCollected - totalMentorPaid;
    return {
      studentCollected,
      totalMentorPaid,
      totalMentorRemaining,
      netProfit,
    };
  }, [enrollments, mentorPayouts]);

  const handleAddAgreement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorId || !cohortId) return;
    addMentorPayout({
      mentorId,
      cohortId,
      type,
      agreedAmount: Number(agreedAmount) || 0,
      paidAmount: Number(initialPaid) || 0,
      note,
    });
    setAgreedAmount("8000");
    setInitialPaid("0");
    setNote("");
    setAddOpen(false);
  };

  const handleRecordPayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payPayoutId) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) return;
    recordMentorPayoutPayment(payPayoutId, amt, payNote);
    setPayAmount("");
    setPayNote("");
    setPayPayoutId(null);
  };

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
              {formatCurrency(metrics.studentCollected, locale)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.payouts.totalMentorPaid}
            </p>
            <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">
              {formatCurrency(metrics.totalMentorPaid, locale)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.payouts.mentorDues}
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(metrics.totalMentorRemaining, locale)}
            </p>
          </div>
          <div className="bg-emerald-50/40 p-5">
            <p className="text-xs font-semibold text-emerald-800">
              {t.payouts.netProfit}
            </p>
            <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
              {formatCurrency(metrics.netProfit, locale)}
            </p>
          </div>
        </div>
      </Card>

      {/* Action Bar */}
      <div className="flex justify-end">
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>{t.payouts.addPayout}</span>
        </Button>
      </div>

      {/* Payouts Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="px-5 py-3 text-start">{t.roles.mentor}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.cohort}</th>
                <th className="px-4 py-3 text-start">{t.payouts.agreed}</th>
                <th className="px-4 py-3 text-start">{t.payouts.paid}</th>
                <th className="px-4 py-3 text-start">{t.payouts.remaining}</th>
                <th className="px-4 py-3 text-start">{t.payouts.lastPaid}</th>
                <th className="px-5 py-3 text-end">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mentorPayouts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                    {t.common.noResults}
                  </td>
                </tr>
              ) : (
                mentorPayouts.map((mp) => {
                  const mentor = mentors.find((m) => m.id === mp.mentorId);
                  const cohort = cohorts.find((c) => c.id === mp.cohortId);
                  const remaining = Math.max(0, mp.agreedAmount - mp.paidAmount);

                  return (
                    <tr key={mp.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">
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
                      <td className="px-4 py-4 font-medium text-slate-900 tabular-nums">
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
                        {mp.lastPaidDate ? formatDate(mp.lastPaidDate, locale) : "—"}
                      </td>
                      <td className="px-5 py-4 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {remaining > 0 && (
                            <Button
                              size="sm"
                              onClick={() => {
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
                            onClick={() => {
                              if (window.confirm(t.common.confirmDelete)) {
                                deleteMentorPayout(mp.id);
                              }
                            }}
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
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.common.create}</Button>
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
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.common.save}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
