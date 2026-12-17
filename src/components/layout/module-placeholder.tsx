"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { useI18n } from "@/context/i18n-context";

interface ModulePlaceholderProps {
  title: string;
  subtitle: string;
  notice?: string;
  badgeText?: string;
}

export function ModulePlaceholder({
  title,
  subtitle,
  notice,
  badgeText,
}: ModulePlaceholderProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        {badgeText && <Badge variant="brand">{badgeText}</Badge>}
      </div>

      {notice && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          {notice}
        </div>
      )}

      <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <Sparkles className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">
          {t.common.comingSoon}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-slate-500">
          {t.common.comingSoonDesc}
        </p>
      </Card>
    </div>
  );
}
