// Bảng task của Backlog: task nhập tay hoặc kéo từ issue GitHub (đang mở).
// Migration chỉ được thêm ở cuối, không sửa câu cũ (quy tắc của SDK).
import type { Database } from "better-sqlite3";
import type { Task, TaskStatus } from "../contract";

export const BACKLOG_TASK_MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS backlog_tasks (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     title TEXT NOT NULL,
     done_when TEXT,
     notes TEXT,
     priority TEXT,
     tags TEXT NOT NULL DEFAULT '[]',
     due TEXT,
     status TEXT NOT NULL DEFAULT 'todo',
     repo TEXT,
     issue_number INTEGER,
     issue_url TEXT,
     UNIQUE (repo, issue_number)
   )`,
  // Thread đã phân tích ra task này (agent gọi backlog_add từ đó).
  `ALTER TABLE backlog_tasks ADD COLUMN source_thread_id TEXT`,
];

/** Nối CUỐI chuỗi migration của plugin (sau BACKLOG_RUN_FLOW_MIGRATIONS): chèn giữa chuỗi sẽ lệch số của DB đã cài. */
export const BACKLOG_TASK_TIME_MIGRATIONS = [
  `ALTER TABLE backlog_tasks ADD COLUMN updated_at INTEGER`,
  `UPDATE backlog_tasks SET updated_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000 WHERE updated_at IS NULL`,
];

/** Các cột người dùng sửa được. */
export type TaskInput = Omit<Task, "id" | "repo" | "issueNumber" | "issueUrl" | "sourceThreadId" | "updatedAt">;

/** Issue GitHub như đọc từ API (chỉ các trường dùng tới). */
export interface IssueRef {
  number: number;
  title: string;
  body: string;
  url: string;
}

interface TaskRow {
  id: number;
  title: string;
  done_when: string | null;
  notes: string | null;
  priority: Task["priority"];
  tags: string;
  due: string | null;
  status: TaskStatus;
  repo: string | null;
  issue_number: number | null;
  issue_url: string | null;
  source_thread_id: string | null;
  updated_at: number | null;
}

const COLUMNS = `id, title, done_when, notes, priority, tags, due, status, repo, issue_number, issue_url, source_thread_id, updated_at`;

const toTask = (r: TaskRow): Task => ({
  id: r.id,
  title: r.title,
  doneWhen: r.done_when,
  notes: r.notes,
  priority: r.priority,
  tags: JSON.parse(r.tags) as string[],
  due: r.due,
  status: r.status,
  repo: r.repo,
  issueNumber: r.issue_number,
  issueUrl: r.issue_url,
  sourceThreadId: r.source_thread_id,
  updatedAt: r.updated_at,
});

export function createTaskStore(db: Database) {
  return {
    list(): Task[] {
      return (db.prepare(`SELECT ${COLUMNS} FROM backlog_tasks ORDER BY id`).all() as TaskRow[]).map(toTask);
    },

    get(id: number): Task | null {
      const row = db.prepare(`SELECT ${COLUMNS} FROM backlog_tasks WHERE id = ?`).get(id) as TaskRow | undefined;
      return row === undefined ? null : toTask(row);
    },

    /** Task todo cũ nhất (theo thứ tự thêm vào). */
    nextTodo(): Task | null {
      const row = db.prepare(`SELECT ${COLUMNS} FROM backlog_tasks WHERE status = 'todo' ORDER BY id LIMIT 1`).get() as TaskRow | undefined;
      return row === undefined ? null : toTask(row);
    },

    create(input: TaskInput, sourceThreadId: string | null = null): Task {
      const info = db
        .prepare(`INSERT INTO backlog_tasks (title, done_when, notes, priority, tags, due, status, source_thread_id, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(input.title, input.doneWhen, input.notes, input.priority, JSON.stringify(input.tags), input.due, input.status, sourceThreadId, Date.now());
      return this.get(Number(info.lastInsertRowid))!;
    },

    update(id: number, input: TaskInput): Task | null {
      db.prepare(`UPDATE backlog_tasks SET title = ?, done_when = ?, notes = ?, priority = ?, tags = ?, due = ?, status = ?, updated_at = ? WHERE id = ?`).run(
        input.title,
        input.doneWhen,
        input.notes,
        input.priority,
        JSON.stringify(input.tags),
        input.due,
        input.status,
        Date.now(),
        id,
      );
      return this.get(id);
    },

    setStatus(id: number, status: TaskStatus): Task | null {
      db.prepare(`UPDATE backlog_tasks SET status = ?, updated_at = ? WHERE id = ?`).run(status, Date.now(), id);
      return this.get(id);
    },

    /** Gắn task với issue GitHub vừa tạo. Trả null nếu không có task hoặc issue này đã gắn với task khác. */
    linkIssue(id: number, repo: string, issueNumber: number, url: string): Task | null {
      const info = db
        .prepare(`UPDATE backlog_tasks SET repo = ?, issue_number = ?, issue_url = ?, updated_at = ? WHERE id = ? AND NOT EXISTS (SELECT 1 FROM backlog_tasks WHERE repo = ? AND issue_number = ?)`)
        .run(repo, issueNumber, url, Date.now(), id, repo, issueNumber);
      return info.changes > 0 ? this.get(id) : null;
    },

    remove(id: number): boolean {
      return db.prepare(`DELETE FROM backlog_tasks WHERE id = ?`).run(id).changes > 0;
    },

    /** Thêm issue thành task todo. Trả về false nếu issue này đã có trong bảng (kể cả đã xong). */
    importIssue(repo: string, issue: IssueRef): boolean {
      const info = db
        .prepare(
          `INSERT INTO backlog_tasks (title, notes, tags, status, repo, issue_number, issue_url, updated_at)
           VALUES (?, ?, '[]', 'todo', ?, ?, ?, ?) ON CONFLICT (repo, issue_number) DO NOTHING`,
        )
        .run(issue.title, issue.body.trim() || null, repo, issue.number, issue.url, Date.now());
      return info.changes > 0;
    },
  };
}

export type TaskStore = ReturnType<typeof createTaskStore>;
