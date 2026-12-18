import type {
  Cohort,
  FinanceExpense,
  PaymentMethod,
  PayoutType,
  StudentStatus,
  User,
} from "@/types";
import type { FinanceSummary, PaymentStatus } from "@/types/training";

export interface FinanceKpiSummary {
  netExpected: number;
  totalCollected: number;
  totalRemaining: number;
  totalDiscounts: number;
  collectionRate: number;
  overdueCount: number;
}

export interface FinancePaymentItem {
  id: string;
  enrollmentId?: string;
  studentId: string;
  cohortId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  receiptUrl?: string | null;
  receiptName?: string | null;
  note?: string | null;
  createdAt?: string;
}

export interface FinanceEnrollmentRow {
  id: string;
  status: StudentStatus;
  student: User;
  cohort: Cohort;
  mentor: User;
  basePrice: number;
  discountAmount: number;
  discountReason?: string | null;
  nextDueDate?: string | null;
  netPrice: number;
  totalPaid: number;
  remaining: number;
  percentPaid: number;
  paymentStatus: PaymentStatus;
  isOverdue: boolean;
  paymentsCount?: number;
}

export interface FinanceEnrollmentDetail extends FinanceEnrollmentRow {
  payments: FinancePaymentItem[];
}

export interface StudentBillingResponse {
  enrollmentId: string;
  status: StudentStatus;
  cohort: Cohort;
  mentor: User;
  basePrice: number;
  discountAmount: number;
  discountReason?: string | null;
  nextDueDate?: string | null;
  netPrice: number;
  totalPaid: number;
  remaining: number;
  percentPaid: number;
  paymentStatus: PaymentStatus;
  isOverdue: boolean;
  payments: FinancePaymentItem[];
}

export interface MentorEarningsResponse {
  mentorShare: number;
  totalStudentsCollected: number;
  sharePercentage: number;
  studentsCount: number;
}

export interface MentorPayoutItem {
  id: string;
  mentorId: string;
  cohortId: string;
  mentor?: User;
  cohort?: Cohort;
  type: PayoutType;
  agreedAmount: number;
  paidAmount: number;
  remaining: number;
  lastPaidDate?: string | null;
  note?: string | null;
}

export interface MentorPayoutsResponse {
  summary: {
    studentCollected: number;
    totalMentorPaid: number;
    totalMentorRemaining: number;
    netProfit: number;
  };
  payouts: MentorPayoutItem[];
}

export interface CompanyAccountsSummary {
  collected: number;
  mentorShare: number;
  expenses: number;
  cashAfterExpenses: number;
  netProfit: number;
}

export interface CompanyAccountsResponse {
  summary: CompanyAccountsSummary;
  expenses: FinanceExpense[];
}

export interface PaymentMutationResponse {
  payment?: FinancePaymentItem;
  message?: string;
  financeSummary?: FinanceSummary;
}
