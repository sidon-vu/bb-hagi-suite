// Hai bảng của tính năng Việc (đã gỡ). Giữ nguyên câu SQL vì DB đã chạy chúng: bỏ đi sẽ lệch số migration.
export const LEGACY_TASK_MIGRATIONS = [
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
