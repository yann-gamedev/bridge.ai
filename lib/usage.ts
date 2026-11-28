import { multiplierOf } from "@/config/models";
import type { BridgeMetadata } from "@/lib/chat";

/** Kuota TokenFlow yang terpotong = (input + output) × multiplier model. */
export function billedTokens(input: number, output: number, multiplier: number): number {
  return Math.round((input + output) * multiplier);
}

export type UsageTotals = { input: number; output: number; billed: number };
export type MonthlyUsage = {
  month: string;
  inputTokens: number;
  outputTokens: number;
  billedTokens: number;
};

/**
 * Jumlahkan usage balasan asisten. Kuota dihitung per pesan dengan multiplier
 * model yang dipakai pesan itu (model bisa berganti di tengah chat).
 */
export function sumUsage(
  messages: readonly { role: string; metadata?: BridgeMetadata }[],
): UsageTotals {
  const totals: UsageTotals = { input: 0, output: 0, billed: 0 };
  for (const m of messages) {
    const md = m.metadata;
    if (m.role !== "assistant" || !md || md.inputTokens == null || md.outputTokens == null) continue;
    totals.input += md.inputTokens;
    totals.output += md.outputTokens;
    if (md.billedTokens != null) {
      totals.billed += md.billedTokens;
    } else if (md.providerId && md.modelId) {
      totals.billed += billedTokens(md.inputTokens, md.outputTokens, multiplierOf(md.providerId, md.modelId));
    } else {
      totals.billed += billedTokens(md.inputTokens, md.outputTokens, 1);
    }
  }
  return totals;
}
