import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, locale: "en" | "ar" = "en"): string {
  const formatted = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);

  return locale === "ar" ? `${formatted} ج.م` : `${formatted} EGP`;
}

export function formatDate(dateStr: string, locale: "en" | "ar" = "en"): string {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
