"use client";

import { useState, type FormEvent } from "react";
import type { CreditSummary } from "@/lib/credits";
import { formatCompact } from "@/lib/format";
import { useUI } from "@/stores/ui";

const inputStyle = "min-h-9 max-sm:min-h-11 w-full min-w-0 rounded-item border border-separator bg-bg px-2 text-item text-text";

export function CreditFields({ provider, providerName }: { provider: string; providerName: string }) {
  const credit = useUI((s) => s.credits[provider]);
  const updateCredit = useUI((s) => s.updateCredit);
  const [expiry, setExpiry] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch(`/api/credits/${encodeURIComponent(provider)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initialTokens: Number(fields.get("initialTokens")),
          startDate: fields.get("startDate"),
          expiresAt: fields.get("expiresAt"),
        }),
      });
      if (response.status === 422) {
        setMessage((await response.json()).message);
        return;
      }
      if (!response.ok) throw new Error();
      const updated: CreditSummary = await response.json();
      updateCredit(updated);
      setExpiry(undefined);
      setMessage("Kuota tersimpan.");
    } catch {
      setMessage("Kuota gagal disimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={save} className="mt-3">
        <fieldset disabled={saving} className="grid gap-2 sm:grid-cols-3">
          <label className="text-meta text-secondary">
            Kuota awal (token)
            <input name="initialTokens" type="number" min={0} step={1} required defaultValue={credit?.initialTokens} className={inputStyle} />
          </label>
          <label className="text-meta text-secondary">
            Tanggal mulai (UTC)
            <input name="startDate" type="date" required defaultValue={credit?.startDate} className={inputStyle} />
          </label>
          <label className="text-meta text-secondary">
            Kedaluwarsa (UTC)
            <input name="expiresAt" type="date" value={expiry ?? credit?.expiresAt ?? ""} onChange={(event) => setExpiry(event.target.value)} aria-describedby={`expiry-hint-${provider}`} className={inputStyle} />
          </label>
          <div className="flex items-center justify-between gap-2 sm:col-span-3">
            <span id={`expiry-hint-${provider}`} className="text-meta text-secondary">Kosongkan untuk masa aktif 28 hari.</span>
            <button className="min-h-9 max-sm:min-h-11 rounded-item border border-separator px-3 text-item hover:bg-hover disabled:opacity-50" type="submit">
              {saving ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </fieldset>
      </form>
      <p role="status" className="text-meta text-secondary">{message}</p>
      {credit && (
        <div className={`mt-3 ${credit.isWarning ? "text-warning" : "text-accent"}`}>
          <p className="mb-1 text-meta text-secondary">
            Sisa {formatCompact(credit.remainingTokens)} dari {formatCompact(credit.initialTokens)} token
            {" · "}{credit.daysLeft > 0 ? `hangus ${credit.daysLeft} hari lagi` : "kedaluwarsa"}
          </p>
          <progress
            aria-label={`Sisa kuota ${providerName}`}
            max={100}
            value={credit.remainingPercent}
            className="block h-1.5 w-full appearance-none overflow-hidden rounded-pill bg-fill-tertiary [&::-webkit-progress-bar]:bg-fill-tertiary [&::-webkit-progress-value]:bg-current [&::-moz-progress-bar]:bg-current"
          />
        </div>
      )}
    </>
  );
}
