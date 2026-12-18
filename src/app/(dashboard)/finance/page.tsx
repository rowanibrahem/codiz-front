"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  Download,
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
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import {
  ReceiptModal,
  type ReceiptModalPayment,
} from "@/components/finance/receipt-modal";
import { StudentFinanceView } from "@/components/finance/student-finance-view";
import { MentorPayoutsPanel } from "@/components/finance/mentor-payouts-panel";
import { CompanyAccountsPanel } from "@/components/finance/company-accounts-panel";
import { MentorEarningsView } from "@/components/finance/mentor-earnings-view";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { financeService } from "@/services/finance-service";
import { cohortsService } from "@/services/training-service";
import { buildWhatsAppReminderUrl, exportToCsv } from "@/lib/export";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { PaymentMethod } from "@/types";
import type {
  FinanceEnrollmentDetail,
  FinanceEnrollmentRow,
  FinanceKpiSummary,
} from "@/types/finance";
import type { CohortWithStats, PaymentStatus } from "@/types/training";

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export default function FinancePage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const toast = useToast();

  const isAdmin = user?.role === "admin";

  const [financeTab, setFinanceTab] = useState<
    "students" | "payouts" | "accounts"
  >("students");
  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | PaymentStatus | "overdue"
  >("all");

  // Live data state
  const [cohorts, setCohorts] = useState<CohortWithStats[]>([]);
  const [summary, setSummary] = useState<FinanceKpiSummary>({
    netExpected: 0,
    totalCollected: 0,
    totalRemaining: 0,
    totalDiscounts: 0,
    collectionRate: 0,
    overdueCount: 0,
  });
  const [rows, setRows] = useState<FinanceEnrollmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Drawer & receipt modal state
  const [activeEnrollmentId, setActiveEnrollmentId] = useState<string | null>(
    null
  );
  const [drawerDetail, setDrawerDetail] =
    useState<FinanceEnrollmentDetail | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerError, setDrawerError] = useState("");
  const [previewPayment, setPreviewPayment] =
    useState<ReceiptModalPayment | null>(null);

  // Payment form inside drawer
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState<PaymentMethod>("instapay");
  const [payNote, setPayNote] = useState("");
  const [payReceiptFile, setPayReceiptFile] = useState<File | null>(null);
  const [payError, setPayError] = useState("");
  const [paySubmitting, setPaySubmitting] = useState(false);

  // Inline payment edit state
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editPayAmount, setEditPayAmount] = useState("");
  const [editPayNote, setEditPayNote] = useState("");
  const [editPaySubmitting, setEditPaySubmitting] = useState(false);

  // Inline discount, custom fee & due date editor inside drawer
  const [editingDiscount, setEditingDiscount] = useState(false);
  const [basePriceInput, setBasePriceInput] = useState("");
  const [discountInput, setDiscountInput] = useState("");
  const [discountReasonInput, setDiscountReasonInput] = useState("");
  const [discountError, setDiscountError] = useState("");
  const [discountSubmitting, setDiscountSubmitting] = useState(false);
  const [dueDateInput, setDueDateInput] = useState("");

  const loadFinanceData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setLoadError("");
    try {
      const [summaryData, enrollmentsData] = await Promise.all([
        financeService.getSummary(),
        financeService.listEnrollments({
          search,
          cohortId: cohortFilter,
          status: statusFilter,
        }),
      ]);
      setSummary(summaryData);
      setRows(enrollmentsData);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, search, cohortFilter, statusFilter, locale]);

  useEffect(() => {
    if (!isAdmin) return;
    cohortsService
      .list()
      .then(setCohorts)
      .catch(() => {});
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || financeTab !== "students") return;
    const timer = setTimeout(() => {
      void loadFinanceData();
    }, 200);
    return () => clearTimeout(timer);
  }, [isAdmin, financeTab, loadFinanceData]);

  const loadDrawerDetail = useCallback(
    async (enrollmentId: string) => {
      setDrawerLoading(true);
      setDrawerError("");
      try {
        const detail = await financeService.getEnrollmentDetail(enrollmentId);
        setDrawerDetail(detail);
        setBasePriceInput(String(detail.basePrice));
        setDiscountInput(String(detail.discountAmount));
        setDiscountReasonInput(detail.discountReason ?? "");
        setDueDateInput(detail.nextDueDate ?? "");
      } catch (err) {
        setDrawerError(formatApiError(err, locale));
      } finally {
        setDrawerLoading(false);
      }
    },
    [locale]
  );

  if (user?.role === "student") {
    return <StudentFinanceView />;
  }
  if (user?.role === "mentor") {
    return <MentorEarningsView />;
  }

  const openDrawer = (enrollmentId: string) => {
    setActiveEnrollmentId(enrollmentId);
    setEditingDiscount(false);
    setEditingPaymentId(null);
    setPayAmount("");
    setPayNote("");
    setPayReceiptFile(null);
    setPayError("");
    setDiscountError("");
    void loadDrawerDetail(enrollmentId);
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
    const csvRows = rows.map((enr) => [
      locale === "ar" ? enr.student.nameAr : enr.student.name,
      locale === "ar" ? enr.cohort.nameAr : enr.cohort.name,
      locale === "ar" ? enr.mentor.nameAr : enr.mentor.name,
      t.studentStatus[enr.status],
      enr.basePrice,
      enr.discountAmount,
      enr.totalPaid,
      enr.remaining,
      enr.nextDueDate ?? "",
    ]);
    exportToCsv(
      `codiz-finance-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      csvRows
    );
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPayError("");
    if (file.size > MAX_RECEIPT_BYTES) {
      setPayError(
        locale === "ar"
          ? "حجم الملف أكبر من الحد المسموح (5 ميجابايت)."
          : "File size exceeds the 5 MB limit."
      );
      return;
    }
    setPayReceiptFile(file);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEnrollmentId) return;
    setPayError("");
    const numericAmount = Number(payAmount);
    if (!numericAmount || numericAmount <= 0) return;

    setPaySubmitting(true);
    try {
      await financeService.recordPayment(activeEnrollmentId, {
        amount: numericAmount,
        date: payDate,
        method: payMethod,
        note: payNote,
        receiptFile: payReceiptFile,
      });
      setPayAmount("");
      setPayNote("");
      setPayReceiptFile(null);
      toast.success(
        locale === "ar"
          ? "تم تسجيل الدفعة بنجاح."
          : "Payment recorded successfully."
      );
      await Promise.all([
        loadDrawerDetail(activeEnrollmentId),
        loadFinanceData(),
      ]);
    } catch (err) {
      setPayError(formatApiError(err, locale));
    } finally {
      setPaySubmitting(false);
    }
  };

  const handleSaveDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEnrollmentId || !drawerDetail) return;
    setDiscountError("");
    setDiscountSubmitting(true);
    try {
      const nextBasePrice = Math.max(0, Number(basePriceInput) || 0);
      await financeService.updateDiscount(activeEnrollmentId, {
        ...(nextBasePrice !== drawerDetail.basePrice
          ? { basePrice: nextBasePrice }
          : {}),
        discountAmount: Math.max(0, Number(discountInput) || 0),
        discountReason: discountReasonInput.trim() || null,
      });
      setEditingDiscount(false);
      toast.success(
        locale === "ar"
          ? "تم تحديث السعر والخصم بنجاح."
          : "Fee and discount updated."
      );
      await Promise.all([
        loadDrawerDetail(activeEnrollmentId),
        loadFinanceData(),
      ]);
    } catch (err) {
      setDiscountError(formatApiError(err, locale));
    } finally {
      setDiscountSubmitting(false);
    }
  };

  const handleDueDateChange = async (value: string) => {
    setDueDateInput(value);
    if (!activeEnrollmentId) return;
    try {
      await financeService.updateDueDate(
        activeEnrollmentId,
        value.trim() ? value : null
      );
      toast.success(
        locale === "ar"
          ? "تم تحديث تاريخ القسط القادم."
          : "Next due date updated."
      );
      await Promise.all([
        loadDrawerDetail(activeEnrollmentId),
        loadFinanceData(),
      ]);
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  const handleEditPayment = async (
    e: React.FormEvent,
    paymentId: string
  ) => {
    e.preventDefault();
    if (!activeEnrollmentId) return;
    setEditPaySubmitting(true);
    try {
      await financeService.updatePayment(activeEnrollmentId, paymentId, {
        amount: Number(editPayAmount) || undefined,
        note: editPayNote.trim() || null,
      });
      setEditingPaymentId(null);
      toast.success(
        locale === "ar" ? "تم تحديث الدفعة بنجاح." : "Payment updated."
      );
      await Promise.all([
        loadDrawerDetail(activeEnrollmentId),
        loadFinanceData(),
      ]);
    } catch (err) {
      toast.error(formatApiError(err, locale));
    } finally {
      setEditPaySubmitting(false);
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    if (!activeEnrollmentId || !window.confirm(t.common.confirmDelete)) return;
    try {
      await financeService.deletePayment(activeEnrollmentId, paymentId);
      toast.success(
        locale === "ar" ? "تم حذف الدفعة بنجاح." : "Payment deleted."
      );
      await Promise.all([
        loadDrawerDetail(activeEnrollmentId),
        loadFinanceData(),
      ]);
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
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
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {t.modules.finance.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.finance.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && financeTab === "students" && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportFinanceCsv}
              disabled={rows.length === 0}
            >
              <Download className="h-4 w-4" />
              <span>{t.common.exportCsv}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Admin Finance Tabs */}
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
          <button
            type="button"
            onClick={() => setFinanceTab("accounts")}
            className={cn(
              "cursor-pointer border-b-2 px-4 py-2.5 text-sm font-semibold transition",
              financeTab === "accounts"
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            {t.payouts.tabCompanyAccounts}
          </button>
        </div>
      )}

      {isAdmin && financeTab === "accounts" ? (
        <CompanyAccountsPanel />
      ) : isAdmin && financeTab === "payouts" ? (
        <MentorPayoutsPanel />
      ) : (
        <>
          {/* Unified Hairline KPI Strip */}
          <Card className="overflow-hidden">
            <div className="grid grid-cols-2 divide-y divide-slate-100 lg:grid-cols-4 lg:divide-x lg:divide-y-0 rtl:lg:divide-x-reverse">
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t.modules.finance.kpi.netRevenue}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {formatCurrency(summary.netExpected, locale)}
                </p>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500">
                    {t.modules.finance.kpi.collected}
                  </p>
                  <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                    {summary.collectionRate}%
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
                  {formatCurrency(summary.totalCollected, locale)}
                </p>
              </div>

              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t.modules.finance.kpi.remaining}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {formatCurrency(summary.totalRemaining, locale)}
                </p>
              </div>

              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t.modules.finance.kpi.discounts}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-700 tabular-nums">
                  {formatCurrency(summary.totalDiscounts, locale)}
                </p>
              </div>
            </div>
          </Card>

          {/* Filters */}
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="inline-flex w-fit items-center rounded-xl border border-[#e4dff0] bg-white p-1">
              {statusTabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition",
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

          {loadError && (
            <InlineAlert
              message={loadError}
              onRetry={() => void loadFinanceData()}
              retryLabel={t.common.retry}
            />
          )}

          {/* Ledger Table */}
          <Card className="overflow-hidden">
            {loading ? (
              <TableSkeleton rows={5} cols={7} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
                      <th className="px-5 py-3 text-start">
                        {t.modules.finance.table.student}
                      </th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.finance.table.cohort}
                      </th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.finance.table.courseFee}
                      </th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.finance.table.discount}
                      </th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.finance.table.paid}
                      </th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.finance.table.remaining}
                      </th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.finance.table.status}
                      </th>
                      <th className="px-5 py-3 text-end">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-5 py-12 text-center text-sm text-slate-500"
                        >
                          {t.common.noResults}
                        </td>
                      </tr>
                    ) : (
                      rows.map((enr) => {
                        const statusVariant =
                          enr.paymentStatus === "paid"
                            ? "success"
                            : enr.paymentStatus === "partial"
                              ? "warning"
                              : "danger";

                        return (
                          <tr
                            key={enr.id}
                            onClick={() => openDrawer(enr.id)}
                            className="cursor-pointer transition-colors hover:bg-brand-50/20"
                          >
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-900">
                                {locale === "ar"
                                  ? enr.student.nameAr
                                  : enr.student.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {enr.student.email}
                              </p>
                            </td>

                            <td className="px-4 py-4">
                              <p className="text-slate-800">
                                {locale === "ar"
                                  ? enr.cohort.nameAr
                                  : enr.cohort.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {locale === "ar"
                                  ? enr.mentor.nameAr
                                  : enr.mentor.name}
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

                            <td className="px-4 py-4 font-semibold text-slate-900 tabular-nums">
                              {formatCurrency(enr.totalPaid, locale)}
                            </td>

                            <td className="px-4 py-4 font-bold text-slate-900 tabular-nums">
                              {formatCurrency(enr.remaining, locale)}
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {enr.netPrice === 0 ? (
                                  <Badge variant="success" dot>
                                    {t.modules.students.form.freeBadge}
                                  </Badge>
                                ) : (
                                  <Badge variant={statusVariant} dot>
                                    {t.modules.finance.status[enr.paymentStatus]}
                                  </Badge>
                                )}
                                {enr.isOverdue && (
                                  <Badge variant="danger" dot>
                                    {t.student360.overdue}
                                  </Badge>
                                )}
                              </div>
                              {enr.nextDueDate && enr.remaining > 0 && (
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
                                {isAdmin && enr.remaining > 0 && (
                                  <>
                                    {enr.student.phone && (
                                      <a
                                        href={buildWhatsAppReminderUrl({
                                          phone: enr.student.phone,
                                          studentName:
                                            locale === "ar"
                                              ? enr.student.nameAr
                                              : enr.student.name,
                                          cohortName:
                                            locale === "ar"
                                              ? enr.cohort.nameAr
                                              : enr.cohort.name,
                                          remainingFormatted: formatCurrency(
                                            enr.remaining,
                                            locale
                                          ),
                                          dueDate: enr.nextDueDate ?? undefined,
                                          locale,
                                        })}
                                        target="_blank"
                                        rel="noreferrer"
                                        title={t.student360.whatsappRemind}
                                        className="inline-flex items-center justify-center rounded-xl bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-100"
                                      >
                                        <MessageCircle className="h-4 w-4" />
                                      </a>
                                    )}
                                    <Button
                                      size="sm"
                                      onClick={() => openDrawer(enr.id)}
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                      <span>
                                        {t.modules.finance.actions.addPayment}
                                      </span>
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
            )}
          </Card>

          {/* Student Financial Ledger Drawer */}
          <Drawer
            open={Boolean(activeEnrollmentId)}
            onClose={() => {
              setActiveEnrollmentId(null);
              setDrawerDetail(null);
            }}
            title={
              drawerDetail
                ? locale === "ar"
                  ? drawerDetail.student.nameAr
                  : drawerDetail.student.name
                : t.modules.finance.drawer.title
            }
            subtitle={
              drawerDetail
                ? `${locale === "ar" ? drawerDetail.cohort.nameAr : drawerDetail.cohort.name} · ${drawerDetail.student.email}`
                : undefined
            }
          >
            {drawerLoading ? (
              <TableSkeleton rows={5} cols={2} />
            ) : drawerError ? (
              <InlineAlert
                message={drawerError}
                onRetry={() =>
                  activeEnrollmentId && void loadDrawerDetail(activeEnrollmentId)
                }
                retryLabel={t.common.retry}
              />
            ) : drawerDetail ? (
              <div className="space-y-6">
                {/* Summary Breakdown */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        {t.modules.finance.table.courseFee}
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                        {formatCurrency(drawerDetail.basePrice, locale)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        {t.modules.finance.drawer.netFee}
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                        {formatCurrency(drawerDetail.netPrice, locale)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        {t.modules.finance.table.paid}
                      </p>
                      <p className="mt-1 text-sm font-bold text-emerald-700 tabular-nums">
                        {formatCurrency(drawerDetail.totalPaid, locale)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        {t.modules.finance.table.remaining}
                      </p>
                      <p className="mt-1 text-sm font-bold text-brand-800 tabular-nums">
                        {formatCurrency(drawerDetail.remaining, locale)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-brand-700 transition-all"
                      style={{ width: `${drawerDetail.percentPaid}%` }}
                    />
                  </div>

                  {/* Next Due Date Row */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>{t.student360.nextDueDate}:</span>
                      <Input
                        type="date"
                        value={dueDateInput}
                        onChange={(e) => void handleDueDateChange(e.target.value)}
                        className="h-7 w-36 py-0.5 text-xs"
                      />
                      {drawerDetail.isOverdue && (
                        <Badge variant="danger" dot>
                          {t.student360.overdue}
                        </Badge>
                      )}
                    </div>

                    {drawerDetail.remaining > 0 && drawerDetail.student.phone && (
                      <a
                        href={buildWhatsAppReminderUrl({
                          phone: drawerDetail.student.phone,
                          studentName:
                            locale === "ar"
                              ? drawerDetail.student.nameAr
                              : drawerDetail.student.name,
                          cohortName:
                            locale === "ar"
                              ? drawerDetail.cohort.nameAr
                              : drawerDetail.cohort.name,
                          remainingFormatted: formatCurrency(
                            drawerDetail.remaining,
                            locale
                          ),
                          dueDate: drawerDetail.nextDueDate ?? undefined,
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
                      {drawerDetail.discountAmount > 0 ? (
                        <span className="font-semibold text-emerald-700 tabular-nums">
                          -{formatCurrency(drawerDetail.discountAmount, locale)}
                          {drawerDetail.discountReason
                            ? ` (${drawerDetail.discountReason})`
                            : ""}
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          {t.modules.finance.drawer.noDiscount}
                        </span>
                      )}
                    </div>

                    {!editingDiscount && (
                      <button
                        onClick={() => {
                          setDiscountError("");
                          setEditingDiscount(true);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>{t.modules.finance.actions.editDiscount}</span>
                      </button>
                    )}
                  </div>

                  {editingDiscount && (
                    <form
                      onSubmit={handleSaveDiscount}
                      className="mt-3 space-y-2.5 border-t border-slate-200/80 pt-3"
                    >
                      {discountError && <InlineAlert message={discountError} />}
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-600">
                          {t.modules.students.form.customCourseFee}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const fee = Math.max(0, Number(basePriceInput) || 0);
                            setDiscountInput(String(fee));
                            setDiscountReasonInput(
                              t.modules.students.form.freeSeatReason
                            );
                          }}
                          className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          {t.modules.students.form.freeSeat100}
                        </button>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        value={basePriceInput}
                        onChange={(e) => setBasePriceInput(e.target.value)}
                        placeholder={String(drawerDetail.basePrice)}
                      />
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <Input
                          type="number"
                          min={0}
                          max={Math.max(0, Number(basePriceInput) || 0)}
                          value={discountInput}
                          onChange={(e) => setDiscountInput(e.target.value)}
                          placeholder="0"
                        />
                        <Input
                          value={discountReasonInput}
                          onChange={(e) => setDiscountReasonInput(e.target.value)}
                          placeholder={t.modules.students.form.discountReason}
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setEditingDiscount(false)}
                          disabled={discountSubmitting}
                        >
                          {t.common.cancel}
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          disabled={discountSubmitting}
                        >
                          {discountSubmitting
                            ? t.common.saving
                            : t.modules.finance.actions.saveDiscount}
                        </Button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Record New Payment Form (Admin only) */}
                <form
                  onSubmit={handleRecordPayment}
                  className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    {t.modules.finance.drawer.recordPaymentTitle}
                  </h3>

                  {payError && <InlineAlert message={payError} />}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        {t.modules.finance.drawer.amountLabel}
                      </label>
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        placeholder={String(drawerDetail.remaining || 1000)}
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
                        <option value="cash">
                          {t.modules.finance.methods.cash}
                        </option>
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
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 transition hover:border-brand-400 hover:bg-brand-50/30">
                      <span className="flex items-center gap-2 truncate">
                        <Upload className="h-4 w-4 shrink-0 text-slate-400" />
                        <span className="truncate">
                          {payReceiptFile?.name ??
                            t.modules.finance.drawer.receiptDropHint}
                        </span>
                      </span>
                      {payReceiptFile && (
                        <Badge variant="success">
                          {t.modules.finance.drawer.receiptAttached}
                        </Badge>
                      )}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        onChange={handleReceiptUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={paySubmitting}
                  >
                    {paySubmitting
                      ? t.common.saving
                      : t.modules.finance.drawer.submitPayment}
                  </Button>
                </form>

                {/* Payment History */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <ReceiptText className="h-4 w-4 text-slate-400" />
                      <span>{t.modules.finance.drawer.historyTitle}</span>
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {drawerDetail.payments.length}
                    </span>
                  </div>

                  {drawerDetail.payments.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/50 py-8 text-center text-xs text-slate-500">
                      {t.modules.finance.drawer.noPayments}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                      {drawerDetail.payments.map((payment) => {
                        const isEditingThis = editingPaymentId === payment.id;
                        return (
                          <div
                            key={payment.id}
                            className="space-y-2.5 px-4 py-3.5"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-slate-900 tabular-nums">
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
                                    <span>
                                      {t.modules.finance.actions.viewReceipt}
                                    </span>
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    {t.modules.finance.actions.noReceipt}
                                  </span>
                                )}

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
                                  onClick={() =>
                                    void handleDeletePayment(payment.id)
                                  }
                                  title={t.common.delete}
                                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {isEditingThis && (
                              <form
                                onSubmit={(e) =>
                                  void handleEditPayment(e, payment.id)
                                }
                                className="grid gap-2 border-t border-slate-100 pt-2.5 sm:grid-cols-2"
                              >
                                <Input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  value={editPayAmount}
                                  onChange={(e) =>
                                    setEditPayAmount(e.target.value)
                                  }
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
                                    disabled={editPaySubmitting}
                                  >
                                    {t.common.cancel}
                                  </Button>
                                  <Button
                                    type="submit"
                                    size="sm"
                                    disabled={editPaySubmitting}
                                  >
                                    {editPaySubmitting
                                      ? t.common.saving
                                      : t.common.save}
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
            ) : null}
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
