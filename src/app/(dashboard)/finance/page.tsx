"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Download,
  Eye,
  FileImage,
  MessageCircle,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Tag,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Drawer } from "@/components/ui/drawer";
import { ReceiptModal } from "@/components/finance/receipt-modal";
import { StudentFinanceView } from "@/components/finance/student-finance-view";
import { MentorPayoutsPanel } from "@/components/finance/mentor-payouts-panel";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useStore } from "@/context/store-context";
import { computeEnrollmentTotals, type PaymentStatus } from "@/data/mock-data";
import { buildWhatsAppReminderUrl, exportToCsv } from "@/lib/export";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { PaymentMethod, PaymentRecord } from "@/types";

export default function FinancePage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const {
    enrollments,
    students,
    cohorts,
    mentors,
    recordPayment,
    updatePayment,
    deletePayment,
    updateDiscount,
    updateNextDueDate,
  } = useStore();

  const [financeTab, setFinanceTab] = useState<"students" | "payouts">("students");
  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | PaymentStatus | "overdue"
  >("all");

  // Drawer & receipt modal state
  const [activeEnrollmentId, setActiveEnrollmentId] = useState<string | null>(null);
  const [previewPayment, setPreviewPayment] = useState<PaymentRecord | null>(null);

  // Payment form inside drawer
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState<PaymentMethod>("instapay");
  const [payNote, setPayNote] = useState("");
  const [payReceiptUrl, setPayReceiptUrl] = useState<string | undefined>(undefined);
  const [payReceiptName, setPayReceiptName] = useState<string | undefined>(undefined);

  // Inline payment edit state
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editPayAmount, setEditPayAmount] = useState("");
  const [editPayNote, setEditPayNote] = useState("");

  // Inline discount & due date editor inside drawer
  const [editingDiscount, setEditingDiscount] = useState(false);
  const [discountInput, setDiscountInput] = useState("");
  const [discountReasonInput, setDiscountReasonInput] = useState("");
  const [dueDateInput, setDueDateInput] = useState("");

  const isAdmin = user?.role === "admin";
  const isMentor = user?.role === "mentor";

  // Scope enrollments by role
  const scopedEnrollments = useMemo(() => {
    if (isMentor) {
      return enrollments.filter((e) => e.mentorId === user?.id);
    }
    return enrollments;
  }, [enrollments, isMentor, user?.id]);

  const filteredEnrollments = useMemo(() => {
    return scopedEnrollments.filter((enr) => {
      if (cohortFilter !== "all" && enr.cohortId !== cohortFilter) return false;
      const calc = computeEnrollmentTotals(enr);
      if (statusFilter === "overdue" && !calc.isOverdue) return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "overdue" &&
        calc.paymentStatus !== statusFilter
      )
        return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const student = students.find((s) => s.id === enr.studentId);
        if (!student) return false;
        const matches =
          student.name.toLowerCase().includes(q) ||
          student.nameAr.toLowerCase().includes(q) ||
          student.email.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [scopedEnrollments, cohortFilter, statusFilter, search, students]);

  // KPI calculations
  const kpis = useMemo(() => {
    const totals = scopedEnrollments.reduce(
      (acc, enr) => {
        const c = computeEnrollmentTotals(enr);
        return {
          net: acc.net + c.netPrice,
          collected: acc.collected + c.totalPaid,
          remaining: acc.remaining + c.remaining,
          discounts: acc.discounts + enr.discountAmount,
        };
      },
      { net: 0, collected: 0, remaining: 0, discounts: 0 }
    );
    const rate =
      totals.net > 0 ? Math.round((totals.collected / totals.net) * 100) : 0;
    return { ...totals, rate };
  }, [scopedEnrollments]);

  if (user?.role === "student") {
    return <StudentFinanceView />;
  }

  const activeEnrollment = enrollments.find((e) => e.id === activeEnrollmentId);
  const activeStudent = students.find((s) => s.id === activeEnrollment?.studentId);
  const activeCohort = cohorts.find((c) => c.id === activeEnrollment?.cohortId);
  const activeCalc = activeEnrollment
    ? computeEnrollmentTotals(activeEnrollment)
    : null;

  const openDrawer = (enrollmentId: string) => {
    const enr = enrollments.find((e) => e.id === enrollmentId);
    setActiveEnrollmentId(enrollmentId);
    setEditingDiscount(false);
    setEditingPaymentId(null);
    setPayAmount("");
    setPayNote("");
    setPayReceiptUrl(undefined);
    setPayReceiptName(undefined);
    if (enr) {
      setDiscountInput(String(enr.discountAmount));
      setDiscountReasonInput(enr.discountReason ?? "");
      setDueDateInput(enr.nextDueDate ?? "");
    }
  };

  const handleExportFinanceCsv = () => {
    const headers = [
      t.modules.finance.table.student,
      t.modules.finance.table.cohort,
      t.modules.finance.table.mentor,
      t.common.status,
      t.modules.finance.table.courseFee,
      t.modules.finance.table.discount,
      t.modules.finance.table.paid,
      t.modules.finance.table.remaining,
      t.student360.nextDueDate,
    ];
    const rows = filteredEnrollments.map((enr) => {
      const student = students.find((s) => s.id === enr.studentId);
      const cohort = cohorts.find((c) => c.id === enr.cohortId);
      const mentor = mentors.find((m) => m.id === enr.mentorId);
      const calc = computeEnrollmentTotals(enr);
      return [
        locale === "ar" ? student?.nameAr : student?.name,
        locale === "ar" ? cohort?.nameAr : cohort?.name,
        locale === "ar" ? mentor?.nameAr : mentor?.name,
        t.studentStatus[enr.status],
        enr.basePrice,
        enr.discountAmount,
        calc.totalPaid,
        calc.remaining,
        enr.nextDueDate ?? "",
      ];
    });
    exportToCsv(`codiz-finance-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPayReceiptName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPayReceiptUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEnrollment) return;
    const numericAmount = Number(payAmount);
    if (!numericAmount || numericAmount <= 0) return;

    recordPayment(activeEnrollment.id, {
      amount: numericAmount,
      date: payDate,
      method: payMethod,
      note: payNote,
      receiptUrl: payReceiptUrl,
      receiptName: payReceiptName,
    });

    setPayAmount("");
    setPayNote("");
    setPayReceiptUrl(undefined);
    setPayReceiptName(undefined);
  };

  const handleSaveDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEnrollment) return;
    updateDiscount(
      activeEnrollment.id,
      Number(discountInput) || 0,
      discountReasonInput
    );
    setEditingDiscount(false);
  };

  const statusTabs: Array<{
    key: "all" | PaymentStatus | "overdue";
    label: string;
  }> = [
    { key: "all", label: t.common.allStatuses },
    { key: "overdue", label: t.student360.overdue },
    { key: "paid", label: t.modules.finance.status.paid },
    { key: "partial", label: t.modules.finance.status.partial },
    { key: "unpaid", label: t.modules.finance.status.unpaid },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {t.modules.finance.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.finance.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && financeTab === "students" && (
            <Button variant="secondary" size="sm" onClick={handleExportFinanceCsv}>
              <Download className="h-4 w-4" />
              <span>{t.common.exportCsv}</span>
            </Button>
          )}
          {isMentor && (
            <Badge variant="neutral" className="w-fit px-3 py-1">
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              <span>{t.common.viewOnly}</span>
            </Badge>
          )}
        </div>
      </div>

      {/* Admin Finance Tabs: Student Fees vs Mentor Payouts */}
      {isAdmin && (
        <div className="flex items-center gap-1 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setFinanceTab("students")}
            className={cn(
              "cursor-pointer border-b-2 px-4 py-2.5 text-sm font-semibold transition",
              financeTab === "students"
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            {t.payouts.tabStudentFees}
          </button>
          <button
            type="button"
            onClick={() => setFinanceTab("payouts")}
            className={cn(
              "cursor-pointer border-b-2 px-4 py-2.5 text-sm font-semibold transition",
              financeTab === "payouts"
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            {t.payouts.tabMentorPayouts}
          </button>
        </div>
      )}

      {isAdmin && financeTab === "payouts" ? (
        <MentorPayoutsPanel />
      ) : (
        <>

      {/* Mentor Read-Only Notice */}
      {isMentor && (
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <Eye className="h-4 w-4 shrink-0 text-brand-700" />
          <span>{t.modules.finance.mentorNotice}</span>
        </div>
      )}

      {/* Unified Hairline KPI Strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 divide-y divide-slate-100 lg:grid-cols-4 lg:divide-x lg:divide-y-0 rtl:lg:divide-x-reverse">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.finance.kpi.netRevenue}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatCurrency(kpis.net, locale)}
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                {t.modules.finance.kpi.collected}
              </p>
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                {kpis.rate}%
              </span>
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
              {formatCurrency(kpis.collected, locale)}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.finance.kpi.remaining}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatCurrency(kpis.remaining, locale)}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              {t.modules.finance.kpi.discounts}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-700 tabular-nums">
              {formatCurrency(kpis.discounts, locale)}
            </p>
          </div>
        </div>
      </Card>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-white p-1">
          {statusTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={cn(
                "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition",
                statusFilter === tab.key
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.modules.finance.searchPlaceholder}
              className="ps-9"
            />
          </div>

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
        </div>
      </div>

      {/* Ledger Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="px-5 py-3 text-start">{t.modules.finance.table.student}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.cohort}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.courseFee}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.discount}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.paid}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.remaining}</th>
                <th className="px-4 py-3 text-start">{t.modules.finance.table.status}</th>
                <th className="px-5 py-3 text-end">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEnrollments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">
                    {t.common.noResults}
                  </td>
                </tr>
              ) : (
                filteredEnrollments.map((enr) => {
                  const student = students.find((s) => s.id === enr.studentId);
                  const cohort = cohorts.find((c) => c.id === enr.cohortId);
                  const mentor = mentors.find((m) => m.id === enr.mentorId);
                  if (!student) return null;

                  const calc = computeEnrollmentTotals(enr);
                  const statusVariant =
                    calc.paymentStatus === "paid"
                      ? "success"
                      : calc.paymentStatus === "partial"
                        ? "warning"
                        : "danger";

                  return (
                    <tr
                      key={enr.id}
                      onClick={() => openDrawer(enr.id)}
                      className="cursor-pointer transition-colors hover:bg-slate-50/75"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">
                          {locale === "ar" ? student.nameAr : student.name}
                        </p>
                        <p className="text-xs text-slate-500">{student.email}</p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-slate-800">
                          {locale === "ar" ? cohort?.nameAr : cohort?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {locale === "ar" ? mentor?.nameAr : mentor?.name}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-slate-700 tabular-nums">
                        {formatCurrency(enr.basePrice, locale)}
                      </td>

                      <td className="px-4 py-4 tabular-nums">
                        {enr.discountAmount > 0 ? (
                          <div>
                            <p className="text-emerald-700">
                              -{formatCurrency(enr.discountAmount, locale)}
                            </p>
                            {enr.discountReason && (
                              <p className="text-[11px] text-slate-400">
                                {enr.discountReason}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4 font-medium text-slate-900 tabular-nums">
                        {formatCurrency(calc.totalPaid, locale)}
                      </td>

                      <td className="px-4 py-4 font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(calc.remaining, locale)}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={statusVariant} dot>
                            {t.modules.finance.status[calc.paymentStatus]}
                          </Badge>
                          {calc.isOverdue && (
                            <Badge variant="danger" dot>
                              {t.student360.overdue}
                            </Badge>
                          )}
                        </div>
                        {enr.nextDueDate && calc.remaining > 0 && (
                          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                            {formatDate(enr.nextDueDate, locale)}
                          </p>
                        )}
                      </td>

                      <td
                        className="px-5 py-4 text-end"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {isAdmin && calc.remaining > 0 && (
                            <>
                              <a
                                href={buildWhatsAppReminderUrl({
                                  phone: student.phone,
                                  studentName:
                                    locale === "ar" ? student.nameAr : student.name,
                                  cohortName:
                                    locale === "ar"
                                      ? (cohort?.nameAr ?? "")
                                      : (cohort?.name ?? ""),
                                  remainingFormatted: formatCurrency(
                                    calc.remaining,
                                    locale
                                  ),
                                  dueDate: enr.nextDueDate,
                                  locale,
                                })}
                                target="_blank"
                                rel="noreferrer"
                                title={t.student360.whatsappRemind}
                                className="inline-flex items-center justify-center rounded-xl bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-100"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </a>
                              <Button
                                size="sm"
                                onClick={() => openDrawer(enr.id)}
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>{t.modules.finance.actions.addPayment}</span>
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openDrawer(enr.id)}
                          >
                            {t.modules.finance.actions.details}
                          </Button>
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

      {/* Student Financial Ledger Drawer */}
      <Drawer
        open={Boolean(activeEnrollment)}
        onClose={() => setActiveEnrollmentId(null)}
        title={
          activeStudent
            ? locale === "ar"
              ? activeStudent.nameAr
              : activeStudent.name
            : t.modules.finance.drawer.title
        }
        subtitle={
          activeCohort
            ? `${locale === "ar" ? activeCohort.nameAr : activeCohort.name} · ${activeStudent?.email ?? ""}`
            : undefined
        }
      >
        {activeEnrollment && activeCalc && (
          <div className="space-y-6">
            {/* Summary Breakdown */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    {t.modules.finance.table.courseFee}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(activeEnrollment.basePrice, locale)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    {t.modules.finance.drawer.netFee}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(activeCalc.netPrice, locale)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    {t.modules.finance.table.paid}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(activeCalc.totalPaid, locale)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    {t.modules.finance.table.remaining}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-brand-800 tabular-nums">
                    {formatCurrency(activeCalc.remaining, locale)}
                  </p>
                </div>
              </div>

              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-brand-700 transition-all"
                  style={{ width: `${activeCalc.percentPaid}%` }}
                />
              </div>

              {/* Next Due Date Row */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <span>{t.student360.nextDueDate}:</span>
                  {isAdmin ? (
                    <Input
                      type="date"
                      value={dueDateInput}
                      onChange={(e) => {
                        setDueDateInput(e.target.value);
                        updateNextDueDate(activeEnrollment.id, e.target.value);
                      }}
                      className="h-7 w-36 py-0.5 text-xs"
                    />
                  ) : (
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {activeEnrollment.nextDueDate
                        ? formatDate(activeEnrollment.nextDueDate, locale)
                        : t.student360.noDueDate}
                    </span>
                  )}
                  {activeCalc.isOverdue && (
                    <Badge variant="danger" dot>
                      {t.student360.overdue}
                    </Badge>
                  )}
                </div>

                {isAdmin && activeCalc.remaining > 0 && activeStudent && (
                  <a
                    href={buildWhatsAppReminderUrl({
                      phone: activeStudent.phone,
                      studentName:
                        locale === "ar"
                          ? activeStudent.nameAr
                          : activeStudent.name,
                      cohortName:
                        locale === "ar"
                          ? (activeCohort?.nameAr ?? "")
                          : (activeCohort?.name ?? ""),
                      remainingFormatted: formatCurrency(
                        activeCalc.remaining,
                        locale
                      ),
                      dueDate: activeEnrollment.nextDueDate,
                      locale,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{t.student360.whatsappRemind}</span>
                  </a>
                )}
              </div>

              {/* Discount Row */}
              <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Tag className="h-3.5 w-3.5 text-slate-400" />
                  <span>{t.modules.finance.drawer.discountSection}:</span>
                  {activeEnrollment.discountAmount > 0 ? (
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      -{formatCurrency(activeEnrollment.discountAmount, locale)}
                      {activeEnrollment.discountReason
                        ? ` (${activeEnrollment.discountReason})`
                        : ""}
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      {t.modules.finance.drawer.noDiscount}
                    </span>
                  )}
                </div>

                {isAdmin && !editingDiscount && (
                  <button
                    onClick={() => setEditingDiscount(true)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>{t.modules.finance.actions.editDiscount}</span>
                  </button>
                )}
              </div>

              {isAdmin && editingDiscount && (
                <form
                  onSubmit={handleSaveDiscount}
                  className="mt-3 grid gap-2.5 border-t border-slate-200/80 pt-3 sm:grid-cols-2"
                >
                  <Input
                    type="number"
                    min={0}
                    max={activeEnrollment.basePrice}
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder="0"
                  />
                  <Input
                    value={discountReasonInput}
                    onChange={(e) => setDiscountReasonInput(e.target.value)}
                    placeholder={t.modules.students.form.discountReason}
                  />
                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setEditingDiscount(false)}
                    >
                      {t.common.cancel}
                    </Button>
                    <Button type="submit" size="sm">
                      {t.modules.finance.actions.saveDiscount}
                    </Button>
                  </div>
                </form>
              )}
            </div>

            {/* Record New Payment Form (Admin only) */}
            {isAdmin && (
              <form
                onSubmit={handleRecordPayment}
                className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-4"
              >
                <h3 className="text-sm font-semibold text-slate-900">
                  {t.modules.finance.drawer.recordPaymentTitle}
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">
                      {t.modules.finance.drawer.amountLabel}
                    </label>
                    <Input
                      type="number"
                      min={1}
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder={String(activeCalc.remaining || 1000)}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">
                      {t.modules.finance.drawer.dateLabel}
                    </label>
                    <Input
                      type="date"
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">
                      {t.modules.finance.drawer.methodLabel}
                    </label>
                    <Select
                      value={payMethod}
                      onChange={(e) =>
                        setPayMethod(e.target.value as PaymentMethod)
                      }
                    >
                      <option value="instapay">
                        {t.modules.finance.methods.instapay}
                      </option>
                      <option value="vodafone_cash">
                        {t.modules.finance.methods.vodafone_cash}
                      </option>
                      <option value="cash">{t.modules.finance.methods.cash}</option>
                      <option value="bank_transfer">
                        {t.modules.finance.methods.bank_transfer}
                      </option>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">
                      {t.modules.finance.drawer.noteLabel}
                    </label>
                    <Input
                      value={payNote}
                      onChange={(e) => setPayNote(e.target.value)}
                      placeholder={t.modules.finance.drawer.notePlaceholder}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    {t.modules.finance.drawer.receiptLabel}
                  </label>
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 transition hover:border-brand-400 hover:bg-brand-50/30">
                    <span className="flex items-center gap-2 truncate">
                      <Upload className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate">
                        {payReceiptName ?? t.modules.finance.drawer.receiptDropHint}
                      </span>
                    </span>
                    {payReceiptName && (
                      <Badge variant="success">
                        {t.modules.finance.drawer.receiptAttached}
                      </Badge>
                    )}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleReceiptUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <Button type="submit" className="w-full">
                  {t.modules.finance.drawer.submitPayment}
                </Button>
              </form>
            )}

            {/* Payment History */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ReceiptText className="h-4 w-4 text-slate-400" />
                  <span>{t.modules.finance.drawer.historyTitle}</span>
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {activeEnrollment.payments.length}
                </span>
              </div>

              {activeEnrollment.payments.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 py-8 text-center text-xs text-slate-500">
                  {t.modules.finance.drawer.noPayments}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {activeEnrollment.payments.map((payment) => {
                    const isEditingThis = editingPaymentId === payment.id;
                    return (
                      <div key={payment.id} className="space-y-2.5 px-4 py-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900 tabular-nums">
                                {formatCurrency(payment.amount, locale)}
                              </span>
                              <Badge variant="neutral">
                                {t.modules.finance.methods[payment.method]}
                              </Badge>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {formatDate(payment.date, locale)}
                              {payment.note ? ` · ${payment.note}` : ""}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {payment.receiptUrl ? (
                              <button
                                onClick={() => setPreviewPayment(payment)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                              >
                                <FileImage className="h-3.5 w-3.5" />
                                <span>{t.modules.finance.actions.viewReceipt}</span>
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {t.modules.finance.actions.noReceipt}
                              </span>
                            )}

                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPaymentId(payment.id);
                                    setEditPayAmount(String(payment.amount));
                                    setEditPayNote(payment.note ?? "");
                                  }}
                                  title={t.common.edit}
                                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-700"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(t.common.confirmDelete)) {
                                      deletePayment(activeEnrollment.id, payment.id);
                                    }
                                  }}
                                  title={t.common.delete}
                                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {isAdmin && isEditingThis && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              updatePayment(activeEnrollment.id, payment.id, {
                                amount: Number(editPayAmount) || payment.amount,
                                note: editPayNote.trim() || undefined,
                              });
                              setEditingPaymentId(null);
                            }}
                            className="grid gap-2 border-t border-slate-100 pt-2.5 sm:grid-cols-2"
                          >
                            <Input
                              type="number"
                              min={1}
                              value={editPayAmount}
                              onChange={(e) => setEditPayAmount(e.target.value)}
                              required
                            />
                            <Input
                              value={editPayNote}
                              onChange={(e) => setEditPayNote(e.target.value)}
                              placeholder={t.modules.finance.table.note}
                            />
                            <div className="flex justify-end gap-2 sm:col-span-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => setEditingPaymentId(null)}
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
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <ReceiptModal
        payment={previewPayment}
        onClose={() => setPreviewPayment(null)}
      />
        </>
      )}
    </div>
  );
}
