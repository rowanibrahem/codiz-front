"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Search, Calendar, Users, Pencil, Trash2, Layers } from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import {
  cohortsService,
  mentorsService,
  tracksService,
} from "@/services/training-service";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { Cohort, Track } from "@/types";
import type { CohortWithStats, MentorWithStats } from "@/types/training";

export default function CohortsPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const toast = useToast();

  const isAdmin = user?.role === "admin";

  const [tracks, setTracks] = useState<Track[]>([]);
  const [mentors, setMentors] = useState<MentorWithStats[]>([]);
  const [cohorts, setCohorts] = useState<CohortWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [selectedTrack, setSelectedTrack] = useState<string>("all");

  // Cohort modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCohortId, setEditingCohortId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [trackId, setTrackId] = useState("");
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [mentorId, setMentorId] = useState("");
  const [basePrice, setBasePrice] = useState("6500");
  const [startDate, setStartDate] = useState("2027-01-15");
  const [endDate, setEndDate] = useState("2027-04-15");
  const [status, setStatus] = useState<Cohort["status"]>("upcoming");

  // Track modal state
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [trackName, setTrackName] = useState("");
  const [trackNameAr, setTrackNameAr] = useState("");
  const [trackCode, setTrackCode] = useState("");
  const [trackError, setTrackError] = useState("");
  const [trackSubmitting, setTrackSubmitting] = useState(false);

  const loadReferenceData = useCallback(async () => {
    try {
      const [tracksData, mentorsData] = await Promise.all([
        tracksService.list(),
        isAdmin ? mentorsService.list() : Promise.resolve([]),
      ]);
      setTracks(tracksData);
      setMentors(mentorsData);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    }
  }, [isAdmin, locale]);

  const loadCohorts = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await cohortsService.list({
        trackId: selectedTrack,
        search,
      });
      setCohorts(data);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [selectedTrack, search, locale]);

  useEffect(() => {
    void loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCohorts();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadCohorts]);

  const openCreateModal = () => {
    setEditingCohortId(null);
    setFormError("");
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

  const openEditModal = (cohort: CohortWithStats) => {
    setEditingCohortId(cohort.id);
    setFormError("");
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

  const handleSaveCohort = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!name.trim() || !trackId || !mentorId) return;
    if (endDate < startDate) {
      setFormError(
        locale === "ar"
          ? "تاريخ النهاية لا يمكن أن يكون قبل تاريخ البداية."
          : "End date cannot be earlier than start date."
      );
      return;
    }

    setSubmitting(true);
    try {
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
        await cohortsService.update(editingCohortId, payload);
        toast.success(
          locale === "ar" ? "تم تحديث الدفعة بنجاح." : "Cohort updated successfully."
        );
      } else {
        await cohortsService.create(payload);
        toast.success(
          locale === "ar" ? "تم إنشاء الدفعة بنجاح." : "Cohort created successfully."
        );
      }
      setModalOpen(false);
      await loadCohorts();
    } catch (err) {
      setFormError(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCohort = async (cohortId: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      await cohortsService.remove(cohortId);
      setCohorts((prev) => prev.filter((c) => c.id !== cohortId));
      toast.success(
        locale === "ar" ? "تم حذف الدفعة بنجاح." : "Cohort deleted successfully."
      );
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  const handleCreateTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError("");
    if (!trackName.trim() || !trackCode.trim()) return;

    setTrackSubmitting(true);
    try {
      const created = await tracksService.create({
        name: trackName.trim(),
        nameAr: trackNameAr.trim() || trackName.trim(),
        code: trackCode.trim().toUpperCase(),
      });
      setTracks((prev) => [...prev, created]);
      setTrackName("");
      setTrackNameAr("");
      setTrackCode("");
      setTrackModalOpen(false);
      toast.success(
        locale === "ar" ? "تم إنشاء التراك بنجاح." : "Track created successfully."
      );
    } catch (err) {
      setTrackError(formatApiError(err, locale));
    } finally {
      setTrackSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {t.modules.cohorts.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.modules.cohorts.subtitle}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setTrackError("");
                setTrackModalOpen(true);
              }}
            >
              <Layers className="h-4 w-4" />
              <span>{t.modules.cohorts.newTrack}</span>
            </Button>
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              <span>{t.modules.cohorts.newCohort}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedTrack("all")}
            className={cn(
              "cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition",
              selectedTrack === "all"
                ? "bg-slate-900 text-white"
                : "border border-[#e4dff0] bg-white text-slate-600 hover:bg-brand-50/40"
            )}
          >
            {t.common.allTracks}
          </button>
          {tracks.map((track) => (
            <button
              key={track.id}
              onClick={() => setSelectedTrack(track.id)}
              className={cn(
                "cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition",
                selectedTrack === track.id
                  ? "bg-slate-900 text-white"
                  : "border border-[#e4dff0] bg-white text-slate-600 hover:bg-brand-50/40"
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

      {loadError && (
        <InlineAlert
          message={loadError}
          onRetry={() => void loadCohorts()}
          retryLabel={t.common.retry}
        />
      )}

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={4} cols={isAdmin ? 7 : 6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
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
                {cohorts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 8 : 7}
                      className="px-5 py-12 text-center text-sm text-slate-500"
                    >
                      {t.common.noResults}
                    </td>
                  </tr>
                ) : (
                  cohorts.map((cohort) => {
                    const statusVariant =
                      cohort.status === "active"
                        ? "success"
                        : cohort.status === "upcoming"
                          ? "brand"
                          : "neutral";

                    return (
                      <tr
                        key={cohort.id}
                        className="transition-colors hover:bg-brand-50/20"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-200/60 bg-brand-50 text-xs font-bold text-brand-800">
                              {cohort.track?.code ?? "TR"}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900">
                                {locale === "ar" ? cohort.nameAr : cohort.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {locale === "ar"
                                  ? cohort.track?.nameAr
                                  : cohort.track?.name}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                              {cohort.mentor?.avatarInitials ?? "MN"}
                            </span>
                            <span className="text-slate-700">
                              {locale === "ar"
                                ? cohort.mentor?.nameAr
                                : cohort.mentor?.name}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4 tabular-nums">
                          <span className="inline-flex items-center gap-1.5 text-slate-700">
                            <Users className="h-3.5 w-3.5 text-slate-400" />
                            {cohort.studentsCount}
                          </span>
                        </td>

                        <td className="px-4 py-4 font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(cohort.basePrice, locale)}
                        </td>

                        <td className="px-4 py-4">
                          <div className="w-36 space-y-1.5">
                            <div className="flex items-center justify-between text-xs tabular-nums">
                              <span className="font-semibold text-slate-700">
                                {formatCurrency(cohort.totalCollected, locale)}
                              </span>
                              <span className="text-slate-400">
                                {cohort.collectionPercent}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-brand-700 transition-all"
                                style={{ width: `${cohort.collectionPercent}%` }}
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
                                onClick={() => void handleDeleteCohort(cohort.id)}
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
        )}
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
          {formError && <InlineAlert message={formError} />}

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
              disabled={submitting}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? t.common.saving
                : editingCohortId
                  ? t.common.save
                  : t.common.create}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Track Modal */}
      <Modal
        open={trackModalOpen}
        onClose={() => setTrackModalOpen(false)}
        title={t.modules.cohorts.trackForm.title}
        subtitle={t.modules.cohorts.trackForm.subtitle}
      >
        <form onSubmit={handleCreateTrack} className="space-y-4">
          {trackError && <InlineAlert message={trackError} />}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.cohorts.trackForm.nameEn}
            </label>
            <Input
              value={trackName}
              onChange={(e) => setTrackName(e.target.value)}
              placeholder="e.g., Mobile Development"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.cohorts.trackForm.nameAr}
            </label>
            <Input
              value={trackNameAr}
              onChange={(e) => setTrackNameAr(e.target.value)}
              placeholder="مثال: تطوير تطبيقات الموبايل"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              {t.modules.cohorts.trackForm.code}
            </label>
            <Input
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value.toUpperCase())}
              placeholder="e.g., MOB"
              maxLength={10}
              className="font-mono uppercase"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTrackModalOpen(false)}
              disabled={trackSubmitting}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={trackSubmitting}>
              {trackSubmitting ? t.common.saving : t.common.create}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
