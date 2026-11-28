"use client";

import type { ReactNode } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { useUI } from "@/stores/ui";
import { ProviderRow } from "./ProviderRow";

export function KeysModal({ trigger }: { trigger: ReactNode }) {
  const keys = useUI((s) => s.keys);
  const refreshCredits = useUI((s) => s.refreshCredits);

  return (
    <Dialog
      trigger={trigger}
      title="API Keys & Kuota"
      description="Sisa kuota dihitung dari pemakaian di Bridge saja."
      onOpenChange={(open) => {
        if (open) void refreshCredits().catch(() => {});
      }}
    >
      <div className="mt-3 divide-y divide-separator border-y border-separator">
        {Object.values(keys).map((key) => <ProviderRow key={key.id} provider={key} />)}
      </div>
    </Dialog>
  );
}
