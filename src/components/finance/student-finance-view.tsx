"use client";

import React, { useState } from "react";
import { CheckCircle2, FileImage, ReceiptText, Tag } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { ReceiptModal } from "@/components/finance/receipt-modal";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useStore } from "@/context/store-context";
import { computeEnrollmentTotals } from "@/data/mock-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PaymentRecord } from "@/types";

export function StudentFinanceView() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const { enrollments, cohorts, mentors } = useStore();
  const [previewPayment, setPreviewPayment] = useState<PaymentRecord | null>(null);

  const enrollment =
    enrollments.find((e) => e.studentId === user?.id) ?? enrollments[0];

  if (!enrollment) return null;

  const cohort = cohorts.find((c) => c.id === enrollment.cohortId);
  const mentor = mentors.find((m) => m.id === enrollment.mentorId);
  const calc = computeEnrollmentTotals(enrollment);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {t.modules.finance.studentPortal.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.finance.studentNotice}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="rounded-xl border border-[#e4dff0] bg-white px-3.5 py-1.5 shadow-2xs">
            {t.modules.finance.studentPortal.enrolledIn}:{" "}
            <strong className="font-semibold text-brand-900">
              {locale === "ar" ? cohort?.nameAr : cohort?.name}
            </strong>
          </span>
          <span className="rounded-xl border border-[#e4dff0] bg-white px-3.5 py-1.5 shadow-2xs">
            {t.modules.finance.studentPortal.mentorLabel}:{" "}
            <strong className="font-semibold text-slate-900">
              {locale === "ar" ? mentor?.nameAr : mentor?.name}
            </strong>
          </span>
        </div>
      </div>

      {/* Branded Hero Billing Card */}
      <div className="codiz-gradient relative overflow-hidden rounded-3xl p-6 text-white shadow-lg shadow-brand-950/15 sm:p-7">
        <div className="codiz-hero-grid pointer-events-none absolute inset-0 opacity-25" />
        <div className="pointer-events-none absolute -top-24 -end-20 h-64 w-64 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <div className="relative z-10 grid gap-6 lg:grid-cols-3 lg:items-center">
          {/* Primary Remaining Balance */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-purple-200/85">
                {calc.remaining === 0
                  ? t.modules.finance.studentPortal.paidInFull
                  : t.modules.finance.studentPortal.balanceDue}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    calc.paymentStatus === "paid"
                      ? "bg-emerald-400"
                      : calc.paymentStatus === "partial"
                        ? "bg-amber-400"
                        : "bg-rose-400"
                  }`}
                />
                {t.modules.finance.status[calc.paymentStatus]}
              </span>
            </div>

            <p className="text-4xl font-bold tracking-tight tabular-nums">
              {formatCurrency(calc.remaining, locale)}
            </p>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-purple-200/90">
                <span>{t.modules.finance.studentPortal.paymentProgress}</span>
                <span className="font-bold text-white tabular-nums">
                  {calc.percentPaid}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-300 to-emerald-400 transition-all duration-500"
                  style={{ width: `${calc.percentPaid}%` }}
                />
              </div>
            </div>
          </div>

          {/* Glass Breakdown Tiles */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-2">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-xs text-purple-200/80">
                {t.modules.finance.table.courseFee}
              </p>
              <p className="mt-2 text-lg font-bold text-white tabular-nums">
                {formatCurrency(enrollment.basePrice, locale)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-xs text-purple-200/80">
                {t.modules.finance.table.discount}
              </p>
              <p className="mt-2 text-lg font-bold text-emerald-300 tabular-nums">
                {enrollment.discountAmount > 0
                  ? `-${formatCurrency(enrollment.discountAmount, locale)}`
                  : formatCurrency(0, locale)}
              </p>
              {enrollment.discountReason && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-purple-200/80">
                  <Tag className="h-3 w-3" />
                  {enrollment.discountReason}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-xs text-purple-200/80">
                {t.modules.finance.drawer.netFee}
              </p>
              <p className="mt-2 text-lg font-bold text-white tabular-nums">
                {formatCurrency(calc.netPrice, locale)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-xs text-purple-200/80">
                {t.modules.finance.table.paid}
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-bold text-white tabular-nums">
                {formatCurrency(calc.totalPaid, locale)}
                {calc.remaining === 0 && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Payment History Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ReceiptText className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-bold text-slate-900">
              {t.modules.finance.drawer.historyTitle}
            </h2>
          </div>
          <Badge variant="brand" className="tabular-nums">
            {enrollment.payments.length}
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th className="px-6 py-3 text-start">{t.modules.finance.table.date}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.method}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.note}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.amount}</th>
                <th className="px-6 py-3 text-end">{t.modules.finance.table.receipt}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enrollment.payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-500">
                    {t.modules.finance.drawer.noPayments}
                  </td>
                </tr>
              ) : (
                enrollment.payments.map((payment) => (
                  <tr key={payment.id} className="transition hover:bg-brand-50/20">
                    <td className="px-6 py-4 text-slate-700 tabular-nums">
                      {formatDate(payment.date, locale)}
                    </td>
                    <td className="px-4 py-4">
                      <Badge variant="neutral">
                        {t.modules.finance.methods[payment.method]}
                      </Badge>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {payment.note ?? "—"}
                    </td>
                    <td className="px-4 py-4 font-bold text-slate-900 tabular-nums">
                      {formatCurrency(payment.amount, locale)}
                    </td>
                    <td className="px-6 py-4 text-end">
                      {payment.receiptUrl ? (
                        <button
                          onClick={() => setPreviewPayment(payment)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50/60 px-3 py-1.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
                        >
                          <FileImage className="h-3.5 w-3.5" />
                          <span>{t.modules.finance.actions.viewReceipt}</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {t.modules.finance.actions.noReceipt}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ReceiptModal
        payment={previewPayment}
        onClose={() => setPreviewPayment(null)}
      />
    </div>
  );
}
