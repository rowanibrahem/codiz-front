"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Calendar, Users, Pencil, Trash2 } from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useStore } from "@/context/store-context";
import { computeEnrollmentTotals } from "@/data/mock-data";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { Cohort } from "@/types";

export default function CohortsPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const {
    tracks,
    cohorts,
    mentors,
    enrollments,
    addCohort,
    updateCohort,
    deleteCohort,
  } = useStore();

  const [search, setSearch] = useState("");
  const [selectedTrack, setSelectedTrack] = useState<string>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCohortId, setEditingCohortId] = useState<string | null>(null);

  // Create form state
  const [trackId, setTrackId] = useState(tracks[0]?.id ?? "");
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [mentorId, setMentorId] = useState(mentors[0]?.id ?? "");
  const [basePrice, setBasePrice] = useState("6500");
  const [startDate, setStartDate] = useState("2027-01-15");
  const [endDate, setEndDate] = useState("2027-04-15");
  const [status, setStatus] = useState<Cohort["status"]>("upcoming");

  const isAdmin = user?.role === "admin";

  const visibleCohorts = useMemo(() => {
    return cohorts.filter((cohort) => {
      if (user?.role === "mentor" && cohort.mentorId !== user.id) return false;
      if (selectedTrack !== "all" && cohort.trackId !== selectedTrack) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const mentor = mentors.find((m) => m.id === cohort.mentorId);
        const matches =
          cohort.name.toLowerCase().includes(q) ||
          cohort.nameAr.toLowerCase().includes(q) ||
          mentor?.name.toLowerCase().includes(q) ||
          mentor?.nameAr.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [cohorts, mentors, search, selectedTrack, user]);

  const openCreateModal = () => {
    setEditingCohortId(null);
    setTrackId(tracks[0]?.id ?? "");
    setName("");
    setNameAr("");
    setMentorId(mentors[0]?.id ?? "");
    setBasePrice("6500");
    setStartDate("2027-01-15");
    setEndDate("2027-04-15");
    setStatus("upcoming");
    setModalOpen(true);
  };

  const openEditModal = (cohort: Cohort) => {
    setEditingCohortId(cohort.id);
    setTrackId(cohort.trackId);
    setName(cohort.name);
    setNameAr(cohort.nameAr);
    setMentorId(cohort.mentorId);
    setBasePrice(String(cohort.basePrice));
    setStartDate(cohort.startDate);
    setEndDate(cohort.endDate);
    setStatus(cohort.status);
    setModalOpen(true);
  };

  const handleSaveCohort = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !trackId || !mentorId) return;
    const payload = {
      trackId,
      name: name.trim(),
      nameAr: nameAr.trim() || name.trim(),
      mentorId,
      basePrice: Number(basePrice) || 0,
      startDate,
      endDate,
      status,
    };
    if (editingCohortId) {
      updateCohort(editingCohortId, payload);
    } else {
      addCohort(payload);
    }
    setEditingCohortId(null);
    setName("");
    setNameAr("");
    setModalOpen(false);
  };

  const handleDeleteCohort = (cohortId: string) => {
    if (window.confirm(t.common.confirmDelete)) {
      deleteCohort(cohortId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {t.modules.cohorts.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.cohorts.subtitle}
          </p>
        </div>

        {isAdmin && (
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            <span>{t.modules.cohorts.newCohort}</span>
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedTrack("all")}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition",
              selectedTrack === "all"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            )}
          >
            {t.common.allTracks}
          </button>
          {tracks.map((track) => (
            <button
              key={track.id}
              onClick={() => setSelectedTrack(track.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition",
                selectedTrack === track.id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              {locale === "ar" ? track.nameAr : track.name}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.modules.cohorts.searchPlaceholder}
            className="ps-9"
          />
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="px-5 py-3 text-start">{t.modules.cohorts.table.cohort}</th>
                <th className="px-4 py-3 text-start">{t.modules.cohorts.table.mentor}</th>
                <th className="px-4 py-3 text-start">{t.modules.cohorts.table.students}</th>
                <th className="px-4 py-3 text-start">{t.modules.cohorts.table.fee}</th>
                <th className="px-4 py-3 text-start">{t.modules.cohorts.table.collection}</th>
                <th className="px-4 py-3 text-start">{t.modules.cohorts.table.schedule}</th>
                <th className="px-4 py-3 text-start">{t.modules.cohorts.table.status}</th>
                {isAdmin && (
                  <th className="px-5 py-3 text-end">{t.common.actions}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleCohorts.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 8 : 7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    {t.common.noResults}
                  </td>
                </tr>
              ) : (
                visibleCohorts.map((cohort) => {
                  const track = tracks.find((tr) => tr.id === cohort.trackId);
                  const mentor = mentors.find((m) => m.id === cohort.mentorId);
                  const cohortEnrollments = enrollments.filter(
                    (e) => e.cohortId === cohort.id
                  );
                  const totals = cohortEnrollments.reduce(
                    (acc, enr) => {
                      const calc = computeEnrollmentTotals(enr);
                      return {
                        net: acc.net + calc.netPrice,
                        paid: acc.paid + calc.totalPaid,
                      };
                    },
                    { net: 0, paid: 0 }
                  );
                  const pct =
                    totals.net > 0
                      ? Math.min(100, Math.round((totals.paid / totals.net) * 100))
                      : 0;

                  const statusVariant =
                    cohort.status === "active"
                      ? "success"
                      : cohort.status === "upcoming"
                        ? "brand"
                        : "neutral";

                  return (
                    <tr
                      key={cohort.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                            {track?.code ?? "TR"}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">
                              {locale === "ar" ? cohort.nameAr : cohort.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {locale === "ar" ? track?.nameAr : track?.name}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                            {mentor?.avatarInitials ?? "MN"}
                          </span>
                          <span className="text-slate-700">
                            {locale === "ar" ? mentor?.nameAr : mentor?.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 text-slate-700">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          {cohortEnrollments.length}
                        </span>
                      </td>

                      <td className="px-4 py-4 font-medium text-slate-900 tabular-nums">
                        {formatCurrency(cohort.basePrice, locale)}
                      </td>

                      <td className="px-4 py-4">
                        <div className="w-36 space-y-1.5">
                          <div className="flex items-center justify-between text-xs tabular-nums">
                            <span className="font-medium text-slate-700">
                              {formatCurrency(totals.paid, locale)}
                            </span>
                            <span className="text-slate-400">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-brand-700 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formatDate(cohort.startDate, locale)} –{" "}
                          {formatDate(cohort.endDate, locale)}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <Badge variant={statusVariant} dot>
                          {t.common[cohort.status]}
                        </Badge>
                      </td>

                      {isAdmin && (
                        <td className="px-5 py-4 text-end">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(cohort)}
                              title={t.common.edit}
                              className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCohort(cohort.id)}
                              title={t.common.delete}
                              className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create / Edit Cohort Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingCohortId
            ? `${t.common.edit} — ${name}`
            : t.modules.cohorts.form.title
        }
        subtitle={t.modules.cohorts.form.subtitle}
      >
        <form onSubmit={handleSaveCohort} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.cohorts.form.track}
              </label>
              <Select
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                required
              >
                {tracks.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {locale === "ar" ? tr.nameAr : tr.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.cohorts.form.mentor}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.cohorts.form.nameEn}
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Frontend Batch 13"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.cohorts.form.nameAr}
              </label>
              <Input
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: فرونت إند — دفعة 13"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.cohorts.form.basePrice}
              </label>
              <Input
                type="number"
                min={0}
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.cohorts.form.status}
              </label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as Cohort["status"])}
              >
                <option value="upcoming">{t.common.upcoming}</option>
                <option value="active">{t.common.active}</option>
                <option value="completed">{t.common.completed}</option>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.cohorts.form.startDate}
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                {t.modules.cohorts.form.endDate}
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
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
            <Button type="submit">
              {editingCohortId ? t.common.save : t.common.create}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
