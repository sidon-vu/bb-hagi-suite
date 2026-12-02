// Hợp đồng RPC và kiểu dữ liệu của bảng Việc. Giao diện và server cùng đọc file này (không kéo code server vào giao diện).
import { defineRpcContract } from "@get-bb/plugin-sdk";
import { z } from "zod";

export const REALTIME = "hagi-tasks";
export const TASK_STATUSES = ["backlog", "todo", "in_progress", "in_review", "done", "canceled"] as const;
const status = z.enum(TASK_STATUSES);
const result = z.object({ ok: z.boolean(), message: z.string() });

export const rowSchema = z.object({
  id: z.string(),
  key: z.string(),
  title: z.string(),
  description: z.string(),
  status,
  priority: z.string(),
  issueNumber: z.number().nullable(),
  issueUrl: z.string().nullable(),
  ghState: z.enum(["open", "closed"]).nullable(),
  /** Thao tác đang chờ người dùng xác nhận trên GitHub: đóng issue (task đã xong) hoặc mở lại (task đang mở). */
  pending: z.enum(["close", "reopen"]).nullable(),
});
export type TaskRow = z.infer<typeof rowSchema>;
export type TaskStatusName = (typeof TASK_STATUSES)[number];

const summary = z.object({
  at: z.string(),
  ok: z.boolean(),
  message: z.string(),
  created: z.number(),
  updated: z.number(),
  closed: z.number(),
  reopened: z.number(),
});
export type SyncSummary = z.infer<typeof summary>;

export const stateSchema = z.object({
  configured: z.boolean(),
  repo: z.string(),
  prefix: z.string(),
  hasToken: z.boolean(),
  projectFound: z.boolean(),
  rows: z.array(rowSchema),
  last: summary.nullable(),
});
export type TasksState = z.infer<typeof stateSchema>;

export const rpcContract = defineRpcContract({
  tasks_state: { input: z.null(), output: stateSchema },
  tasks_sync: { input: z.null(), output: result },
  tasks_set_status: { input: z.object({ taskId: z.string(), status }), output: result },
  tasks_github: {
    input: z.object({ taskId: z.string(), action: z.enum(["close", "reopen"]) }),
    output: result,
  },
});
