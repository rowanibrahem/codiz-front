import { apiFetch } from "@/lib/api-client";
import type { FinanceExpense, PaymentMethod, PayoutType } from "@/types";
import type {
  CompanyAccountsResponse,
  CompanyAccountsSummary,
  FinanceEnrollmentDetail,
  FinanceEnrollmentRow,
  FinanceKpiSummary,
  MentorEarningsResponse,
  MentorPayoutItem,
  MentorPayoutsResponse,
  PaymentMutationResponse,
  StudentBillingResponse,
} from "@/types/finance";

function buildQuery(params: Record<string, string | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && v !== "all") sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const financeService = {
  getSummary() {
    return apiFetch<FinanceKpiSummary>("/api/v1/finance/summary");
  },

  async listEnrollments(filters?: {
    search?: string;
    cohortId?: string;
    status?: string;
  }): Promise<FinanceEnrollmentRow[]> {
    const qs = buildQuery({
      search: filters?.search?.trim(),
      cohortId: filters?.cohortId,
      status: filters?.status,
    });
    const data = await apiFetch<{ enrollments: FinanceEnrollmentRow[] }>(
      `/api/v1/finance/enrollments${qs}`
    );
    return data.enrollments;
  },

  async getEnrollmentDetail(
    enrollmentId: string
  ): Promise<FinanceEnrollmentDetail> {
    const data = await apiFetch<
      FinanceEnrollmentDetail | { enrollment: FinanceEnrollmentDetail }
    >(`/api/v1/finance/enrollments/${enrollmentId}`);
    return "enrollment" in data ? data.enrollment : data;
  },

  updateDiscount(
    enrollmentId: string,
    payload: {
      basePrice?: number;
      discountAmount: number;
      discountReason?: string | null;
    }
  ) {
    return apiFetch<unknown>(
      `/api/v1/finance/enrollments/${enrollmentId}/discount`,
      {
        method: "PATCH",
        body: payload,
      }
    );
  },

  updateDueDate(enrollmentId: string, nextDueDate: string | null) {
    return apiFetch<unknown>(
      `/api/v1/finance/enrollments/${enrollmentId}/due-date`,
      {
        method: "PATCH",
        body: { nextDueDate },
      }
    );
  },

  recordPayment(
    enrollmentId: string,
    payload: {
      amount: number;
      date: string;
      method: PaymentMethod;
      note?: string;
      receiptFile?: File | null;
    }
  ) {
    if (payload.receiptFile) {
      const form = new FormData();
      form.append("amount", String(payload.amount));
      form.append("date", payload.date);
      form.append("method", payload.method);
      if (payload.note?.trim()) form.append("note", payload.note.trim());
      form.append("receipt", payload.receiptFile);

      return apiFetch<PaymentMutationResponse>(
        `/api/v1/finance/enrollments/${enrollmentId}/payments`,
        {
          method: "POST",
          body: form,
        }
      );
    }

    return apiFetch<PaymentMutationResponse>(
      `/api/v1/finance/enrollments/${enrollmentId}/payments`,
      {
        method: "POST",
        body: {
          amount: payload.amount,
          date: payload.date,
          method: payload.method,
          note: payload.note?.trim() || undefined,
        },
      }
    );
  },

  updatePayment(
    enrollmentId: string,
    paymentId: string,
    payload: {
      amount?: number;
      date?: string;
      method?: PaymentMethod;
      note?: string | null;
      receiptFile?: File | null;
    }
  ) {
    if (payload.receiptFile) {
      const form = new FormData();
      if (payload.amount !== undefined) form.append("amount", String(payload.amount));
      if (payload.date !== undefined) form.append("date", payload.date);
      if (payload.method !== undefined) form.append("method", payload.method);
      if (payload.note !== undefined && payload.note !== null) {
        form.append("note", payload.note);
      }
      form.append("receipt", payload.receiptFile);

      return apiFetch<PaymentMutationResponse>(
        `/api/v1/finance/enrollments/${enrollmentId}/payments/${paymentId}`,
        {
          method: "PATCH",
          body: form,
        }
      );
    }

    return apiFetch<PaymentMutationResponse>(
      `/api/v1/finance/enrollments/${enrollmentId}/payments/${paymentId}`,
      {
        method: "PATCH",
        body: {
          ...(payload.amount !== undefined ? { amount: payload.amount } : {}),
          ...(payload.date !== undefined ? { date: payload.date } : {}),
          ...(payload.method !== undefined ? { method: payload.method } : {}),
          ...(payload.note !== undefined ? { note: payload.note } : {}),
        },
      }
    );
  },

  deletePayment(enrollmentId: string, paymentId: string) {
    return apiFetch<PaymentMutationResponse>(
      `/api/v1/finance/enrollments/${enrollmentId}/payments/${paymentId}`,
      {
        method: "DELETE",
      }
    );
  },

  getMyBilling() {
    return apiFetch<StudentBillingResponse>("/api/v1/finance/my-billing");
  },

  getMyEarnings() {
    return apiFetch<MentorEarningsResponse>("/api/v1/finance/my-earnings");
  },

  getMentorPayouts() {
    return apiFetch<MentorPayoutsResponse>("/api/v1/finance/mentor-payouts");
  },

  createMentorPayout(payload: {
    mentorId: string;
    cohortId: string;
    type: PayoutType;
    agreedAmount: number;
    paidAmount?: number;
    note?: string;
  }) {
    return apiFetch<{ payout: MentorPayoutItem }>(
      "/api/v1/finance/mentor-payouts",
      {
        method: "POST",
        body: payload,
      }
    );
  },

  payMentorPayout(id: string, payload: { amount: number; note?: string }) {
    return apiFetch<{ payout: MentorPayoutItem }>(
      `/api/v1/finance/mentor-payouts/${id}/pay`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  deleteMentorPayout(id: string) {
    return apiFetch<{ message: string; id: string }>(
      `/api/v1/finance/mentor-payouts/${id}`,
      {
        method: "DELETE",
      }
    );
  },

  getCompanyAccounts() {
    return apiFetch<CompanyAccountsResponse>("/api/v1/finance/company-accounts");
  },

  createExpense(payload: { description: string; amount: number; date: string }) {
    return apiFetch<{ expense: FinanceExpense; summary: CompanyAccountsSummary }>(
      "/api/v1/finance/expenses",
      {
        method: "POST",
        body: payload,
      }
    );
  },

  deleteExpense(id: string) {
    return apiFetch<{ message: string; summary: CompanyAccountsSummary }>(
      `/api/v1/finance/expenses/${id}`,
      {
        method: "DELETE",
      }
    );
  },
};
