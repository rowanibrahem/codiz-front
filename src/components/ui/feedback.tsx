import React from "react";
import { AlertCircle, CheckCircle2, Info, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function InlineAlert({
  variant = "error",
  message,
  onRetry,
  retryLabel = "Retry",
  className,
}: {
  variant?: "error" | "success" | "info";
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium",
        variant === "error" && "border-rose-200 bg-rose-50 text-rose-800",
        variant === "success" && "border-emerald-200 bg-emerald-50 text-emerald-800",
        variant === "info" && "border-brand-200 bg-brand-50/70 text-brand-900",
        className
      )}
    >
      <div className="flex items-start gap-2">
        {variant === "error" && (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        )}
        {variant === "success" && (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        )}
        {variant === "info" && (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        )}
        <span className="leading-relaxed">{message}</span>
      </div>

      {onRetry && (
        <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{retryLabel}</span>
        </Button>
      )}
    </div>
  );
}

export function TableSkeleton({
  rows = 4,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="divide-y divide-slate-100 p-4">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          className="grid gap-4 py-3.5"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, cIdx) => (
            <div
              key={cIdx}
              className="h-4 animate-pulse rounded-md bg-slate-200/70"
            />
          ))}
        </div>
      ))}
    </div>
  );
}
