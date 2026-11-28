import "server-only";

import { findProvider, providers, type ProviderConfig } from "@/config/models";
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

export function apiKeyEnvName(provider: Pick<ProviderConfig, "envName">): string {
  return `CUSTOM_${provider.envName}_API_KEY`;
}

export function baseURLEnvName(provider: Pick<ProviderConfig, "envName">): string {
  return `CUSTOM_${provider.envName}_BASE_URL`;
}

/** API key provider, atau undefined. Hanya untuk dipakai di server. */
export function getApiKey(providerId: string): string | undefined {
  const provider = findProvider(providerId);
  return provider ? envValue(apiKeyEnvName(provider)) : undefined;
}

/** Base URL dari env, fallback ke `defaultBaseURL` di config/models.ts. Tanpa garis miring akhir. */
export function getBaseURL(providerId: string): string | undefined {
  const provider = findProvider(providerId);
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
  return providers.map((p) => getKeyInfo(p.id));
}
