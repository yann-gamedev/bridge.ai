import "server-only";

import { z } from "zod";
import { providers, type ModelConfig, type PublicProvider } from "@/config/models";
import type { KeyStatus, ProviderKeyInfo, ProviderStatus } from "@/lib/chat";

const keySchema = z.string().trim().regex(/^[\x21-\x7e]+$/);
const urlSchema = z.url().refine((value) => {
  const url = new URL(value);
  return ["http:", "https:"].includes(url.protocol) &&
    !url.username && !url.password && !url.search && !url.hash;
}).transform((value) => value.replace(/\/+$/, ""));
const modelsSchema = z.string().transform((value) =>
  [...new Set(value.split(",").map((id) => id.trim()).filter(Boolean))],
).pipe(z.array(z.string().regex(/^[^\s\x00-\x1f\x7f]+$/)).min(1));

function configuredProviders() {
  const names = new Set(providers.map((p) => p.envName));
  for (const variable of Object.keys(process.env)) {
    const name = /^CUSTOM_([A-Z0-9_]+)_(?:API_KEY|BASE_URL|MODELS)$/.exec(variable)?.[1];
    if (name && process.env[variable]?.trim()) names.add(name);
  }
  return [...names].map((envName) => {
    const known = providers.find((p) => p.envName === envName);
    const envVarName = `CUSTOM_${envName}_API_KEY`;
    const apiKey = keySchema.safeParse(process.env[envVarName]).data;
    const baseURL = urlSchema.safeParse(
      process.env[`CUSTOM_${envName}_BASE_URL`]?.trim() || known?.defaultBaseURL,
    ).data;
    const models = known?.models ?? [];
    const modelIds = modelsSchema.safeParse(process.env[`CUSTOM_${envName}_MODELS`]).data ??
      models.map((model) => model.id);
    return { id: known?.id ?? envName.toLowerCase(), name: known?.name ?? envName, envName, apiKey, baseURL, models, modelIds };
  });
}

function findProvider(providerId: string) {
  return configuredProviders().find((p) => p.id === providerId);
}

export function getApiKey(providerId: string) {
  return findProvider(providerId)?.apiKey;
}

export function getBaseURL(providerId: string) {
  return findProvider(providerId)?.baseURL;
}

export function last4(key: string | undefined): string | null {
  return key && key.length > 4 ? key.slice(-4) : null;
}

type TestedStatus = Extract<KeyStatus, "valid" | "rejected">;
const server = globalThis as typeof globalThis & { bridgeKeyTests?: Map<string, TestedStatus> };
const tests = server.bridgeKeyTests ??= new Map();

export function setKeyTestStatus(providerId: string, status: TestedStatus) {
  tests.set(providerId, status);
}

export function getKeyInfo(providerId: string): ProviderKeyInfo {
  const key = getApiKey(providerId);
  return { providerId, status: key ? tests.get(providerId) ?? "configured" : "missing", last4: last4(key) };
}

export function hasProvider(providerId: string): boolean {
  return Boolean(findProvider(providerId));
}

const modelResponse = z.object({ data: z.array(z.unknown()) });
const modelEntry = z.object({ id: z.string().min(1) });

async function fetchModelIds(baseURL: string | undefined, key: string | undefined): Promise<string[] | null> {
  if (!baseURL || !key) return null;
  try {
    const response = await fetch(`${baseURL}/models`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) {
      await response.body?.cancel();
      return null;
    }
    return modelResponse.safeParse(await response.json()).data?.data.flatMap((entry) => {
      const id = modelEntry.safeParse(entry).data?.id;
      return id ? [id] : [];
    }) ?? null;
  } catch {
    return null;
  }
}

const discovered = new Map<string, { expires: number; models: Promise<string[] | null> }>();

export async function testProvider(providerId: string) {
  const provider = findProvider(providerId);
  if (!provider) return null;
  if (!provider.apiKey) return { ...getKeyInfo(providerId), message: "API key belum tersedia." };

  const ids = await fetchModelIds(provider.baseURL, provider.apiKey);
  const valid = ids !== null && provider.modelIds.every((id) => ids.includes(id));
  discovered.set(providerId, { expires: Date.now() + 60_000, models: Promise.resolve(ids) });
  setKeyTestStatus(providerId, valid ? "valid" : "rejected");
  const message = valid ? "Koneksi berhasil." : ids
    ? "Daftar model provider tidak memuat semua model yang dikonfigurasi."
    : "Tes koneksi gagal. Periksa API key dan base URL.";
  return { ...getKeyInfo(providerId), message };
}

export async function getProviderCatalog(): Promise<PublicProvider[]> {
  const configured = configuredProviders();
  const keys = configured.flatMap(({ apiKey }) => apiKey ? [apiKey] : []);
  return Promise.all(configured.map(async ({ id, name, envName, models, modelIds, baseURL, apiKey }) => {
    let ids = modelIds;
    if (!ids.length && baseURL && apiKey) {
      let cached = discovered.get(id);
      if (!cached || cached.expires <= Date.now()) {
        cached = { expires: Date.now() + 60_000, models: fetchModelIds(baseURL, apiKey) };
        discovered.set(id, cached);
      }
      ids = await cached.models ?? [];
    }
    return {
      id, name, envName,
      models: [...new Set(ids)].filter((modelId) => !keys.some((key) => modelId.includes(key)))
        .map((modelId): ModelConfig => models.find((model) => model.id === modelId) ?? {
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

export async function getProviderStatuses(): Promise<ProviderStatus[]> {
  return (await getProviderCatalog()).map((provider) => ({
    ...provider,
    ...getKeyInfo(provider.id),
    envVarName: `CUSTOM_${provider.envName}_API_KEY`,
  }));
}
