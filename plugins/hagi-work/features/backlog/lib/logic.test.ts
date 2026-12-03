import { test } from "node:test";
import assert from "node:assert/strict";
import { durationLabel, flowInput, flowRunPatch, issueBody, laneOf, pickModel, stampLabel, wordIn } from "./logic.ts";

test("flowRunPatch: trạng thái Flow → trạng thái run; xong thành check, không tự done", () => {
  assert.deepEqual(flowRunPatch({ status: "running", error: null, question: null }), { state: "running", note: null, summary: null, finished: false });
  assert.equal(flowRunPatch({ status: "stopping", error: null, question: null }).state, "running");
  const ask = flowRunPatch({ status: "waiting-human", error: null, question: "Duyệt?" });
  assert.equal(ask.state, "needs_you");
  assert.equal(ask.note, "Duyệt?");
  const fail = flowRunPatch({ status: "failed", error: "boom", question: null });
  assert.deepEqual([fail.state, fail.summary, fail.finished], ["failed", "boom", true]);
  assert.equal(flowRunPatch({ status: "stopped", error: null, question: null }).state, "failed");
  const ok = flowRunPatch({ status: "done", error: null, question: null });
  assert.deepEqual([ok.state, ok.finished], ["check", true]);
});

test("flowInput + issueBody: ghép tiêu đề, Done when, ghi chú; cắt ở 8000 ký tự", () => {
  assert.equal(flowInput({ id: 3, title: "A", doneWhen: null, notes: null }), "Task #3: A");
  assert.equal(flowInput({ id: 3, title: "A", doneWhen: "B", notes: "C" }), "Task #3: A\n\nDone when: B\n\nNotes: C");
  assert.equal(flowInput({ id: 1, title: "x".repeat(9000), doneWhen: null, notes: null }).length, 8000);
  assert.equal(issueBody({ doneWhen: null, notes: null }), "");
  assert.equal(issueBody({ doneWhen: "B", notes: "C" }), "**Done when:** B\n\nC");
});

test("laneOf: run chỉ có tiếng khi task đang doing; todo/waiting/done/archived do người dùng đặt thì thắng", () => {
  assert.equal(laneOf("done", "running"), "done");
  assert.equal(laneOf("archived", "running"), "archived");
  assert.equal(laneOf("doing", "needs_you"), "waiting");
  assert.equal(laneOf("doing", "waiting"), "waiting");
  assert.equal(laneOf("doing", "failed"), "review");
  assert.equal(laneOf("doing", "check"), "review");
  assert.equal(laneOf("doing", "running"), "running");
  assert.equal(laneOf("doing", "asking_agent"), "running");
  assert.equal(laneOf("doing", null), "running");
  // Gỡ task khỏi Waiting/Review bằng nút: run cũ còn needs_you/failed cũng không kéo nó lại.
  assert.equal(laneOf("todo", "needs_you"), "queue");
  assert.equal(laneOf("todo", "failed"), "queue");
  assert.equal(laneOf("waiting", "needs_you"), "waiting");
  assert.equal(laneOf("waiting", null), "waiting");
  assert.equal(laneOf("todo", null), "queue");
});

test("wordIn: từ latin ngắn phải đứng riêng, từ dài khớp trong chữ", () => {
  assert.equal(wordIn(" call the api now ", "api"), true);
  assert.equal(wordIn(" capital gains ", "api"), false);
  assert.equal(wordIn(" thanh toán lần hai ", "toán"), true);
  assert.equal(wordIn(" anything ", "  "), false);
});

test("pickModel: priority cao → Opus xhigh; từ khóa code → Opus; còn lại → Sonnet", () => {
  const base = { doneWhen: null, notes: null, tags: [] as string[] };
  const high = pickModel({ ...base, title: "Gửi báo cáo", priority: "high" });
  assert.equal(high.key, "important");
  assert.equal(high.why, "high priority");
  assert.equal(high.reasoningLevel, "xhigh");

  const code = pickModel({ ...base, title: "Fix bug trong script", priority: null });
  assert.equal(code.key, "code");
  assert.equal(code.why, "mentions “bug”");
  assert.equal(code.modelLabel, "Opus 5.5");

  const regular = pickModel({ ...base, title: "Viết email cho khách", priority: null });
  assert.equal(regular.key, "default");
  assert.equal(regular.model, "claude-sonnet-5-5");
  assert.equal(regular.why, "no special signs");
});

test("pickModel: rules rỗng hoặc thiếu luật mặc định vẫn trả về một lựa chọn", () => {
  const choice = pickModel({ title: "x", doneWhen: null, notes: null, priority: null, tags: [] }, []);
  assert.equal(choice.key, "default");
});

test("durationLabel và stampLabel", () => {
  assert.equal(durationLabel(45_000), "~45s");
  assert.equal(durationLabel(16 * 60_000), "~16m");
  assert.equal(durationLabel(3 * 3_600_000), "~3h");
  assert.equal(durationLabel(50 * 3_600_000), "~2d");
  assert.equal(durationLabel(-5), "~0s");
  assert.equal(stampLabel(new Date(2026, 10, 29, 21, 5).getTime()), "11-29 21:05");
});
