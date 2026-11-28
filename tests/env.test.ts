import { afterEach, describe, expect, it, vi } from "vitest";
import { getApiKey, getBaseURL, getKeyInfo, getProviderStatuses, last4, testProvider } from "@/lib/server/env";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("konfigurasi dan tes provider", () => {
  it("memvalidasi key dan URL serta menyembunyikan key pendek", () => {
    vi.stubEnv("CUSTOM_EXAMPLE_API_KEY", "  bad key  ");
    vi.stubEnv("CUSTOM_EXAMPLE_BASE_URL", "https://user:password@example.test/v1");
    expect(getApiKey("example")).toBeUndefined();
    expect(getBaseURL("example")).toBeUndefined();
    expect(getKeyInfo("example").status).toBe("missing");
    expect(last4("abcd")).toBeNull();
    vi.stubEnv("CUSTOM_EXAMPLE_BASE_URL", " https://example.test/v1/ ");
    expect(getBaseURL("example")).toBe("https://example.test/v1");
  });

  it("menguji /models, mencatat status, dan tidak menampilkan respons mentah", async () => {
    const key = "bridge-test-secret-abcd";
    vi.stubEnv("CUSTOM_MOCK_API_KEY", key);
    vi.stubEnv("CUSTOM_MOCK_BASE_URL", "https://example.test/v1");
    vi.stubEnv("CUSTOM_MOCK_MODELS", "model-a, model-a, model-b");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ data: [{ id: "model-a" }, { id: "model-b" }] }))
      .mockResolvedValueOnce(Response.json({ error: key }, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ data: [{ id: "model-a" }] }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await testProvider("mock")).toMatchObject({ status: "valid", last4: "abcd" });
    expect(fetchMock).toHaveBeenCalledWith("https://example.test/v1/models",
      expect.objectContaining({ headers: { Authorization: `Bearer ${key}` }, redirect: "error" }));
    const status = (await getProviderStatuses()).find((p) => p.id === "mock");
    expect(status).toMatchObject({ status: "valid", envVarName: "CUSTOM_MOCK_API_KEY" });
    expect(status?.models.map((model) => model.id)).toEqual(["model-a", "model-b"]);
    expect(JSON.stringify(status)).not.toContain(key);

    const rejected = await testProvider("mock");
    expect(rejected?.status).toBe("rejected");
    expect(JSON.stringify(rejected)).not.toContain(key);
    expect(getKeyInfo("mock").status).toBe("rejected");
    expect(await testProvider("mock")).toMatchObject({ status: "rejected" });
  });

  it("menyaring model discovery yang memantulkan key", async () => {
    const key = "bridge-test-discovery-secret";
    vi.stubEnv("CUSTOM_DISCOVERY_API_KEY", key);
    vi.stubEnv("CUSTOM_DISCOVERY_BASE_URL", "https://example.test/v1");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: [{ id: key }, { id: "model-a" }] })));
    const provider = (await getProviderStatuses()).find((p) => p.id === "discovery");
    expect(provider?.models.map((model) => model.id)).toEqual(["model-a"]);
    expect(JSON.stringify(provider)).not.toContain(key);
  });
});
