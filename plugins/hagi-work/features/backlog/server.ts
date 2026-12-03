// Backlog: bảng task, bảng run, các RPC và tool backlog_next / backlog_report cho agent.
// Task nhập tay hoặc kéo issue GitHub (dùng token của Việc). Giao diện: backlog-panel.tsx.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { MIGRATIONS as FLOW_MIGRATIONS } from "../flows/lib/store";
import { pick, type Lang } from "../../i18n";
import { z } from "zod";
import { REALTIME, runState, type Run } from "./contract";
import type { FlowBridge } from "./lib/flow-bridge";
import { flowInput, flowRunPatch, issueBody, pickModel } from "./lib/logic";
import { buildPrompt } from "./lib/prompt";
import { createIssue, GithubError, listOpenIssues } from "./lib/github";
import { LEGACY_TASK_MIGRATIONS } from "./lib/legacy-migrations";
import { BACKLOG_RUN_FLOW_MIGRATIONS, createRunStore, MIGRATIONS } from "./lib/runs";
import { BACKLOG_TASK_MIGRATIONS, BACKLOG_TASK_TIME_MIGRATIONS, createTaskStore } from "./lib/tasks";
import { tokenFor } from "./lib/tokens";
import { rpcContract } from "./rpc";
import { tokensOf, type GithubConfig } from "./settings";

/** Đăng ký lúc nạp plugin, chỉ khi công tắc `backlog` bật. */
export function registerBacklog(bb: BbPluginApi, lang: () => Lang, config: () => Promise<GithubConfig>, flows: FlowBridge | null) {
  // Một DB dùng chung cho cả plugin, migration đánh số theo vị trí: Backlog nối sau Việc (đã gỡ, giữ câu SQL), Việc nối sau Flow.
  const db = bb.storage.database();
  bb.storage.migrate(db, [...FLOW_MIGRATIONS, ...LEGACY_TASK_MIGRATIONS, ...MIGRATIONS, ...BACKLOG_TASK_MIGRATIONS, ...BACKLOG_RUN_FLOW_MIGRATIONS, ...BACKLOG_TASK_TIME_MIGRATIONS]);
  const runs = createRunStore(db);
  const tasks = createTaskStore(db);

  // Bảng mở trong BB nghe tin này và tải lại; gọi sau mọi thay đổi (người dùng sửa hoặc agent báo).
  const publish = () => bb.realtime.publish(REALTIME, {});

  // Run chạy bằng Flow: trạng thái theo run của Flow, đọc lại mỗi lần bảng hỏi (Flow tự publish nên bảng tải lại đúng lúc).
  const syncFlowRun = (r: Run): Run => {
    const info = r.flowRunId && flows ? flows.runInfo(r.flowRunId) : null;
    if (!info) return r;
    const p = flowRunPatch(info);
    if (p.state === r.state && p.note === r.note && p.summary === r.summary) return r;
    return runs.update(r.id, { state: p.state, note: p.note, summary: p.summary, finishedAt: p.finished ? (r.finishedAt ?? Date.now()) : null }) ?? r;
  };

  bb.rpc.register(rpcContract, {
    backlog_runs: async ({ taskIds }) => ({ runs: runs.latestForTasks(taskIds).map(syncFlowRun) }),
    backlog_options: async () => ({ flows: flows?.graphs() ?? [], issuesEnabled: (await config()).backlogCreateIssues === true }),
    backlog_start: async ({ id, graphId }) => {
      const l = lang();
      const no = (vi: string, en: string) => ({ ok: false, message: pick(l, { vi, en }) });
      if (!flows) return no("Flow đang tắt. Bật công tắc Flow ở cài đặt hagi-work rồi reload.", "Flow is off. Switch it on in the hagi-work settings, then reload.");
      const task = tasks.get(id);
      if (!task) return no("Không thấy task.", "Task not found.");
      if (task.status !== "todo") return no("Task không còn ở Queue.", "The task is no longer in Queue.");
      if (!task.sourceThreadId) return no("Task này chưa có thread nguồn (flow cần thread cha để lấy môi trường). Hãy chỉ chuyển cột, hoặc tạo task bằng backlog_add từ một thread.", "This task has no source thread (a flow needs a parent thread for its environment). Just move the card, or create the task with backlog_add from a thread.");
      const graph = flows.graphs().find((g) => g.id === graphId);
      if (!graph) return no("Không thấy flow này.", "Flow not found.");
      try {
        const flowRunId = await flows.startRun({ graphId, input: flowInput(task), threadId: task.sourceThreadId, projectId: null });
        runs.create({ taskId: task.id, threadId: task.sourceThreadId, flowRunId, providerId: "flow", model: "flow", reasoningLevel: null, modelLabel: `Flow: ${graph.name}`, why: "run by flow" });
        tasks.setStatus(task.id, "doing");
        publish();
        return { ok: true, message: pick(l, { vi: `Đã chạy flow "${graph.name}" cho task #${task.id}.`, en: `Started flow "${graph.name}" for task #${task.id}.` }) };
      } catch (e) {
        return { ok: false, message: e instanceof Error ? e.message : String(e) };
      }
    },
    backlog_issue_create: async ({ id, repo }) => {
      const l = lang();
      const no = (vi: string, en: string) => ({ ok: false, message: pick(l, { vi, en }) });
      const cfg = await config();
      if (cfg.backlogCreateIssues !== true) return no("Tạo issue đang tắt. Bật 'Backlog: cho tạo issue GitHub' ở cài đặt hagi-work rồi reload.", "Creating issues is off. Switch on 'Backlog: allow creating GitHub issues' in the hagi-work settings, then reload.");
      const task = tasks.get(id);
      if (!task) return no("Không thấy task.", "Task not found.");
      if (task.issueNumber !== null) return no(`Task đã có issue #${task.issueNumber}.`, `The task already has issue #${task.issueNumber}.`);
      const token = tokenFor(tokensOf(cfg), repo);
      if (!token) return no(`Chưa có token cho owner của ${repo}. Điền owner và token ở cài đặt hagi-work.`, `No token for the owner of ${repo}. Fill the owner and token in the hagi-work settings.`);
      try {
        const issue = await createIssue(repo, token, task.title, issueBody(task));
        tasks.linkIssue(id, repo, issue.number, issue.url);
        publish();
        return { ok: true, message: pick(l, { vi: `Đã tạo issue #${issue.number}: ${issue.url}`, en: `Created issue #${issue.number}: ${issue.url}` }) };
      } catch (e) {
        const denied = e instanceof GithubError && (e.status === 401 || e.status === 403 || e.status === 404);
        const hint = denied ? pick(l, { vi: " Token có thể thiếu quyền ghi issue của repo này.", en: " The token may lack permission to write issues on this repo." }) : "";
        return { ok: false, message: (e instanceof Error ? e.message : String(e)) + hint };
      }
    },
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
      "Add a task to the Backlog Queue. Call it only after the user has confirmed the analysis (for example says to lock it in, or 'chốt'); never add a task on your own. The task remembers this thread as its source. Give a short title and put the full agreed content in notes: background, goal, requirements and constraints, what was decided and rejected, and how to tell the task is finished. A lead agent in a Flow will later read only this task to write a spec and briefs for other agents, and it has not seen this thread, so make the notes self-contained. Write them in the user's language. doneWhen is optional (one line); the details belong in notes. The task stays in Queue until the user starts it.",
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
