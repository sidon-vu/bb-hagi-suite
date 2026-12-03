import { test } from "node:test";
import assert from "node:assert/strict";
import { laneOf, pickModel, wordIn } from "./logic.ts";

test("laneOf: run chỉ có tiếng khi task đang doing; todo/waiting/done do người dùng đặt thì thắng", () => {
  assert.equal(laneOf("done", "running"), "done");
  assert.equal(laneOf("doing", "needs_you"), "me");
  assert.equal(laneOf("doing", "failed"), "me");
  assert.equal(laneOf("doing", "running"), "work");
  assert.equal(laneOf("doing", "waiting"), "others");
  assert.equal(laneOf("doing", null), "work");
  // Gỡ task khỏi "Cần bạn" bằng nút: run cũ còn needs_you/failed cũng không kéo nó lại.
  assert.equal(laneOf("todo", "needs_you"), "queue");
  assert.equal(laneOf("todo", "failed"), "queue");
  assert.equal(laneOf("waiting", "needs_you"), "others");
  assert.equal(laneOf("waiting", null), "others");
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
