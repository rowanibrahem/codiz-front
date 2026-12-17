import type {
  Announcement,
  Cohort,
  MentorPayout,
  MentorProfile,
  StudentEnrollment,
  StudentProfile,
  TaskItem,
  Track,
  TrainingSession,
  User,
} from "@/types";

export const DEMO_USERS: Record<"admin" | "mentor" | "student", User> = {
  admin: {
    id: "usr-admin-1",
    name: "Rowan Khaled",
    nameAr: "روان خالد",
    email: "admin@codiz.tech",
    role: "admin",
    phone: "+20 100 111 2233",
    avatarInitials: "RK",
  },
  mentor: {
    id: "usr-mentor-1",
    name: "Ahmed Hassan",
    nameAr: "أحمد حسن",
    email: "mentor@codiz.tech",
    role: "mentor",
    phone: "+20 101 222 3344",
    cohortId: "coh-fe-12",
    avatarInitials: "AH",
  },
  student: {
    id: "usr-student-1",
    name: "Sara Mohamed",
    nameAr: "سارة محمد",
    email: "student@codiz.tech",
    role: "student",
    phone: "+20 102 333 4455",
    cohortId: "coh-fe-12",
    avatarInitials: "SM",
  },
};

export const MOCK_TRACKS: Track[] = [
  { id: "trk-fe", name: "Frontend Engineering", nameAr: "تطوير الواجهات الأمامية", code: "FE" },
  { id: "trk-be", name: "Backend Engineering", nameAr: "تطوير الخوادم", code: "BE" },
  { id: "trk-ui", name: "UI/UX Design", nameAr: "تصميم واجهات المستخدم", code: "UX" },
  { id: "trk-fs", name: "Full-Stack Web", nameAr: "تطوير الويب المتكامل", code: "FS" },
];

export const MOCK_MENTORS: MentorProfile[] = [
  {
    id: "usr-mentor-1",
    name: "Ahmed Hassan",
    nameAr: "أحمد حسن",
    email: "mentor@codiz.tech",
    phone: "+20 101 222 3344",
    specialty: "React & Next.js",
    specialtyAr: "React و Next.js",
    avatarInitials: "AH",
  },
  {
    id: "usr-mentor-2",
    name: "Omar Tarek",
    nameAr: "عمر طارق",
    email: "omar.tarek@codiz.tech",
    phone: "+20 109 876 5432",
    specialty: "Node.js & PostgreSQL",
    specialtyAr: "Node.js و PostgreSQL",
    avatarInitials: "OT",
  },
  {
    id: "usr-mentor-3",
    name: "Nourhan Adel",
    nameAr: "نورهان عادل",
    email: "nourhan.adel@codiz.tech",
    phone: "+20 112 345 6789",
    specialty: "Product Design & Figma",
    specialtyAr: "تصميم المنتجات و Figma",
    avatarInitials: "NA",
  },
];

export const MOCK_STUDENTS: StudentProfile[] = [
  {
    id: "usr-student-1",
    name: "Sara Mohamed",
    nameAr: "سارة محمد",
    email: "student@codiz.tech",
    phone: "+20 102 333 4455",
    initialPassword: "Codiz@2026",
    avatarInitials: "SM",
    joinedAt: "2026-10-25",
  },
  {
    id: "usr-student-2",
    name: "Youssef Mahmoud",
    nameAr: "يوسف محمود",
    email: "youssef.m@codiz.tech",
    phone: "+20 106 445 8890",
    initialPassword: "Codiz@4821",
    avatarInitials: "YM",
    joinedAt: "2026-10-28",
  },
  {
    id: "usr-student-3",
    name: "Mariam Sherif",
    nameAr: "مريم شريف",
    email: "mariam.s@codiz.tech",
    phone: "+20 111 908 2211",
    initialPassword: "Codiz@9104",
    avatarInitials: "MS",
    joinedAt: "2026-11-02",
  },
  {
    id: "usr-student-4",
    name: "Karim Nabil",
    nameAr: "كريم نبيل",
    email: "karim.n@codiz.tech",
    phone: "+20 122 654 1120",
    initialPassword: "Codiz@7352",
    avatarInitials: "KN",
    joinedAt: "2026-11-10",
  },
  {
    id: "usr-student-5",
    name: "Hana Wael",
    nameAr: "هنا وائل",
    email: "hana.w@codiz.tech",
    phone: "+20 155 771 3092",
    initialPassword: "Codiz@6619",
    avatarInitials: "HW",
    joinedAt: "2026-11-12",
  },
];

export const MOCK_COHORTS: Cohort[] = [
  {
    id: "coh-fe-12",
    trackId: "trk-fe",
    name: "Frontend Batch 12",
    nameAr: "فرونت إند — دفعة 12",
    mentorId: "usr-mentor-1",
    basePrice: 6500,
    startDate: "2026-11-01",
    endDate: "2027-02-01",
    status: "active",
  },
  {
    id: "coh-be-08",
    trackId: "trk-be",
    name: "Backend Batch 08",
    nameAr: "باك إند — دفعة 08",
    mentorId: "usr-mentor-2",
    basePrice: 7000,
    startDate: "2026-11-15",
    endDate: "2027-02-15",
    status: "active",
  },
  {
    id: "coh-ui-05",
    trackId: "trk-ui",
    name: "UI/UX Batch 05",
    nameAr: "تصميم UI/UX — دفعة 05",
    mentorId: "usr-mentor-3",
    basePrice: 5500,
    startDate: "2027-01-10",
    endDate: "2027-03-30",
    status: "upcoming",
  },
];

// Clean SVG data URI receipt for realistic demo preview
const SAMPLE_RECEIPT_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="320" viewBox="0 0 520 320">
    <rect width="520" height="320" rx="12" fill="#ffffff"/>
    <rect width="520" height="64" rx="12" fill="#2e0046"/>
    <text x="28" y="40" fill="#ffffff" font-family="Arial, sans-serif" font-size="18" font-weight="bold">Codiz Training — Payment Receipt</text>
    <text x="28" y="106" fill="#64748b" font-family="Arial, sans-serif" font-size="12">TRANSFER REFERENCE</text>
    <text x="28" y="128" fill="#0f172a" font-family="monospace" font-size="15" font-weight="bold">IP-2026-88412093</text>
    <text x="28" y="170" fill="#64748b" font-family="Arial, sans-serif" font-size="12">STATUS</text>
    <rect x="28" y="182" width="110" height="26" rx="13" fill="#ecfdf5"/>
    <text x="44" y="200" fill="#047857" font-family="Arial, sans-serif" font-size="12" font-weight="bold">VERIFIED</text>
    <text x="28" y="250" fill="#64748b" font-family="Arial, sans-serif" font-size="12">BENEFICIARY</text>
    <text x="28" y="272" fill="#0f172a" font-family="Arial, sans-serif" font-size="14" font-weight="bold">Codiz Academy Egypt (InstaPay)</text>
  </svg>`
)}`;

export const MOCK_ENROLLMENTS: StudentEnrollment[] = [
  {
    id: "enr-1",
    studentId: "usr-student-1",
    cohortId: "coh-fe-12",
    mentorId: "usr-mentor-1",
    status: "active",
    basePrice: 6500,
    discountAmount: 1000,
    discountReason: "Early Bird",
    nextDueDate: "2026-12-25",
    payments: [
      {
        id: "pay-1",
        studentId: "usr-student-1",
        cohortId: "coh-fe-12",
        amount: 2500,
        date: "2026-10-25",
        method: "instapay",
        receiptUrl: SAMPLE_RECEIPT_SVG,
        receiptName: "instapay-sara-01.svg",
        note: "First installment",
      },
      {
        id: "pay-1b",
        studentId: "usr-student-1",
        cohortId: "coh-fe-12",
        amount: 1000,
        date: "2026-11-20",
        method: "vodafone_cash",
        receiptUrl: SAMPLE_RECEIPT_SVG,
        receiptName: "vfcash-sara-02.svg",
        note: "Second installment",
      },
    ],
  },
  {
    id: "enr-2",
    studentId: "usr-student-2",
    cohortId: "coh-fe-12",
    mentorId: "usr-mentor-1",
    status: "active",
    basePrice: 6500,
    discountAmount: 500,
    discountReason: "Referral",
    payments: [
      {
        id: "pay-2",
        studentId: "usr-student-2",
        cohortId: "coh-fe-12",
        amount: 6000,
        date: "2026-10-28",
        method: "instapay",
        receiptUrl: SAMPLE_RECEIPT_SVG,
        receiptName: "instapay-youssef-full.svg",
        note: "Full payment",
      },
    ],
  },
  {
    id: "enr-3",
    studentId: "usr-student-3",
    cohortId: "coh-fe-12",
    mentorId: "usr-mentor-1",
    status: "active",
    basePrice: 6500,
    discountAmount: 0,
    nextDueDate: "2026-12-10",
    payments: [],
  },
  {
    id: "enr-4",
    studentId: "usr-student-4",
    cohortId: "coh-be-08",
    mentorId: "usr-mentor-2",
    status: "active",
    basePrice: 7000,
    discountAmount: 700,
    discountReason: "Student Promo 10%",
    nextDueDate: "2026-12-12",
    payments: [
      {
        id: "pay-4",
        studentId: "usr-student-4",
        cohortId: "coh-be-08",
        amount: 4000,
        date: "2026-11-10",
        method: "bank_transfer",
        receiptUrl: SAMPLE_RECEIPT_SVG,
        receiptName: "bank-karim-01.svg",
        note: "Initial deposit",
      },
    ],
  },
  {
    id: "enr-5",
    studentId: "usr-student-5",
    cohortId: "coh-be-08",
    mentorId: "usr-mentor-2",
    status: "graduated",
    basePrice: 7000,
    discountAmount: 0,
    payments: [
      {
        id: "pay-5",
        studentId: "usr-student-5",
        cohortId: "coh-be-08",
        amount: 7000,
        date: "2026-11-12",
        method: "cash",
        note: "Paid in office",
      },
    ],
  },
];

export const MOCK_SESSIONS: TrainingSession[] = [
  {
    id: "ses-1",
    cohortId: "coh-fe-12",
    title: "Session 04: TypeScript Generics & API Patterns",
    titleAr: "سيشن 04: الـ Generics والتعامل مع الـ APIs في TypeScript",
    date: "2026-12-05",
    recordingUrl: "https://example.com/codiz/fe12-session-04",
    materialsUrl: "https://example.com/codiz/fe12-slides-04",
    attendance: [
      {
        studentId: "usr-student-1",
        status: "present",
        feedback: "Strong grasp of utility types and clean typing on the lab exercise.",
        rating: 5,
      },
      {
        studentId: "usr-student-2",
        status: "present",
        feedback: "Good questions during the live coding segment. Review discriminated unions.",
        rating: 4,
      },
      {
        studentId: "usr-student-3",
        status: "excused",
        feedback: "Notified ahead of time. Please watch the recording before next session.",
      },
    ],
  },
  {
    id: "ses-2",
    cohortId: "coh-fe-12",
    title: "Session 05: React State & Custom Hooks",
    titleAr: "سيشن 05: إدارة الحالة والـ Custom Hooks",
    date: "2026-12-12",
    recordingUrl: "https://example.com/codiz/fe12-session-05",
    materialsUrl: "https://example.com/codiz/fe12-slides-05",
    attendance: [
      {
        studentId: "usr-student-1",
        status: "present",
        feedback: "Great participation and clean component structure. Ready for Next.js.",
        rating: 5,
      },
      {
        studentId: "usr-student-2",
        status: "late",
        feedback: "Arrived 15 mins late, caught up well on the custom hook lab.",
        rating: 4,
      },
      {
        studentId: "usr-student-3",
        status: "absent",
        feedback: "Missed session — follow up on the lab task before Saturday.",
        rating: 2,
      },
    ],
  },
  {
    id: "ses-3",
    cohortId: "coh-fe-12",
    title: "Session 06: Next.js App Router & Layouts",
    titleAr: "سيشن 06: التوجيه والـ Layouts في Next.js",
    date: "2026-12-19",
    materialsUrl: "https://example.com/codiz/fe12-slides-06",
    attendance: [],
  },
  {
    id: "ses-4",
    cohortId: "coh-be-08",
    title: "Session 03: PostgreSQL Indexing & Migrations",
    titleAr: "سيشن 03: الفهرسة والـ Migrations في PostgreSQL",
    date: "2026-12-14",
    recordingUrl: "https://example.com/codiz/be08-session-03",
    attendance: [
      {
        studentId: "usr-student-4",
        status: "present",
        feedback: "Solid SQL queries and clear understanding of composite indexes.",
        rating: 5,
      },
      {
        studentId: "usr-student-5",
        status: "present",
        feedback: "Completed all migration exercises accurately.",
        rating: 5,
      },
    ],
  },
];

export const MOCK_TASKS: TaskItem[] = [
  {
    id: "tsk-1",
    code: "CDZ-101",
    cohortId: "coh-fe-12",
    title: "Build Responsive Navbar & Sidebar",
    description:
      "Create a collapsible dashboard sidebar with RTL/LTR support and active route highlighting.",
    status: "done",
    priority: "high",
    labels: ["UI", "Tailwind"],
    assigneeIds: ["usr-student-1"],
    createdBy: "usr-mentor-1",
    dueDate: "2026-12-10",
    submissionUrl: "https://github.com/codiz/fe12-dashboard/pull/12",
    comments: [
      {
        id: "cmt-1",
        authorId: "usr-mentor-1",
        authorName: "Ahmed Hassan",
        authorNameAr: "أحمد حسن",
        authorRole: "mentor",
        body: "Clean layout structure and proper mobile drawer behavior. Approved!",
        createdAt: "2026-12-11",
        isReviewDecision: "approved",
      },
    ],
  },
  {
    id: "tsk-2",
    code: "CDZ-102",
    cohortId: "coh-fe-12",
    title: "Implement Auth Form Validation",
    description:
      "Add client-side email/password validation, inline error states, and loading states on submit.",
    status: "in_review",
    priority: "medium",
    labels: ["Forms", "React"],
    assigneeIds: ["usr-student-1", "usr-student-2"],
    createdBy: "usr-mentor-1",
    dueDate: "2026-12-18",
    submissionUrl: "https://github.com/codiz/fe12-dashboard/pull/18",
    comments: [
      {
        id: "cmt-2",
        authorId: "usr-student-1",
        authorName: "Sara Mohamed",
        authorNameAr: "سارة محمد",
        authorRole: "student",
        body: "Opened PR #18 with validation and error messages for both Arabic and English.",
        createdAt: "2026-12-16",
      },
    ],
  },
  {
    id: "tsk-3",
    code: "CDZ-103",
    cohortId: "coh-fe-12",
    title: "Create Kanban Board Drag & Drop",
    description:
      "Use @dnd-kit to allow dragging tasks between workflow columns with smooth drag overlay.",
    status: "in_progress",
    priority: "high",
    labels: ["Feature", "React"],
    assigneeIds: ["usr-student-1"],
    createdBy: "usr-mentor-1",
    dueDate: "2026-12-22",
    comments: [],
  },
  {
    id: "tsk-4",
    code: "CDZ-104",
    cohortId: "coh-fe-12",
    title: "Fix Table Overflow on Mobile Viewports",
    description:
      "Ensure the finance ledger table scrolls horizontally without breaking the page width on 375px screens.",
    status: "todo",
    priority: "medium",
    labels: ["Bug", "UI"],
    assigneeIds: ["usr-student-2", "usr-student-3"],
    createdBy: "usr-mentor-1",
    dueDate: "2026-12-24",
    comments: [],
  },
  {
    id: "tsk-5",
    code: "CDZ-105",
    cohortId: "coh-fe-12",
    title: "Design Empty States & Skeleton Loaders",
    description:
      "Add subtle loading skeletons for tables and clean empty states when search returns zero results.",
    status: "backlog",
    priority: "low",
    labels: ["UI", "Polish"],
    assigneeIds: ["usr-student-3"],
    createdBy: "usr-mentor-1",
    dueDate: "2026-12-29",
    comments: [],
  },
  {
    id: "tsk-6",
    code: "CDZ-201",
    cohortId: "coh-be-08",
    title: "Build Student Payments REST Endpoints",
    description:
      "Implement POST /payments and GET /students/:id/ledger with PostgreSQL transactions.",
    status: "in_review",
    priority: "high",
    labels: ["API", "Database"],
    assigneeIds: ["usr-student-4", "usr-student-5"],
    createdBy: "usr-mentor-2",
    dueDate: "2026-12-20",
    submissionUrl: "https://github.com/codiz/be08-api/pull/9",
    comments: [],
  },
];

export const MOCK_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    cohortId: "coh-fe-12",
    title: "Session 06 Time Update",
    body: "Saturday's Next.js App Router session will start at 7:00 PM instead of 6:00 PM. Please make sure Node 22 is installed beforehand.",
    authorName: "Ahmed Hassan",
    authorNameAr: "أحمد حسن",
    authorRole: "mentor",
    createdAt: "2026-12-16",
  },
  {
    id: "ann-2",
    cohortId: "all",
    title: "Mid-Cohort Project Review Week",
    body: "All PR links for active tasks should be moved to In Review by Thursday 11:59 PM for mentor feedback.",
    authorName: "Rowan Khaled",
    authorNameAr: "روان خالد",
    authorRole: "admin",
    createdAt: "2026-12-15",
  },
];

export const MOCK_MENTOR_PAYOUTS: MentorPayout[] = [
  {
    id: "mpy-1",
    mentorId: "usr-mentor-1",
    cohortId: "coh-fe-12",
    type: "fixed",
    agreedAmount: 8000,
    paidAmount: 4000,
    lastPaidDate: "2026-11-30",
    note: "50% mid-cohort payout via InstaPay",
  },
  {
    id: "mpy-2",
    mentorId: "usr-mentor-2",
    cohortId: "coh-be-08",
    type: "per_session",
    agreedAmount: 7500,
    paidAmount: 3000,
    lastPaidDate: "2026-12-02",
    note: "6 sessions completed",
  },
];

export type PaymentStatus = "paid" | "partial" | "unpaid";

export function computeEnrollmentTotals(enrollment: StudentEnrollment) {
  const netPrice = Math.max(0, enrollment.basePrice - enrollment.discountAmount);
  const totalPaid = enrollment.payments.reduce((sum, p) => sum + p.amount, 0);
  const remaining =
    enrollment.status === "dropped" ? 0 : Math.max(0, netPrice - totalPaid);
  const percentPaid =
    netPrice > 0 ? Math.min(100, Math.round((totalPaid / netPrice) * 100)) : 100;
  const paymentStatus: PaymentStatus =
    remaining === 0 ? "paid" : totalPaid > 0 ? "partial" : "unpaid";

  const today = new Date().toISOString().slice(0, 10);
  const isOverdue =
    enrollment.status === "active" &&
    remaining > 0 &&
    Boolean(enrollment.nextDueDate) &&
    enrollment.nextDueDate! < today;

  return { netPrice, totalPaid, remaining, percentPaid, paymentStatus, isOverdue };
}
