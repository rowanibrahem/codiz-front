"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface CodizLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  tagline?: string;
  variant?: "light" | "dark";
  className?: string;
}

export function CodizLogo({
  size = "md",
  showTagline = false,
  tagline,
  variant = "dark",
  className,
}: CodizLogoProps) {
  const dimensions = {
    sm: "h-9 w-9 rounded-lg",
    md: "h-11 w-11 rounded-xl",
    lg: "h-14 w-14 rounded-2xl",
  }[size];

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden shadow-sm ring-1 ring-white/15",
          dimensions
        )}
      >
        <img
          src="/codiz-logo.jpg"
          alt="Codiz Logo"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="min-w-0 leading-tight">
        <div
          className={cn(
            "font-bold tracking-tight",
            size === "lg" ? "text-xl" : "text-base",
            variant === "light" ? "text-white" : "text-slate-900"
          )}
        >
          Codiz <span className="font-semibold opacity-80">| كوديز</span>
        </div>
        {showTagline && tagline && (
          <p
            className={cn(
              "truncate text-xs",
              variant === "light" ? "text-purple-200/80" : "text-slate-500"
            )}
          >
            {tagline}
          </p>
        )}
      </div>
    </div>
  );
}
