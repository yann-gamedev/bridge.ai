import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const appPort = process.argv[2] || "3100";
const dataDir = mkdtempSync(join(tmpdir(), "bridge-e2e-"));

const TOKENFLOW_KEY = "sk-tf-e2emocksecret9f2c";
const LABS_KEY = "sk-labs-e2emocksecret7a1b";

const requests = [];

function sseHeaders(res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });
}

function chunk(id, model, delta, finishReason = null, usage = undefined) {
  const payload = {
    id,
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{ index: 0, delta, finish_reason: finishReason }],
    ...(usage ? { usage } : {}),
  };
  return `data: ${JSON.stringify(payload)}\n\n`;
}

const mockServer = createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");

  if (req.method === "GET" && url.pathname === "/_mock/requests") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(requests));
    return;
  }

  if (req.method === "GET" && url.pathname === "/v1/models") {
    const auth = req.headers.authorization || "";
    if (![TOKENFLOW_KEY, LABS_KEY].some((k) => auth === `Bearer ${k}`)) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { code: "unauthorized", message: "invalid key" } }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      object: "list",
      data: [{ id: "deepseek-v4.1-flash-1017-mod" }, { id: "labs-pro" }],
    }));
    return;
  }

  if (req.method === "POST" && url.pathname === "/v1/chat/completions") {
    const raw = await new Promise((resolve) => {
      const parts = [];
      req.on("data", (d) => parts.push(d));
      req.on("end", () => resolve(Buffer.concat(parts).toString("utf8")));
    });
    const body = JSON.parse(raw);
    const auth = req.headers.authorization || "";
    const model = body.model || "unknown";
    const lastUser = [...(body.messages || [])].reverse().find((m) => m.role === "user");
    const promptText = typeof lastUser?.content === "string"
      ? lastUser.content
      : Array.isArray(lastUser?.content)
        ? lastUser.content.map((p) => p.text || "").join(" ")
        : "";

    requests.push({ model, authOk: [TOKENFLOW_KEY, LABS_KEY].some((k) => auth === `Bearer ${k}`), promptText });

    sseHeaders(res);
    const id = `chatcmpl-mock-${requests.length}`;

    if (promptText.includes("[SLOW_STREAM]")) {
      res.write(chunk(id, model, { role: "assistant", content: "Mulai mengalir " }));
      const timer = setTimeout(() => {
        if (!res.writableEnded) {
          res.write(chunk(id, model, { content: "selesai." }, "stop", {
            prompt_tokens: 10,
            completion_tokens: 5,
            total_tokens: 15,
          }));
          res.write("data: [DONE]\n\n");
          res.end();
        }
      }, 8000);
      req.on("close", () => clearTimeout(timer));
      return;
    }

    const reply = model === "labs-pro"
      ? "Balasan ulang dari model labs-pro berhasil."
      : "Halo! Ini balasan mock dari deepseek-v4.1-flash.";
    res.write(chunk(id, model, { role: "assistant", content: reply.slice(0, 18) }));
    setTimeout(() => {
      if (res.writableEnded) return;
      res.write(chunk(id, model, { content: reply.slice(18) }, "stop", {
        prompt_tokens: 20,
        completion_tokens: 10,
        total_tokens: 30,
      }));
      res.write("data: [DONE]\n\n");
      res.end();
    }, 30);
    return;
  }

  res.writeHead(404);
  res.end();
});

await new Promise((resolve) => mockServer.listen(0, "127.0.0.1", resolve));
const { port: mockPort } = mockServer.address();
const mockBase = `http://127.0.0.1:${mockPort}/v1`;

const env = {
  ...process.env,
  BRIDGE_DATA_DIR: dataDir,
  BRIDGE_MOCK_INFO_URL: `http://127.0.0.1:${mockPort}/_mock/requests`,
  CUSTOM_TOKENFLOW_API_KEY: TOKENFLOW_KEY,
  CUSTOM_TOKENFLOW_BASE_URL: mockBase,
  CUSTOM_LABS_API_KEY: LABS_KEY,
  CUSTOM_LABS_BASE_URL: mockBase,
  CUSTOM_LABS_MODELS: "labs-pro",
};

execFileSync(process.execPath, [join(process.cwd(), "scripts", "migrate.mjs")], {
  env,
  stdio: "inherit",
});

const nextBin = join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", appPort], {
  env,
  stdio: "inherit",
});

function cleanup() {
  child.kill();
  mockServer.close();
  try {
    rmSync(dataDir, { recursive: true, force: true });
  } catch {
    // Abaikan jika handle SQLite masih tertutup sebentar di Windows.
  }
}

process.on("SIGINT", () => {
  cleanup();
  process.exit(0);
});
process.on("SIGTERM", () => {
  cleanup();
  process.exit(0);
});
child.on("exit", (code) => {
  mockServer.close();
  try {
    rmSync(dataDir, { recursive: true, force: true });
  } catch {
    // Abaikan error pembersihan Windows.
  }
  process.exit(code ?? 0);
});
