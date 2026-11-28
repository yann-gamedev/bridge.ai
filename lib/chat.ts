import type { UIMessage } from "ai";

/**
 * Metadata pesan Bridge. Untuk balasan asisten, server mengirim `providerId`,
 * `modelId`, `createdAt` saat stream mulai, lalu `inputTokens`, `outputTokens`,
 * `latencyMs` dari usage asli provider saat stream selesai.
 */
export type BridgeMetadata = {
  providerId?: string;
  modelId?: string;
  createdAt?: number;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs?: number;
  billedTokens?: number;
  error?: string;
  /** true bila pengguna menekan Stop sebelum selesai. */
  aborted?: boolean;
};

export type BridgeUIMessage = UIMessage<BridgeMetadata>;

/**
 * Status key yang aman dikirim ke klien (tanpa key asli).
 * `configured` = ada di env; `rejected` = provider membalas 401 di sesi ini.
 */
export type KeyStatus = "missing" | "configured" | "rejected";

export type ProviderKeyInfo = {
  providerId: string;
  status: KeyStatus;
  /** 4 karakter terakhir key, null bila tidak ada. */
  last4: string | null;
};

/** Gabungkan semua part teks sebuah pesan. */
export function messageText(message: Pick<UIMessage, "parts">): string {
  return message.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join("");
}
