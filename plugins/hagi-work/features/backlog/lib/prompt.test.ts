import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPrompt } from "./prompt.ts";

const task = { id: 7, title: "Gửi hóa đơn", doneWhen: null, notes: "Khách ở Hà Nội", priority: "high" as const, tags: ["finance"], due: "2026-12-05", status: "todo" as const };

test("buildPrompt: có tiêu đề, việc ưu tiên, hạn, tag, ghi chú và câu hỏi khi chưa có Done when", () => {
  const text = buildPrompt(task, "Vietnamese");
  assert.match(text, /^Backlog task #7: Gửi hóa đơn/);
  assert.match(text, /Priority: high/);
  assert.match(text, /Due: 2026-12-05/);
  assert.match(text, /Tags: finance/);
  assert.match(text, /Done when: not set\./);
  assert.match(text, /Notes:\nKhách ở Hà Nội/);
  assert.match(text, /in Vietnamese\.$/);
});

test("buildPrompt: có runId thì dặn báo qua backlog_report đúng runId, dòng ngôn ngữ vẫn ở cuối", () => {
  const text = buildPrompt(task, "Vietnamese", 42);
  assert.match(text, /backlog_report tool and runId 42\./);
  assert.match(text, /"done" with a short summary/);
  assert.match(text, /in Vietnamese\.$/);
  assert.doesNotMatch(buildPrompt(task, "Vietnamese"), /backlog_report/);
});

test("buildPrompt: Done when có chữ thì dùng đúng chữ đó, không có facts thì bỏ dòng trống thừa", () => {
  const text = buildPrompt({ ...task, priority: null, due: null, tags: [], notes: null, doneWhen: " Hóa đơn đã gửi " }, "English");
  assert.equal(text.split("\n")[0], "Backlog task #7: Gửi hóa đơn");
  assert.match(text, /Done when: Hóa đơn đã gửi\n/);
  assert.doesNotMatch(text, /Priority|Due|Tags|Notes/);
});
