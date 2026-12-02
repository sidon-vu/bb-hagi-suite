// Hợp đồng RPC và kiểu dữ liệu của bảng Việc. Giao diện và server cùng đọc file này (không kéo code server vào giao diện).
import { z } from "zod";

export const REALTIME = "hagi-tasks";
export const TASK_STATUSES = ["backlog", "todo", "in_progress", "in_review", "done", "canceled"] as const;
export const status = z.enum(TASK_STATUSES);
export const result = z.object({ ok: z.boolean(), message: z.string() });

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

/**
 * Một lựa chọn trong ô chọn = một project BB + một repo (repo null = chỉ việc BB).
 * machines: các máy có folder của lựa chọn này; unmatched: máy có folder của project mà chưa tìm ra repo (cần khai tay).
 * linked: đã liên kết project BB Tasks.
 */
export const projectOption = z.object({
  id: z.string(),
  name: z.string(),
  repo: z.string().nullable(),
  linked: z.boolean(),
  machines: z.array(z.string()),
  unmatched: z.array(z.string()),
});
export type ProjectOption = z.infer<typeof projectOption>;

export const stateInput = z.object({ optionId: z.string().nullable() });

export const stateSchema = z.object({
  hasToken: z.boolean(),
  projects: z.array(projectOption),
  selectedId: z.string().nullable(),
  repo: z.string().nullable(),
  tracker: z.string().nullable(),
  rows: z.array(rowSchema),
  last: summary.nullable(),
});
export type TasksState = z.infer<typeof stateSchema>;
