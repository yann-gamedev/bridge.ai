"use client";

import { Check, Copy, RefreshCw } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { useCopy } from "@/hooks/useCopy";
import { findModel, type AssistantMessage as Msg } from "@/lib/dummy";
import { formatCompact, formatDuration, formatTokens } from "@/lib/format";
import { billedTokens } from "@/lib/usage";
import { Markdown } from "./Markdown";

export function AssistantMessage({ message }: { message: Msg }) {
  const { provider, model } = findModel(message.providerId, message.modelId);
  const { copied, copy } = useCopy();
  const total = message.inputTokens + message.outputTokens;
  const billed = billedTokens(message.inputTokens, message.outputTokens, model?.multiplier ?? 1);

  return (
    <li className="flex animate-message-in gap-3">
      <span
        aria-hidden
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-round bg-fill-tertiary text-caption font-semibold text-text"
      >
        {provider?.name.charAt(0)}
      </span>
      <article className="min-w-0 flex-1" aria-label={`Balasan ${model?.name ?? "asisten"}`}>
        <p className="mb-1 text-meta font-semibold text-secondary">{model?.name}</p>
        <div className="text-body text-text">
          <Markdown>{message.content}</Markdown>
        </div>
        <div className="mt-2 flex items-center gap-0.5 text-secondary">
          <IconButton label={copied ? "Disalin" : "Salin balasan"} size="sm" onClick={() => copy(message.content)}>
            {copied ? (
              <Check size={14} strokeWidth={1.8} aria-hidden />
            ) : (
              <Copy size={14} strokeWidth={1.8} aria-hidden />
            )}
          </IconButton>
          <IconButton label="Ulangi dengan model lain" size="sm">
            <RefreshCw size={14} strokeWidth={1.8} aria-hidden />
          </IconButton>
          <p className="ml-2 font-mono text-caption">
            {formatTokens(total)} · {formatDuration(message.latencyMs)} · {formatCompact(billed)} kuota
          </p>
        </div>
      </article>
    </li>
  );
}
