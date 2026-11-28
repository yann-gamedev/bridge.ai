"use client";

import { useState } from "react";
import { useUI } from "@/stores/ui";

export function NoKeys() {
  const refresh = useUI((s) => s.refreshProviders);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");

  async function check() {
    setChecking(true);
    try {
      await refresh();
      setMessage("API key belum tersedia.");
    } catch {
      setMessage("Status API key gagal dimuat. Coba lagi.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-8 text-center">
      <h2 className="text-title">Belum ada API key</h2>
      <p className="text-body text-secondary">Isi API key di <code>.env.local</code>, lalu restart Bridge.</p>
      <pre className="max-w-full overflow-x-auto rounded-item bg-fill-tertiary p-3 text-left text-meta">
        <code>{"CUSTOM_TOKENFLOW_API_KEY=sk-tf-...\nCUSTOM_TOKENFLOW_BASE_URL=https://api.tokenflow.id/v1"}</code>
      </pre>
      <button type="button" onClick={() => void check()} disabled={checking} className="min-h-9 max-sm:min-h-11 rounded-item border border-separator px-3 text-item hover:bg-hover disabled:opacity-50">
        {checking ? "Memeriksa…" : "Cek ulang"}
      </button>
      <p role="status" className="text-meta text-secondary">{message}</p>
    </div>
  );
}
