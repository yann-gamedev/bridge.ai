"use client";

import { KeyRound } from "lucide-react";
import { KeysModal } from "@/components/keys/KeysModal";
import { formatCompact } from "@/lib/format";
import { useUI } from "@/stores/ui";

export function SidebarFooter() {
  const keys = useUI((s) => s.keys);
  const credits = useUI((s) => s.credits);
  const activeKeys = Object.values(keys).filter((key) => key.status === "configured" || key.status === "valid").length;

  return (
    <footer className="flex shrink-0 flex-col gap-1 border-t border-separator px-2 pt-2 pb-3">
      <KeysModal trigger={
        <button type="button" className="flex min-h-9 items-center gap-2.5 rounded-item px-2.5 text-item hover:bg-hover max-sm:min-h-11">
          <KeyRound size={16} strokeWidth={1.8} aria-hidden className="text-secondary" />
          <span className="flex-1 text-left">API Keys</span>
          <span className="rounded-pill bg-success-bg px-2 py-0.5 text-caption font-semibold text-success-text">
            {activeKeys} aktif
          </span>
        </button>
      } />
      {Object.values(credits).filter((credit) => credit.expiryWarning).map((credit) => (
        <p key={credit.provider} className="px-2.5 py-1 text-meta text-warning">
          Kuota {keys[credit.provider]?.name ?? credit.provider} {credit.daysLeft > 0
            ? `hangus ${credit.daysLeft} hari lagi`
            : "kedaluwarsa"} · sisa {formatCompact(credit.remainingTokens)} tok
        </p>
      ))}
    </footer>
  );
}
