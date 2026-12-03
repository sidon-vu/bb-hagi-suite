// Hợp đồng RPC và kiểu dữ liệu của Backlog: mỗi lần agent nhận một task là một run.
// Giao diện và server cùng đọc file này (không kéo code server vào giao diện).
import { z } from "zod";

export const REALTIME = "hagi-backlog";

/** Trạng thái của task trong backlog (do người dùng đặt). */
export const TASK_STATUSES = ["todo", "doing", "waiting", "done", "archived"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Trạng thái của run (do agent đặt qua tool). */
export const RUN_STATES = ["running", "asking_agent", "waiting", "needs_you", "check", "review", "failed", "done"] as const;
export type RunState = (typeof RUN_STATES)[number];

/** Cột trên bảng, theo ảnh tham chiếu: Queue (chưa chạy) rồi Waiting, Running, Review, Done, Archived. */
export type Lane = "queue" | "waiting" | "running" | "review" | "done" | "archived";

export const runState = z.enum(RUN_STATES);

export const run = z.object({
  id: z.number(),
  taskId: z.number(),
  threadId: z.string().nullable(),
  state: runState,
  providerId: z.string(),
  model: z.string(),
  reasoningLevel: z.string().nullable(),
  modelLabel: z.string(),
  why: z.string(),
  note: z.string().nullable(),
  summary: z.string().nullable(),
  startedAt: z.number(),
  updatedAt: z.number(),
  finishedAt: z.number().nullable(),
  /** Run của Flow chạy task này (null: agent tự nhận bằng backlog_next). */
  flowRunId: z.string().nullable(),
});
export type Run = z.infer<typeof run>;

export const taskStatus = z.enum(TASK_STATUSES);
export const task = z.object({
  id: z.number(),
  title: z.string(),
  doneWhen: z.string().nullable(),
  notes: z.string().nullable(),
  priority: z.enum(["high", "medium", "low"]).nullable(),
  tags: z.array(z.string()),
  due: z.string().nullable(),
  status: taskStatus,
  repo: z.string().nullable(),
  issueNumber: z.number().nullable(),
  issueUrl: z.string().nullable(),
  sourceThreadId: z.string().nullable(),
  /** Lần đổi gần nhất (ms). Task cũ có trước cột này nhận giờ lúc nâng cấp. */
  updatedAt: z.number().nullable(),
});
export type Task = z.infer<typeof task>;

/** Task như agent cần thấy khi nhận việc. Nguồn task (Việc, file, HTTP) sẽ đổ vào đây ở giai đoạn sau. */
export interface BacklogTask {
  id: number;
  title: string;
  doneWhen: string | null;
  notes: string | null;
  priority: "high" | "medium" | "low" | null;
  tags: string[];
  due: string | null;
  status: TaskStatus;
}

export const rpcResult = z.object({ ok: z.boolean(), message: z.string() });
