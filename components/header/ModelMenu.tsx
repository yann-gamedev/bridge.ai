"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import {
  Dropdown,
  DropdownContent,
  DropdownLabel,
  DropdownRadioGroup,
  DropdownRadioItem,
  DropdownSeparator,
  DropdownTrigger,
} from "@/components/ui/Dropdown";
import type { ModelConfig } from "@/config/models";
import { ProviderQuota } from "./ProviderQuota";
import { useUI } from "@/stores/ui";

export function ModelOption({ model }: { model: ModelConfig }) {
  return <>
    <span className="truncate">{model.name}</span>
    {model.multiplier !== 1 && (
      <span className="text-caption font-normal text-secondary">
        ×{model.multiplier.toLocaleString("id-ID")} kuota
      </span>
    )}
  </>;
}

const optionValue = (provider: string, model: string) => JSON.stringify([provider, model]);

export function ModelMenu({ trigger, onSelect }: {
  trigger?: ReactNode;
  onSelect?: (providerId: string, modelId: string) => void;
}) {
  const providerId = useUI((s) => s.providerId);
  const modelId = useUI((s) => s.modelId);
  const selectModel = useUI((s) => s.selectModel);
  const providers = useUI((s) => s.catalog).filter((p) => p.models.length > 0);
  const provider = providers.find((p) => p.id === providerId);

  return (
    <Dropdown>
      <DropdownTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            aria-label={`Model: ${provider?.name ?? providerId} ${modelId}. Ganti model`}
            className="inline-flex h-11 max-w-full items-center gap-1 rounded-search bg-fill-tertiary px-3 text-item text-text"
          >
            <span className="truncate">{provider?.name ?? providerId}</span>
            <ProviderQuota providerId={providerId} />
            <ChevronDown size={14} strokeWidth={2} aria-hidden className="shrink-0 text-segment-off" />
          </button>
        )}
      </DropdownTrigger>
      <DropdownContent align="center" label="Pilih model">
        <DropdownRadioGroup
          value={optionValue(providerId, modelId)}
          onValueChange={onSelect ? undefined : (value) => {
            const [provider, model]: [string, string] = JSON.parse(value);
            selectModel(provider, model);
          }}
        >
          {providers.map((p, i) => (
            <div key={p.id}>
              {i > 0 && <DropdownSeparator />}
              <DropdownLabel>{p.name}<ProviderQuota providerId={p.id} /></DropdownLabel>
              {p.models.map((m) => (
                <DropdownRadioItem key={m.id} value={optionValue(p.id, m.id)}
                  onSelect={onSelect && (() => onSelect(p.id, m.id))}>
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
