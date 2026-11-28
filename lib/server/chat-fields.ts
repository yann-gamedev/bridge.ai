import "server-only";

import { defaultModel, defaultProvider, findModel } from "@/config/models";
import { LIMITS } from "@/lib/chat-request";
import type { ChatPatch } from "./chats";
import { getProviderCatalog } from "./env";

export async function readChatFields(request: Request, previous?: ChatPatch): Promise<ChatPatch | null> {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const fields: ChatPatch = {};

  if ("title" in body) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 160) return null;
    fields.title = body.title.trim();
  }
  if ("pinned" in body) {
    if (typeof body.pinned !== "boolean") return null;
    fields.pinned = body.pinned;
  }
  if ("systemPrompt" in body) {
    if (typeof body.systemPrompt !== "string" || body.systemPrompt.length > LIMITS.systemPrompt) return null;
    fields.systemPrompt = body.systemPrompt;
  }
  if ("temperature" in body) {
    const value = body.temperature;
    if (typeof value !== "number" || !Number.isFinite(value) || value < LIMITS.temperature.min || value > LIMITS.temperature.max) return null;
    fields.temperature = value;
  }
  if ("maxTokens" in body) {
    const value = body.maxTokens;
    if (typeof value !== "number" || !Number.isInteger(value) ||
        value < LIMITS.maxTokens.min || value > LIMITS.maxTokens.max) return null;
    fields.maxTokens = value;
  }
  if (!previous || "providerId" in body || "modelId" in body) {
    const catalog = await getProviderCatalog();
    const providerId = "providerId" in body ? body.providerId : previous?.providerId ?? defaultProvider.id;
    if (typeof providerId !== "string") return null;
    const provider = catalog.find((item) => item.id === providerId);
    const modelId = "modelId" in body ? body.modelId :
      providerId === previous?.providerId ? previous.modelId : provider?.models[0]?.id ?? defaultModel.id;
    if (typeof modelId !== "string" || !findModel(providerId, modelId, catalog).model) return null;
    fields.providerId = providerId;
    fields.modelId = modelId;
  }
  return fields;
}

export const chatNotFound = () => Response.json({ error: "Chat tidak ditemukan." }, { status: 404 });
export const invalidChat = () => Response.json({ error: "Data chat tidak valid." }, { status: 422 });
