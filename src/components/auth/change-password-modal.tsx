"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, KeyRound, LogOut } from "lucide-react";
import { Button, Input } from "@/components/ui/primitives";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { formatApiError } from "@/lib/api-client";

interface ChangePasswordModalProps {
  open: boolean;
  required?: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({
  open,
  required = false,
  onClose,
}: ChangePasswordModalProps) {
  const { changePassword, logout } = useAuth();
  const { t, locale } = useI18n();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setError("");
      setSuccess("");
    }
  }, [open]);

  useEffect(() => {
    if (!open || required) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, required, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 6) {
      setError(t.changePassword.minLengthError);
      return;
    }
    if (newPassword === currentPassword) {
      setError(t.changePassword.samePasswordError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t.changePassword.mismatchError);
      return;
    }

    setSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      setSuccess(t.changePassword.success);
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setError(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
        onClick={() => {
          if (!required) onClose();
        }}
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {required
                  ? t.changePassword.forcedTitle
                  : t.changePassword.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {required
                  ? t.changePassword.forcedSubtitle
                  : t.changePassword.subtitle}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              {t.changePassword.currentLabel}
            </label>
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              {t.changePassword.newLabel}
            </label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              required
              autoComplete="new-password"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              {t.changePassword.confirmLabel}
            </label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
              required
              autoComplete="new-password"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
            {required ? (
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.common.logout}</span>
              </button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onClose}
                disabled={submitting}
              >
                {t.common.cancel}
              </Button>
            )}

            <Button type="submit" disabled={submitting}>
              {submitting ? t.changePassword.saving : t.changePassword.submit}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
