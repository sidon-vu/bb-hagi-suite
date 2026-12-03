import { z } from "zod";

// Kiểu viết lại prompt, đặt khoá theo tên skill gốc trong magpie:
// ambitious = be-ambitious ("Chuyên gia"), delusional = be-delusional ("Tham vọng").
// Thêm kiểu thì sửa cả pi.ts (STYLE_PROMPTS) và hagi-chat/features/prompt-wand/schema.ts.
export const PROMPT_STYLES = ["ambitious", "delusional"] as const;
export type PromptStyle = (typeof PROMPT_STYLES)[number];

// Cài đặt tối ưu prompt (form riêng của Ledger lưu, không khai báo qua bb.settings.define).
export const optimizerSettings = z
  .object({
    enabled: z.boolean(),
    url: z.string().max(500),
    model: z.string().max(200),
    style: z.enum(PROMPT_STYLES),
    language: z.enum(["vi", "en"]),
  })
  .strict();
export type OptimizerSettings = z.infer<typeof optimizerSettings>;

// Hợp đồng RPC của tính năng tối ưu prompt. Không import SDK ở đây để app bundle dùng lại được.
// Tên method có prefix ledger_ để tách khỏi plugin khác.
export const promptOptimizerMethods = {
  // Form cài đặt đọc: không bao giờ trả khoá, chỉ cho biết đã có khoá chưa.
  ledger_get_settings: {
    input: z.object({}).strict(),
    output: optimizerSettings.extend({ hasKey: z.boolean() }).strict(),
  },
  // Form cài đặt lưu từng phần. key: chuỗi rỗng = xoá khoá, bỏ trống = giữ nguyên.
  ledger_save_settings: {
    input: optimizerSettings.partial().extend({ key: z.string().max(500).optional() }).strict(),
    output: optimizerSettings.extend({ hasKey: z.boolean() }).strict(),
  },
  // Cho nút đũa phép ở hagi-chat biết có nên hiện không, và kiểu đang chọn.
  ledger_status: {
    input: z.object({}).strict(),
    output: z.object({ enabled: z.boolean(), style: z.enum(PROMPT_STYLES) }).strict(),
  },
  ledger_optimize_prompt: {
    input: z.object({ prompt: z.string().min(1).max(20000), style: z.enum(PROMPT_STYLES).optional() }).strict(),
    output: z.object({ text: z.string() }).strict(),
  },
  ledger_set_optimizer_style: {
    input: z.object({ style: z.enum(PROMPT_STYLES) }).strict(),
    output: z.object({ style: z.enum(PROMPT_STYLES) }).strict(),
  },
  ledger_list_models: {
    input: z.object({}).strict(),
    output: z.object({ models: z.array(z.string()) }).strict(),
  },
  ledger_set_optimizer_model: {
    input: z.object({ model: z.string().min(1).max(200) }).strict(),
    output: z.object({ model: z.string() }).strict(),
  },
};
