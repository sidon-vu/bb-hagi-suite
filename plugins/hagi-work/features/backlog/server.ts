// Backlog (giai đoạn 1): bảng run và hai RPC. Chưa có nguồn task, chưa có tool cho agent, chưa có giao diện.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { MIGRATIONS as FLOW_MIGRATIONS } from "../flows/lib/store";
import { MIGRATIONS as TASK_MIGRATIONS } from "../tasks/lib/store";
import { pickModel } from "./lib/logic";
import { createRunStore, MIGRATIONS } from "./lib/runs";
import { rpcContract } from "./rpc";

/** Đăng ký lúc nạp plugin, chỉ khi công tắc `backlog` bật. */
export function registerBacklog(bb: BbPluginApi) {
  // Một DB dùng chung cho cả plugin, migration đánh số theo vị trí: Backlog nối sau Việc, Việc nối sau Flow.
  const db = bb.storage.database();
  bb.storage.migrate(db, [...FLOW_MIGRATIONS, ...TASK_MIGRATIONS, ...MIGRATIONS]);
  const runs = createRunStore(db);

  bb.rpc.register(rpcContract, {
    backlog_runs: async ({ taskIds }) => ({ runs: runs.latestForTasks(taskIds) }),
    backlog_pick_model: async (task) => pickModel(task),
  });
}
