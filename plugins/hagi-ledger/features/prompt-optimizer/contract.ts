import { defineRpcContract } from "@get-bb/plugin-sdk";
import { z } from "zod";

// Tên method có prefix ledger_ để tách khỏi plugin khác.
export const rpcContract = defineRpcContract({
  ledger_optimize_prompt: {
    input: z.object({ prompt: z.string().min(1).max(20000) }).strict(),
    output: z.object({ text: z.string() }).strict(),
  },
});
