import React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  interactive = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#e7e3f0] bg-white shadow-[0_2px_10px_-3px_rgba(30,0,46,0.05)]",
        interactive &&
          "transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300/80 hover:shadow-[0_10px_24px_-8px_rgba(70,5,102,0.12)]",
        className
      )}
      {...props}
    />
  );
}

type BadgeVariant = "brand" | "neutral" | "success" | "warning" | "danger";

const badgeStyles: Record<BadgeVariant, string> = {
  brand: "bg-brand-50 text-brand-700 border-brand-200/80",
  neutral: "bg-slate-100/80 text-slate-700 border-slate-200/80",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  warning: "bg-amber-50 text-amber-700 border-amber-200/80",
  danger: "bg-rose-50 text-rose-700 border-rose-200/80",
};

const dotStyles: Record<BadgeVariant, string> = {
  brand: "bg-brand-600",
  neutral: "bg-slate-400",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
};

export function Badge({
  variant = "neutral",
  dot = false,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        badgeStyles[variant],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotStyles[variant])}
        />
      )}
      {children}
    </span>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "sm" | "md";

const buttonStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-brand-800 to-brand-600 text-white hover:from-brand-700 hover:to-brand-500 shadow-sm shadow-brand-900/20 active:scale-[0.98]",
  secondary:
    "bg-white text-slate-700 border border-[#e4dff0] hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-900 shadow-2xs",
  ghost: "text-slate-600 hover:bg-brand-50/60 hover:text-brand-900",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-xl",
  md: "px-4 py-2.5 text-sm rounded-xl",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        buttonStyles[variant],
        buttonSizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-xl border border-[#e4dff0] bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100/80",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full rounded-xl border border-[#e4dff0] bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100/80",
        className
      )}
      {...props}
    />
  );
}
