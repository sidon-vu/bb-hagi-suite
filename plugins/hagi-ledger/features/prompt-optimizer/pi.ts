import { join } from "node:path";
import {
  createAgentSessionFromServices,
  createAgentSessionServices,
  type InlineExtension,
  ModelRuntime,
  SessionManager,
} from "@earendil-works/pi-coding-agent";
import type { PromptStyle } from "./schema";

// Chữ gửi cho model: tiếng Anh, viết cố định. Mỗi kiểu một câu chỉ dẫn riêng.
const STYLE_PROMPTS: Record<PromptStyle, string> = {
  clear: "Make it clear, specific and well structured.",
  short: "Make it as short as possible. Cut filler and repetition, but keep every requirement.",
  detailed:
    "Make it detailed. State the goal, the context to check, the steps, and acceptance criteria the agent can check when it is done.",
  fix: "Fix only spelling, grammar and punctuation. Keep the wording, structure and meaning otherwise unchanged.",
};

const systemPrompt = (style: PromptStyle) =>
  [
    "You rewrite a user's prompt for an AI coding agent.",
    STYLE_PROMPTS[style],
    "Keep the user's intent and language. Do not answer it.",
    "Return only the rewritten prompt, with no preface or commentary.",
  ].join(" ");

export interface MagpieConfig {
  url: string;
  key: string;
  model: string;
}

export type PromptErrorCode = "no-url" | "no-key" | "no-model" | "empty";

export class PromptError extends Error {
  readonly code: PromptErrorCode;
  constructor(code: PromptErrorCode) {
    super(code);
    this.code = code;
  }
}

// Lấy danh sách id model từ GET /v1/models của Magpie. Dùng cho cả nút chọn model và Pi.
export async function listMagpieModels(cfg: { url: string; key: string }, signal: AbortSignal): Promise<string[]> {
  const root = cfg.url.trim().replace(/\/+$/, "");
  if (!root) throw new PromptError("no-url");
  if (!cfg.key) throw new PromptError("no-key");
  const res = await fetch(`${root}/v1/models`, {
    headers: { Authorization: `Bearer ${cfg.key}` },
    signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  });
  if (!res.ok) throw new Error(`Magpie /v1/models: HTTP ${res.status}`);
  const body = (await res.json()) as { data?: { id: string }[] };
  return (body.data ?? []).map((m) => m.id);
}

// Chạy một lượt Pi SDK để viết lại prompt. Mọi file cấu hình nằm trong `dir` (của plugin),
// không đọc ~/.pi/agent của máy, nên Pi của máy không ảnh hưởng.
export async function optimizePrompt(
  dir: string,
  cfg: MagpieConfig,
  prompt: string,
  signal: AbortSignal,
  style: PromptStyle = "clear",
): Promise<string> {
  const root = cfg.url.trim().replace(/\/+$/, "");
  if (!root) throw new PromptError("no-url");
  if (!cfg.key) throw new PromptError("no-key");
  if (!cfg.model.trim()) throw new PromptError("no-model");

  // Provider magpie tự nhận model từ GET /v1/models, giống cách pi-magpie làm trong Pi của máy.
  const magpie: InlineExtension = (pi) => {
    pi.registerProvider("magpie", {
      name: "Magpie",
      baseUrl: `${root}/v1`,
      api: "openai-completions",
      authHeader: true,
      refreshModels: async () =>
        // shortcut: context và max tokens cố định, cost bằng 0; lấy từ Magpie khi có số liệu thật.
        (await listMagpieModels(cfg, signal)).map((id) => ({
          id,
          name: id,
          input: ["text"],
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
          reasoning: false,
          contextWindow: 128_000,
          maxTokens: 8_192,
        })),
    });
  };

  // modelsPath: null → không ghi models.json hay models-store.json, catalog chỉ nằm trong bộ nhớ.
  const modelRuntime = await ModelRuntime.create({ authPath: join(dir, "auth.json"), modelsPath: null });
  const services = await createAgentSessionServices({
    cwd: dir,
    agentDir: dir,
    modelRuntime,
    resourceLoaderOptions: {
      extensionFactories: [magpie],
      systemPrompt: systemPrompt(style),
      noSkills: true,
      noPromptTemplates: true,
      noThemes: true,
      noContextFiles: true,
    },
  });

  await services.modelRuntime.setRuntimeApiKey("magpie", cfg.key);
  await services.modelRuntime.refresh({ allowNetwork: true, providers: ["magpie"], force: true, signal });
  const model = services.modelRuntime.getModel("magpie", cfg.model.trim());
  if (!model) throw new PromptError("no-model");

  const { session } = await createAgentSessionFromServices({
    services,
    sessionManager: SessionManager.inMemory(),
    model,
    thinkingLevel: "off",
    noTools: "all",
  });

  let text = "";
  const unsubscribe = session.subscribe((event) => {
    if (event.type === "message_update" && event.assistantMessageEvent.type === "text_delta") {
      text += event.assistantMessageEvent.delta;
    }
  });
  const onAbort = () => void session.abort();
  signal.addEventListener("abort", onAbort);
  try {
    await session.prompt(`Rewrite this prompt:\n\n${prompt}`);
  } finally {
    signal.removeEventListener("abort", onAbort);
    unsubscribe();
    session.dispose();
  }

  const out = text.trim();
  if (!out) throw new PromptError("empty");
  return out;
}
