"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Megaphone, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { InlineAlert, TableSkeleton } from "@/components/ui/feedback";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { useToast } from "@/context/toast-context";
import { formatApiError } from "@/lib/api-client";
import { announcementsService } from "@/services/tasks-service";
import { cohortsService } from "@/services/training-service";
import { formatDate } from "@/lib/utils";
import type { ApiAnnouncement } from "@/types/tasks";
import type { CohortWithStats } from "@/types/training";

export function AnnouncementsPanel() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const toast = useToast();

  const isStaff = user?.role === "admin" || user?.role === "mentor";

  const [announcements, setAnnouncements] = useState<ApiAnnouncement[]>([]);
  const [cohorts, setCohorts] = useState<CohortWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cohortId, setCohortId] = useState("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await announcementsService.list();
      setAnnouncements(data);
    } catch (err) {
      setLoadError(formatApiError(err, locale));
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadAnnouncements();
    if (isStaff) {
      cohortsService
        .list()
        .then(setCohorts)
        .catch(() => {});
    }
  }, [loadAnnouncements, isStaff]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !body.trim()) return;
    setFormError("");
    setSubmitting(true);
    try {
      const created = await announcementsService.create({
        cohortId: cohortId === "all" ? null : cohortId,
        title: title.trim(),
        body: body.trim(),
      });
      setAnnouncements((prev) => [created, ...prev]);
      setTitle("");
      setBody("");
      setCohortId("all");
      setModalOpen(false);
      toast.success(
        locale === "ar" ? "تم نشر الإعلان بنجاح." : "Announcement posted."
      );
    } catch (err) {
      setFormError(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      await announcementsService.remove(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      toast.success(
        locale === "ar" ? "تم حذف الإعلان." : "Announcement deleted."
      );
    } catch (err) {
      toast.error(formatApiError(err, locale));
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Megaphone className="h-4.5 w-4.5" />
          </span>
          <h2 className="text-base font-bold text-slate-900">
            {t.announcements.title}
          </h2>
        </div>

        {isStaff && (
          <Button
            size="sm"
            onClick={() => {
              setFormError("");
              setModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.announcements.newAnnouncement}</span>
          </Button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {loading ? (
          <TableSkeleton rows={2} cols={1} />
        ) : loadError ? (
          <InlineAlert
            message={loadError}
            onRetry={() => void loadAnnouncements()}
            retryLabel={t.common.retry}
          />
        ) : announcements.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
            {t.announcements.empty}
          </p>
        ) : (
          announcements.map((ann) => {
            const canDelete =
              user?.role === "admin" ||
              (user?.role === "mentor" && ann.authorId === user.id);

            return (
              <div
                key={ann.id}
                className="rounded-2xl border border-[#e7e3f0] bg-[#fcfbfe] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        {ann.title}
                      </h3>
                      <Badge variant="brand">
                        {!ann.cohortId
                          ? t.announcements.allCohorts
                          : locale === "ar"
                            ? (ann.cohort?.nameAr ?? "")
                            : (ann.cohort?.name ?? "")}
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {ann.body}
                    </p>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(ann.id)}
                      title={t.common.delete}
                      className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    {locale === "ar" ? ann.authorNameAr : ann.authorName} ·{" "}
                    {t.roles[ann.authorRole]}
                  </span>
                  <span className="tabular-nums">
                    {formatDate(ann.createdAt, locale)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Post Announcement Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.announcements.newAnnouncement}
      >
        <form onSubmit={handlePost} className="space-y-4">
          {formError && <InlineAlert message={formError} />}

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.announcements.cohortLabel}
            </label>
            <Select
              value={cohortId}
              onChange={(e) => setCohortId(e.target.value)}
            >
              <option value="all">{t.announcements.allCohorts}</option>
              {cohorts.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ar" ? c.nameAr : c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.announcements.titleLabel}
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.announcements.titlePlaceholder}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              {t.announcements.bodyLabel}
            </label>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t.announcements.bodyPlaceholder}
              required
              className="w-full rounded-xl border border-[#e4dff0] bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100/80"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? t.common.saving : t.common.create}
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}
