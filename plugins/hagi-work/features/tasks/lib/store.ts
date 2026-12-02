// Bảng liên kết issue GitHub ↔ task BB, và kết quả lần đồng bộ gần nhất.
// Migration chỉ được thêm ở cuối, không sửa câu cũ (quy tắc của SDK).
import type { Database } from "better-sqlite3";

export const MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS github_links (
     repo TEXT NOT NULL,
     issue_number INTEGER NOT NULL,
     task_id TEXT NOT NULL,
     gh_state TEXT NOT NULL,
     updated_at INTEGER NOT NULL,
     PRIMARY KEY (repo, issue_number)
   )`,
  `CREATE INDEX IF NOT EXISTS github_links_by_task ON github_links (task_id)`,
  `CREATE TABLE IF NOT EXISTS sync_state (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   )`,
];

export type LinkRecord = { repo: string; issueNumber: number; taskId: string; ghState: "open" | "closed" };

export function createStore(db: Database) {
  return {
    links(repo: string): LinkRecord[] {
      return db
        .prepare("SELECT repo, issue_number AS issueNumber, task_id AS taskId, gh_state AS ghState FROM github_links WHERE repo = ?")
        .all(repo) as LinkRecord[];
    },
    linkByTask(taskId: string): LinkRecord | null {
      return (db
        .prepare("SELECT repo, issue_number AS issueNumber, task_id AS taskId, gh_state AS ghState FROM github_links WHERE task_id = ?")
        .get(taskId) as LinkRecord | undefined) ?? null;
    },
    upsertLink(link: LinkRecord): void {
      db.prepare(
        `INSERT INTO github_links (repo, issue_number, task_id, gh_state, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (repo, issue_number) DO UPDATE SET task_id = excluded.task_id, gh_state = excluded.gh_state, updated_at = excluded.updated_at`,
      ).run(link.repo, link.issueNumber, link.taskId, link.ghState, Date.now());
    },
    setLinkState(repo: string, issueNumber: number, ghState: "open" | "closed"): void {
      db.prepare("UPDATE github_links SET gh_state = ?, updated_at = ? WHERE repo = ? AND issue_number = ?").run(ghState, Date.now(), repo, issueNumber);
    },
    getState(key: string): string | null {
      const row = db.prepare("SELECT value FROM sync_state WHERE key = ?").get(key) as { value: string } | undefined;
      return row?.value ?? null;
    },
    setState(key: string, value: string): void {
      db.prepare("INSERT INTO sync_state (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(key, value);
    },
  };
}
