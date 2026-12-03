// Việc: đồng bộ hai chiều GitHub Issues (đang mở) ↔ BB Tasks.
// Repo của mỗi checkout (máy + folder) lấy từ `experimental_discoverRepos` của máy đó; máy không tìm thấy folder thì dùng cài đặt tay.
// Project BB Tasks = project đã liên kết với BB project đó. Mọi việc đọc/ghi đi qua RPC của plugin `tasks` có sẵn.
// Quy tắc xung đột: GitHub thắng. Đóng/mở issue từ BB chỉ khi người dùng bấm xác nhận (tasks_github).
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { pick, type Lang } from "../../i18n";
import { REALTIME, TASK_STATUSES, type ProjectOption, type SyncSummary } from "./contract";
import { rpcContract } from "./rpc";
import { getIssueState, listOpenIssues, setIssueState } from "./lib/github";
import { issueDescription, pendingAction, planSync, statusAfterGithubClosed } from "./lib/reconcile";
import { githubRepoOf } from "./lib/repo";
import { groupEntries, overrideKey, parseOverrides, type Checkout, type Entry } from "./lib/checkouts";
import { tokenFor, tokenMap } from "./lib/tokens";
import { parsePrefixes, prefixFor } from "./lib/tracker";
import { createStore, MIGRATIONS } from "./lib/store";
import { MIGRATIONS as FLOW_MIGRATIONS } from "../flows/lib/store";

// Năm cặp ô token: githubOwner1..5 (tên owner) và githubToken1..5 (token, secret).
type Slot = 1 | 2 | 3 | 4 | 5;
const SLOTS: Slot[] = [1, 2, 3, 4, 5];
export type TasksConfig = { tasks: boolean; repoOverrides?: string; autoTracker?: boolean; trackerPrefixes?: string } &{ [N in Slot as `githubOwner${N}`]?: string } & { [N in Slot as `githubToken${N}`]?: string };

// Token theo owner: cặp nào thiếu owner hoặc token thì bỏ qua.
const tokensOf = (cfg: TasksConfig) => tokenMap(SLOTS.map((n) => ({ owner: cfg[`githubOwner${n}`], token: cfg[`githubToken${n}`] })));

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
    repoOverrides: {
      type: "string",
      label: pick(l, { vi: "Khai tay repo (khi máy không tìm thấy)", en: "Manual repo (when a machine can't find it)" }),
      description: pick(l, {
        vi: "Chỉ dùng khi máy không tìm thấy folder của project. Dạng: Tên project @ máy = owner/repo, cách nhau bằng dấu chấm phẩy. Ví dụ: SanTaiKhoan @ mmo = prj88-hub/santaikhoan",
        en: "Only used when a machine can't find the project folder. Format: Project @ machine = owner/repo, separated by semicolons. Example: SanTaiKhoan @ mmo = prj88-hub/santaikhoan",
      }),
      default: "",
    },
    autoTracker: {
      type: "boolean",
      label: pick(l, { vi: "Tự tạo bảng BB Tasks", en: "Auto-create BB Tasks board" }),
      description: pick(l, {
        vi: "Project BB có repo GitHub mà chưa có bảng việc thì tự tạo bảng và liên kết với project đó. Tắt thì tự tạo tay.",
        en: "A BB project with a GitHub repo but no task board gets one created and linked. Turn off to create boards by hand.",
      }),
      default: true,
    },
    trackerPrefixes: {
      type: "string",
      label: pick(l, { vi: "Prefix bảng việc (tùy chọn)", en: "Board prefixes (optional)" }),
      description: pick(l, {
        vi: "Dạng: Tên project=PREFIX, cách nhau bằng dấu chấm phẩy. Ví dụ: santaikhoan=STK. Không khai thì prefix lấy từ tên: SanTaiKhoan → STK, một từ như mmo → MMO.",
        en: "Format: Project name=PREFIX, separated by semicolons. Example: santaikhoan=STK. If empty, the prefix comes from the name: SanTaiKhoan → STK, one word like mmo → MMO.",
      }),
      default: "",
    },
    githubOwner1: { type: "string", label: pick(l, { vi: "Owner GitHub 1", en: "GitHub owner 1" }), description: pick(l, { vi: "Tên owner GitHub, ví dụ prj88-hub. Để trống nếu không dùng ô này.", en: "GitHub owner name, e.g. prj88-hub. Leave empty if unused." }), default: "" },
    githubToken1: { type: "string", label: pick(l, { vi: "Token của owner 1", en: "Token for owner 1" }), description: pick(l, { vi: "Token GitHub của owner ở ô trên. Lưu kín, không hiện lại.", en: "GitHub token for the owner above. Stored secretly, never shown again." }), secret: true },
    githubOwner2: { type: "string", label: pick(l, { vi: "Owner GitHub 2", en: "GitHub owner 2" }), description: pick(l, { vi: "Tên owner GitHub. Để trống nếu không dùng ô này.", en: "GitHub owner name. Leave empty if unused." }), default: "" },
    githubToken2: { type: "string", label: pick(l, { vi: "Token của owner 2", en: "Token for owner 2" }), description: pick(l, { vi: "Token GitHub của owner ở ô trên. Lưu kín, không hiện lại.", en: "GitHub token for the owner above. Stored secretly, never shown again." }), secret: true },
    githubOwner3: { type: "string", label: pick(l, { vi: "Owner GitHub 3", en: "GitHub owner 3" }), description: pick(l, { vi: "Tên owner GitHub. Để trống nếu không dùng ô này.", en: "GitHub owner name. Leave empty if unused." }), default: "" },
    githubToken3: { type: "string", label: pick(l, { vi: "Token của owner 3", en: "Token for owner 3" }), description: pick(l, { vi: "Token GitHub của owner ở ô trên. Lưu kín, không hiện lại.", en: "GitHub token for the owner above. Stored secretly, never shown again." }), secret: true },
    githubOwner4: { type: "string", label: pick(l, { vi: "Owner GitHub 4", en: "GitHub owner 4" }), description: pick(l, { vi: "Tên owner GitHub. Để trống nếu không dùng ô này.", en: "GitHub owner name. Leave empty if unused." }), default: "" },
    githubToken4: { type: "string", label: pick(l, { vi: "Token của owner 4", en: "Token for owner 4" }), description: pick(l, { vi: "Token GitHub của owner ở ô trên. Lưu kín, không hiện lại.", en: "GitHub token for the owner above. Stored secretly, never shown again." }), secret: true },
    githubOwner5: { type: "string", label: pick(l, { vi: "Owner GitHub 5", en: "GitHub owner 5" }), description: pick(l, { vi: "Tên owner GitHub. Để trống nếu không dùng ô này.", en: "GitHub owner name. Leave empty if unused." }), default: "" },
    githubToken5: { type: "string", label: pick(l, { vi: "Token của owner 5", en: "Token for owner 5" }), description: pick(l, { vi: "Token GitHub của owner ở ô trên. Lưu kín, không hiện lại.", en: "GitHub token for the owner above. Stored secretly, never shown again." }), secret: true },
  } as const;
}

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
// nullish: nếu plugin tasks không trả linkedBbProjectId thì project coi như chưa liên kết (không làm vỡ cả bảng).
const outProjects = z.object({
  projects: z.array(z.object({ id: z.string(), name: z.string(), prefix: z.string(), linkedBbProjectId: z.string().nullish() })),
});
const outTasks = z.object({ tasks: z.array(taskRow) });
const taskResult = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), task: taskRow }),
  z.object({ ok: z.literal(false), error: z.object({ code: z.string(), message: z.string() }) }),
]);

// Một lựa chọn trên bảng (project + repo) kèm project BB Tasks đã liên kết và các máy có folder chưa tìm ra repo.
type Pair = Entry & { tracker: { id: string; name: string } | null; unmatched: string[] };
type Target = { key: string; repo: string; trackerId: string; token: string };

// Repo của folder trên máy: discover mỗi máy một lần, nhớ 5 phút.
// shortcut: đổi remote trên máy phải chờ hết 5 phút mới thấy, nâng lên khi có sự kiện từ máy.
const DISCOVER_TTL_MS = 5 * 60_000;

export function registerTasks(bb: BbPluginApi, lang: () => Lang, config: () => Promise<TasksConfig>) {
  // Một DB dùng chung cho cả plugin, migration đánh số theo vị trí: Việc nối sau Flow, không dùng lại số của Flow.
  const db = bb.storage.database();
  bb.storage.migrate(db, [...FLOW_MIGRATIONS, ...MIGRATIONS]);
  const store = createStore(db);
  const publish = () => bb.realtime.publish(REALTIME, { at: new Date().toISOString() });
  const call = <T>(method: string, input: unknown, out: z.ZodType<T>): Promise<T> =>
    bb.sdk.plugins.callRpc<T>({ pluginId: "tasks", method, input: input as never, outputSchema: out });

  const discovered = new Map<string, { at: number; repos: Map<string, string | null> }>();
  // Đường dẫn folder → owner/repo (null = folder có nhưng không phải GitHub). Máy không trả lời = map rỗng.
  async function discoverOn(hostId: string): Promise<Map<string, string | null>> {
    const hit = discovered.get(hostId);
    if (hit && Date.now() - hit.at < DISCOVER_TTL_MS) return hit.repos;
    const repos = new Map<string, string | null>();
    try {
      for (const r of (await bb.sdk.hosts.experimental_discoverRepos({ hostId })).repos) {
        repos.set(r.path.replace(/[\\/]+$/, ""), githubRepoOf(r.originUrl));
      }
    } catch {
      // Máy offline hoặc lỗi: coi như không tìm thấy, người dùng có thể khai tay.
    }
    discovered.set(hostId, { at: Date.now(), repos });
    return repos;
  }

  // Mỗi checkout (máy + folder) của project BB → repo; gom theo project + repo; ghép với project BB Tasks đã liên kết.
  async function loadPairs(cfg: TasksConfig): Promise<Pair[]> {
    const [bbProjects, { projects: trackers }, hosts] = await Promise.all([
      bb.sdk.projects.list(),
      call("listProjects", {}, outProjects),
      bb.sdk.hosts.list(),
    ]);
    const overrides = parseOverrides(cfg.repoOverrides);
    const hostName = new Map(hosts.map((h) => [h.id, h.name]));
    const checkouts: Checkout[] = [];
    const unmatched = new Map<string, string[]>();
    for (const p of bbProjects.filter((x) => x.kind === "standard")) {
      const local = p.sources.filter((s) => s.type === "local_path");
      if (!local.length) checkouts.push({ projectId: p.id, projectName: p.name, machine: null, repo: null });
      for (const s of local) {
        const machine = hostName.get(s.hostId) ?? s.hostId;
        const found = (await discoverOn(s.hostId)).get(s.path.replace(/[\\/]+$/, ""));
        // Máy không thấy folder (undefined) thì dùng khai tay; thấy folder mà không phải GitHub thì là việc BB.
        const repo = found !== undefined ? found : overrides.get(overrideKey(p.name, machine)) ?? null;
        if (found === undefined && !repo) unmatched.set(p.id, [...(unmatched.get(p.id) ?? []), machine]);
        checkouts.push({ projectId: p.id, projectName: p.name, machine, repo });
      }
    }
    return groupEntries(checkouts).map((e) => {
      const t = trackers.find((x) => x.linkedBbProjectId === e.projectId) ?? null;
      return { ...e, tracker: t ? { id: t.id, name: t.name } : null, unmatched: unmatched.get(e.projectId) ?? [] };
    });
  }

  // Project BB có repo GitHub mà chưa có bảng thì tạo bảng và liên kết. Prefix đã có trong BB Tasks thì bỏ qua, nên không tạo trùng.
  // shortcut: tên trường đầu vào của createProject chưa kiểm được (CLI dùng --link-bb-project); xác minh bằng listProjects sau khi tạo.
  async function createMissingTrackers(): Promise<void> {
    try {
      const cfg = await config();
      if (cfg.autoTracker === false) return;
      const l = lang();
      const custom = parsePrefixes(cfg.trackerPrefixes);
      // Một project BB có nhiều repo chỉ cần một bảng, nên gom theo project.
      const missing = [...new Map((await loadPairs(cfg)).filter((p) => p.repo && !p.tracker).map((p) => [p.projectId, p])).values()];
      if (!missing.length) return;
      const taken = new Set((await call("listProjects", {}, outProjects)).projects.map((x) => x.prefix.toUpperCase()));
      for (const p of missing) {
        const prefix = prefixFor(p.projectName, custom);
        if (!prefix) {
          bb.log.warn(pick(l, { vi: `Không tạo được prefix cho ${p.projectName}. Khai trong cài đặt trackerPrefixes.`, en: `No prefix for ${p.projectName}. Set it in trackerPrefixes.` }));
          continue;
        }
        if (taken.has(prefix)) {
          bb.log.warn(pick(l, { vi: `Prefix ${prefix} đã có trong BB Tasks, bỏ qua ${p.projectName}. Đổi trong cài đặt trackerPrefixes.`, en: `Prefix ${prefix} already exists in BB Tasks, skipped ${p.projectName}. Change it in trackerPrefixes.` }));
          continue;
        }
        try {
          await call("createProject", { name: p.projectName, prefix, linkedBbProjectId: p.projectId }, z.unknown());
        } catch (e) {
          bb.log.warn(pick(l, { vi: `Tạo bảng BB Tasks cho ${p.projectName} lỗi: ${errText(e)}`, en: `Creating the BB Tasks board for ${p.projectName} failed: ${errText(e)}` }));
          continue;
        }
        taken.add(prefix);
        const linked = (await call("listProjects", {}, outProjects)).projects.some((x) => x.linkedBbProjectId === p.projectId);
        bb.log.info(linked
          ? pick(l, { vi: `Đã tạo bảng BB Tasks ${prefix} cho ${p.projectName}.`, en: `Created BB Tasks board ${prefix} for ${p.projectName}.` })
          : pick(l, { vi: `Đã tạo bảng ${prefix} nhưng chưa thấy liên kết với ${p.projectName}. Kiểm tra tên trường của createProject.`, en: `Created board ${prefix} but no link to ${p.projectName} is visible. Check createProject's field names.` }));
      }
    } catch (e) {
      bb.log.warn(`Tự tạo bảng BB Tasks lỗi: ${errText(e)}`);
    }
  }

  const lastOf = (key: string): SyncSummary | null => {
    const v = store.getState(`last:${key}`);
    return v ? (JSON.parse(v) as SyncSummary) : null;
  };
  const finish = (key: string, s: SyncSummary): SyncSummary => {
    store.setState(`last:${key}`, JSON.stringify(s));
    return s;
  };

  // Một lần chạy tại một thời điểm; lần gọi thêm nhận lại kết quả đang chạy.
  let running: Promise<SyncSummary[]> | null = null;
  const sync = (): Promise<SyncSummary[]> => {
    if (!running) running = doSync().finally(() => { running = null; publish(); });
    return running;
  };

  async function doSync(): Promise<SyncSummary[]> {
    await createMissingTrackers();
    const cfg = await config();
    const tokens = tokensOf(cfg);
    if (!tokens.size) return [];
    const l = lang();
    // Repo nào không có token của owner thì bỏ qua (không đồng bộ, không báo lỗi).
    const targets: Target[] = (await loadPairs(cfg)).flatMap((p) => {
      const token = tokenFor(tokens, p.repo);
      return p.repo && p.tracker && token ? [{ key: p.id, repo: p.repo, trackerId: p.tracker.id, token }] : [];
    });
    const out: SyncSummary[] = [];
    for (const t of targets) out.push(await syncPair(t, t.token, l));
    return out;
  }

  async function syncPair(t: Target, token: string, l: Lang): Promise<SyncSummary> {
    const at = new Date().toISOString();
    const fail = (message: string) => finish(t.key, { at, ok: false, message, created: 0, updated: 0, closed: 0, reopened: 0 });
    const { repo } = t;
    try {
      const [open, { tasks }] = await Promise.all([
        listOpenIssues(repo, token),
        call("listAllTasks", { projectId: t.trackerId, activeOnly: false, sort: "manual" }, outTasks),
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
            projectId: t.trackerId, title: issue.title, description: issueDescription(issue),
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
          const task = tasks.find((x) => x.id === c.taskId);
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
      return finish(t.key, { at, ok: errors.length === 0, message, ...counts });
    } catch (e) {
      // Lỗi mạng/GitHub: thông báo không chứa token (xem lib/github.ts).
      return fail(errText(e));
    }
  }

  // Nạp plugin thì tạo bảng luôn, không chờ lần đồng bộ 10 phút tới. Hàm tự bắt lỗi nên không cần await.
  void createMissingTrackers();

  // Chạy mỗi 10 phút; tắt công tắc thì không làm gì (bỏ qua, không gọi GitHub).
  bb.background.schedule("github-sync", "*/10 * * * *", async () => {
    if ((await config()).tasks !== true) return;
    await sync();
  });

  bb.rpc.register(rpcContract, {
    tasks_state: async ({ optionId }) => {
      const cfg = await config();
      const pairs = await loadPairs(cfg);
      const selected = pairs.find((p) => p.id === optionId) ?? pairs.find((p) => p.repo && p.tracker) ?? pairs[0] ?? null;
      const projects: ProjectOption[] = pairs.map((p) => ({
        id: p.id, name: p.projectName, repo: p.repo, linked: !!p.tracker, machines: p.machines, unmatched: p.unmatched,
      }));
      const base = {
        hasToken: !!tokenFor(tokensOf(cfg), selected?.repo ?? null),
        projects,
        selectedId: selected?.id ?? null,
        repo: selected?.repo ?? null,
        tracker: selected?.tracker?.name ?? null,
        last: selected ? lastOf(selected.id) : null,
      };
      if (!selected?.tracker) return { ...base, rows: [] };
      const { tasks } = await call("listAllTasks", { projectId: selected.tracker.id, activeOnly: false, sort: "manual" }, outTasks);
      const repo = selected.repo;
      const byTask = new Map((repo ? store.links(repo) : []).map((link) => [link.taskId, link]));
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
          issueUrl: repo && link ? `https://github.com/${repo}/issues/${link.issueNumber}` : null,
          ghState: link?.ghState ?? null,
          pending: pendingAction(t.status, link?.ghState ?? null),
        };
      });
      return { ...base, rows };
    },

    tasks_sync: async () => {
      const l = lang();
      if (!tokensOf(await config()).size) return { ok: false, message: pick(l, { vi: "Chưa có token GitHub trong cài đặt.", en: "No GitHub token in settings yet." }) };
      const results = await sync();
      if (!results.length) {
        return { ok: false, message: pick(l, { vi: "Chưa project nào vừa có repo GitHub vừa liên kết BB Tasks.", en: "No project has both a GitHub repo and a linked BB Tasks project." }) };
      }
      const bad = results.find((r) => !r.ok);
      return { ok: !bad, message: bad ? bad.message : pick(l, { vi: `Đồng bộ ${results.length} project xong.`, en: `Synced ${results.length} project(s).` }) };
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
      const link = store.linkByTask(taskId);
      const token = link ? tokenFor(tokensOf(cfg), link.repo) : null;
      if (!link || !token) {
        return { ok: false, message: pick(l, { vi: "Việc này chưa gắn issue GitHub, hoặc chưa có token.", en: "This task has no GitHub issue, or no token is set." }) };
      }
      // Project BB Tasks của việc này = project đã ghép với repo của link.
      const pair = (await loadPairs(cfg)).find((p) => p.repo === link.repo && p.tracker);
      const task = pair?.tracker ? (await call("listAllTasks", { projectId: pair.tracker.id, activeOnly: false, sort: "manual" }, outTasks)).tasks.find((t) => t.id === taskId) : undefined;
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
