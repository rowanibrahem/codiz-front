export type Role = "admin" | "mentor" | "student";

export interface User {
  id: string;
  name: string;
  nameAr: string;
  email: string;
  role: Role;
  phone?: string | null;
  specialty?: string | null;
  specialtyAr?: string | null;
  cohortId?: string | null;
  avatarInitials: string;
  mustChangePassword?: boolean;
  createdAt?: string;
}

export interface MentorProfile {
  id: string;
  name: string;
  nameAr: string;
  email: string;
  phone: string;
  specialty: string;
  specialtyAr: string;
  initialPassword?: string;
  avatarInitials: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  nameAr: string;
  email: string;
  phone: string;
  initialPassword?: string;
  avatarInitials: string;
  joinedAt: string;
}

export type StudentStatus = "active" | "frozen" | "dropped" | "graduated";

export interface Track {
  id: string;
  name: string;
  nameAr: string;
  code: string;
}

export interface Cohort {
  id: string;
  trackId: string;
  name: string;
  nameAr: string;
  mentorId: string;
  basePrice: number;
  startDate: string;
  endDate: string;
  status: "active" | "upcoming" | "completed";
}

export type PaymentMethod = "instapay" | "vodafone_cash" | "cash" | "bank_transfer";

export interface PaymentRecord {
  id: string;
  studentId: string;
  cohortId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  receiptUrl?: string;
  receiptName?: string;
  note?: string;
}

export interface StudentEnrollment {
  id: string;
  studentId: string;
  cohortId: string;
  mentorId: string;
  status: StudentStatus;
  basePrice: number;
  discountAmount: number;
  discountReason?: string;
  nextDueDate?: string;
  payments: PaymentRecord[];
}

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface SessionAttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
  feedback?: string;
  rating?: 1 | 2 | 3 | 4 | 5;
}

export interface TrainingSession {
  id: string;
  cohortId: string;
  title: string;
  titleAr: string;
  date: string;
  recordingUrl?: string;
  materialsUrl?: string;
  attendance: SessionAttendanceRecord[];
}

export type TaskStatus =
  | "backlog"
  | "todo"
  | "in_progress"
  | "in_review"
  | "done";

export type TaskPriority = "low" | "medium" | "high";

export interface TaskComment {
  id: string;
  authorId: string;
  authorName: string;
  authorNameAr: string;
  authorRole: Role;
  body: string;
  createdAt: string;
  isReviewDecision?: "approved" | "changes_requested";
}

export interface TaskItem {
  id: string;
  code: string;
  cohortId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  labels: string[];
  assigneeIds: string[];
  createdBy: string;
  dueDate: string;
  submissionUrl?: string;
  needsChanges?: boolean;
  comments: TaskComment[];
}

export interface Announcement {
  id: string;
  cohortId: string; // "all" or specific cohortId
  title: string;
  body: string;
  authorName: string;
  authorNameAr: string;
  authorRole: Role;
  createdAt: string;
}

export type PayoutType = "fixed" | "per_session";

export interface MentorPayout {
  id: string;
  mentorId: string;
  cohortId: string;
  type: PayoutType;
  agreedAmount: number;
  paidAmount: number;
  lastPaidDate?: string;
  note?: string;
}

export interface FinanceExpense {
  id: string;
  description: string;
  amount: number;
  date: string;
}
