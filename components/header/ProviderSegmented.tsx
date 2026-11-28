"use client";

import { ChevronDown } from "lucide-react";
import {
  Dropdown,
  DropdownContent,
  DropdownLabel,
  DropdownRadioGroup,
  DropdownRadioItem,
  DropdownTrigger,
} from "@/components/ui/Dropdown";
import { ProviderQuota } from "./ProviderQuota";
import { ModelOption } from "./ModelMenu";
import { useUI } from "@/stores/ui";

/** Segmented control provider (≥ 640 px). Panah di segmen aktif membuka daftar model. */
export function ProviderSegmented() {
  const providerId = useUI((s) => s.providerId);
  const modelId = useUI((s) => s.modelId);
  const selectModel = useUI((s) => s.selectModel);
  const providers = useUI((s) => s.catalog).filter((p) => p.models.length > 0);

  return (
    <div
      role="radiogroup"
      aria-label="Provider"
      className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-search bg-fill-tertiary p-0.5"
      onKeyDown={(e) => {
        // Panah kiri/kanan berpindah provider (pola radiogroup).
        if (e.target !== document.activeElement || (e.target as HTMLElement).role !== "radio" ||
            !providers.length || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        const i = providers.findIndex((p) => p.id === providerId);
        const next = providers[(i + (e.key === "ArrowRight" ? 1 : -1) + providers.length) % providers.length];
        selectModel(next.id, next.models[0].id);
        e.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="radio"]')[providers.indexOf(next)]?.focus();
      }}
    >
      {providers.map((p) => {
        const active = p.id === providerId;
        return (
          <div
            key={p.id}
            className={`flex shrink-0 items-center rounded-btn ${active ? "bg-bg shadow-segment" : ""}`}
          >
            <button
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              onClick={() => { if (!active) selectModel(p.id, p.models[0].id); }}
              className={`h-[30px] rounded-btn pr-1.5 pl-3 text-item ${active ? "text-text" : "pr-3 text-segment-off hover:text-text"}`}
            >
              {p.name}<ProviderQuota providerId={p.id} />
            </button>
            {active && (
              <Dropdown>
                <DropdownTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Pilih model ${p.name}`}
                    className="mr-0.5 inline-flex h-[26px] w-6 items-center justify-center rounded-btn text-secondary hover:bg-hover hover:text-text"
                  >
                    <ChevronDown size={14} strokeWidth={2} aria-hidden />
                  </button>
                </DropdownTrigger>
                <DropdownContent align="center" label={`Model ${p.name}`}>
                  <DropdownLabel>Model {p.name}<ProviderQuota providerId={p.id} /></DropdownLabel>
                  <DropdownRadioGroup value={modelId} onValueChange={(m) => selectModel(p.id, m)}>
                    {p.models.map((m) => (
                      <DropdownRadioItem key={m.id} value={m.id}>
                        <ModelOption model={m} />
                      </DropdownRadioItem>
                    ))}
                  </DropdownRadioGroup>
                </DropdownContent>
              </Dropdown>
            )}
          </div>
        );
      })}
    </div>
  );
}
