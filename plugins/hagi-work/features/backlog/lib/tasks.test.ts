import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import type { Database } from "better-sqlite3";
import { BACKLOG_TASK_MIGRATIONS, BACKLOG_TASK_TIME_MIGRATIONS, createTaskStore } from "./tasks.ts";

// node:sqlite có sẵn trên Node 22, nên test không cần cài better-sqlite3.
function openStore() {
  const db = new DatabaseSync(":memory:");
  for (const sql of [...BACKLOG_TASK_MIGRATIONS, ...BACKLOG_TASK_TIME_MIGRATIONS]) db.exec(sql);
  return createTaskStore(db as unknown as Database);
}

const input = { title: "Gửi hóa đơn", doneWhen: null, notes: null, priority: null, due: null, tags: [] as string[], status: "todo" as const };
const issue = (number: number, body = "") => ({ number, title: `Issue ${number}`, body, url: `https://github.com/o/r/issues/${number}` });

test("create + get + list: tags lưu dạng JSON và đọc lại đúng", () => {
  const store = openStore();
  const made = store.create({ ...input, tags: ["finance", "hà nội"], priority: "high" });
  assert.deepEqual(store.get(made.id), made);
  assert.deepEqual(made.tags, ["finance", "hà nội"]);
  assert.equal(store.list().length, 1);
});

test("create: nhớ thread nguồn; mặc định null; update không ghi đè", () => {
  const store = openStore();
  assert.equal(store.create(input).sourceThreadId, null);
  const made = store.create(input, "thr_abc");
  assert.equal(made.sourceThreadId, "thr_abc");
  assert.equal(store.update(made.id, { ...input, title: "Đổi" })?.sourceThreadId, "thr_abc");
});

test("nextTodo: lấy task todo cũ nhất, bỏ qua task đang làm hoặc đã xong", () => {
  const store = openStore();
  const first = store.create({ ...input, title: "A" });
  store.create({ ...input, title: "B", status: "doing" });
  store.create({ ...input, title: "C" });
  assert.equal(store.nextTodo()?.id, first.id);
  store.setStatus(first.id, "done");
  assert.equal(store.nextTodo()?.title, "C");
  assert.equal(openStore().nextTodo(), null);
});

test("update: sửa được các cột người dùng, id không có thì trả null", () => {
  const store = openStore();
  const made = store.create(input);
  const changed = store.update(made.id, { ...input, title: "Đã sửa", tags: ["x"], status: "waiting", due: "2026-12-05" });
  assert.equal(changed?.title, "Đã sửa");
  assert.deepEqual(changed?.tags, ["x"]);
  assert.equal(changed?.status, "waiting");
  assert.equal(changed?.due, "2026-12-05");
  assert.equal(store.update(999, input), null);
});

test("remove: xoá được task có, task không có trả false", () => {
  const store = openStore();
  const made = store.create(input);
  assert.equal(store.remove(made.id), true);
  assert.equal(store.remove(made.id), false);
  assert.equal(store.get(made.id), null);
});

test("importIssue: issue đã có thì không thêm lại, kể cả khi task đã xong; cùng số ở repo khác thì thêm", () => {
  const store = openStore();
  assert.equal(store.importIssue("o/r", issue(1, "  nội dung  ")), true);
  const row = store.list()[0];
  assert.equal(row.repo, "o/r");
  assert.equal(row.issueNumber, 1);
  assert.equal(row.notes, "nội dung");
  assert.equal(row.status, "todo");

  store.setStatus(row.id, "done");
  assert.equal(store.importIssue("o/r", issue(1)), false);
  assert.equal(store.list().length, 1);

  assert.equal(store.importIssue("other/r", issue(1)), true);
  assert.equal(store.list().length, 2);
});

test("importIssue: body rỗng thành notes null; task nhập tay (repo null) không đụng nhau", () => {
  const store = openStore();
  store.importIssue("o/r", issue(2, "   "));
  assert.equal(store.list()[0].notes, null);
  store.create(input);
  store.create(input);
  assert.equal(store.list().length, 3); // 1 issue + 2 task nhập tay
});

test("linkIssue: gắn issue vào task; trùng (repo, số) với task khác thì từ chối", () => {
  const store = openStore();
  const a = store.create(input);
  const b = store.create(input);
  const linked = store.linkIssue(a.id, "o/r", 7, "https://github.com/o/r/issues/7");
  assert.equal(linked?.issueNumber, 7);
  assert.equal(linked?.repo, "o/r");
  assert.equal(store.linkIssue(b.id, "o/r", 7, "https://github.com/o/r/issues/7"), null);
  assert.equal(store.get(b.id)?.issueNumber, null);
});

test("updatedAt: có giá trị khi tạo, đổi khi sửa hoặc đổi trạng thái; task có trước cột được điền giờ nâng cấp", () => {
  const store = openStore();
  const made = store.create(input);
  assert.equal(typeof made.updatedAt, "number");
  const before = made.updatedAt!;
  assert.ok(store.setStatus(made.id, "done")!.updatedAt! >= before);

  // DB cũ: tạo bảng bằng migration cũ, thêm task, rồi chạy migration thời gian.
  const old = new DatabaseSync(":memory:");
  for (const sql of BACKLOG_TASK_MIGRATIONS) old.exec(sql);
  old.exec(`INSERT INTO backlog_tasks (title) VALUES ('cũ')`);
  for (const sql of BACKLOG_TASK_TIME_MIGRATIONS) old.exec(sql);
  assert.ok(createTaskStore(old as unknown as Database).list()[0]!.updatedAt! > 0);
});
