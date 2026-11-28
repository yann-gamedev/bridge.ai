"use client";

import { ChevronDown } from "lucide-react";
import {
  Dropdown,
  DropdownContent,
  DropdownLabel,
  DropdownRadioGroup,
  DropdownRadioItem,
  DropdownSeparator,
  DropdownTrigger,
} from "@/components/ui/Dropdown";
import { providers, type ModelConfig } from "@/config/models";
import { useUI } from "@/stores/ui";

function ModelOption({ model }: { model: ModelConfig }) {
  return (
    <>
      <span className="truncate">{model.name}</span>
      <span className="text-caption font-normal text-secondary">
        ×{model.multiplier.toLocaleString("id-ID")} kuota
      </span>
    </>
  );
}

/** Segmented control provider (≥ 640 px). Panah di segmen aktif membuka daftar model. */
export function ProviderSegmented() {
  const providerId = useUI((s) => s.providerId);
  const modelId = useUI((s) => s.modelId);
  const selectModel = useUI((s) => s.selectModel);

  return (
    <div
      role="radiogroup"
      aria-label="Provider"
      className="inline-flex items-center gap-0.5 rounded-search bg-fill-tertiary p-0.5"
      onKeyDown={(e) => {
        // Panah kiri/kanan berpindah provider (pola radiogroup).
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        const i = providers.findIndex((p) => p.id === providerId);
        const next = providers[(i + (e.key === "ArrowRight" ? 1 : -1) + providers.length) % providers.length];
        selectModel(next.id, next.models[0].id);
      }}
    >
      {providers.map((p) => {
        const active = p.id === providerId;
        return (
          <div
            key={p.id}
            className={`flex items-center rounded-btn ${active ? "bg-bg shadow-segment" : ""}`}
          >
            <button
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              onClick={() => selectModel(p.id, p.models[0].id)}
              className={`h-[30px] rounded-btn pr-1.5 pl-3 text-item ${active ? "text-text" : "pr-3 text-segment-off hover:text-text"}`}
            >
              {p.name}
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
                  <DropdownLabel>Model {p.name}</DropdownLabel>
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

/** Model picker sebagai dropdown (< 640 px). */
export function ModelMenu() {
  const providerId = useUI((s) => s.providerId);
  const modelId = useUI((s) => s.modelId);
  const selectModel = useUI((s) => s.selectModel);
  const provider = providers.find((p) => p.id === providerId);

  return (
    <Dropdown>
      <DropdownTrigger asChild>
        <button
          type="button"
          aria-label={`Model: ${provider?.name} ${modelId}. Ganti model`}
          className="inline-flex h-11 max-w-full items-center gap-1 rounded-search bg-fill-tertiary px-3 text-item text-text"
        >
          <span className="truncate">{provider?.name}</span>
          <ChevronDown size={14} strokeWidth={2} aria-hidden className="shrink-0 text-secondary" />
        </button>
      </DropdownTrigger>
      <DropdownContent align="center" label="Pilih model">
        <DropdownRadioGroup
          value={`${providerId}:${modelId}`}
          onValueChange={(v) => {
            const [p, m] = v.split(":");
            selectModel(p, m);
          }}
        >
          {providers.map((p, i) => (
            <div key={p.id}>
              {i > 0 && <DropdownSeparator />}
              <DropdownLabel>{p.name}</DropdownLabel>
              {p.models.map((m) => (
                <DropdownRadioItem key={m.id} value={`${p.id}:${m.id}`}>
                  <ModelOption model={m} />
                </DropdownRadioItem>
              ))}
            </div>
          ))}
        </DropdownRadioGroup>
      </DropdownContent>
    </Dropdown>
  );
}
