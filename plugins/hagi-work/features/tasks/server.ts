// Việc: đồng bộ hai chiều GitHub Issues (đang mở) ↔ BB Tasks của một tracker project.
// Mọi việc đọc/ghi task đi qua RPC của plugin `tasks` có sẵn (bb.sdk.plugins.callRpc), không có kho riêng.
// Quy tắc xung đột: GitHub thắng. Đóng/mở issue từ BB chỉ khi người dùng bấm xác nhận (tasks_github).
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { pick, type Lang } from "../../i18n";
import { REALTIME, TASK_STATUSES, type SyncSummary } from "./contract";
import { rpcContract } from "./rpc";
import { getIssueState, listOpenIssues, setIssueState } from "./lib/github";
import { issueDescription, pendingAction, planSync, statusAfterGithubClosed } from "./lib/reconcile";
import { createStore, MIGRATIONS } from "./lib/store";
import { MIGRATIONS as FLOW_MIGRATIONS } from "../flows/lib/store";

export type TasksConfig = { tasks: boolean; githubRepo: string; githubToken?: string; taskProject: string };

/** Cài đặt của tính năng. Trả về mô tả để server.ts gộp chung một lần define. */
export function tasksSettings(l: Lang) {
  return {
    tasks: {
      type: "boolean",
      label: pick(l, { vi: "Việc (đồng bộ GitHub)", en: "Tasks (GitHub sync)" }),
      description: pick(l, {
        vi: "Bật bảng việc đồng bộ hai chiều với issue GitHub. Đổi công tắc này thì tải lại plugin.",
        en: "Turn on the task board synced both ways with GitHub issues. Reload the plugin after changing this.",
      }),
      default: false,
    },
    githubRepo: {
      type: "string",
      label: pick(l, { vi: "Repo GitHub", en: "GitHub repo" }),
      description: pick(l, { vi: "Dạng owner/repo. Chỉ đồng bộ issue đang mở.", en: "Form owner/repo. Only open issues are synced." }),
      default: "prj88-hub/santaikhoan",
    },
    githubToken: {
      type: "string",
      label: pick(l, { vi: "Token GitHub", en: "GitHub token" }),
      description: pick(l, {
        vi: "Token của tài khoản có quyền đọc/sửa issue repo trên. Lưu kín trên máy, không hiện lại.",
        en: "Token of an account that can read and edit issues in that repo. Stored locally, never shown again.",
      }),
      secret: true,
    },
    taskProject: {
      type: "string",
      label: pick(l, { vi: "Prefix tracker project", en: "Tracker project prefix" }),
      description: pick(l, {
        vi: "Prefix của project trong BB Tasks chứa việc đồng bộ (ví dụ SAN). Project phải có sẵn.",
        en: "Prefix of the BB Tasks project that holds synced tasks (e.g. SAN). The project must already exist.",
      }),
      default: "",
    },
  } as const;
}

const REPO = /^[\w.-]+\/[\w.-]+$/;
const isConfigured = (c: TasksConfig) => REPO.test(c.githubRepo.trim()) && !!c.githubToken?.trim() && !!c.taskProject.trim();
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

// Kiểu trả về của plugin `tasks` (chỉ các trường dùng tới; schema lỏng để BB thêm trường không làm vỡ).
const taskRow = z.object({
  id: z.string(),
  key: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.enum(TASK_STATUSES),
  priority: z.string(),
});
const outProjects = z.object({ projects: z.array(z.object({ id: z.string(), name: z.string(), prefix: z.string() })) });
const outTasks = z.object({ tasks: z.array(taskRow) });
const taskResult = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), task: taskRow }),
  z.object({ ok: z.literal(false), error: z.object({ code: z.string(), message: z.string() }) }),
]);

export function registerTasks(bb: BbPluginApi, lang: () => Lang, config: () => Promise<TasksConfig>) {
  // Một DB dùng chung cho cả plugin, migration đánh số theo vị trí: Việc nối sau Flow, không dùng lại số của Flow.
  const db = bb.storage.database();
  bb.storage.migrate(db, [...FLOW_MIGRATIONS, ...MIGRATIONS]);
  const store = createStore(db);
  const publish = () => bb.realtime.publish(REALTIME, { at: new Date().toISOString() });
  const call = <T>(method: string, input: unknown, out: z.ZodType<T>): Promise<T> =>
    bb.sdk.plugins.callRpc<T>({ pluginId: "tasks", method, input: input as never, outputSchema: out });

  async function findProject(prefix: string) {
    const { projects } = await call("listProjects", {}, outProjects);
    return projects.find((p) => p.prefix.toUpperCase() === prefix.trim().toUpperCase()) ?? null;
  }

  const finish = (s: SyncSummary): SyncSummary => {
    store.setState("last", JSON.stringify(s));
    publish();
    return s;
  };

  // Một lần chạy tại một thời điểm; lần gọi thêm nhận lại kết quả đang chạy.
  let running: Promise<SyncSummary> | null = null;
  const sync = (): Promise<SyncSummary> => {
    if (!running) running = doSync().finally(() => { running = null; });
    return running;
  };

  async function doSync(): Promise<SyncSummary> {
    const at = new Date().toISOString();
    const l = lang();
    const fail = (message: string) => finish({ at, ok: false, message, created: 0, updated: 0, closed: 0, reopened: 0 });
    const cfg = await config();
    if (!isConfigured(cfg)) {
      return fail(pick(l, { vi: "Thiếu repo, token hoặc prefix project trong cài đặt.", en: "Repo, token or project prefix is missing in settings." }));
    }
    const repo = cfg.githubRepo.trim();
    const token = cfg.githubToken!.trim();
    try {
      const project = await findProject(cfg.taskProject);
      if (!project) return fail(pick(l, { vi: `Chưa có project ${cfg.taskProject.trim().toUpperCase()} trong BB Tasks.`, en: `No ${cfg.taskProject.trim().toUpperCase()} project in BB Tasks yet.` }));
      const [open, { tasks }] = await Promise.all([
        listOpenIssues(repo, token),
        call("listAllTasks", { projectId: project.id, activeOnly: false, sort: "manual" }, outTasks),
      ]);
      const plan = planSync(open, store.links(repo), tasks);
      const counts = { created: 0, updated: 0, closed: 0, reopened: 0 };
      const errors: string[] = [];
      // Một việc lỗi không làm dừng các việc khác; lỗi được ghi lại để hiện ở bảng.
      const attempt = async (fn: () => Promise<void>) => {
        try { await fn(); } catch (e) { errors.push(errText(e)); }
      };

      for (const issue of plan.create) {
        await attempt(async () => {
          const res = await call("createTask", {
            projectId: project.id, title: issue.title, description: issueDescription(issue),
            status: "backlog", priority: "none", dueDate: null, labelIds: [],
          }, taskResult);
          if (!res.ok) throw new Error(res.error.message);
          store.upsertLink({ repo, issueNumber: issue.number, taskId: res.task.id, ghState: "open" });
          counts.created++;
        });
      }
      for (const u of plan.update) {
        await attempt(async () => {
          const res = await call("updateTask", { taskId: u.taskId, title: u.title, description: u.description }, taskResult);
          if (!res.ok) throw new Error(res.error.message);
          counts.updated++;
        });
      }
      for (const r of plan.reopen) {
        await attempt(async () => {
          if (r.taskClosed) {
            const res = await call("updateTask", { taskId: r.taskId, status: "todo" }, taskResult);
            if (!res.ok) throw new Error(res.error.message);
          }
          store.setLinkState(repo, r.issueNumber, "open");
          counts.reopened++;
        });
      }
      // Issue không còn trong danh sách mở: hỏi GitHub để biết đã đóng thật chưa (tránh đoán sai do phân trang).
      for (const c of plan.closeCheck) {
        await attempt(async () => {
          if ((await getIssueState(repo, token, c.issueNumber)) !== "closed") return;
          const task = tasks.find((t) => t.id === c.taskId);
          const next = task ? statusAfterGithubClosed(task.status) : null;
          if (task && next !== task.status) {
            const res = await call("updateTask", { taskId: task.id, status: next }, taskResult);
            if (!res.ok) throw new Error(res.error.message);
          }
          store.setLinkState(repo, c.issueNumber, "closed");
          counts.closed++;
        });
      }

      const message = errors.length
        ? pick(l, { vi: `Có ${errors.length} lỗi. Đầu tiên: ${errors[0]}`, en: `${errors.length} error(s). First: ${errors[0]}` })
        : pick(l, { vi: "Đồng bộ xong.", en: "Sync done." });
      return finish({ at, ok: errors.length === 0, message, ...counts });
    } catch (e) {
      // Lỗi mạng/GitHub: thông báo không chứa token (xem lib/github.ts).
      return fail(errText(e));
    }
  }

  // Chạy mỗi 10 phút; tắt công tắc thì không làm gì (bỏ qua, không gọi GitHub).
  bb.background.schedule("github-sync", "*/10 * * * *", async () => {
    if ((await config()).tasks !== true) return;
    await sync();
  });

  bb.rpc.register(rpcContract, {
    tasks_state: async () => {
      const cfg = await config();
      const repo = cfg.githubRepo.trim();
      const last = store.getState("last");
      const base = {
        configured: isConfigured(cfg),
        repo,
        prefix: cfg.taskProject.trim().toUpperCase(),
        hasToken: !!cfg.githubToken?.trim(),
        last: last ? (JSON.parse(last) as SyncSummary) : null,
      };
      if (!base.configured) return { ...base, projectFound: false, rows: [] };
      const project = await findProject(cfg.taskProject);
      if (!project) return { ...base, projectFound: false, rows: [] };
      const { tasks } = await call("listAllTasks", { projectId: project.id, activeOnly: false, sort: "manual" }, outTasks);
      const byTask = new Map(store.links(repo).map((link) => [link.taskId, link]));
      const rows = tasks.map((t) => {
        const link = byTask.get(t.id) ?? null;
        return {
          id: t.id,
          key: t.key,
          title: t.title,
          description: t.description,
          status: t.status,
          priority: t.priority,
          issueNumber: link?.issueNumber ?? null,
          issueUrl: link ? `https://github.com/${repo}/issues/${link.issueNumber}` : null,
          ghState: link?.ghState ?? null,
          pending: pendingAction(t.status, link?.ghState ?? null),
        };
      });
      return { ...base, projectFound: true, rows };
    },

    tasks_sync: async () => {
      const s = await sync();
      return { ok: s.ok, message: s.message };
    },

    tasks_set_status: async ({ taskId, status }) => {
      const l = lang();
      const res = await call("updateTask", { taskId, status }, taskResult);
      if (!res.ok) return { ok: false, message: res.error.message };
      publish();
      return { ok: true, message: pick(l, { vi: "Đã đổi trạng thái trong BB.", en: "Status changed in BB." }) };
    },

    tasks_github: async ({ taskId, action }) => {
      const cfg = await config();
      const l = lang();
      const token = cfg.githubToken?.trim() ?? "";
      const link = store.linkByTask(taskId);
      if (!link || !token) {
        return { ok: false, message: pick(l, { vi: "Việc này chưa gắn issue GitHub, hoặc chưa có token.", en: "This task has no GitHub issue, or no token is set." }) };
      }
      const project = await findProject(cfg.taskProject);
      const task = project ? (await call("listAllTasks", { projectId: project.id, activeOnly: false, sort: "manual" }, outTasks)).tasks.find((t) => t.id === taskId) : undefined;
      // Kiểm lại ngay trước khi gọi GitHub: trạng thái có thể đã đổi từ lần làm mới trước.
      if (!task || pendingAction(task.status, link.ghState) !== action) {
        return { ok: false, message: pick(l, { vi: "Trạng thái đã đổi. Bấm làm mới rồi thử lại.", en: "The state changed. Refresh and try again." }) };
      }
      const next = action === "close" ? "closed" : "open";
      try {
        await setIssueState(link.repo, token, link.issueNumber, next);
      } catch (e) {
        return { ok: false, message: errText(e) };
      }
      store.setLinkState(link.repo, link.issueNumber, next);
      publish();
      return {
        ok: true,
        message: next === "closed"
          ? pick(l, { vi: "Đã đóng issue trên GitHub.", en: "Closed the issue on GitHub." })
          : pick(l, { vi: "Đã mở lại issue trên GitHub.", en: "Reopened the issue on GitHub." }),
      };
    },
  });
}
