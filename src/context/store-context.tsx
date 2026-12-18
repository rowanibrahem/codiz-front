"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  MOCK_ANNOUNCEMENTS,
  MOCK_COHORTS,
  MOCK_ENROLLMENTS,
  MOCK_MENTOR_PAYOUTS,
  MOCK_MENTORS,
  MOCK_SESSIONS,
  MOCK_STUDENTS,
  MOCK_TASKS,
  MOCK_TRACKS,
} from "@/data/mock-data";
import type {
  Announcement,
  Cohort,
  FinanceExpense,
  MentorPayout,
  MentorProfile,
  PaymentMethod,
  PaymentRecord,
  PayoutType,
  Role,
  SessionAttendanceRecord,
  StudentEnrollment,
  StudentProfile,
  StudentStatus,
  TaskComment,
  TaskItem,
  TaskPriority,
  TaskStatus,
  Track,
  TrainingSession,
} from "@/types";

interface AddMentorInput {
  name: string;
  nameAr: string;
  email: string;
  phone: string;
  specialty: string;
  specialtyAr: string;
  initialPassword: string;
}

interface AddCohortInput {
  trackId: string;
  name: string;
  nameAr: string;
  mentorId: string;
  basePrice: number;
  startDate: string;
  endDate: string;
  status: Cohort["status"];
}

interface AddStudentInput {
  name: string;
  nameAr: string;
  email: string;
  phone: string;
  initialPassword: string;
  cohortId: string;
  mentorId: string;
  discountAmount: number;
  discountReason?: string;
  nextDueDate?: string;
  initialPaymentAmount?: number;
  initialPaymentMethod?: PaymentMethod;
  initialPaymentReceiptUrl?: string;
  initialPaymentReceiptName?: string;
}

interface RecordPaymentInput {
  amount: number;
  date: string;
  method: PaymentMethod;
  receiptUrl?: string;
  receiptName?: string;
  note?: string;
}

interface AddSessionInput {
  cohortId: string;
  title: string;
  titleAr: string;
  date: string;
  recordingUrl?: string;
  materialsUrl?: string;
}

interface AddTaskInput {
  cohortId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  labels: string[];
  assigneeIds: string[];
  createdBy: string;
  dueDate: string;
}

interface AddAnnouncementInput {
  cohortId: string;
  title: string;
  body: string;
  authorName: string;
  authorNameAr: string;
  authorRole: Role;
}

interface AddMentorPayoutInput {
  mentorId: string;
  cohortId: string;
  type: PayoutType;
  agreedAmount: number;
  paidAmount?: number;
  note?: string;
}

interface AddFinanceExpenseInput {
  description: string;
  amount: number;
  date: string;
}

interface StoreContextValue {
  tracks: Track[];
  mentors: MentorProfile[];
  students: StudentProfile[];
  cohorts: Cohort[];
  enrollments: StudentEnrollment[];
  sessions: TrainingSession[];
  tasks: TaskItem[];
  announcements: Announcement[];
  mentorPayouts: MentorPayout[];
  financeExpenses: FinanceExpense[];

  addCohort: (input: AddCohortInput) => void;
  updateCohort: (cohortId: string, patch: Partial<Cohort>) => void;
  deleteCohort: (cohortId: string) => void;

  addMentor: (input: AddMentorInput) => void;
  deleteMentor: (mentorId: string) => void;

  addStudentWithEnrollment: (input: AddStudentInput) => void;
  updateStudent: (studentId: string, patch: Partial<StudentProfile>) => void;
  updateEnrollmentStatus: (enrollmentId: string, status: StudentStatus) => void;
  updateNextDueDate: (enrollmentId: string, nextDueDate?: string) => void;
  assignMentorToEnrollment: (enrollmentId: string, mentorId: string) => void;
  deleteEnrollment: (enrollmentId: string) => void;

  recordPayment: (enrollmentId: string, input: RecordPaymentInput) => void;
  updatePayment: (
    enrollmentId: string,
    paymentId: string,
    patch: Partial<PaymentRecord>
  ) => void;
  deletePayment: (enrollmentId: string, paymentId: string) => void;
  updateDiscount: (
    enrollmentId: string,
    discountAmount: number,
    discountReason?: string
  ) => void;

  addSession: (input: AddSessionInput) => string;
  updateSessionLinks: (
    sessionId: string,
    links: { recordingUrl?: string; materialsUrl?: string }
  ) => void;
  saveSessionAttendance: (
    sessionId: string,
    attendance: SessionAttendanceRecord[]
  ) => void;
  deleteSession: (sessionId: string) => void;

  addTask: (input: AddTaskInput) => void;
  moveTask: (taskId: string, status: TaskStatus, needsChanges?: boolean) => void;
  updateTaskAssignees: (taskId: string, assigneeIds: string[]) => void;
  updateTaskSubmission: (
    taskId: string,
    submissionUrl: string,
    submitForReview?: boolean
  ) => void;
  addTaskComment: (
    taskId: string,
    comment: Omit<TaskComment, "id" | "createdAt">
  ) => void;

  addAnnouncement: (input: AddAnnouncementInput) => void;
  deleteAnnouncement: (id: string) => void;

  addMentorPayout: (input: AddMentorPayoutInput) => void;
  recordMentorPayoutPayment: (payoutId: string, amount: number, note?: string) => void;
  deleteMentorPayout: (payoutId: string) => void;

  addFinanceExpense: (input: AddFinanceExpenseInput) => void;
  deleteFinanceExpense: (expenseId: string) => void;

  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const STORAGE_KEY = "codiz_frontend_store_v2";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [tracks] = useState<Track[]>(MOCK_TRACKS);
  const [mentors, setMentors] = useState<MentorProfile[]>(MOCK_MENTORS);
  const [cohorts, setCohorts] = useState<Cohort[]>(MOCK_COHORTS);
  const [students, setStudents] = useState<StudentProfile[]>(MOCK_STUDENTS);
  const [enrollments, setEnrollments] =
    useState<StudentEnrollment[]>(MOCK_ENROLLMENTS);
  const [sessions, setSessions] = useState<TrainingSession[]>(MOCK_SESSIONS);
  const [tasks, setTasks] = useState<TaskItem[]>(MOCK_TASKS);
  const [announcements, setAnnouncements] =
    useState<Announcement[]>(MOCK_ANNOUNCEMENTS);
  const [mentorPayouts, setMentorPayouts] =
    useState<MentorPayout[]>(MOCK_MENTOR_PAYOUTS);
  const [financeExpenses, setFinanceExpenses] = useState<FinanceExpense[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.mentors)) setMentors(parsed.mentors);
        if (Array.isArray(parsed.cohorts)) setCohorts(parsed.cohorts);
        if (Array.isArray(parsed.students)) setStudents(parsed.students);
        if (Array.isArray(parsed.enrollments)) {
          setEnrollments(
            parsed.enrollments.map((e: StudentEnrollment) => ({
              ...e,
              status: e.status ?? "active",
            }))
          );
        }
        if (Array.isArray(parsed.sessions)) setSessions(parsed.sessions);
        if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
        if (Array.isArray(parsed.announcements))
          setAnnouncements(parsed.announcements);
        if (Array.isArray(parsed.mentorPayouts))
          setMentorPayouts(parsed.mentorPayouts);
        if (Array.isArray(parsed.financeExpenses))
          setFinanceExpenses(parsed.financeExpenses);
      }
    } catch {
      // Ignore invalid cached JSON
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mentors,
          cohorts,
          students,
          enrollments,
          sessions,
          tasks,
          announcements,
          mentorPayouts,
          financeExpenses,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    mentors,
    cohorts,
    students,
    enrollments,
    sessions,
    tasks,
    announcements,
    mentorPayouts,
    financeExpenses,
    hydrated,
  ]);

  // Cohorts
  const addCohort = (input: AddCohortInput) => {
    const newCohort: Cohort = { id: `coh-${Date.now()}`, ...input };
    setCohorts((prev) => [newCohort, ...prev]);
  };

  const updateCohort = (cohortId: string, patch: Partial<Cohort>) => {
    setCohorts((prev) =>
      prev.map((c) => (c.id === cohortId ? { ...c, ...patch } : c))
    );
    if (patch.basePrice !== undefined) {
      setEnrollments((prev) =>
        prev.map((e) =>
          e.cohortId === cohortId ? { ...e, basePrice: patch.basePrice! } : e
        )
      );
    }
  };

  const deleteCohort = (cohortId: string) => {
    setCohorts((prev) => prev.filter((c) => c.id !== cohortId));
  };

  // Mentors
  const addMentor = (input: AddMentorInput) => {
    const newMentor: MentorProfile = {
      id: `usr-mentor-${Date.now()}`,
      name: input.name.trim(),
      nameAr: input.nameAr.trim() || input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      specialty: input.specialty.trim(),
      specialtyAr: input.specialtyAr.trim() || input.specialty.trim(),
      initialPassword: input.initialPassword.trim(),
      avatarInitials: getInitials(input.name),
    };
    setMentors((prev) => [newMentor, ...prev]);
  };

  const deleteMentor = (mentorId: string) => {
    setMentors((prev) => prev.filter((m) => m.id !== mentorId));
  };

  // Students & Enrollments
  const addStudentWithEnrollment = (input: AddStudentInput) => {
    const cohort = cohorts.find((c) => c.id === input.cohortId);
    const studentId = `usr-student-${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);

    const newStudent: StudentProfile = {
      id: studentId,
      name: input.name.trim(),
      nameAr: input.nameAr.trim() || input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      initialPassword: input.initialPassword.trim(),
      avatarInitials: getInitials(input.name),
      joinedAt: today,
    };

    const initialPayments: PaymentRecord[] =
      input.initialPaymentAmount && input.initialPaymentAmount > 0
        ? [
            {
              id: `pay-${Date.now()}`,
              studentId,
              cohortId: input.cohortId,
              amount: input.initialPaymentAmount,
              date: today,
              method: input.initialPaymentMethod ?? "instapay",
              receiptUrl: input.initialPaymentReceiptUrl,
              receiptName: input.initialPaymentReceiptName,
              note: "Initial enrollment payment",
            },
          ]
        : [];

    const newEnrollment: StudentEnrollment = {
      id: `enr-${Date.now()}`,
      studentId,
      cohortId: input.cohortId,
      mentorId: input.mentorId,
      status: "active",
      basePrice: cohort?.basePrice ?? 0,
      discountAmount: Math.max(0, input.discountAmount || 0),
      discountReason: input.discountReason?.trim() || undefined,
      nextDueDate: input.nextDueDate?.trim() || undefined,
      payments: initialPayments,
    };

    setStudents((prev) => [newStudent, ...prev]);
    setEnrollments((prev) => [newEnrollment, ...prev]);
  };

  const updateStudent = (studentId: string, patch: Partial<StudentProfile>) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              ...patch,
              avatarInitials: patch.name
                ? getInitials(patch.name)
                : s.avatarInitials,
            }
          : s
      )
    );
  };

  const updateEnrollmentStatus = (
    enrollmentId: string,
    status: StudentStatus
  ) => {
    setEnrollments((prev) =>
      prev.map((enr) => (enr.id === enrollmentId ? { ...enr, status } : enr))
    );
  };

  const updateNextDueDate = (enrollmentId: string, nextDueDate?: string) => {
    setEnrollments((prev) =>
      prev.map((enr) =>
        enr.id === enrollmentId
          ? { ...enr, nextDueDate: nextDueDate?.trim() || undefined }
          : enr
      )
    );
  };

  const assignMentorToEnrollment = (enrollmentId: string, mentorId: string) => {
    setEnrollments((prev) =>
      prev.map((enr) =>
        enr.id === enrollmentId ? { ...enr, mentorId } : enr
      )
    );
  };

  const deleteEnrollment = (enrollmentId: string) => {
    setEnrollments((prev) => prev.filter((e) => e.id !== enrollmentId));
  };

  // Payments & Discounts
  const recordPayment = (enrollmentId: string, input: RecordPaymentInput) => {
    setEnrollments((prev) =>
      prev.map((enr) => {
        if (enr.id !== enrollmentId) return enr;
        const payment: PaymentRecord = {
          id: `pay-${Date.now()}`,
          studentId: enr.studentId,
          cohortId: enr.cohortId,
          amount: input.amount,
          date: input.date,
          method: input.method,
          receiptUrl: input.receiptUrl,
          receiptName: input.receiptName,
          note: input.note?.trim() || undefined,
        };
        return { ...enr, payments: [payment, ...enr.payments] };
      })
    );
  };

  const updatePayment = (
    enrollmentId: string,
    paymentId: string,
    patch: Partial<PaymentRecord>
  ) => {
    setEnrollments((prev) =>
      prev.map((enr) => {
        if (enr.id !== enrollmentId) return enr;
        return {
          ...enr,
          payments: enr.payments.map((p) =>
            p.id === paymentId ? { ...p, ...patch } : p
          ),
        };
      })
    );
  };

  const deletePayment = (enrollmentId: string, paymentId: string) => {
    setEnrollments((prev) =>
      prev.map((enr) =>
        enr.id === enrollmentId
          ? { ...enr, payments: enr.payments.filter((p) => p.id !== paymentId) }
          : enr
      )
    );
  };

  const updateDiscount = (
    enrollmentId: string,
    discountAmount: number,
    discountReason?: string
  ) => {
    setEnrollments((prev) =>
      prev.map((enr) =>
        enr.id === enrollmentId
          ? {
              ...enr,
              discountAmount: Math.max(0, discountAmount),
              discountReason: discountReason?.trim() || undefined,
            }
          : enr
      )
    );
  };

  // Sessions
  const addSession = (input: AddSessionInput): string => {
    const id = `ses-${Date.now()}`;
    const newSession: TrainingSession = {
      id,
      cohortId: input.cohortId,
      title: input.title.trim(),
      titleAr: input.titleAr.trim() || input.title.trim(),
      date: input.date,
      recordingUrl: input.recordingUrl?.trim() || undefined,
      materialsUrl: input.materialsUrl?.trim() || undefined,
      attendance: [],
    };
    setSessions((prev) => [newSession, ...prev]);
    return id;
  };

  const updateSessionLinks = (
    sessionId: string,
    links: { recordingUrl?: string; materialsUrl?: string }
  ) => {
    setSessions((prev) =>
      prev.map((ses) =>
        ses.id === sessionId
          ? {
              ...ses,
              recordingUrl: links.recordingUrl?.trim() || undefined,
              materialsUrl: links.materialsUrl?.trim() || undefined,
            }
          : ses
      )
    );
  };

  const saveSessionAttendance = (
    sessionId: string,
    attendance: SessionAttendanceRecord[]
  ) => {
    setSessions((prev) =>
      prev.map((ses) => (ses.id === sessionId ? { ...ses, attendance } : ses))
    );
  };

  const deleteSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
  };

  // Tasks
  const addTask = (input: AddTaskInput) => {
    const nextNum = 100 + tasks.length + 1;
    const newTask: TaskItem = {
      id: `tsk-${Date.now()}`,
      code: `CDZ-${nextNum}`,
      cohortId: input.cohortId,
      title: input.title.trim(),
      description: input.description.trim(),
      status: input.status,
      priority: input.priority,
      labels: input.labels,
      assigneeIds: input.assigneeIds,
      createdBy: input.createdBy,
      dueDate: input.dueDate,
      comments: [],
    };
    setTasks((prev) => [newTask, ...prev]);
  };

  const moveTask = (
    taskId: string,
    status: TaskStatus,
    needsChanges?: boolean
  ) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status,
              needsChanges:
                needsChanges !== undefined
                  ? needsChanges
                  : status === "done" || status === "in_review"
                    ? false
                    : task.needsChanges,
            }
          : task
      )
    );
  };

  const updateTaskAssignees = (taskId: string, assigneeIds: string[]) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, assigneeIds } : task))
    );
  };

  const updateTaskSubmission = (
    taskId: string,
    submissionUrl: string,
    submitForReview = false
  ) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              submissionUrl: submissionUrl.trim() || undefined,
              status: submitForReview ? "in_review" : task.status,
              needsChanges: submitForReview ? false : task.needsChanges,
            }
          : task
      )
    );
  };

  const addTaskComment = (
    taskId: string,
    comment: Omit<TaskComment, "id" | "createdAt">
  ) => {
    const entry: TaskComment = {
      ...comment,
      id: `cmt-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? { ...task, comments: [...task.comments, entry] }
          : task
      )
    );
  };

  // Announcements
  const addAnnouncement = (input: AddAnnouncementInput) => {
    const entry: Announcement = {
      id: `ann-${Date.now()}`,
      ...input,
      title: input.title.trim(),
      body: input.body.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setAnnouncements((prev) => [entry, ...prev]);
  };

  const deleteAnnouncement = (id: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
  };

  // Mentor Payouts
  const addMentorPayout = (input: AddMentorPayoutInput) => {
    const entry: MentorPayout = {
      id: `mpy-${Date.now()}`,
      mentorId: input.mentorId,
      cohortId: input.cohortId,
      type: input.type,
      agreedAmount: Math.max(0, input.agreedAmount),
      paidAmount: Math.max(0, input.paidAmount ?? 0),
      lastPaidDate:
        input.paidAmount && input.paidAmount > 0
          ? new Date().toISOString().slice(0, 10)
          : undefined,
      note: input.note?.trim() || undefined,
    };
    setMentorPayouts((prev) => [entry, ...prev]);
  };

  const recordMentorPayoutPayment = (
    payoutId: string,
    amount: number,
    note?: string
  ) => {
    if (amount <= 0) return;
    setMentorPayouts((prev) =>
      prev.map((mp) =>
        mp.id === payoutId
          ? {
              ...mp,
              paidAmount: mp.paidAmount + amount,
              lastPaidDate: new Date().toISOString().slice(0, 10),
              note: note?.trim() || mp.note,
            }
          : mp
      )
    );
  };

  const deleteMentorPayout = (payoutId: string) => {
    setMentorPayouts((prev) => prev.filter((mp) => mp.id !== payoutId));
  };

  const addFinanceExpense = (input: AddFinanceExpenseInput) => {
    const description = input.description.trim();
    if (!description || input.amount <= 0 || !input.date) return;
    const expense: FinanceExpense = {
      id: `exp-${Date.now()}`,
      description,
      amount: input.amount,
      date: input.date,
    };
    setFinanceExpenses((prev) => [expense, ...prev]);
  };

  const deleteFinanceExpense = (expenseId: string) => {
    setFinanceExpenses((prev) => prev.filter((expense) => expense.id !== expenseId));
  };

  const resetDemoData = () => {
    setMentors(MOCK_MENTORS);
    setCohorts(MOCK_COHORTS);
    setStudents(MOCK_STUDENTS);
    setEnrollments(MOCK_ENROLLMENTS);
    setSessions(MOCK_SESSIONS);
    setTasks(MOCK_TASKS);
    setAnnouncements(MOCK_ANNOUNCEMENTS);
    setMentorPayouts(MOCK_MENTOR_PAYOUTS);
    setFinanceExpenses([]);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <StoreContext.Provider
      value={{
        tracks,
        mentors,
        students,
        cohorts,
        enrollments,
        sessions,
        tasks,
        announcements,
        mentorPayouts,
        financeExpenses,
        addCohort,
        updateCohort,
        deleteCohort,
        addMentor,
        deleteMentor,
        addStudentWithEnrollment,
        updateStudent,
        updateEnrollmentStatus,
        updateNextDueDate,
        assignMentorToEnrollment,
        deleteEnrollment,
        recordPayment,
        updatePayment,
        deletePayment,
        updateDiscount,
        addSession,
        updateSessionLinks,
        saveSessionAttendance,
        deleteSession,
        addTask,
        moveTask,
        updateTaskAssignees,
        updateTaskSubmission,
        addTaskComment,
        addAnnouncement,
        deleteAnnouncement,
        addMentorPayout,
        recordMentorPayoutPayment,
        deleteMentorPayout,
        addFinanceExpense,
        deleteFinanceExpense,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}
