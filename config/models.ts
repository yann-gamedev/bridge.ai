/**
 * Daftar provider & model Bridge. Satu-satunya sumber definisi provider/model
 * untuk klien dan server. File ini tidak memuat rahasia: API key dibaca server
 * dari `CUSTOM_<ENV>_API_KEY` (lib/server/env.ts).
 *
 * Aturan (CLAUDE.md): ID model, multiplier, dan kapabilitas hanya dari sumber
 * resmi provider. Saat mengubah, perbarui `sources` dan `checkedAt`.
 */

export type ModelCapability = "text" | "vision";

export type ModelConfig = {
  /** ID persis seperti di API provider. */
  id: string;
  /** Nama tampilan. */
  name: string;
  /** Kuota terpotong = (input + output) × multiplier. */
  multiplier: number;
  /** null = belum dipublikasikan provider; progress konteks disembunyikan. */
  contextWindow: number | null;
  /** Menerima gambar sebagai input. */
  vision: boolean;
  capabilities: ModelCapability[];
};

export type ProviderConfig = {
  id: string;
  name: string;
  /** Bagian `<NAMA>` di `CUSTOM_<NAMA>_API_KEY` / `CUSTOM_<NAMA>_BASE_URL`. */
  envName: string;
  /** Format API. v1 hanya OpenAI-compatible. */
  kind: "openai-compatible";
  /** Dipakai bila `CUSTOM_<NAMA>_BASE_URL` kosong. */
  defaultBaseURL: string;
  models: ModelConfig[];
  /** URL sumber resmi untuk ID model, multiplier, dan kapabilitas. */
  sources: string[];
  /** Tanggal terakhir data di atas dicek (YYYY-MM-DD). */
  checkedAt: string;
};

export type PublicProvider = Pick<ProviderConfig, "id" | "name" | "envName" | "models">;

export const providers: ProviderConfig[] = [
  {
    id: "tokenflow",
    name: "TokenFlow",
    envName: "TOKENFLOW",
    kind: "openai-compatible",
    defaultBaseURL: "https://api.tokenflow.id/v1",
    models: [
      {
        id: "deepseek-v4.1-flash-1017-mod",
        name: "deepseek-v4.1-flash-1017-mod",
        multiplier: 3.5,
        contextWindow: null,
        vision: true,
        capabilities: ["text", "vision"],
      },
    ],
    sources: ["https://tokenflow.id/docs", "https://tokenflow.id/api/model-catalog"],
    checkedAt: "2026-11-28",
  },
];

export const defaultProvider = providers[0];
export const defaultModel = defaultProvider.models[0];

export function findProvider(providerId: string): ProviderConfig | undefined {
  return providers.find((p) => p.id === providerId);
}

export function findModel(providerId: string, modelId: string): {
  provider: ProviderConfig | undefined;
  model: ModelConfig | undefined;
};
export function findModel(providerId: string, modelId: string, catalog?: readonly PublicProvider[]): {
  provider: PublicProvider | undefined;
  model: ModelConfig | undefined;
};
export function findModel(providerId: string, modelId: string, catalog: readonly PublicProvider[] = providers) {
  const provider = catalog.find((p) => p.id === providerId);
  return { provider, model: provider?.models.find((m) => m.id === modelId) };
}

/** Multiplier model, 1 bila model tidak dikenal (mis. sudah dihapus dari config). */
export function multiplierOf(providerId: string, modelId: string): number {
  return findModel(providerId, modelId).model?.multiplier ?? 1;
}
