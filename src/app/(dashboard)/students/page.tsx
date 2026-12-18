"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Copy,
  Check,
  KeyRound,
  RefreshCw,
  Mail,
  Phone,
  Trash2,
  Eye,
  Pencil,
  Upload,
} from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { StudentProfileDrawer } from "@/components/students/student-profile-drawer";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { financeService } from "@/services/finance-service";
import {
  cohortsService,
  mentorsService,
  studentsService,
} from "@/services/training-service";
import { cn, formatCurrency } from "@/lib/utils";
import type { PaymentMethod, StudentStatus } from "@/types";
import type {
  CohortWithStats,
  MentorWithStats,
  StudentListItem,
} from "@/types/training";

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
  const toast = useToast();

  const isAdmin = user?.role === "admin";

  const [activeTab, setActiveTab] = useState<"students" | "mentors">("students");
  const [cohorts, setCohorts] = useState<CohortWithStats[]>([]);
  const [mentors, setMentors] = useState<MentorWithStats[]>([]);
  const [studentRows, setStudentRows] = useState<StudentListItem[]>([]);

  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingMentors, setLoadingMentors] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [mentorFilter, setMentorFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | StudentStatus>("all");

  // Newly created credentials banner (since backend never exposes passwordHash)
  const [recentCreds, setRecentCreds] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [copiedRecent, setCopiedRecent] = useState(false);

  // Drawers & Modals
  const [profileEnrollmentId, setProfileEnrollmentId] = useState<string | null>(
    null
  );
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [mentorModalOpen, setMentorModalOpen] = useState(false);
  const [editingMentorId, setEditingMentorId] = useState<string | null>(null);

  // Add Student form state
  const [studentFormError, setStudentFormError] = useState("");
  const [studentSubmitting, setStudentSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [initialPassword, setInitialPassword] = useState(generateTempPassword());
  const [cohortId, setCohortId] = useState("");
  const [mentorId, setMentorId] = useState("");
  const [customBasePrice, setCustomBasePrice] = useState("");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [discountReason, setDiscountReason] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");
  const [initialPaymentAmount, setInitialPaymentAmount] = useState("");
  const [initialPaymentMethod, setInitialPaymentMethod] =
    useState<PaymentMethod>("instapay");
  const [initialPaymentNote, setInitialPaymentNote] = useState("");
  const [initialReceiptFile, setInitialReceiptFile] = useState<File | null>(
    null
  );

  // Add / Edit Mentor form state
  const [mentorFormError, setMentorFormError] = useState("");
  const [mentorSubmitting, setMentorSubmitting] = useState(false);
  const [mentorName, setMentorName] = useState("");
  const [mentorNameAr, setMentorNameAr] = useState("");
  const [mentorEmail, setMentorEmail] = useState("");
  const [mentorPhone, setMentorPhone] = useState("");
  const [mentorSpecialty, setMentorSpecialty] = useState("");
  const [mentorSpecialtyAr, setMentorSpecialtyAr] = useState("");
  const [mentorPassword, setMentorPassword] = useState(generateTempPassword());

  const loadReferenceData = useCallback(async () => {
    setLoadingMentors(true);
    try {
      const [cohortsData, mentorsData] = await Promise.all([
        cohortsService.list(),
        mentorsService.list(),
      ]);
      setCohorts(cohortsData);
      setMentors(mentorsData);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoadingMentors(false);
    }
  }, [locale]);

  const loadStudents = useCallback(async () => {
    setLoadingStudents(true);
    setLoadError("");
    try {
      const data = await studentsService.list({
        search,
        cohortId,
        mentorId,
        status: statusFilter,
      });
      setStudentRows(data);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoadingStudents(false);
    }
  }, [search, cohortId, mentorId, statusFilter, locale]);

  useEffect(() => {
    void loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStudents();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadStudents]);

  const openAddStudentModal = () => {
    setStudentFormError("");
    setName("");
    setNameAr("");
    setEmail("");
    setPhone("");
    setInitialPassword(generateTempPassword());
    const firstCohort = cohorts[0];
    setCohortId(firstCohort?.id ?? "");
    setMentorId(firstCohort?.mentorId ?? mentors[0]?.id ?? "");
    setCustomBasePrice(
      firstCohort ? String(firstCohort.basePrice) : ""
    );
    setDiscountAmount("0");
    setDiscountReason("");
    setNextDueDate("");
    setInitialPaymentAmount("");
    setInitialPaymentMethod("instapay");
    setInitialPaymentNote("");
    setInitialReceiptFile(null);
    setStudentModalOpen(true);
  };

  const openAddMentorModal = () => {
    setEditingMentorId(null);
    setMentorFormError("");
    setMentorName("");
    setMentorNameAr("");
    setMentorEmail("");
    setMentorPhone("");
    setMentorSpecialty("");
    setMentorSpecialtyAr("");
    setMentorPassword(generateTempPassword());
    setMentorModalOpen(true);
  };

  const openEditMentorModal = (m: MentorWithStats) => {
    setEditingMentorId(m.id);
    setMentorFormError("");
    setMentorName(m.name);
    setMentorNameAr(m.nameAr);
    setMentorEmail(m.email);
    setMentorPhone(m.phone ?? "");
    setMentorSpecialty(m.specialty ?? "");
    setMentorSpecialtyAr(m.specialtyAr ?? "");
    setMentorModalOpen(true);
  };

  const handleCohortChange = (nextCohortId: string) => {
    setCohortId(nextCohortId);
    const matched = cohorts.find((c) => c.id === nextCohortId);
    if (matched) {
      setMentorId(matched.mentorId);
      setCustomBasePrice(String(matched.basePrice));
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentFormError("");
    if (!name.trim() || !email.trim() || !cohortId || !mentorId) return;

    setStudentSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const createdPassword = initialPassword.trim();
      const payAmt = Number(initialPaymentAmount) || 0;

      const selectedCohort = cohorts.find((c) => c.id === cohortId);
      const parsedBasePrice =
        customBasePrice.trim() !== ""
          ? Math.max(0, Number(customBasePrice) || 0)
          : selectedCohort?.basePrice;

      const shouldUploadInitialPaymentSeparately =
        payAmt > 0 && Boolean(initialReceiptFile);

      const createdStudent = await studentsService.create({
        name: name.trim(),
        nameAr: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        initialPassword: createdPassword,
        cohortId,
        mentorId,
        basePrice: parsedBasePrice,
        discountAmount: Number(discountAmount) || 0,
        discountReason: discountReason.trim() || undefined,
        nextDueDate: nextDueDate || undefined,
        ...(payAmt > 0 && !shouldUploadInitialPaymentSeparately
          ? {
              initialPaymentAmount: payAmt,
              initialPaymentMethod,
              initialPaymentNote: initialPaymentNote.trim() || undefined,
            }
          : {}),
      });

      if (shouldUploadInitialPaymentSeparately && createdStudent.enrollmentId) {
        try {
          await financeService.recordPayment(createdStudent.enrollmentId, {
            amount: payAmt,
            date: new Date().toISOString().slice(0, 10),
            method: initialPaymentMethod,
            note: initialPaymentNote.trim() || "Initial installment",
            receiptFile: initialReceiptFile,
          });
        } catch (uploadErr) {
          toast.error(
            locale === "ar"
              ? `تم تسجيل الطالب، لكن فشل رفع وصل الدفعة الأولى: ${formatApiError(uploadErr, locale)}`
              : `Student registered, but failed to upload initial payment receipt: ${formatApiError(uploadErr, locale)}`
          );
        }
      }

      setRecentCreds({
        name: name.trim(),
        email: cleanEmail,
        password: createdPassword,
      });
      setCopiedRecent(false);
      setStudentModalOpen(false);
      toast.success(
        locale === "ar"
          ? "تم تسجيل الطالب وإنشاء حسابه بنجاح."
          : "Student registered and account created."
      );
      await Promise.all([loadStudents(), loadReferenceData()]);
    } catch (err) {
      setStudentFormError(formatApiError(err, locale));
    } finally {
      setStudentSubmitting(false);
    }
  };

  const handleSaveMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    setMentorFormError("");
    if (!mentorName.trim() || !mentorEmail.trim()) return;

    setMentorSubmitting(true);
    try {
      const cleanEmail = mentorEmail.trim().toLowerCase();
      if (editingMentorId) {
        await mentorsService.update(editingMentorId, {
          name: mentorName.trim(),
          nameAr: mentorName.trim(),
          email: cleanEmail,
          phone: mentorPhone.trim(),
          specialty: mentorSpecialty.trim(),
          specialtyAr: mentorSpecialty.trim(),
        });
        toast.success(
          locale === "ar"
            ? "تم تحديث بيانات المينتور بنجاح."
            : "Mentor updated successfully."
        );
      } else {
        const createdPassword = mentorPassword.trim();
        await mentorsService.create({
          name: mentorName.trim(),
          nameAr: mentorName.trim(),
          email: cleanEmail,
          phone: mentorPhone.trim(),
          specialty: mentorSpecialty.trim(),
          specialtyAr: mentorSpecialty.trim(),
          initialPassword: createdPassword,
        });
        setRecentCreds({
          name: mentorName.trim(),
          email: cleanEmail,
          password: createdPassword,
        });
        setCopiedRecent(false);
        toast.success(
          locale === "ar"
            ? "تم إنشاء حساب المينتور بنجاح."
            : "Mentor account created successfully."
        );
      }

      setMentorModalOpen(false);
      setActiveTab("mentors");
      await loadReferenceData();
    } catch (err) {
      setMentorFormError(formatApiError(err, locale));
    } finally {
      setMentorSubmitting(false);
    }
  };

  const handleReassignMentor = async (
    enrollmentId: string,
    nextMentorId: string
  ) => {
    try {
      await studentsService.update(enrollmentId, { mentorId: nextMentorId });
      toast.success(
        locale === "ar"
          ? "تم تغيير المينتور المسؤول بنجاح."
          : "Assigned mentor updated."
      );
      await Promise.all([loadStudents(), loadReferenceData()]);
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  const handleDeleteEnrollment = async (enrollmentId: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      await studentsService.remove(enrollmentId);
      setStudentRows((prev) =>
        prev.filter((row) => row.enrollmentId !== enrollmentId)
      );
      toast.success(
        locale === "ar"
          ? "تم حذف تسجيل الطالب بنجاح."
          : "Enrollment deleted successfully."
      );
      await loadReferenceData();
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  const handleDeleteMentor = async (id: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      await mentorsService.remove(id);
      setMentors((prev) => prev.filter((m) => m.id !== id));
      toast.success(
        locale === "ar"
          ? "تم حذف المينتور بنجاح."
          : "Mentor deleted successfully."
      );
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  const handleCopyRecentCredentials = () => {
    if (!recentCreds) return;
    const text = `Email: ${recentCreds.email}\nPassword: ${recentCreds.password}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedRecent(true);
    setTimeout(() => setCopiedRecent(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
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
              onClick={openAddMentorModal}
            >
              <Plus className="h-4 w-4" />
              <span>{t.modules.students.addMentor}</span>
            </Button>
            <Button
              variant={activeTab === "students" ? "primary" : "secondary"}
              onClick={openAddStudentModal}
            >
              <Plus className="h-4 w-4" />
              <span>{t.modules.students.addStudent}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Newly Created Account Credentials Banner */}
      {recentCreds && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3.5 text-xs">
          <div className="flex items-start gap-2.5">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div className="space-y-0.5">
              <p className="font-bold text-emerald-900">
                {locale === "ar"
                  ? `تم إنشاء حساب ${recentCreds.name} — انسخ بيانات الدخول الآن:`
                  : `Account created for ${recentCreds.name} — copy credentials now:`}
              </p>
              <p className="font-mono text-emerald-800" dir="ltr">
                {recentCreds.email} · {recentCreds.password}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={handleCopyRecentCredentials}
            >
              {copiedRecent ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{t.common.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t.common.copy}</span>
                </>
              )}
            </Button>
            <button
              type="button"
              onClick={() => setRecentCreds(null)}
              className="cursor-pointer px-2 py-1 text-xs font-medium text-emerald-800 hover:underline"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}

      {/* Tabs (Admin only) */}
      {isAdmin && (
        <div className="flex items-center gap-1 border-b border-slate-200">
          <button
            onClick={() => setActiveTab("students")}
            className={cn(
              "cursor-pointer border-b-2 px-4 py-2.5 text-sm font-semibold transition",
              activeTab === "students"
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            {t.modules.students.tabStudents}
            <span className="ms-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 tabular-nums">
              {studentRows.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("mentors")}
            className={cn(
              "cursor-pointer border-b-2 px-4 py-2.5 text-sm font-semibold transition",
              activeTab === "mentors"
                ? "border-brand-700 text-brand-900"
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

      {loadError && (
        <InlineAlert
          message={loadError}
          onRetry={() => {
            void loadReferenceData();
            void loadStudents();
          }}
          retryLabel={t.common.retry}
        />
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
            {loadingStudents ? (
              <TableSkeleton rows={5} cols={6} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
                      <th className="px-5 py-3 text-start">
                        {t.modules.students.table.student}
                      </th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.students.table.cohort}
                      </th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.students.table.mentor}
                      </th>
                      <th className="px-4 py-3 text-start">{t.common.status}</th>
                      <th className="px-4 py-3 text-start">
                        {t.modules.students.table.balance}
                      </th>
                      <th className="px-5 py-3 text-end">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-12 text-center text-sm text-slate-500"
                        >
                          {t.common.noResults}
                        </td>
                      </tr>
                    ) : (
                      studentRows.map((row) => {
                        const calc = row.financeSummary;
                        const statusVariant =
                          calc.paymentStatus === "paid"
                            ? "success"
                            : calc.paymentStatus === "partial"
                              ? "warning"
                              : "danger";

                        return (
                          <tr
                            key={row.enrollmentId}
                            onClick={() =>
                              setProfileEnrollmentId(row.enrollmentId)
                            }
                            className="cursor-pointer transition-colors hover:bg-brand-50/25"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800">
                                  {row.student.avatarInitials}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900">
                                    {locale === "ar"
                                      ? row.student.nameAr
                                      : row.student.name}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {row.student.email}
                                    {row.student.phone ? (
                                      <>
                                        {" · "}
                                        <span dir="ltr">{row.student.phone}</span>
                                      </>
                                    ) : null}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                                  {row.track?.code}
                                </span>
                                <span className="text-slate-700">
                                  {locale === "ar"
                                    ? row.cohort?.nameAr
                                    : row.cohort?.name}
                                </span>
                              </div>
                            </td>

                            <td
                              className="px-4 py-4"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {isAdmin ? (
                                <Select
                                  value={row.mentor.id}
                                  onChange={(e) =>
                                    void handleReassignMentor(
                                      row.enrollmentId,
                                      e.target.value
                                    )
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
                                  {locale === "ar"
                                    ? row.mentor.nameAr
                                    : row.mentor.name}
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <Badge
                                variant={STUDENT_STATUS_BADGE[row.status]}
                                dot
                              >
                                {t.studentStatus[row.status]}
                              </Badge>
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <Badge variant={statusVariant} dot>
                                  {t.modules.finance.status[calc.paymentStatus]}
                                </Badge>
                                {calc.remaining > 0 && (
                                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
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
                                  onClick={() =>
                                    setProfileEnrollmentId(row.enrollmentId)
                                  }
                                  title={t.student360.title}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-brand-200 bg-brand-50/60 px-2.5 py-1.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>360°</span>
                                </button>

                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeleteEnrollment(
                                        row.enrollmentId
                                      )
                                    }
                                    title={t.common.delete}
                                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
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
            )}
          </Card>
        </>
      ) : (
        /* Mentors Table */
        <Card className="overflow-hidden">
          {loadingMentors ? (
            <TableSkeleton rows={4} cols={6} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
                    <th className="px-5 py-3 text-start">{t.roles.mentor}</th>
                    <th className="px-4 py-3 text-start">
                      {t.modules.students.table.specialty}
                    </th>
                    <th className="px-4 py-3 text-start">
                      {t.modules.students.table.contact}
                    </th>
                    <th className="px-4 py-3 text-start">
                      {t.modules.students.table.activeCohorts}
                    </th>
                    <th className="px-4 py-3 text-start">
                      {t.modules.students.table.assignedStudents}
                    </th>
                    {isAdmin && (
                      <th className="px-5 py-3 text-end">{t.common.actions}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mentors.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 6 : 5}
                        className="px-5 py-12 text-center text-sm text-slate-500"
                      >
                        {t.common.noResults}
                      </td>
                    </tr>
                  ) : (
                    mentors.map((mentor) => (
                      <tr key={mentor.id} className="hover:bg-brand-50/20">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800">
                              {mentor.avatarInitials}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {locale === "ar" ? mentor.nameAr : mentor.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-slate-600">
                          {locale === "ar"
                            ? (mentor.specialtyAr ?? "—")
                            : (mentor.specialty ?? "—")}
                        </td>
                        <td className="px-4 py-4">
                          <div className="space-y-0.5 text-xs text-slate-600">
                            <p className="flex items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5 text-slate-400" />
                              {mentor.email}
                            </p>
                            {mentor.phone && (
                              <p className="flex items-center gap-1.5" dir="ltr">
                                <Phone className="h-3.5 w-3.5 text-slate-400" />
                                {mentor.phone}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-800 tabular-nums">
                          {mentor.cohortsCount}
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-800 tabular-nums">
                          {mentor.studentsCount}
                        </td>
                        {isAdmin && (
                          <td className="px-5 py-4 text-end">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditMentorModal(mentor)}
                                title={t.common.edit}
                                className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteMentor(mentor.id)}
                                title={t.common.delete}
                                className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Add Student Modal */}
      <Modal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        title={t.modules.students.form.title}
        subtitle={t.modules.students.form.subtitle}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateStudent} className="space-y-6">
          {studentFormError && <InlineAlert message={studentFormError} />}

          {/* Account Section */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {t.modules.students.form.sectionAccount}
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.fullNameEn}
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={locale === "ar" ? "مثال: سلمى طارق" : "e.g., Salma Tarek"}
                  required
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
                  minLength={6}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {t.modules.students.form.sectionBilling}
              </h3>
              <button
                type="button"
                onClick={() => {
                  const cohortDefault =
                    cohorts.find((c) => c.id === cohortId)?.basePrice ?? 0;
                  const effectiveFee =
                    customBasePrice.trim() !== ""
                      ? Math.max(0, Number(customBasePrice) || 0)
                      : cohortDefault;
                  setDiscountAmount(String(effectiveFee));
                  setDiscountReason(t.modules.students.form.freeSeatReason);
                  setInitialPaymentAmount("0");
                }}
                className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                {t.modules.students.form.freeSeat100}
              </button>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700">
                    {t.modules.students.form.customCourseFee}
                  </label>
                  {(() => {
                    const cohortDefault = cohorts.find(
                      (c) => c.id === cohortId
                    )?.basePrice;
                    return cohortDefault !== undefined ? (
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {t.modules.students.form.cohortDefaultHint}:{" "}
                        {formatCurrency(cohortDefault, locale)}
                      </span>
                    ) : null;
                  })()}
                </div>
                <Input
                  type="number"
                  min={0}
                  value={customBasePrice}
                  onChange={(e) => setCustomBasePrice(e.target.value)}
                />
              </div>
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
              <div className="space-y-1">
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
                  {t.modules.finance.table.note} ({t.common.optional})
                </label>
                <Input
                  value={initialPaymentNote}
                  onChange={(e) => setInitialPaymentNote(e.target.value)}
                  placeholder="First installment..."
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">
                  {t.modules.students.form.receiptUpload}
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 transition hover:border-brand-400 hover:bg-brand-50/30">
                  <span className="flex items-center gap-2 truncate">
                    <Upload className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate">
                      {initialReceiptFile?.name ??
                        t.modules.students.form.uploadHint}
                    </span>
                  </span>
                  {initialReceiptFile && (
                    <Badge variant="success">
                      {t.modules.finance.drawer.receiptAttached}
                    </Badge>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setStudentFormError("");
                      if (file.size > 5 * 1024 * 1024) {
                        setStudentFormError(
                          locale === "ar"
                            ? "حجم الملف أكبر من الحد المسموح (5 ميجابايت)."
                            : "File size exceeds the 5 MB limit."
                        );
                        return;
                      }
                      setInitialReceiptFile(file);
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStudentModalOpen(false)}
              disabled={studentSubmitting}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={studentSubmitting}>
              {studentSubmitting ? t.common.saving : t.common.create}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Mentor Modal */}
      <Modal
        open={mentorModalOpen}
        onClose={() => setMentorModalOpen(false)}
        title={
          editingMentorId
            ? `${t.common.edit} — ${mentorName}`
            : t.modules.students.mentorForm.title
        }
        subtitle={t.modules.students.mentorForm.subtitle}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveMentor} className="space-y-4">
          {mentorFormError && <InlineAlert message={mentorFormError} />}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.form.fullNameEn}
              </label>
              <Input
                value={mentorName}
                onChange={(e) => setMentorName(e.target.value)}
                placeholder={locale === "ar" ? "مثال: كريم أشرف" : "e.g., Karim Ashraf"}
                required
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
            <div className="space-y-1 sm:col-span-2">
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
          </div>

          {!editingMentorId && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.students.form.password}
              </label>
              <div className="flex gap-2">
                <Input
                  value={mentorPassword}
                  onChange={(e) => setMentorPassword(e.target.value)}
                  className="font-mono text-xs"
                  minLength={6}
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
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setMentorModalOpen(false)}
              disabled={mentorSubmitting}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={mentorSubmitting}>
              {mentorSubmitting
                ? t.common.saving
                : editingMentorId
                  ? t.common.save
                  : t.common.create}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Student 360° Profile Drawer (Live API) */}
      <StudentProfileDrawer
        enrollmentId={profileEnrollmentId}
        onClose={() => setProfileEnrollmentId(null)}
        onUpdated={() => {
          void loadStudents();
          void loadReferenceData();
        }}
      />
    </div>
  );
}
