// Hợp đồng RPC của Backlog, chỉ server dùng (giao diện chỉ import kiểu từ contract.ts).
import { defineRpcContract } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { run } from "./contract";

export const taskFields = z.object({
  title: z.string(),
  doneWhen: z.string().nullable(),
  notes: z.string().nullable(),
  priority: z.enum(["high", "medium", "low"]).nullable(),
  tags: z.array(z.string()),
});

const modelChoice = z.object({
  key: z.string(),
  label: z.string(),
  providerId: z.string(),
  model: z.string(),
  reasoningLevel: z.string().nullable(),
  modelLabel: z.string(),
  why: z.string(),
});

export const rpcContract = defineRpcContract({
  backlog_runs: {
    input: z.object({ taskIds: z.array(z.number().int()).max(500) }),
    output: z.object({ runs: z.array(run) }),
  },
  backlog_pick_model: { input: taskFields, output: modelChoice },
});
