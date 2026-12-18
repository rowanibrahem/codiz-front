"use client";

import React from "react";
import { ExternalLink, FileText } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { useI18n } from "@/context/i18n-context";
import { resolveAssetUrl } from "@/lib/api-client";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PaymentMethod } from "@/types";

export interface ReceiptModalPayment {
  amount: number;
  date: string;
  method: PaymentMethod;
  receiptUrl?: string | null;
  receiptName?: string | null;
  note?: string | null;
}

interface ReceiptModalProps {
  payment: ReceiptModalPayment | null;
  onClose: () => void;
}

export function ReceiptModal({ payment, onClose }: ReceiptModalProps) {
  const { t, locale } = useI18n();

  if (!payment) return null;

  const resolvedUrl = resolveAssetUrl(payment.receiptUrl);
  const isPdf =
    resolvedUrl?.startsWith("data:application/pdf") ||
    resolvedUrl?.toLowerCase().endsWith(".pdf") ||
    payment.receiptName?.toLowerCase().endsWith(".pdf");

  return (
    <Modal
      open={Boolean(payment)}
      onClose={onClose}
      title={t.modules.finance.drawer.receiptPreviewTitle}
      subtitle={`${formatCurrency(payment.amount, locale)} · ${formatDate(payment.date, locale)} · ${t.modules.finance.methods[payment.method]}`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {resolvedUrl ? (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {isPdf ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <FileText className="h-10 w-10 text-brand-700" />
                <p className="text-sm font-medium text-slate-800">
                  {payment.receiptName ?? "receipt.pdf"}
                </p>
                <a
                  href={resolvedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t.modules.finance.drawer.downloadReceipt}
                </a>
              </div>
            ) : (
              <img
                src={resolvedUrl}
                alt={payment.receiptName ?? "Payment receipt"}
                className="max-h-[420px] w-full bg-slate-50 object-contain"
              />
            )}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">
            {t.modules.finance.actions.noReceipt}
          </p>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="truncate text-xs text-slate-500">
            {payment.receiptName ?? payment.note ?? ""}
          </span>
          <div className="flex items-center gap-2">
            {resolvedUrl && (
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t.modules.finance.drawer.downloadReceipt}
              </a>
            )}
            <Button variant="secondary" size="sm" onClick={onClose}>
              {t.common.close}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
