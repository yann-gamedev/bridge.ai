"use client";

import { Download, X } from "lucide-react";
import type { ReactNode } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { Slider } from "@/components/ui/Slider";
import { useBridgeChat } from "@/components/thread/ChatProvider";
import { useExportChat } from "@/components/thread/useExportChat";
import { findModel } from "@/config/models";
import { LIMITS } from "@/lib/chat-request";
import { formatCompact } from "@/lib/format";
import { sumUsage } from "@/lib/usage";
import { useUI, useUIStore } from "@/stores/ui";

function Section({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2.5">
      <h3 id={id} className="text-label text-text">
        {title}
      </h3>
      {children}
    </section>
  );
}

const keyStatusLabel = { missing: "Tidak ada", configured: "Tersimpan",
  valid: "Valid", rejected: "Ditolak" } as const;
const keyDot = { missing: "bg-border-input", configured: "bg-success",
  valid: "bg-success", rejected: "bg-danger" } as const;

/** `idPrefix` membedakan kolom dan drawer, yang bisa sama-sama ada di DOM. */
export function Inspector({ onClose, idPrefix = "" }: { onClose: () => void; idPrefix?: string }) {
  const providerId = useUI((s) => s.providerId);
  const modelId = useUI((s) => s.modelId);
  const temperature = useUI((s) => s.temperature);
  const maxTokens = useUI((s) => s.maxTokens);
  const systemPrompt = useUI((s) => s.systemPrompt);
  const { messages } = useBridgeChat();
  const exportChat = useExportChat();
  const { setTemperature, setMaxTokens, setSystemPrompt, saveSettings, flushSettings } = useUIStore().getState();
  const catalog = useUI((s) => s.catalog);
  const { provider, model } = findModel(providerId, modelId, catalog);
  const key = useUI((s) => s.keys[providerId]);

  // Kuota dihitung per pesan dengan multiplier model pesan itu.
  const { input, output, billed } = sumUsage(messages);
  // Token konteks ≈ input balasan terakhir + output-nya.
  const last = [...messages].reverse().find((m) => m.role === "assistant" && m.metadata?.inputTokens != null)?.metadata;
  const contextUsed = last ? (last.inputTokens ?? 0) + (last.outputTokens ?? 0) : 0;

  return (
    <aside
      id={`${idPrefix}inspector`}
      aria-label="Inspector"
      className="flex h-full w-[var(--inspector-w)] flex-col bg-inspector"
    >
      <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between border-b border-separator-soft pr-2 pl-5">
        <h2 className="text-title">Detail chat</h2>
        <IconButton label="Tutup inspector" onClick={onClose}>
          <X size={17} strokeWidth={1.8} aria-hidden />
        </IconButton>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto px-5 py-5">
        <Section title="Provider & model" id={`${idPrefix}insp-model`}>
          <dl className="divide-y divide-separator-soft rounded-card border border-separator bg-bg text-item">
            <Row label="Provider">{provider?.name}</Row>
            <Row label="Model">
              <span className="truncate font-mono text-meta" title={model?.name}>
                {model?.name}
              </span>
            </Row>
            <Row label="API key">
              {provider && (
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className={`size-2 rounded-round ${keyDot[key?.status ?? "missing"]}`} />
                  <span className="sr-only">{keyStatusLabel[key?.status ?? "missing"]}, </span>
                  <span className="font-mono text-meta">
                    {key?.last4 ? `••••${key.last4}` : keyStatusLabel[key?.status ?? "missing"]}
                  </span>
                </span>
              )}
            </Row>
          </dl>
        </Section>

        <Section title="Parameter" id={`${idPrefix}insp-params`}>
          <Slider
            label="Temperature"
            value={temperature}
            min={0}
            max={2}
            step={0.1}
            onChange={setTemperature}
            onCommit={(value) => saveSettings({ temperature: value })}
            format={(v) => v.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
          />
          <Slider
            label="Max tokens"
            value={maxTokens}
            min={256}
            max={8192}
            step={256}
            onChange={setMaxTokens}
            onCommit={(value) => saveSettings({ maxTokens: value })}
            format={(v) => v.toLocaleString("id-ID")}
          />
        </Section>

        <Section title="System prompt" id={`${idPrefix}insp-system`}>
          <textarea
            id={`${idPrefix}system-prompt`}
            aria-labelledby={`${idPrefix}insp-system`}
            rows={4}
            value={systemPrompt}
            maxLength={LIMITS.systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            onBlur={() => void flushSettings()}
            placeholder="Mis. Jawab singkat dalam bahasa Indonesia."
            className="w-full resize-y rounded-card border border-border-input bg-bg px-3 py-2 text-item font-normal text-text outline-none placeholder:text-secondary focus:border-accent"
          />
        </Section>

        <Section title="Pemakaian chat ini" id={`${idPrefix}insp-usage`}>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Input" value={formatCompact(input)} />
            <Stat label="Output" value={formatCompact(output)} />
          </div>
          <p className="text-caption text-secondary">
            Kuota terpakai {formatCompact(billed)} tok
          </p>
          {model?.contextWindow != null && (
            <ContextBar used={contextUsed} total={model.contextWindow} />
          )}
        </Section>

        <button
          type="button"
          onClick={exportChat}
          disabled={!messages.length}
          className="inline-flex min-h-[34px] shrink-0 items-center justify-center gap-2 rounded-item border border-separator bg-bg px-3 text-item text-text hover:bg-hover disabled:opacity-30 max-sm:min-h-11"
        >
          <Download size={15} strokeWidth={1.8} aria-hidden />
          Ekspor Markdown
        </button>
      </div>
    </aside>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[38px] items-center justify-between gap-3 px-3">
      <dt className="shrink-0 text-secondary">{label}</dt>
      <dd className="flex min-w-0 justify-end text-text">{children}</dd>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card border border-separator bg-bg px-3 py-2.5">
      <p className="text-caption text-secondary">{label}</p>
      <p className="text-stat text-text">
        {value} <span className="text-caption font-normal text-secondary">tok</span>
      </p>
    </div>
  );
}

function ContextBar({ used, total }: { used: number; total: number }) {
  const pct = Math.min(100, (used / total) * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="progressbar"
        aria-label="Konteks terpakai"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(used, total)}
        className="h-1.5 overflow-hidden rounded-pill bg-fill-tertiary"
      >
        <div className="h-full rounded-pill bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-caption text-secondary">
        {formatCompact(used)} dari {formatCompact(total)} token konteks
      </p>
    </div>
  );
}
