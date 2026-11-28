"use client";

import { AlertCircle, RotateCcw } from "lucide-react";
import { findProvider } from "@/config/models";
import { describeError, parseErrorPayload } from "@/lib/errors";

/**
 * Kartu error kecil dengan border `--danger` + tombol Coba lagi (DESIGN.md §4).
 * Tidak ada retry otomatis; 502 khususnya tidak boleh dicoba ulang otomatis.
 */
export function ErrorCard({
  error,
  providerId,
  onRetry,
  disabled,
}: {
  error: Error;
  providerId: string;
  onRetry: () => void;
  disabled?: boolean;
}) {
  const payload = parseErrorPayload(error.message);
  const provider = findProvider(payload.providerId ?? providerId);
  const info = describeError(payload.code, {
    providerName: provider?.name,
    envName: provider?.envName,
    status: payload.status,
    retryAfter: payload.retryAfter,
  });

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-card border border-danger bg-bg px-4 py-3 text-item"
    >
      <AlertCircle size={16} strokeWidth={1.8} aria-hidden className="mt-0.5 shrink-0 text-danger" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-text">{info.title}</p>
        <p className="mt-0.5 font-normal text-secondary">{info.message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={disabled}
        className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-btn px-2 text-meta font-medium text-link hover:bg-hover disabled:opacity-30 max-sm:min-h-11"
      >
        <RotateCcw size={13} strokeWidth={2} aria-hidden />
        Coba lagi
      </button>
    </div>
  );
}
