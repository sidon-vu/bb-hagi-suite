// Hợp đồng RPC của Backlog, chỉ server dùng (giao diện chỉ import kiểu từ contract.ts).
import { defineRpcContract } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { run, rpcResult, task, taskStatus } from "./contract";

export const taskFields = z.object({
  title: z.string().min(1),
  doneWhen: z.string().nullable(),
  notes: z.string().nullable(),
  priority: z.enum(["high", "medium", "low"]).nullable(),
  due: z.string().nullable(),
  tags: z.array(z.string()),
});

// owner/repo, ví dụ prj88-hub/santaikhoan
const repoName = z.string().regex(/^[^/\s]+\/[^/\s]+$/);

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
  backlog_tasks: { input: z.object({}), output: z.object({ tasks: z.array(task) }) },
  // Không có id = tạo mới; có id mà không thấy task thì trả task: null.
  backlog_task_save: {
    input: taskFields.extend({ id: z.number().int().nullable(), status: taskStatus }),
    output: z.object({ task: task.nullable() }),
  },
  backlog_task_delete: { input: z.object({ id: z.number().int() }), output: z.object({ deleted: z.boolean() }) },
  backlog_import_issues: {
    input: z.object({ repo: repoName }),
    output: rpcResult.extend({ added: z.number().int() }),
  },
});
