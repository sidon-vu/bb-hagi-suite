import { z } from "zod";

// Hợp đồng RPC của tính năng tối ưu prompt. Không import SDK ở đây để app bundle dùng lại được.
// Tên method có prefix ledger_ để tách khỏi plugin khác.
export const promptOptimizerMethods = {
  // Cho nút đũa phép ở hagi-chat biết có nên hiện không.
  ledger_status: {
    input: z.object({}).strict(),
    output: z.object({ enabled: z.boolean() }).strict(),
  },
  ledger_optimize_prompt: {
    input: z.object({ prompt: z.string().min(1).max(20000) }).strict(),
    output: z.object({ text: z.string() }).strict(),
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
