// Backlog: bảng task, bảng run, các RPC và tool backlog_next / backlog_report cho agent.
// Task nhập tay hoặc kéo issue GitHub (dùng token của Việc). Giao diện: backlog-panel.tsx.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { MIGRATIONS as FLOW_MIGRATIONS } from "../flows/lib/store";
import { pick, type Lang } from "../../i18n";
import { z } from "zod";
import { REALTIME, runState } from "./contract";
import { pickModel } from "./lib/logic";
import { buildPrompt } from "./lib/prompt";
import { listOpenIssues } from "./lib/github";
import { LEGACY_TASK_MIGRATIONS } from "./lib/legacy-migrations";
import { createRunStore, MIGRATIONS } from "./lib/runs";
import { BACKLOG_TASK_MIGRATIONS, createTaskStore } from "./lib/tasks";
import { tokenFor } from "./lib/tokens";
import { rpcContract } from "./rpc";
import { tokensOf, type GithubConfig } from "./settings";

/** Đăng ký lúc nạp plugin, chỉ khi công tắc `backlog` bật. */
export function registerBacklog(bb: BbPluginApi, lang: () => Lang, config: () => Promise<GithubConfig>) {
  // Một DB dùng chung cho cả plugin, migration đánh số theo vị trí: Backlog nối sau Việc (đã gỡ, giữ câu SQL), Việc nối sau Flow.
  const db = bb.storage.database();
  bb.storage.migrate(db, [...FLOW_MIGRATIONS, ...LEGACY_TASK_MIGRATIONS, ...MIGRATIONS, ...BACKLOG_TASK_MIGRATIONS]);
  const runs = createRunStore(db);
  const tasks = createTaskStore(db);

  // Bảng mở trong BB nghe tin này và tải lại; gọi sau mọi thay đổi (người dùng sửa hoặc agent báo).
  const publish = () => bb.realtime.publish(REALTIME, {});

  bb.rpc.register(rpcContract, {
    backlog_runs: async ({ taskIds }) => ({ runs: runs.latestForTasks(taskIds) }),
    backlog_pick_model: async (task) => pickModel(task),
    backlog_tasks: async () => ({ tasks: tasks.list() }),
    backlog_task_save: async ({ id, status, ...fields }) => {
      const input = { ...fields, status };
      const task = id === null ? tasks.create(input) : tasks.update(id, input);
      publish();
      return { task };
    },
    backlog_task_delete: async ({ id }) => {
      runs.removeForTask(id);
      const deleted = tasks.remove(id);
      publish();
      return { deleted };
    },
    backlog_import_issues: async ({ repo }) => {
      // Token không có thì báo luôn, không gọi GitHub. Token không bao giờ đi ra ngoài header Authorization.
      const token = tokenFor(tokensOf(await config()), repo);
      const l = lang();
      if (!token) {
        return { ok: false, message: pick(l, { vi: `Chưa có token cho owner của ${repo}. Điền owner và token ở cài đặt hagi-work.`, en: `No token for the owner of ${repo}. Fill the owner and token in the hagi-work settings.` }), added: 0 };
      }
      try {
        let added = 0;
        for (const issue of await listOpenIssues(repo, token)) if (tasks.importIssue(repo, issue)) added++;
        if (added > 0) publish();
        return { ok: true, message: pick(l, { vi: `Đã thêm ${added} issue mở từ ${repo}.`, en: `Added ${added} open issues from ${repo}.` }), added };
      } catch (e) {
        return { ok: false, message: e instanceof Error ? e.message : String(e), added: 0 };
      }
    },
  });

  // Tool cho agent (chữ agent đọc viết tiếng Anh). Flow không cần đổi code: bước flow gọi hai tool này.
  const languageName = () => (lang() === "vi" ? "Vietnamese" : "English");

  bb.agents.registerTool({
    name: "backlog_add",
    description:
      "Add a task to the Backlog Queue. Call it only after the user has confirmed the analysis (for example says to lock it in, or 'chốt'); never add a task on your own. The task remembers this thread as its source. Give a short title and a 'Done when' the user agreed on. The task stays in Queue until the user starts it.",
    parameters: z.object({
      title: z.string().min(1).max(200),
      doneWhen: z.string().max(2000).optional(),
      notes: z.string().max(8000).optional(),
    }),
    execute: async ({ title, doneWhen, notes }, ctx) => {
      const task = tasks.create(
        { title: title.trim(), doneWhen: doneWhen?.trim() || null, notes: notes?.trim() || null, priority: null, due: null, tags: [], status: "todo" },
        ctx.threadId ?? null,
      );
      publish();
      return `Added task #${task.id} to the Backlog Queue.`;
    },
  });

  bb.agents.registerTool({
    name: "backlog_next",
    description:
      "Take the next todo task from the Backlog. Returns the task with its Done when and notes, a run id, and the recommended model. Report progress with backlog_report using that run id. Returns a short message when no todo task is waiting.",
    parameters: z.object({}),
    execute: async (_params, ctx) => {
      const task = tasks.nextTodo();
      if (!task) return "No todo task in the Backlog.";
      const choice = pickModel(task);
      const run = runs.create({
        taskId: task.id,
        threadId: ctx.threadId ?? null,
        providerId: choice.providerId,
        model: choice.model,
        reasoningLevel: choice.reasoningLevel,
        modelLabel: choice.modelLabel,
        why: choice.why,
      });
      // Đặt "doing" ngay để task không bị agent khác nhận trùng.
      tasks.setStatus(task.id, "doing");
      publish();
      return [`Recommended model: ${choice.modelLabel} (${choice.why}).`, buildPrompt(task, languageName(), run.id)].join("\n\n");
    },
  });

  bb.agents.registerTool({
    name: "backlog_report",
    description:
      "Report the state of a run you took with backlog_next. Use needs_you when you need the user, waiting when someone else must act, failed when you cannot finish, and done when the task's Done when is met. done marks the task done in the Backlog; it does not close any GitHub issue. Add a short summary with done or failed.",
    parameters: z.object({
      runId: z.number().int(),
      state: runState,
      summary: z.string().max(2000).optional(),
    }),
    execute: async ({ runId, state, summary }, ctx) => {
      const run = runs.get(runId);
      if (!run) return `No backlog run ${runId}.`;
      if (run.threadId && ctx.threadId && run.threadId !== ctx.threadId) return `Run ${runId} belongs to another thread.`;
      const finished = state === "done" || state === "failed";
      runs.update(runId, { state, summary, finishedAt: finished ? Date.now() : undefined });
      if (state === "done") tasks.setStatus(run.taskId, "done");
      publish();
      return `Run ${runId} is now ${state}.`;
    },
  });
}
