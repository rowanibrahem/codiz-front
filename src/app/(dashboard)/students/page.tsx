"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Copy,
  Check,
  KeyRound,
  Upload,
  RefreshCw,
  Mail,
  Phone,
  Trash2,
  Eye,
} from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { StudentProfileDrawer } from "@/components/students/student-profile-drawer";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useStore } from "@/context/store-context";
import { computeEnrollmentTotals } from "@/data/mock-data";
import { cn, formatCurrency } from "@/lib/utils";
import type { PaymentMethod, StudentStatus } from "@/types";

const STUDENT_STATUS_BADGE: Record<
  StudentStatus,
  "success" | "warning" | "danger" | "brand"
> = {
  active: "success",
  frozen: "warning",
  dropped: "danger",
  graduated: "brand",
};

function generateTempPassword(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Codiz@${digits}`;
}

export default function StudentsPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const {
    students,
    mentors,
    cohorts,
    tracks,
    enrollments,
    addMentor,
    deleteMentor,
    addStudentWithEnrollment,
    assignMentorToEnrollment,
    deleteEnrollment,
  } = useStore();

  const isAdmin = user?.role === "admin";

  const [activeTab, setActiveTab] = useState<"students" | "mentors">("students");
  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [mentorFilter, setMentorFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | StudentStatus>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mentorModalOpen, setMentorModalOpen] = useState(false);
  const [profileEnrollmentId, setProfileEnrollmentId] = useState<string | null>(
    null
  );

  // Add Mentor form state
  const [mentorName, setMentorName] = useState("");
  const [mentorNameAr, setMentorNameAr] = useState("");
  const [mentorEmail, setMentorEmail] = useState("");
  const [mentorPhone, setMentorPhone] = useState("");
  const [mentorSpecialty, setMentorSpecialty] = useState("");
  const [mentorSpecialtyAr, setMentorSpecialtyAr] = useState("");
  const [mentorPassword, setMentorPassword] = useState(generateTempPassword());

  // Add Student form state
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [initialPassword, setInitialPassword] = useState(generateTempPassword());
  const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [mentorId, setMentorId] = useState(cohorts[0]?.mentorId ?? mentors[0]?.id ?? "");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [discountReason, setDiscountReason] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");
  const [initialPaymentAmount, setInitialPaymentAmount] = useState("");
  const [initialPaymentMethod, setInitialPaymentMethod] =
    useState<PaymentMethod>("instapay");
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>(undefined);
  const [receiptName, setReceiptName] = useState<string | undefined>(undefined);

  const visibleEnrollments = useMemo(() => {
    return enrollments.filter((enr) => {
      if (user?.role === "mentor" && enr.mentorId !== user.id) return false;
      if (cohortFilter !== "all" && enr.cohortId !== cohortFilter) return false;
      if (mentorFilter !== "all" && enr.mentorId !== mentorFilter) return false;
      if (statusFilter !== "all" && enr.status !== statusFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const student = students.find((s) => s.id === enr.studentId);
        if (!student) return false;
        const matches =
          student.name.toLowerCase().includes(q) ||
          student.nameAr.toLowerCase().includes(q) ||
          student.email.toLowerCase().includes(q) ||
          student.phone.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [enrollments, students, search, cohortFilter, mentorFilter, statusFilter, user]);

  const handleCohortChange = (nextCohortId: string) => {
    setCohortId(nextCohortId);
    const matched = cohorts.find((c) => c.id === nextCohortId);
    if (matched) {
      setMentorId(matched.mentorId);
    }
  };

  const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setReceiptUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !cohortId || !mentorId) return;

    addStudentWithEnrollment({
      name,
      nameAr,
      email,
      phone,
      initialPassword,
      cohortId,
      mentorId,
      discountAmount: Number(discountAmount) || 0,
      discountReason,
      nextDueDate,
      initialPaymentAmount: Number(initialPaymentAmount) || 0,
      initialPaymentMethod,
      initialPaymentReceiptUrl: receiptUrl,
      initialPaymentReceiptName: receiptName,
    });

    // Reset form
    setName("");
    setNameAr("");
    setEmail("");
    setPhone("");
    setInitialPassword(generateTempPassword());
    setDiscountAmount("0");
    setDiscountReason("");
    setNextDueDate("");
    setInitialPaymentAmount("");
    setReceiptUrl(undefined);
    setReceiptName(undefined);
    setModalOpen(false);
  };

  const handleCreateMentor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorName.trim() || !mentorEmail.trim()) return;

    addMentor({
      name: mentorName,
      nameAr: mentorNameAr,
      email: mentorEmail,
      phone: mentorPhone,
      specialty: mentorSpecialty,
      specialtyAr: mentorSpecialtyAr,
      initialPassword: mentorPassword,
    });

    setMentorName("");
    setMentorNameAr("");
    setMentorEmail("");
    setMentorPhone("");
    setMentorSpecialty("");
    setMentorSpecialtyAr("");
    setMentorPassword(generateTempPassword());
    setMentorModalOpen(false);
    setActiveTab("mentors");
  };

  const handleCopyCredentials = (studentId: string, studentEmail: string, pass?: string) => {
    const text = `Email: ${studentEmail}\nPassword: ${pass ?? "Codiz@2026"}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(studentId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {t.modules.students.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? t.modules.students.subtitle
              : t.modules.students.mentorSubtitle}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={activeTab === "mentors" ? "primary" : "secondary"}
              onClick={() => setMentorModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              <span>{t.modules.students.addMentor}</span>
            </Button>
            <Button
              variant={activeTab === "students" ? "primary" : "secondary"}
              onClick={() => setModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              <span>{t.modules.students.addStudent}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Tabs (Admin only) */}
      {isAdmin && (
        <div className="flex items-center gap-1 border-b border-slate-200">
          <button
            onClick={() => setActiveTab("students")}
            className={cn(
              "cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition",
              activeTab === "students"
                ? "border-brand-800 text-brand-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            {t.modules.students.tabStudents}
            <span className="ms-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 tabular-nums">
              {enrollments.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("mentors")}
            className={cn(
              "cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition",
              activeTab === "mentors"
                ? "border-brand-800 text-brand-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            {t.modules.students.tabMentors}
            <span className="ms-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 tabular-nums">
              {mentors.length}
            </span>
          </button>
        </div>
      )}

      {activeTab === "students" ? (
        <>
          {/* Filters */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1 md:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.modules.students.searchPlaceholder}
                className="ps-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Select
                value={cohortFilter}
                onChange={(e) => setCohortFilter(e.target.value)}
                className="w-auto min-w-44"
              >
                <option value="all">{t.common.allCohorts}</option>
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "ar" ? c.nameAr : c.name}
                  </option>
                ))}
              </Select>

              {isAdmin && (
                <Select
                  value={mentorFilter}
                  onChange={(e) => setMentorFilter(e.target.value)}
                  className="w-auto min-w-40"
                >
                  <option value="all">{t.common.allMentors}</option>
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {locale === "ar" ? m.nameAr : m.name}
                    </option>
                  ))}
                </Select>
              )}

              <Select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "all" | StudentStatus)
                }
                className="w-auto min-w-36"
              >
                <option value="all">{t.common.allStatuses}</option>
                <option value="active">{t.studentStatus.active}</option>
                <option value="frozen">{t.studentStatus.frozen}</option>
                <option value="dropped">{t.studentStatus.dropped}</option>
                <option value="graduated">{t.studentStatus.graduated}</option>
              </Select>
            </div>
          </div>

          {/* Students Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3 text-start">{t.modules.students.table.student}</th>
                    <th className="px-4 py-3 text-start">{t.modules.students.table.cohort}</th>
                    <th className="px-4 py-3 text-start">{t.modules.students.table.mentor}</th>
                    <th className="px-4 py-3 text-start">{t.common.status}</th>
                    <th className="px-4 py-3 text-start">{t.modules.students.table.balance}</th>
                    <th className="px-5 py-3 text-end">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleEnrollments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-12 text-center text-sm text-slate-500"
                      >
                        {t.common.noResults}
                      </td>
                    </tr>
                  ) : (
                    visibleEnrollments.map((enr) => {
                      const student = students.find((s) => s.id === enr.studentId);
                      const cohort = cohorts.find((c) => c.id === enr.cohortId);
                      const track = tracks.find((tr) => tr.id === cohort?.trackId);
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
                          onClick={() => setProfileEnrollmentId(enr.id)}
                          className="cursor-pointer transition-colors hover:bg-brand-50/25"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800">
                                {student.avatarInitials}
                              </span>
                              <div className="min-w-0">
                                <p className="font-medium text-slate-900">
                                  {locale === "ar" ? student.nameAr : student.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {student.email} · <span dir="ltr">{student.phone}</span>
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                                {track?.code}
                              </span>
                              <span className="text-slate-700">
                                {locale === "ar" ? cohort?.nameAr : cohort?.name}
                              </span>
                            </div>
                          </td>

                          <td
                            className="px-4 py-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isAdmin ? (
                              <Select
                                value={enr.mentorId}
                                onChange={(e) =>
                                  assignMentorToEnrollment(enr.id, e.target.value)
                                }
                                className="h-8 w-44 py-1 text-xs"
                              >
                                {mentors.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {locale === "ar" ? m.nameAr : m.name}
                                  </option>
                                ))}
                              </Select>
                            ) : (
                              <span className="text-slate-700">
                                {locale === "ar" ? mentor?.nameAr : mentor?.name}
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-4">
                            <Badge variant={STUDENT_STATUS_BADGE[enr.status]} dot>
                              {t.studentStatus[enr.status]}
                            </Badge>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <Badge variant={statusVariant} dot>
                                {t.modules.finance.status[calc.paymentStatus]}
                              </Badge>
                              {calc.remaining > 0 && (
                                <span className="text-xs font-medium text-slate-600 tabular-nums">
                                  {formatCurrency(calc.remaining, locale)}
                                </span>
                              )}
                            </div>
                          </td>

                          <td
                            className="px-5 py-4 text-end"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setProfileEnrollmentId(enr.id)}
                                title={t.student360.title}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-brand-200 bg-brand-50/60 px-2.5 py-1.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>360°</span>
                              </button>

                              {isAdmin && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyCredentials(
                                        student.id,
                                        student.email,
                                        student.initialPassword
                                      )
                                    }
                                    title={t.modules.students.table.credentials}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                                  >
                                    {copiedId === student.id ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    ) : (
                                      <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (window.confirm(t.common.confirmDelete)) {
                                        deleteEnrollment(enr.id);
                                      }
                                    }}
                                    title={t.common.delete}
                                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </>
                              )}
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
        </>
      ) : (
        /* Mentors Table */
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3 text-start">{t.roles.mentor}</th>
                  <th className="px-4 py-3 text-start">{t.modules.students.table.specialty}</th>
                  <th className="px-4 py-3 text-start">{t.modules.students.table.contact}</th>
                  <th className="px-4 py-3 text-start">{t.modules.students.table.activeCohorts}</th>
                  <th className="px-4 py-3 text-start">{t.modules.students.table.assignedStudents}</th>
                  <th className="px-5 py-3 text-start">{t.modules.students.table.credentials}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mentors.map((mentor) => {
                  const mentorCohorts = cohorts.filter((c) => c.mentorId === mentor.id);
                  const mentorStudents = enrollments.filter((e) => e.mentorId === mentor.id);
                  return (
                    <tr key={mentor.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800">
                            {mentor.avatarInitials}
                          </span>
                          <span className="font-medium text-slate-900">
                            {locale === "ar" ? mentor.nameAr : mentor.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {locale === "ar" ? mentor.specialtyAr : mentor.specialty}
                      </td>
                      <td className="px-4 py-4">
                        <div className="space-y-0.5 text-xs text-slate-600">
                          <p className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {mentor.email}
                          </p>
                          <p className="flex items-center gap-1.5" dir="ltr">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {mentor.phone}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-800 tabular-nums">
                        {mentorCohorts.length}
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-800 tabular-nums">
                        {mentorStudents.length}
                      </td>
                      <td className="px-5 py-4">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() =>
                              handleCopyCredentials(
                                mentor.id,
                                mentor.email,
                                mentor.initialPassword
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            {copiedId === mentor.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span className="text-emerald-700">
                                  {t.common.copied}
                                </span>
                              </>
                            ) : (
                              <>
                                <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                                <span>{t.common.copy}</span>
                                <Copy className="h-3 w-3 text-slate-400" />
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(t.common.confirmDelete)) {
                                deleteMentor(mentor.id);
                              }
                            }}
                            title={t.common.delete}
                            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.modules.students.form.title}
        subtitle={t.modules.students.form.subtitle}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateStudent} className="space-y-6">
          {/* Account Section */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {t.modules.students.form.sectionAccount}
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.fullNameEn}
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Salma Tarek"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.fullNameAr}
                </label>
                <Input
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="مثال: سلمى طارق"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.email}
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@codiz.tech"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.phone}
                </label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+20 10..."
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.form.password}
              </label>
              <div className="flex gap-2">
                <Input
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  className="font-mono text-xs"
                  required
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setInitialPassword(generateTempPassword())}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{t.modules.students.form.generatePassword}</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Enrollment Section */}
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {t.modules.students.form.sectionEnrollment}
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.cohort}
                </label>
                <Select
                  value={cohortId}
                  onChange={(e) => handleCohortChange(e.target.value)}
                  required
                >
                  {cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {locale === "ar" ? c.nameAr : c.name} (
                      {formatCurrency(c.basePrice, locale)})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.mentor}
                </label>
                <Select
                  value={mentorId}
                  onChange={(e) => setMentorId(e.target.value)}
                  required
                >
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {locale === "ar" ? m.nameAr : m.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {/* Billing Section */}
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {t.modules.students.form.sectionBilling}
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.discount}
                </label>
                <Input
                  type="number"
                  min={0}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.discountReason}
                </label>
                <Input
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                  placeholder="Early Bird, Referral..."
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">
                  {t.student360.nextDueDate} ({t.common.optional})
                </label>
                <Input
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.initialPayment}
                </label>
                <Input
                  type="number"
                  min={0}
                  value={initialPaymentAmount}
                  onChange={(e) => setInitialPaymentAmount(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.paymentMethod}
                </label>
                <Select
                  value={initialPaymentMethod}
                  onChange={(e) =>
                    setInitialPaymentMethod(e.target.value as PaymentMethod)
                  }
                >
                  <option value="instapay">{t.modules.finance.methods.instapay}</option>
                  <option value="vodafone_cash">
                    {t.modules.finance.methods.vodafone_cash}
                  </option>
                  <option value="cash">{t.modules.finance.methods.cash}</option>
                  <option value="bank_transfer">
                    {t.modules.finance.methods.bank_transfer}
                  </option>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.form.receiptUpload}
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 transition hover:border-brand-400 hover:bg-brand-50/30">
                <span className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-slate-400" />
                  <span>
                    {receiptName ?? t.modules.students.form.uploadHint}
                  </span>
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleReceiptChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.common.create}</Button>
          </div>
        </form>
      </Modal>

      {/* Add Mentor Modal */}
      <Modal
        open={mentorModalOpen}
        onClose={() => setMentorModalOpen(false)}
        title={t.modules.students.mentorForm.title}
        subtitle={t.modules.students.mentorForm.subtitle}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateMentor} className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.form.fullNameEn}
              </label>
              <Input
                value={mentorName}
                onChange={(e) => setMentorName(e.target.value)}
                placeholder="e.g., Karim Ashraf"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.form.fullNameAr}
              </label>
              <Input
                value={mentorNameAr}
                onChange={(e) => setMentorNameAr(e.target.value)}
                placeholder="مثال: كريم أشرف"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.form.email}
              </label>
              <Input
                type="email"
                value={mentorEmail}
                onChange={(e) => setMentorEmail(e.target.value)}
                placeholder="mentor@codiz.tech"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.form.phone}
              </label>
              <Input
                value={mentorPhone}
                onChange={(e) => setMentorPhone(e.target.value)}
                placeholder="+20 10..."
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.mentorForm.specialtyEn}
              </label>
              <Input
                value={mentorSpecialty}
                onChange={(e) => setMentorSpecialty(e.target.value)}
                placeholder={t.modules.students.mentorForm.specialtyPlaceholderEn}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.mentorForm.specialtyAr}
              </label>
              <Input
                value={mentorSpecialtyAr}
                onChange={(e) => setMentorSpecialtyAr(e.target.value)}
                placeholder={t.modules.students.mentorForm.specialtyPlaceholderAr}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.students.form.password}
            </label>
            <div className="flex gap-2">
              <Input
                value={mentorPassword}
                onChange={(e) => setMentorPassword(e.target.value)}
                className="font-mono text-xs"
                required
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setMentorPassword(generateTempPassword())}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t.modules.students.form.generatePassword}</span>
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setMentorModalOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.common.create}</Button>
          </div>
        </form>
      </Modal>
      {/* Student 360° Profile Drawer */}
      <StudentProfileDrawer
        enrollmentId={profileEnrollmentId}
        onClose={() => setProfileEnrollmentId(null)}
      />
    </div>
  );
}
