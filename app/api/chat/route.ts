import { consumeStream, convertToModelMessages, safeValidateUIMessages, streamText } from "ai";
import { findModel } from "@/config/models";
import type { BridgeMetadata, BridgeUIMessage } from "@/lib/chat";
import { withoutFiles } from "@/lib/attachments";
import { parseChatRequest } from "@/lib/chat-request";
import { classifyError, describeError, errorPayload, type ChatErrorCode } from "@/lib/errors";
import { and, eq } from "drizzle-orm";
import { messages as messageRows } from "@/lib/db/schema";
import { getChat, saveAssistantMessage, saveUserMessage } from "@/lib/server/chats";
import { getDb } from "@/lib/server/db";
import { getProviderCatalog, setKeyTestStatus } from "@/lib/server/env";
import { billedTokens } from "@/lib/usage";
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

  if (typeof body !== "object" || !body || !("chatId" in body) || typeof body.chatId !== "string") {
    return jsonError(422, "invalid_request", "`chatId` wajib diisi.");
  }
  const { chatId } = body;
  const chat = getChat(chatId);
  if (!chat) return jsonError(404, "invalid_request", "Chat tidak ditemukan.");

  const catalog = await getProviderCatalog();
  const parsed = parseChatRequest({
    ...body,
    providerId: "providerId" in body ? body.providerId : "provider" in body ? body.provider : chat.providerId,
    modelId: "modelId" in body ? body.modelId : "model" in body ? body.model : chat.modelId,
    temperature: "temperature" in body ? body.temperature : chat.temperature,
    maxTokens: "maxTokens" in body ? body.maxTokens : chat.maxTokens,
    systemPrompt: "systemPrompt" in body ? body.systemPrompt : chat.systemPrompt,
  }, catalog);
  if (!parsed.ok) {
    const code = parsed.code ?? "invalid_request";
    return jsonError(code === "payload_too_large" ? 413 : 422, code, parsed.message);
  }
  const { providerId, modelId, temperature, maxTokens, systemPrompt } = parsed.value;
  const { provider, model } = findModel(providerId, modelId, catalog);

  const validated = await safeValidateUIMessages<BridgeUIMessage>({ messages: parsed.value.messages });
  if (!validated.success) return jsonError(422, "invalid_request", "Format `messages` tidak valid.");
  const messages = validated.data;

  const userMessage = messages.at(-1);
  if (userMessage?.role !== "user" || !userMessage.id) {
    return jsonError(422, "invalid_request", "Pesan terakhir harus berupa pesan pengguna.");
  }

  let responseId: string = crypto.randomUUID();
  let replacing = false;
  if ("messageId" in body && body.messageId != null && "trigger" in body && body.trigger === "regenerate-message") {
    if (typeof body.messageId !== "string") return jsonError(422, "invalid_request", "`messageId` tidak valid.");
    const target = getDb().select({ role: messageRows.role }).from(messageRows)
      .where(and(eq(messageRows.chatId, chatId), eq(messageRows.id, body.messageId))).get();
    if (target?.role !== "assistant") return jsonError(404, "invalid_request", "Balasan tidak ditemukan.");
    responseId = body.messageId;
    replacing = true;
  }

  let modelMessages;
  try {
    modelMessages = await convertToModelMessages(model?.vision ? messages : withoutFiles(messages));
  } catch {
    return jsonError(422, "invalid_request", "Isi pesan tidak dapat dikirim ke model.");
  }
  if (!saveUserMessage(chatId, userMessage)) return jsonError(404, "invalid_request", "Chat tidak ditemukan.");

  const resolved = resolveModel(providerId, modelId, catalog);
  if (!resolved.ok) {
    if (resolved.reason === "missing_key") {
      const info = describeError("missing_key", { providerName: provider?.name, envName: provider?.envName });
      return jsonError(401, "missing_key", `${info.title}. ${info.message}`, { providerId });
    }
    return jsonError(422, "invalid_request", `Model ${providerId}/${modelId} tidak dikenal.`);
  }

  const startedAt = Date.now();
  let streamError: ChatErrorCode | undefined;
  const result = streamText({
    model: resolved.model,
    system: systemPrompt || undefined,
    messages: modelMessages,
    temperature,
    maxOutputTokens: maxTokens,
    abortSignal: req.signal,
    timeout: { firstChunkMs: FIRST_CHUNK_TIMEOUT_MS, chunkMs: CHUNK_TIMEOUT_MS },
    // Jangan retry otomatis: 502 TokenFlow bisa tetap memotong kuota.
    maxRetries: 0,
    onError: ({ error }) => {
      const c = classifyError(error);
      streamError = c.code;
      if (c.status === 401) setKeyTestStatus(providerId, "rejected");
      // Log hanya status, tanpa pesan mentah provider (bisa memuat potongan key).
      console.error(`[api/chat] ${providerId}/${modelId} gagal: ${c.code}${c.status ? ` (${c.status})` : ""}`);
    },
  });

  return result.toUIMessageStreamResponse<BridgeUIMessage>({
    originalMessages: messages,
    generateMessageId: () => responseId,
    onEnd: ({ responseMessage, isAborted, outcome }) => {
      const aborted = isAborted || req.signal.aborted;
      const error = aborted ? undefined : streamError ?? (outcome.status === "failed" ? "unknown" : undefined);
      if ((error || aborted) && replacing && !responseMessage.parts.length) return;
      saveAssistantMessage(chatId, {
        ...responseMessage,
        id: responseId,
        metadata: {
          ...responseMessage.metadata,
          providerId,
          modelId,
          latencyMs: Date.now() - startedAt,
          aborted,
          error,
        },
      });
    },
    consumeSseStream: consumeStream,
    messageMetadata: ({ part }): BridgeMetadata | undefined => {
      if (part.type === "start") {
        return { providerId, modelId, createdAt: startedAt };
      }
      if (part.type === "finish") {
        const inputTokens = part.totalUsage.inputTokens;
        const outputTokens = part.totalUsage.outputTokens;
        return {
          inputTokens,
          outputTokens,
          billedTokens: inputTokens == null || outputTokens == null ? undefined :
            billedTokens(inputTokens, outputTokens, model?.multiplier ?? 1),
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
