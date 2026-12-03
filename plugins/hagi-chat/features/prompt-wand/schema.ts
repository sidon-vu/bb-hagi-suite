import { z } from "zod";

// Hợp đồng RPC của hagi-ledger mà nút đũa phép gọi. Chép đúng tên và hình dạng từ
// hagi-ledger/features/prompt-optimizer/schema.ts (hai plugin cài riêng, không import chéo).
export const PROMPT_MAX = 20000;
export const PROMPT_STYLES = ["clear", "short", "detailed", "fix"] as const;
export type PromptStyle = (typeof PROMPT_STYLES)[number];

export const ledgerMethods = {
  ledger_status: {
    input: z.object({}).strict(),
    output: z.object({ enabled: z.boolean(), style: z.enum(PROMPT_STYLES) }).strict(),
  },
  ledger_optimize_prompt: {
    input: z.object({ prompt: z.string().min(1).max(PROMPT_MAX), style: z.enum(PROMPT_STYLES).optional() }).strict(),
    output: z.object({ text: z.string() }).strict(),
  },
  ledger_set_optimizer_style: {
    input: z.object({ style: z.enum(PROMPT_STYLES) }).strict(),
    output: z.object({ style: z.enum(PROMPT_STYLES) }).strict(),
  },
};
