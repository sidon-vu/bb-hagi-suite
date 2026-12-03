import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import type { Database } from "better-sqlite3";
import { BACKLOG_RUN_FLOW_MIGRATIONS, createRunStore, MIGRATIONS } from "./runs.ts";

function openStore() {
  const db = new DatabaseSync(":memory:");
  for (const sql of [...MIGRATIONS, ...BACKLOG_RUN_FLOW_MIGRATIONS]) db.exec(sql);
  return createRunStore(db as unknown as Database);
}

const base = { taskId: 1, threadId: "thr_a", providerId: "p", model: "m", reasoningLevel: null, modelLabel: "M", why: "w" };

test("create: nhớ flowRunId (mặc định null) và update đổi trạng thái, finishedAt null xoá được", () => {
  const store = openStore();
  assert.equal(store.create(base).flowRunId, null);
  const r = store.create({ ...base, taskId: 2, flowRunId: "run_1" });
  assert.equal(r.flowRunId, "run_1");
  const done = store.update(r.id, { state: "check", summary: "x", finishedAt: 5 });
  assert.equal(done?.state, "check");
  assert.equal(done?.finishedAt, 5);
  assert.equal(store.update(r.id, { finishedAt: null })?.finishedAt, null);
  assert.equal(store.latestForTasks([2])[0]?.flowRunId, "run_1");
});
