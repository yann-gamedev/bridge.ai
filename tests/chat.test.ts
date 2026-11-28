import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultModel, findModel, multiplierOf, providers } from "@/config/models";
import { parseChatRequest } from "@/lib/chat-request";
import { classifyError, codeFromStatus, describeError, errorPayload, parseErrorPayload } from "@/lib/errors";
import { getApiKey, getBaseURL, getKeyInfo } from "@/lib/server/env";
import { sumUsage } from "@/lib/usage";

describe("config/models", () => {
  it("TokenFlow dengan model, multiplier, sumber, dan tanggal cek", () => {
    const { provider, model } = findModel("tokenflow", "deepseek-v4.1-flash-1017-mod");
    expect(provider?.defaultBaseURL).toBe("https://api.tokenflow.id/v1");
    expect(model).toMatchObject({ multiplier: 3.5, contextWindow: null, vision: true });
    expect(provider?.sources).toContain("https://tokenflow.id/api/model-catalog");
    expect(provider?.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("ID provider & model unik", () => {
    expect(new Set(providers.map((p) => p.id)).size).toBe(providers.length);
    for (const p of providers) expect(new Set(p.models.map((m) => m.id)).size).toBe(p.models.length);
  });
  it("multiplier model tak dikenal = 1", () => {
    expect(multiplierOf("x", "y")).toBe(1);
  });
});

describe("sumUsage", () => {
  it("jumlah per pesan dengan multiplier masing-masing, abaikan pesan tanpa usage", () => {
    const totals = sumUsage([
      { role: "user" },
      { role: "assistant", metadata: { providerId: "tokenflow", modelId: defaultModel.id, inputTokens: 100, outputTokens: 312 } },
      { role: "assistant", metadata: { aborted: true } },
    ]);
    expect(totals).toEqual({ input: 100, output: 312, billed: 1442 });
  });
});

describe("parseChatRequest", () => {
  const messages = [{ id: "1", role: "user", parts: [{ type: "text", text: "halo" }] }];
  it("default provider/model dan alias provider/model", () => {
    const r = parseChatRequest({ messages, provider: "tokenflow", model: defaultModel.id, maxTokens: 512 });
    expect(r.ok && r.value).toMatchObject({ providerId: "tokenflow", modelId: defaultModel.id, maxTokens: 512 });
    expect(parseChatRequest({ messages }).ok).toBe(true);
  });
  it("tolak input tidak valid", () => {
    expect(parseChatRequest(null).ok).toBe(false);
    expect(parseChatRequest({ messages: [] }).ok).toBe(false);
    expect(parseChatRequest({ messages, modelId: "tidak-ada" }).ok).toBe(false);
    expect(parseChatRequest({ messages, temperature: 3 }).ok).toBe(false);
    expect(parseChatRequest({ messages, maxTokens: 1.5 }).ok).toBe(false);
    expect(parseChatRequest({ messages, systemPrompt: 1 }).ok).toBe(false);
  });
  it("system prompt kosong jadi undefined", () => {
    const r = parseChatRequest({ messages, systemPrompt: "   " });
    expect(r.ok && r.value.systemPrompt).toBeUndefined();
  });
});

describe("errors", () => {
  it("status → kode", () => {
    expect(codeFromStatus(401)).toBe("unauthorized");
    expect(codeFromStatus(413)).toBe("payload_too_large");
    expect(codeFromStatus(422)).toBe("invalid_request");
    expect(codeFromStatus(429)).toBe("rate_limited");
    expect(codeFromStatus(502)).toBe("bad_gateway");
    expect(codeFromStatus(503)).toBe("unavailable");
  });
  it("502 tidak pernah auto-retry", () => {
    expect(describeError("bad_gateway").autoRetry).toBe(false);
  });
  it("klasifikasi APICallError, RetryError, TimeoutError", () => {
    expect(classifyError({ statusCode: 429, responseHeaders: { "retry-after": "12" } })).toEqual({
      code: "rate_limited",
      status: 429,
      retryAfter: 12,
    });
    expect(classifyError({ lastError: { statusCode: 401 } }).code).toBe("unauthorized");
    expect(classifyError(new DOMException("x", "TimeoutError")).code).toBe("timeout");
    expect(classifyError("boom").code).toBe("unknown");
  });
  it("payload bolak-balik lewat JSON", () => {
    const text = JSON.stringify(errorPayload("rate_limited", "x", { status: 429, retryAfter: 5, providerId: "tokenflow" }));
    expect(parseErrorPayload(text)).toMatchObject({ code: "rate_limited", status: 429, retryAfter: 5, providerId: "tokenflow" });
    expect(parseErrorPayload("Failed to fetch").code).toBe("network");
    expect(parseErrorPayload("teks acak").code).toBe("unknown");
  });
  it("pesan bahasa Indonesia menyebut env key", () => {
    expect(describeError("missing_key", { providerName: "TokenFlow", envName: "TOKENFLOW" }).message).toContain(
      "CUSTOM_TOKENFLOW_API_KEY",
    );
  });
});

describe("lib/server/env", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("status missing tanpa key", () => {
    vi.stubEnv("CUSTOM_TOKENFLOW_API_KEY", "");
    expect(getKeyInfo("tokenflow")).toEqual({ providerId: "tokenflow", status: "missing", last4: null });
  });
  it("hanya last4 yang keluar", () => {
    vi.stubEnv("CUSTOM_TOKENFLOW_API_KEY", "sk-tf-rahasia-9f2c");
    const info = getKeyInfo("tokenflow");
    expect(info).toEqual({ providerId: "tokenflow", status: "configured", last4: "9f2c" });
    expect(JSON.stringify(info)).not.toContain("rahasia");
    expect(getApiKey("tokenflow")).toBe("sk-tf-rahasia-9f2c");
  });
  it("base URL dari env atau default, tanpa garis miring akhir", () => {
    vi.stubEnv("CUSTOM_TOKENFLOW_BASE_URL", "");
    expect(getBaseURL("tokenflow")).toBe("https://api.tokenflow.id/v1");
    vi.stubEnv("CUSTOM_TOKENFLOW_BASE_URL", "http://127.0.0.1:9999/v1/");
    expect(getBaseURL("tokenflow")).toBe("http://127.0.0.1:9999/v1");
  });
});
