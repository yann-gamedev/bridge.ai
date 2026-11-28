import { consumeStream, convertToModelMessages, safeValidateUIMessages, streamText } from "ai";
import { findModel } from "@/config/models";
import type { BridgeMetadata, BridgeUIMessage } from "@/lib/chat";
import { parseChatRequest } from "@/lib/chat-request";
import { classifyError, describeError, errorPayload, type ChatErrorCode } from "@/lib/errors";
import { resolveModel } from "@/lib/server/providers";

/** Batas waktu menunggu token pertama dan jeda antar-token dari provider. */
const FIRST_CHUNK_TIMEOUT_MS = 60_000;
const CHUNK_TIMEOUT_MS = 60_000;

function jsonError(
  status: number,
  code: ChatErrorCode,
  message: string,
  extra: { providerId?: string; retryAfter?: number } = {},
) {
  return Response.json(errorPayload(code, message, { status, ...extra }), { status });
}

/**
 * POST /api/chat — stream balasan model (UI message stream AI SDK).
 * Body: `{ messages, providerId|provider, modelId|model, temperature?, maxTokens?, systemPrompt? }`.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "bad_request", "Body bukan JSON yang valid.");
  }

  const parsed = parseChatRequest(body);
  if (!parsed.ok) return jsonError(422, "invalid_request", parsed.message);
  const { providerId, modelId, temperature, maxTokens, systemPrompt } = parsed.value;
  const { provider } = findModel(providerId, modelId);

  const validated = await safeValidateUIMessages<BridgeUIMessage>({ messages: parsed.value.messages });
  if (!validated.success) return jsonError(422, "invalid_request", "Format `messages` tidak valid.");
  const messages = validated.data;

  const resolved = resolveModel(providerId, modelId);
  if (!resolved.ok) {
    if (resolved.reason === "missing_key") {
      const info = describeError("missing_key", { providerName: provider?.name, envName: provider?.envName });
      return jsonError(401, "missing_key", `${info.title}. ${info.message}`, { providerId });
    }
    return jsonError(422, "invalid_request", `Model ${providerId}/${modelId} tidak dikenal.`);
  }

  const startedAt = Date.now();
  const result = streamText({
    model: resolved.model,
    system: systemPrompt || undefined,
    messages: await convertToModelMessages(messages),
    temperature,
    maxOutputTokens: maxTokens,
    abortSignal: req.signal,
    timeout: { firstChunkMs: FIRST_CHUNK_TIMEOUT_MS, chunkMs: CHUNK_TIMEOUT_MS },
    // Jangan retry otomatis: 502 TokenFlow bisa tetap memotong kuota.
    maxRetries: 0,
    onError: ({ error }) => {
      const c = classifyError(error);
      // Log hanya status, tanpa pesan mentah provider (bisa memuat potongan key).
      console.error(`[api/chat] ${providerId}/${modelId} gagal: ${c.code}${c.status ? ` (${c.status})` : ""}`);
    },
  });

  return result.toUIMessageStreamResponse<BridgeUIMessage>({
    originalMessages: messages,
    consumeSseStream: consumeStream,
    messageMetadata: ({ part }): BridgeMetadata | undefined => {
      if (part.type === "start") {
        return { providerId, modelId, createdAt: startedAt };
      }
      if (part.type === "finish") {
        return {
          inputTokens: part.totalUsage.inputTokens ?? 0,
          outputTokens: part.totalUsage.outputTokens ?? 0,
          latencyMs: Date.now() - startedAt,
        };
      }
      if (part.type === "abort") {
        return { aborted: true, latencyMs: Date.now() - startedAt };
      }
      return undefined;
    },
    onError: (error) => {
      const c = classifyError(error);
      const info = describeError(c.code, {
        providerName: provider?.name,
        envName: provider?.envName,
        status: c.status,
        retryAfter: c.retryAfter,
      });
      return JSON.stringify(
        errorPayload(c.code, `${info.title}. ${info.message}`, {
          status: c.status,
          retryAfter: c.retryAfter,
          providerId,
        }),
      );
    },
  });
}
