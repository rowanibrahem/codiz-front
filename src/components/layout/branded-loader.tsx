"use client";

import React, { useEffect, useState } from "react";
import { useI18n } from "@/context/i18n-context";

export function BrandedLoader() {
  const { locale } = useI18n();
  const [slowWake, setSlowWake] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlowWake(true), 3500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f4fa] p-6 text-center">
      <div className="flex flex-col items-center gap-5">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl overflow-hidden shadow-lg shadow-brand-900/15 ring-2 ring-brand-200">
          <img
            src="/codiz-logo.jpg"
            alt="Codiz"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-700" />

        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-800">
            {locale === "ar"
              ? "جاري تجهيز مساحة عمل كوديز..."
              : "Preparing your Codiz workspace..."}
          </p>
          {slowWake && (
            <p className="text-xs text-slate-500">
              {locale === "ar"
                ? "السيرفر بيصحى، ثواني بسيطة وهنكون جاهزين..."
                : "Waking up the server, just a few seconds..."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
