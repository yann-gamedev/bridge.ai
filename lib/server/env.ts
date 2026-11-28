import "server-only";

import { providers, type ModelConfig, type PublicProvider } from "@/config/models";
import type { ProviderKeyInfo } from "@/lib/chat";

export type { ProviderKeyInfo };

/**
 * Baca konfigurasi provider dari `process.env` dengan pola PRD §6.4:
 * `CUSTOM_<NAMA>_API_KEY` dan `CUSTOM_<NAMA>_BASE_URL`.
 * Key asli tidak pernah keluar dari modul server; klien hanya menerima status + last4.
 */

function envValue(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}

export function apiKeyEnvName(provider: Pick<PublicProvider, "envName">): string {
  return `CUSTOM_${provider.envName}_API_KEY`;
}

export function baseURLEnvName(provider: Pick<PublicProvider, "envName">): string {
  return `CUSTOM_${provider.envName}_BASE_URL`;
}

/** API key provider, atau undefined. Hanya untuk dipakai di server. */
export function getApiKey(providerId: string): string | undefined {
  const provider = configuredProviders().find((p) => p.id === providerId);
  return provider ? envValue(apiKeyEnvName(provider)) : undefined;
}

/** Base URL dari env, fallback ke `defaultBaseURL` di config/models.ts. Tanpa garis miring akhir. */
export function getBaseURL(providerId: string): string | undefined {
  const provider = configuredProviders().find((p) => p.id === providerId);
  if (!provider) return undefined;
  return (envValue(baseURLEnvName(provider)) ?? provider.defaultBaseURL).replace(/\/+$/, "");
}

export function last4(key: string | undefined): string | null {
  return key && key.length >= 4 ? key.slice(-4) : null;
}

/** Status key yang aman dikirim ke klien. */
export function getKeyInfo(providerId: string): ProviderKeyInfo {
  const key = getApiKey(providerId);
  return { providerId, status: key ? "configured" : "missing", last4: last4(key) };
}

export function getAllKeyInfo(): ProviderKeyInfo[] {
  return configuredProviders().map((p) => getKeyInfo(p.id));
}

function configuredProviders() {
  const custom = Object.keys(process.env).flatMap((key) => {
    const envName = /^CUSTOM_([A-Z0-9_]+)_API_KEY$/.exec(key)?.[1];
    if (!envName || envName === "TOKENFLOW" || !envValue(key)) return [];
    const baseURL = envValue(baseURLEnvName({ envName }));
    if (!baseURL) return [];
    try {
      const url = new URL(baseURL);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return [];
    } catch {
      return [];
    }
    return [{ id: envName.toLowerCase(), name: envName, envName, defaultBaseURL: baseURL, models: [] }];
  });
  return [...providers, ...custom];
}

const discovered = new Map<string, { expires: number; models: Promise<string[]> }>();

async function discoverModels(id: string): Promise<string[]> {
  const existing = discovered.get(id);
  if (existing && existing.expires > Date.now()) return existing.models;

  const models = (async () => {
    const baseURL = getBaseURL(id);
    const apiKey = getApiKey(id);
    if (!baseURL || !apiKey) return [];
    try {
      const response = await fetch(`${baseURL}/models`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
        redirect: "error",
      });
      if (!response.ok) return [];
      const body = await response.json();
      if (!Array.isArray(body?.data)) return [];
      return body.data.flatMap((model: { id?: unknown } | null) =>
        typeof model?.id === "string" ? [model.id] : [],
      );
    } catch {
      return [];
    }
  })();
  discovered.set(id, { expires: Date.now() + 60_000, models });
  return models;
}

export async function getProviderCatalog(): Promise<PublicProvider[]> {
  return Promise.all(configuredProviders().map(async ({ id, name, envName, models }) => {
    const override = envValue(`CUSTOM_${envName}_MODELS`);
    const ids = override?.split(",") ?? (models.length ? models.map((model) => model.id) : await discoverModels(id));
    const unique = [...new Set(ids.map((modelId) => modelId.trim()).filter(Boolean))];
    return {
      id, name, envName,
      models: unique.map((modelId): ModelConfig => models.find((model) => model.id === modelId) ?? {
        id: modelId,
        name: modelId,
        multiplier: 1,
        contextWindow: null,
        vision: false,
        capabilities: ["text"],
      }),
    };
  }));
}
