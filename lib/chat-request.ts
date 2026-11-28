import { defaultModel, defaultProvider, findModel, type PublicProvider } from "@/config/models";
import { bodySizeError, isSupportedFilePart, requestBytes } from "@/lib/attachments";
import type { BridgeUIMessage } from "@/lib/chat";

/** Batas parameter yang diterima `POST /api/chat`. */
export const LIMITS = {
  temperature: { min: 0, max: 2 },
  maxTokens: { min: 1, max: 32_768 },
  systemPrompt: 20_000,
  messages: 500,
  messageText: 500_000,
} as const;

export type ParsedChatRequest = {
  messages: BridgeUIMessage[];
  providerId: string;
  modelId: string;
  temperature: number | undefined;
  maxTokens: number | undefined;
  systemPrompt: string | undefined;
};

export type ParseResult =
  | { ok: true; value: ParsedChatRequest }
  | { ok: false; message: string; code?: "payload_too_large" | "unsupported_attachment" };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

/**
 * Validasi body `POST /api/chat`. Menerima `provider`/`providerId`,
 * `model`/`modelId`, `temperature`, `maxTokens`, `systemPrompt`, `messages`.
 * Struktur part pesan divalidasi lagi oleh AI SDK (`validateUIMessages`) di route.
 */
export function parseChatRequest(body: unknown, catalog?: readonly PublicProvider[]): ParseResult {
  if (!isRecord(body)) return { ok: false, message: "Body harus objek JSON." };

  const { messages } = body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, message: "`messages` wajib berupa array yang tidak kosong." };
  }
  if (messages.length > LIMITS.messages) {
    return { ok: false, message: `Maksimal ${LIMITS.messages} pesan per permintaan.` };
  }
  for (const m of messages) {
    if (!isRecord(m) || !["user", "assistant", "system"].includes(m.role as string) || !Array.isArray(m.parts)) {
      return { ok: false, message: "Setiap pesan wajib punya `role` dan `parts`." };
    }
    for (const part of m.parts) {
      if (!isRecord(part)) return { ok: false, message: "Setiap part pesan harus objek." };
      if (part.type === "file" && !isSupportedFilePart(part)) {
        return { ok: false, code: "unsupported_attachment", message: "Lampiran harus gambar atau PDF." };
      }
    }
  }

  const providerId = str(body.providerId) ?? str(body.provider) ?? defaultProvider.id;
  const modelId = str(body.modelId) ?? str(body.model) ?? defaultModel.id;
  const { model } = findModel(providerId, modelId, catalog);
  if (!model) {
    return { ok: false, message: `Model ${providerId}/${modelId} tidak ada di config/models.ts.` };
  }
  // Hanya pesan terakhir: lampiran lama di riwayat diganti keterangan teks oleh route.
  if (!model.vision && messages.at(-1).parts.some((part: unknown) => isRecord(part) && part.type === "file")) {
    return { ok: false, code: "unsupported_attachment", message: "Model ini tidak menerima gambar atau PDF." };
  }

  let temperature: number | undefined;
  if (body.temperature != null) {
    const t = body.temperature;
    if (typeof t !== "number" || !Number.isFinite(t) || t < LIMITS.temperature.min || t > LIMITS.temperature.max) {
      return { ok: false, message: `\`temperature\` harus angka ${LIMITS.temperature.min}–${LIMITS.temperature.max}.` };
    }
    temperature = t;
  }

  let maxTokens: number | undefined;
  if (body.maxTokens != null) {
    const n = body.maxTokens;
    if (typeof n !== "number" || !Number.isInteger(n) || n < LIMITS.maxTokens.min || n > LIMITS.maxTokens.max) {
      return {
        ok: false,
        message: `\`maxTokens\` harus bilangan bulat ${LIMITS.maxTokens.min}–${LIMITS.maxTokens.max}.`,
      };
    }
    maxTokens = n;
  }

  let systemPrompt: string | undefined;
  if (body.systemPrompt != null) {
    if (typeof body.systemPrompt !== "string") return { ok: false, message: "`systemPrompt` harus teks." };
    if (body.systemPrompt.length > LIMITS.systemPrompt) {
      return { ok: false, message: `\`systemPrompt\` maksimal ${LIMITS.systemPrompt} karakter.` };
    }
    systemPrompt = body.systemPrompt.trim() || undefined;
  }

  const sizeError = bodySizeError(requestBytes(messages as BridgeUIMessage[], systemPrompt));
  if (sizeError) return { ok: false, code: "payload_too_large", message: sizeError };

  return {
    ok: true,
    value: {
      messages: messages as BridgeUIMessage[],
      providerId,
      modelId,
      temperature,
      maxTokens,
      systemPrompt,
    },
  };
}
