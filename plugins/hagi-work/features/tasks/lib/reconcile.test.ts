// Chạy: node --test features/tasks/lib/reconcile.test.ts (Node 22 đọc thẳng file .ts)
import { test } from "node:test";
import assert from "node:assert/strict";
import { issueDescription, pendingAction, planSync, statusAfterGithubClosed, type GhIssue, type LinkRow, type TaskRow } from "./reconcile.ts";

const issue = (number: number, title = `Issue ${number}`, body = ""): GhIssue => ({ number, title, body, url: `https://github.com/o/r/issues/${number}` });
const task = (id: string, status: TaskRow["status"], title: string, description: string): TaskRow => ({ id, status, title, description });
const link = (issueNumber: number, taskId: string, ghState: "open" | "closed" = "open"): LinkRow => ({ repo: "o/r", issueNumber, taskId, ghState });

test("issue mở chưa có link → tạo task", () => {
  const plan = planSync([issue(1)], [], []);
  assert.deepEqual(plan.create.map((i) => i.number), [1]);
  assert.equal(plan.update.length, 0);
});

test("task đã gắn issue mà tiêu đề lệch → ghi đè theo GitHub", () => {
  const i = issue(2, "Tên mới", "mô tả");
  const plan = planSync([i], [link(2, "t1")], [task("t1", "todo", "Tên cũ", "x")]);
  assert.equal(plan.update.length, 1);
  assert.equal(plan.update[0].title, "Tên mới");
  assert.equal(plan.update[0].description, issueDescription(i));
});

test("đã khớp hoàn toàn → không làm gì", () => {
  const i = issue(3, "Giống", "");
  const plan = planSync([i], [link(3, "t1")], [task("t1", "todo", "Giống", issueDescription(i))]);
  assert.deepEqual(plan, { create: [], update: [], reopen: [], closeCheck: [] });
});

test("link đã đóng nhưng issue mở lại → reopen, task xong thì đánh dấu cần đưa về todo", () => {
  const plan = planSync([issue(4)], [link(4, "t1", "closed")], [task("t1", "done", "Issue 4", issueDescription(issue(4)))]);
  assert.deepEqual(plan.reopen, [{ taskId: "t1", issueNumber: 4, taskClosed: true }]);
});

test("link mở, issue không còn trong danh sách mở → hỏi GitHub (closeCheck)", () => {
  const plan = planSync([], [link(5, "t1")], [task("t1", "in_progress", "x", "")]);
  assert.deepEqual(plan.closeCheck, [{ taskId: "t1", issueNumber: 5 }]);
});

test("task đã bị xoá trên BB → bỏ qua, không tạo lại", () => {
  const plan = planSync([issue(6)], [link(6, "gone")], []);
  assert.deepEqual(plan, { create: [], update: [], reopen: [], closeCheck: [] });
});

test("pendingAction: chỉ đề xuất khi hai bên lệch trạng thái", () => {
  assert.equal(pendingAction("done", "open"), "close");
  assert.equal(pendingAction("canceled", "open"), "close");
  assert.equal(pendingAction("todo", "closed"), "reopen");
  assert.equal(pendingAction("todo", "open"), null);
  assert.equal(pendingAction("done", "closed"), null);
  assert.equal(pendingAction("todo", null), null);
});

test("statusAfterGithubClosed: việc còn mở thành done, việc đã huỷ/xong giữ nguyên", () => {
  assert.equal(statusAfterGithubClosed("todo"), "done");
  assert.equal(statusAfterGithubClosed("in_review"), "done");
  assert.equal(statusAfterGithubClosed("canceled"), "canceled");
  assert.equal(statusAfterGithubClosed("done"), "done");
});

test("issueDescription: có link đầu dòng, bỏ CRLF, không body thì chỉ có link", () => {
  assert.equal(issueDescription({ url: "U", body: "a\r\nb  " }), "GitHub: U\n\na\nb");
  assert.equal(issueDescription({ url: "U", body: "  " }), "GitHub: U");
});
