"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, Card, Input } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { financeService } from "@/services/finance-service";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CompanyAccountsResponse } from "@/types/finance";

export function CompanyAccountsPanel() {
  const { t, locale } = useI18n();
  const toast = useToast();

  const [data, setData] = useState<CompanyAccountsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await financeService.getCompanyAccounts();
      setData(res);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const handleAddExpense = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    const parsedAmount = Number(amount);
    if (!description.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await financeService.createExpense({
        description: description.trim(),
        amount: parsedAmount,
        date,
      });
      setData((prev) => ({
        summary: res.summary,
        expenses: [res.expense, ...(prev?.expenses ?? [])],
      }));
      setDescription("");
      setAmount("");
      setDate(new Date().toISOString().slice(0, 10));
      setAddOpen(false);
      toast.success(
        locale === "ar" ? "تم إضافة المصروف بنجاح." : "Expense recorded."
      );
    } catch (err) {
      setFormError(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      const res = await financeService.deleteExpense(expenseId);
      setData((prev) => ({
        summary: res.summary,
        expenses: (prev?.expenses ?? []).filter((e) => e.id !== expenseId),
      }));
      toast.success(
        locale === "ar" ? "تم حذف المصروف بنجاح." : "Expense deleted."
      );
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  if (loading) {
    return (
      <Card className="overflow-hidden">
        <TableSkeleton rows={4} cols={4} />
      </Card>
    );
  }

  if (loadError) {
    return (
      <InlineAlert
        message={loadError}
        onRetry={() => void loadAccounts()}
        retryLabel={t.common.retry}
      />
    );
  }

  const totals = data?.summary ?? {
    collected: 0,
    mentorShare: 0,
    expenses: 0,
    cashAfterExpenses: 0,
    netProfit: 0,
  };
  const expenses = data?.expenses ?? [];

  const summaryItems = [
    { label: t.accounts.collected, value: totals.collected, color: "text-slate-900" },
    { label: t.accounts.mentorShare, value: totals.mentorShare, color: "text-amber-700" },
    { label: t.accounts.expenses, value: totals.expenses, color: "text-rose-700" },
    {
      label: t.accounts.cashAfterExpenses,
      value: totals.cashAfterExpenses,
      color: "text-slate-900",
    },
    { label: t.accounts.netProfit, value: totals.netProfit, color: "text-emerald-700" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{t.accounts.title}</h2>
        <p className="mt-1 text-sm text-slate-500">{t.accounts.subtitle}</p>
      </div>

      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 divide-y divide-slate-100 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-y-0 rtl:lg:divide-x-reverse">
          {summaryItems.map((item) => (
            <div className="p-5" key={item.label}>
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className={`mt-2 text-xl font-bold tabular-nums ${item.color}`}>
                {formatCurrency(item.value, locale)}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={() => {
            setFormError("");
            setAddOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>{t.accounts.addExpense}</span>
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">
            {t.accounts.expenseHistory}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3 text-start">{t.accounts.expenseDescription}</th>
                <th className="px-4 py-3 text-start">{t.accounts.expenseDate}</th>
                <th className="px-4 py-3 text-start">{t.accounts.expenseAmount}</th>
                <th className="px-5 py-3 text-end">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    {t.accounts.noExpenses}
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr className="hover:bg-brand-50/20" key={expense.id}>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {expense.description}
                    </td>
                    <td className="px-4 py-4 text-slate-600 tabular-nums">
                      {formatDate(expense.date, locale)}
                    </td>
                    <td className="px-4 py-4 font-semibold text-rose-700 tabular-nums">
                      {formatCurrency(expense.amount, locale)}
                    </td>
                    <td className="px-5 py-4 text-end">
                      <button
                        type="button"
                        onClick={() => void handleDeleteExpense(expense.id)}
                        title={t.common.delete}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={t.accounts.addExpense}
      >
        <form onSubmit={handleAddExpense} className="space-y-4">
          {formError && <InlineAlert message={formError} />}

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.accounts.expenseDescription}
            </label>
            <Input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t.accounts.expenseDescriptionPlaceholder}
              required
            />
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.accounts.expenseAmount}
              </label>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.accounts.expenseDate}
              </label>
              <Input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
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
              {submitting ? t.common.saving : t.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
