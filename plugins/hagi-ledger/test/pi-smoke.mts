// Smoke test: chạy Pi SDK thật với một Magpie giả trên 127.0.0.1. Không cần Magpie thật, không cần khoá thật.
// Chạy: node --experimental-strip-types test/pi-smoke.mts
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listMagpieModels, optimizePrompt, PromptError } from "../features/prompt-optimizer/pi.ts";

const KEY = "test-key-not-real";
const seen: string[] = [];
let chatBody = "";

const server = createServer(async (req, res) => {
  const authed = req.headers.authorization === `Bearer ${KEY}`;
  seen.push(`${req.method} ${req.url} auth=${authed}`);
  if (!authed) return void res.writeHead(401).end();
  if (req.method === "GET" && req.url === "/v1/models") {
    res.writeHead(200, { "content-type": "application/json" });
    return void res.end(JSON.stringify({ data: [{ id: "fake-model" }] }));
  }
  if (req.method === "POST" && req.url === "/v1/chat/completions") {
    for await (const chunk of req) chatBody += chunk;
    const sse = (delta: object, finish: string | null) =>
      `data: ${JSON.stringify({ id: "c1", object: "chat.completion.chunk", created: 0, model: "fake-model", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.write(sse({ role: "assistant", content: "Rewritten " }, null));
    res.write(sse({ content: "prompt." }, null));
    res.write(sse({}, "stop"));
    res.write("data: [DONE]\n\n");
    return void res.end();
  }
  res.writeHead(404).end();
});

await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const port = (server.address() as { port: number }).port;
const cfg = { url: `http://127.0.0.1:${port}`, key: KEY, model: "fake-model" };
const dir = await mkdtemp(join(tmpdir(), "ledger-smoke-"));

try {
  // 1. Đường đi đầy đủ: lấy model từ /v1/models, gọi chat, trả về chữ đã viết lại.
  const text = await optimizePrompt(dir, cfg, "make a login page", new AbortController().signal);
  assert.equal(text, "Rewritten prompt.");
  assert.ok(seen.includes(`GET /v1/models auth=true`), `models call missing: ${seen}`);
  assert.ok(seen.includes(`POST /v1/chat/completions auth=true`), `chat call missing: ${seen}`);
  assert.ok(chatBody.includes("You rewrite a user's prompt"), "system prompt not sent");
  assert.ok(chatBody.includes("make a login page"), "user prompt not sent");

  // 2. Model không có trong Magpie → lỗi có mã, không gọi chat.
  await assert.rejects(
    optimizePrompt(dir, { ...cfg, model: "no-such-model" }, "x", new AbortController().signal),
    (e: unknown) => e instanceof PromptError && e.code === "no-model",
  );

  // 3. Thiếu địa chỉ → lỗi có mã ngay, không chạy Pi.
  await assert.rejects(
    optimizePrompt(dir, { ...cfg, url: "" }, "x", new AbortController().signal),
    (e: unknown) => e instanceof PromptError && e.code === "no-url",
  );

  // 4. Danh sách model: đúng khoá → lấy được id; sai khoá → lỗi HTTP 401.
  assert.deepEqual(await listMagpieModels({ url: cfg.url, key: KEY }, new AbortController().signal), ["fake-model"]);
  await assert.rejects(
    listMagpieModels({ url: cfg.url, key: "wrong" }, new AbortController().signal),
    /HTTP 401/,
  );

  // 5. Kiểu viết lại: mỗi kiểu gửi đúng chỉ dẫn của nó, không lẫn chỉ dẫn của kiểu kia.
  chatBody = "";
  await optimizePrompt(dir, cfg, "make a login page", new AbortController().signal, "delusional");
  assert.ok(chatBody.includes("order of magnitude"), "delusional style not sent");
  assert.ok(!chatBody.includes("deeper version of the task"), "ambitious style leaked into delusional");
  chatBody = "";
  await optimizePrompt(dir, cfg, "make a login page", new AbortController().signal);
  assert.ok(chatBody.includes("deeper version of the task"), "default style is not ambitious");
  assert.ok(!chatBody.includes("order of magnitude"), "delusional style leaked into default");

  console.log("PASS pi-smoke: 5 checks");
} finally {
  server.close();
}
