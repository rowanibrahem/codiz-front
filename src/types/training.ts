import type {
  AttendanceStatus,
  Cohort,
  PaymentMethod,
  StudentStatus,
  TaskPriority,
  TaskStatus,
  Track,
  User,
} from "@/types";

export type PaymentStatus = "paid" | "partial" | "unpaid";

export interface FinanceSummary {
  basePrice: number;
  discountAmount: number;
  discountReason?: string | null;
  netPrice: number;
  totalPaid: number;
  remaining: number;
  percentPaid: number;
  paymentStatus: PaymentStatus;
  isOverdue: boolean;
}

export interface CohortWithStats extends Cohort {
  createdAt?: string;
  updatedAt?: string;
  track: Track;
  mentor: User;
  studentsCount: number;
  totalNet: number;
  totalCollected: number;
  collectionPercent: number;
}

export interface MentorWithStats extends User {
  cohortsCount: number;
  studentsCount: number;
}

export interface StudentListItem {
  enrollmentId: string;
  student: User;
  cohort: Cohort;
  track: Track;
  mentor: User;
  status: StudentStatus;
  nextDueDate?: string | null;
  financeSummary: FinanceSummary;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProfilePaymentItem {
  id: string;
  enrollmentId: string;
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

export interface ProfileSessionItem {
  id: string;
  cohortId: string;
  title: string;
  titleAr: string;
  date: string;
  recordingUrl?: string | null;
  materialsUrl?: string | null;
  attendanceStatus?: AttendanceStatus | null;
  feedback?: string | null;
  rating?: number | null;
}

export interface ProfileTaskItem {
  id: string;
  code: string;
  cohortId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  labels: string[];
  dueDate: string;
  submissionUrl?: string | null;
  needsChanges: boolean;
  createdAt?: string;
}

export interface Student360Profile {
  student: User;
  enrollment: {
    id: string;
    studentId: string;
    cohortId: string;
    mentorId: string;
    status: StudentStatus;
    basePrice: number;
    discountAmount: number;
    discountReason?: string | null;
    nextDueDate?: string | null;
    createdAt?: string;
    updatedAt?: string;
  };
  cohort: Cohort;
  track: Track;
  mentor: User;
  financeSummary: FinanceSummary;
  payments: ProfilePaymentItem[];
  attendanceSummary: {
    rate: number;
    totalSessions: number;
    present: number;
    late: number;
    excused: number;
    absent: number;
  };
  sessions: ProfileSessionItem[];
  tasks: ProfileTaskItem[];
}
