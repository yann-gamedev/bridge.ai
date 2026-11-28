import "server-only";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";
import { findModel, type PublicProvider } from "@/config/models";
import { getApiKey, getBaseURL } from "./env";

export type ResolveModelResult =
  | { ok: true; model: LanguageModel }
  | { ok: false; reason: "unknown_model" | "missing_key" };

/**
 * Instance model AI SDK untuk provider + model dari config/models.ts.
 * Selalu lewat instance provider, bukan string "provider/model" (string itu
 * dirutekan ke AI Gateway).
 */
export function resolveModel(providerId: string, modelId: string, catalog?: readonly PublicProvider[]): ResolveModelResult {
  const { provider, model } = findModel(providerId, modelId, catalog);
  if (!provider || !model) return { ok: false, reason: "unknown_model" };

  const apiKey = getApiKey(provider.id);
  const baseURL = getBaseURL(provider.id);
  if (!apiKey || !baseURL) return { ok: false, reason: "missing_key" };

  const instance = createOpenAICompatible({
    name: provider.id,
    baseURL,
    apiKey,
    // Wajib agar usage (token asli) ikut terkirim saat streaming.
    includeUsage: true,
  });
  return { ok: true, model: instance(model.id) };
}
