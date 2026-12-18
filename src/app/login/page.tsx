"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarCheck,
  GraduationCap,
  KanbanSquare,
  Languages,
  Layers,
  Lock,
  Mail,
  Shield,
  UserCheck,
} from "lucide-react";
import { CodizLogo } from "@/components/brand/codiz-logo";
import { Button, Card, Input } from "@/components/ui/primitives";
import { useAuth } from "@/context/auth-context";
import { useI18n } from "@/context/i18n-context";
import { formatApiError } from "@/lib/api-client";
import type { Role } from "@/types";

const DEMO_CREDENTIALS: Record<Role, { email: string; password: string }> = {
  admin: { email: "admin@codiz.tech", password: "Codiz@123" },
  mentor: { email: "mentor@codiz.tech", password: "Codiz@123" },
  student: { email: "student@codiz.tech", password: "Codiz@123" },
};

export default function LoginPage() {
  const router = useRouter();
  const { user, login, sessionExpired, clearSessionExpired } = useAuth();
  const { t, locale, toggleLocale } = useI18n();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace("/dashboard");
    }
  }, [user, router]);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setError("");
    clearSessionExpired();

    if (!targetEmail.trim() || !targetPassword.trim()) {
      setError(t.login.invalidCredentials);
      return;
    }

    setSubmitting(true);
    try {
      await login(targetEmail, targetPassword);
      router.push("/dashboard");
    } catch (err) {
      setError(formatApiError(err, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  const handleDemoLogin = (role: Role) => {
    const creds = DEMO_CREDENTIALS[role];
    setEmail(creds.email);
    setPassword(creds.password);
    void performLogin(creds.email, creds.password);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand Showcase Panel */}
      <div className="codiz-gradient relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div className="codiz-hero-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="pointer-events-none absolute -top-24 -end-24 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -start-24 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl" />

        <div className="relative z-10">
          <CodizLogo
            size="lg"
            variant="light"
            showTagline
            tagline={t.brand.tagline}
          />
        </div>

        <div className="relative z-10 max-w-lg space-y-8">
          <div className="space-y-4">
            <h1 className="text-3xl leading-snug font-bold tracking-tight xl:text-4xl">
              {t.login.heroTitle}
            </h1>
            <p className="text-base leading-relaxed text-purple-100/80">
              {t.login.heroSubtitle}
            </p>
          </div>

          {/* Floating Feature Preview Chips */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300">
                <Layers className="h-4 w-4" />
              </div>
              <p className="mt-2.5 text-xs font-semibold text-white">
                {locale === "ar" ? "مسارك التدريبي" : "Learning Path"}
              </p>
              <p className="mt-0.5 text-[11px] text-purple-200/75">
                {locale === "ar" ? "متابعة مستمرة لتقدمك" : "Track your progress"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-400/20 text-sky-300">
                <CalendarCheck className="h-4 w-4" />
              </div>
              <p className="mt-2.5 text-xs font-semibold text-white">
                {locale === "ar" ? "السيشنز والتوجيه" : "Sessions & Guidance"}
              </p>
              <p className="mt-0.5 text-[11px] text-purple-200/75">
                {locale === "ar" ? "تسجيلات وفيدباك مباشر" : "Recordings & feedback"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                <KanbanSquare className="h-4 w-4" />
              </div>
              <p className="mt-2.5 text-xs font-semibold text-white">
                {locale === "ar" ? "بيئة عمل حقيقية" : "Real Workspace"}
              </p>
              <p className="mt-0.5 text-[11px] text-purple-200/75">
                {locale === "ar" ? "مشاريع ومراجعة كود" : "Projects & code reviews"}
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-purple-200/60">
          © {new Date().getFullYear()} Codiz Academy. All rights reserved.
        </p>
      </div>

      {/* Login Form Panel */}
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <CodizLogo size="sm" />
          </div>
          <button
            onClick={toggleLocale}
            className="ms-auto inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4dff0] bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
          >
            <Languages className="h-4 w-4 text-brand-600" />
            <span>{t.common.switchLanguage}</span>
          </button>
        </div>

        <div className="mx-auto my-8 w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {t.login.title}
            </h2>
            <p className="text-sm text-slate-500">{t.login.subtitle}</p>
          </div>

          {sessionExpired && !error && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t.login.sessionExpired}</span>
            </div>
          )}

          <Card className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {t.login.emailLabel}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.login.emailPlaceholder}
                    className="ps-10"
                    autoComplete="email"
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {t.login.passwordLabel}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.login.passwordPlaceholder}
                    className="ps-10"
                    autoComplete="current-password"
                    disabled={submitting}
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? t.login.signingIn : t.login.submit}
              </Button>
            </form>
          </Card>

          {/* Demo Accounts (Real Backend Seed Login) */}
          <Card className="border-dashed border-brand-200 bg-brand-50/50 p-4">
            <p className="text-xs font-semibold text-brand-900">
              {t.login.demoSectionTitle}
            </p>
            <p className="mt-1 text-xs text-slate-600">{t.login.demoHint}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => handleDemoLogin("admin")}
                className="flex-col gap-1.5 py-3 text-xs"
              >
                <Shield className="h-4 w-4 text-brand-700" />
                <span>{t.roles.admin}</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => handleDemoLogin("mentor")}
                className="flex-col gap-1.5 py-3 text-xs"
              >
                <UserCheck className="h-4 w-4 text-brand-700" />
                <span>{t.roles.mentor}</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => handleDemoLogin("student")}
                className="flex-col gap-1.5 py-3 text-xs"
              >
                <GraduationCap className="h-4 w-4 text-brand-700" />
                <span>{t.roles.student}</span>
              </Button>
            </div>
          </Card>
        </div>

        <div />
      </div>
    </div>
  );
}
