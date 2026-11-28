"use client";

import { Check, Copy, RefreshCw } from "lucide-react";
import { ModelMenu } from "@/components/header/ModelMenu";
import { useUI } from "@/stores/ui";
import { IconButton } from "@/components/ui/IconButton";
import { findModel } from "@/config/models";
import { useCopy } from "@/hooks/useCopy";
import { messageText, type BridgeMetadata, type BridgeUIMessage } from "@/lib/chat";
import { formatCompact, formatDuration, formatTokens } from "@/lib/format";
import { billedTokens } from "@/lib/usage";
import { Markdown } from "./Markdown";
import { StreamingCaret } from "./StreamingCaret";

/** "{total} tok · {detik} dtk · {billed} kuota" dari usage asli server. */
function metaLine(md: BridgeMetadata | undefined, multiplier: number): string | null {
  if (md?.inputTokens != null && md.outputTokens != null) {
    const total = md.inputTokens + md.outputTokens;
    const billed = md.billedTokens ?? billedTokens(md.inputTokens, md.outputTokens, multiplier);
    const parts = [formatTokens(total)];
    if (md.latencyMs != null) parts.push(formatDuration(md.latencyMs));
    parts.push(`${formatCompact(billed)} kuota`);
    return parts.join(" · ");
  }
  if (md?.aborted) {
    return md.latencyMs != null ? `Dihentikan · ${formatDuration(md.latencyMs)}` : "Dihentikan";
  }
  return null;
}

export function AssistantMessage({
  message,
  fallbackProviderId,
  fallbackModelId,
  streaming = false,
  onRegenerate,
}: {
  message: BridgeUIMessage;
  /** Dipakai bila metadata belum tiba (awal stream). */
  fallbackProviderId: string;
  fallbackModelId: string;
  streaming?: boolean;
  onRegenerate?: (providerId: string, modelId: string) => void;
}) {
  const catalog = useUI((s) => s.catalog);
  const md = message.metadata;
  const { provider, model } = findModel(md?.providerId ?? fallbackProviderId, md?.modelId ?? fallbackModelId, catalog);
  const { copied, copy } = useCopy();
  const text = messageText(message);
  const meta = streaming ? null : metaLine(md, model?.multiplier ?? 1);
  const modelName = model?.name ?? md?.modelId ?? "asisten";

  return (
    <li className="flex animate-message-in gap-3">
      <span
        aria-hidden
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-round bg-fill-tertiary text-caption font-semibold text-text"
      >
        {provider?.name.charAt(0)}
      </span>
      <article
        className="min-w-0 flex-1"
        aria-label={`Balasan ${modelName}`}
        aria-busy={streaming || undefined}
      >
        <p className="mb-1 text-meta font-semibold text-secondary">{modelName}</p>
        {/* Saat streaming, paragraf terakhir dibuat inline agar caret menempel di akhir teks. */}
        <div className={`text-body text-text ${streaming ? "[&>p:nth-last-child(2)]:inline" : ""}`}>
          {text && <Markdown>{text}</Markdown>}
          {streaming && <StreamingCaret />}
          {md?.error && <p className="text-meta text-danger">Balasan gagal diselesaikan.</p>}
        </div>
        {!streaming && (
          <div className="mt-2 flex items-center gap-0.5 text-secondary">
            <IconButton label={copied ? "Disalin" : "Salin balasan"} size="sm" onClick={() => copy(text)}>
              {copied ? (
                <Check size={14} strokeWidth={1.8} aria-hidden />
              ) : (
                <Copy size={14} strokeWidth={1.8} aria-hidden />
              )}
            </IconButton>
            {onRegenerate && (
              <ModelMenu onSelect={onRegenerate} trigger={
                <button type="button" aria-label="Ulangi dengan model lain" title="Ulangi dengan model lain"
                  className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-btn hover:bg-hover max-sm:size-11">
                  <RefreshCw size={14} strokeWidth={1.8} aria-hidden />
                </button>
              } />
            )}
            {meta && <p className="ml-2 font-mono text-caption">{meta}</p>}
          </div>
        )}
      </article>
    </li>
  );
}
