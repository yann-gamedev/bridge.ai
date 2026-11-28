"use client";

import * as RS from "@radix-ui/react-slider";
import { useId } from "react";

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  onCommit,
  format = String,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  onCommit?: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between">
        <span id={id} className="text-item text-text">
          {label}
        </span>
        <output aria-hidden className="font-mono text-meta text-secondary">
          {format(value)}
        </output>
      </div>
      <RS.Root
        className="relative flex h-[34px] touch-none items-center select-none max-sm:h-11"
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v)}
        onValueCommit={([v]) => onCommit?.(v)}
      >
        <RS.Track className="relative h-1 grow rounded-pill bg-fill-tertiary">
          <RS.Range className="absolute h-full rounded-pill bg-accent" />
        </RS.Track>
        <RS.Thumb
          aria-labelledby={id}
          aria-valuetext={format(value)}
          className="block size-4 rounded-round border border-border-input bg-on-accent shadow-segment"
        />
      </RS.Root>
    </div>
  );
}
