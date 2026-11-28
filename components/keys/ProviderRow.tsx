"use client";

import { useState } from "react";
import type { KeyStatus, ProviderStatus } from "@/lib/chat";
import { useUI } from "@/stores/ui";
import { CreditFields } from "./CreditFields";

const labels: Record<KeyStatus, { text: string; style: string }> = {
  missing: { text: "Tidak ada", style: "bg-fill-tertiary text-segment-off" },
  configured: { text: "Tersimpan", style: "bg-fill-tertiary text-segment-off" },
  valid: { text: "Valid", style: "bg-success-bg text-success-text" },
  rejected: { text: "Ditolak", style: "bg-fill-tertiary text-danger" },
};

export function ProviderRow({ provider }: { provider: ProviderStatus }) {
  const testProvider = useUI((s) => s.testProvider);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState("");
  const label = labels[provider.status];

  async function test() {
    setTesting(true);
    setMessage("");
    try {
      setMessage(await testProvider(provider.id));
    } catch {
      setMessage("Tes koneksi gagal. Coba lagi.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <section className="py-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-1 text-item font-semibold">{provider.name}</h3>
        <span className={`rounded-pill px-2 py-0.5 text-caption ${label.style}`}>{label.text}</span>
        {provider.last4 && <code className="text-meta text-secondary">••••{provider.last4}</code>}
        <button
          type="button"
          className="ml-auto min-h-9 max-sm:min-h-11 rounded-item border border-separator px-3 text-item hover:bg-hover disabled:opacity-50"
          onClick={() => void test()}
          disabled={testing || provider.status === "missing"}
          aria-label={`Tes koneksi ${provider.name}`}
        >
          {testing ? "Menguji…" : "Tes"}
        </button>
      </div>
      {provider.status === "missing" && (
        <p className="mt-2 text-meta text-secondary">
          Tambahkan <code>{provider.envVarName}</code> di <code>.env.local</code>, lalu restart.
        </p>
      )}
      <p role="status" className="text-meta text-secondary">{message}</p>
      <CreditFields provider={provider.id} providerName={provider.name} />
    </section>
  );
}
