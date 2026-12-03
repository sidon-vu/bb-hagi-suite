// Bảng run: mỗi lần agent nhận một task là một dòng (thread nào làm, model nào, đang ở trạng thái gì).
// Migration chỉ được thêm ở cuối, không sửa câu cũ (quy tắc của SDK).
import type { Database } from "better-sqlite3";
import type { Run, RunState } from "../contract";

export const MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS backlog_runs (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     task_id INTEGER NOT NULL,
     thread_id TEXT,
     state TEXT NOT NULL,
     provider_id TEXT NOT NULL,
     model TEXT NOT NULL,
     reasoning_level TEXT,
     model_label TEXT NOT NULL,
     why TEXT NOT NULL,
     note TEXT,
     summary TEXT,
     started_at INTEGER NOT NULL,
     updated_at INTEGER NOT NULL,
     finished_at INTEGER
   )`,
  `CREATE INDEX IF NOT EXISTS backlog_runs_by_task ON backlog_runs (task_id, id)`,
];

/** Nối cuối chuỗi migration của plugin (sau BACKLOG_TASK_MIGRATIONS). */
export const BACKLOG_RUN_FLOW_MIGRATIONS = [`ALTER TABLE backlog_runs ADD COLUMN flow_run_id TEXT`];

export interface NewRun {
  taskId: number;
  threadId: string | null;
  flowRunId?: string | null;
  providerId: string;
  model: string;
  reasoningLevel: string | null;
  modelLabel: string;
  why: string;
}

/** Những cột agent được sửa sau khi tạo run. */
export interface RunPatch {
  threadId?: string | null;
  state?: RunState;
  note?: string | null;
  summary?: string | null;
  finishedAt?: number | null;
}

interface RunRow {
  id: number;
  task_id: number;
  thread_id: string | null;
  state: RunState;
  provider_id: string;
  model: string;
  reasoning_level: string | null;
  model_label: string;
  why: string;
  note: string | null;
  summary: string | null;
  started_at: number;
  updated_at: number;
  finished_at: number | null;
  flow_run_id: string | null;
}

const COLUMNS = `id, task_id, thread_id, state, provider_id, model, reasoning_level, model_label, why, note, summary, started_at, updated_at, finished_at, flow_run_id`;

const toRun = (r: RunRow): Run => ({
  id: r.id,
  taskId: r.task_id,
  threadId: r.thread_id,
  state: r.state,
  providerId: r.provider_id,
  model: r.model,
  reasoningLevel: r.reasoning_level,
  modelLabel: r.model_label,
  why: r.why,
  note: r.note,
  summary: r.summary,
  startedAt: r.started_at,
  updatedAt: r.updated_at,
  finishedAt: r.finished_at,
  flowRunId: r.flow_run_id,
});

export function createRunStore(db: Database) {
  return {
    create(input: NewRun, now = Date.now()): Run {
      const info = db
        .prepare(
          `INSERT INTO backlog_runs (task_id, thread_id, state, provider_id, model, reasoning_level, model_label, why, started_at, updated_at, flow_run_id)
           VALUES (?, ?, 'running', ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(input.taskId, input.threadId, input.providerId, input.model, input.reasoningLevel, input.modelLabel, input.why, now, now, input.flowRunId ?? null);
      return this.get(Number(info.lastInsertRowid))!;
    },

    get(id: number): Run | null {
      const row = db.prepare(`SELECT ${COLUMNS} FROM backlog_runs WHERE id = ?`).get(id) as RunRow | undefined;
      return row === undefined ? null : toRun(row);
    },

    /** Run mới nhất của mỗi task trong danh sách (task chưa có run thì không có trong kết quả). */
    latestForTasks(taskIds: number[]): Run[] {
      if (taskIds.length === 0) return [];
      const marks = taskIds.map(() => "?").join(",");
      const rows = db
        .prepare(
          `SELECT ${COLUMNS} FROM backlog_runs WHERE id IN (SELECT MAX(id) FROM backlog_runs WHERE task_id IN (${marks}) GROUP BY task_id)`,
        )
        .all(...taskIds) as RunRow[];
      return rows.map(toRun);
    },

    /** Xoá mọi run của một task (gọi khi xoá task, để không còn run mồ côi). */
    removeForTask(taskId: number): number {
      return Number(db.prepare(`DELETE FROM backlog_runs WHERE task_id = ?`).run(taskId).changes);
    },

    update(id: number, patch: RunPatch, now = Date.now()): Run | null {
      const sets: string[] = ["updated_at = ?"];
      const values: unknown[] = [now];
      if (patch.threadId !== undefined) (sets.push("thread_id = ?"), values.push(patch.threadId));
      if (patch.state !== undefined) (sets.push("state = ?"), values.push(patch.state));
      if (patch.note !== undefined) (sets.push("note = ?"), values.push(patch.note));
      if (patch.summary !== undefined) (sets.push("summary = ?"), values.push(patch.summary));
      if (patch.finishedAt !== undefined) (sets.push("finished_at = ?"), values.push(patch.finishedAt));
      db.prepare(`UPDATE backlog_runs SET ${sets.join(", ")} WHERE id = ?`).run(...values, id);
      return this.get(id);
    },
  };
}

export type RunStore = ReturnType<typeof createRunStore>;
