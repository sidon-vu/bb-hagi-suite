import { join } from "node:path";
import {
  createAgentSessionFromServices,
  createAgentSessionServices,
  type InlineExtension,
  ModelRuntime,
  SessionManager,
} from "@earendil-works/pi-coding-agent";
import type { PromptStyle } from "./schema";

// Chữ gửi cho model: tiếng Anh, viết cố định. Mỗi kiểu rút từ một skill trong magpie Library
// (shortcut: chép tóm tắt, không đọc lại skill khi chạy; skill đổi thì sửa tay ở đây).
// Hai skill gốc dặn "nói ra các bước rồi viết lại"; ở đây model làm thầm và chỉ trả bản viết lại,
// vì kết quả đi thẳng vào ô chat. Không có công cụ nên không đọc được code của dự án.
const STYLE_PROMPTS: Record<PromptStyle, string> = {
  // be-ambitious: sâu hơn chứ không rộng hơn.
  ambitious: [
    "Make it a deeper version of the task, not a bigger one. Keep the goal and scope.",
    "Work out silently, for the field the task belongs to:",
    "(1) what a top professional would do here that the user is not asking for;",
    "(2) the rawest source material they would start from instead of digested summaries;",
    "(3) the specific methods and tools they would use;",
    "(4) what, other than the user or the model, would show the result is right (a test, reproduction, benchmark, ground-truth data, a reviewer), and what counts as pass or fail.",
    "Then rewrite the prompt so it asks for exactly that.",
    "Do not add deliverables or features. Do not invent sources or tools you are not sure exist.",
  ].join(" "),
  // be-delusional: đẩy mục tiêu lên một bậc độ lớn, cùng trục, kèm ràng buộc cứng.
  delusional: [
    "Push the target of the task by an order of magnitude on the same axis, without adding scope.",
    "Work out silently:",
    "(1) the modest ceiling the request settles for;",
    "(2) the sharpest escalation: a 10x-100x leap on a measurable metric, radical subtraction of 50%+ while keeping behavior, total systematization over every case instead of one, or exhaustive proof or counterexample search;",
    "(3) the hard invariant that must stay true, for example no regressions and unchanged behavior;",
    "(4) the proof bar: an objective measurement, test or counterexample search, including what evidence shows the true ceiling if the full target is impossible.",
    "Then rewrite the prompt as a punchy, concrete, falsifiable ask that states the target (a number or 'every'), the baseline to measure from, the invariant and the verification bar.",
    "No vague words like 'world-class' or 'dramatically'.",
  ].join(" "),
};

const systemPrompt = (style: PromptStyle) =>
  [
    "You rewrite a user's prompt for an AI coding agent.",
    STYLE_PROMPTS[style],
    "Keep the user's language. Do not answer or carry out the task.",
    "Return only the rewritten prompt, with no preface, analysis or commentary.",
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
  style: PromptStyle = "ambitious",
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
