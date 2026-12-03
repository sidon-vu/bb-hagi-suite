// Trang Backlog ở thanh trái: 6 cột như ảnh tham chiếu (Queue / Waiting / Running / Review / Done / Archived).
// Cột do `laneOf` quyết định; không kéo thả. Mỗi thẻ có nút đổi trạng thái, Sửa, Xoá. Thêm/Sửa mở popup.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRealtime, useRpc, useSettings, type PluginNavPanelProps } from "@get-bb/plugin-sdk/app";
import { REALTIME, type Lane, type Run, type Task, type TaskStatus } from "./contract";
import { durationLabel, laneOf, stampLabel } from "./lib/logic";
import type { rpcContract } from "./rpc";
import { REALTIME as FLOW_REALTIME } from "../flows/run-card";
import { useT } from "../use-t";

export const BACKLOG_PANEL_PATH = "backlog";

const LANES: Lane[] = ["queue", "waiting", "running", "review", "done", "archived"];
// Tên cột giữ tiếng Anh như ảnh tham chiếu; phần giải thích (LANE_HINT) có tiếng Việt.
const LANE_LABEL: Record<Lane, string> = {
  queue: "Queue",
  waiting: "Waiting",
  running: "Running",
  review: "Review",
  done: "Done",
  archived: "Archived",
};
const STATUS_LABEL: Record<TaskStatus, [string, string]> = {
  todo: ["Về Queue", "Back to Queue"],
  doing: ["Bắt đầu", "Start"],
  waiting: ["Đặt là đang chờ", "Mark as waiting"],
  done: ["Xong", "Done"],
  archived: ["Lưu trữ", "Archive"],
};
/** Nút đổi trạng thái theo cột (todo ở cột Done là "Mở lại", done ở cột Archived là "Khôi phục"). */
const MOVES: Record<Lane, TaskStatus[]> = {
  queue: ["doing", "waiting", "done"],
  waiting: ["done", "todo"],
  running: ["todo", "waiting"],
  review: ["done", "todo"],
  done: ["archived", "todo"],
  archived: ["done"],
};
const REPO_KEY = "hagi-backlog-repo";
const REPO_RE = /^[^/\s]+\/[^/\s]+$/;
/** Gợi ý khi cột trống, để người mới biết cột này dùng làm gì. */
const LANE_HINT: Record<Lane, [string, string]> = {
  queue: ["Task đã chốt, chưa chạy. Agent thêm bằng backlog_add sau khi bạn chốt phân tích, hoặc bạn tự thêm.", "Locked-in tasks not started yet. Agents add them with backlog_add after you confirm the analysis, or you add them yourself."],
  waiting: ["Task đang chờ bạn trả lời, cấp quyền, hoặc chờ người ngoài.", "Tasks waiting for your answer or permission, or for someone outside."],
  running: ["Task đang chạy (bằng agent hoặc Flow).", "Tasks being worked on (by an agent or a Flow)."],
  review: ["Task làm xong hoặc lỗi, chờ bạn xem.", "Finished or failed tasks wait here until you look."],
  done: ["Task bạn đã xem và đánh dấu xong.", "Tasks you reviewed and marked done."],
  archived: ["Task đã cất đi cho gọn, không bị xoá.", "Tasks put away to keep the board tidy; nothing is deleted."],
};

/** Tiêu đề cho cột trống (giống ảnh tham chiếu: icon, tiêu đề đậm, câu mờ). */
const LANE_EMPTY: Record<Lane, [string, string]> = {
  queue: ["Queue trống", "Queue is empty"],
  waiting: ["Không có gì đang chờ", "Nothing is waiting"],
  running: ["Chưa có task đang chạy", "No tasks running"],
  review: ["Chưa có gì để xem", "Nothing to review"],
  done: ["Chưa có task xong", "Nothing done yet"],
  archived: ["Chưa lưu trữ task nào", "Nothing archived"],
};

/** Icon cột: nét theo currentColor, màu do CSS (`hagi-backlog__lane-icon--<lane>`) quyết định. */
function LaneIcon({ lane, size = 14 }: { lane: Lane; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  return (
    <span className={`hagi-backlog__lane-icon hagi-backlog__lane-icon--${lane}`}>
      <svg {...common}>
        {lane === "queue" ? <circle cx="8" cy="8" r="6" strokeDasharray="2.5 2.5" /> : null}
        {lane === "waiting" ? <circle cx="8" cy="8" r="6" /> : null}
        {lane === "running" ? <><circle cx="8" cy="8" r="6" /><circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none" /></> : null}
        {lane === "review" ? <circle cx="8" cy="8" r="3" fill="currentColor" stroke="none" /> : null}
        {lane === "done" ? <><circle cx="8" cy="8" r="6" /><path d="m5.4 8.2 1.8 1.8 3.4-3.6" /></> : null}
        {lane === "archived" ? <><rect x="2.5" y="3" width="11" height="3" rx="1" /><path d="M3.5 6v6a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V6M6.5 9h3" /></> : null}
      </svg>
    </span>
  );
}

interface Draft {
  id: number | null;
  title: string;
  /** Nội dung chi tiết (cột notes). Task cũ có "Xong khi" thì được nối vào cuối khi mở popup. */
  notes: string;
  priority: "" | "high" | "medium" | "low";
  tags: string;
  due: string;
  status: TaskStatus;
}

const emptyDraft: Draft = { id: null, title: "", notes: "", priority: "", tags: "", due: "", status: "todo" };
const toDraft = (t: Task): Draft => ({
  id: t.id,
  title: t.title,
  notes: [t.notes?.trim(), t.doneWhen?.trim() ? `Xong khi: ${t.doneWhen.trim()}` : null].filter(Boolean).join("\n\n"),
  priority: t.priority ?? "",
  tags: t.tags.join(", "),
  due: t.due ?? "",
  status: t.status,
});
const orNull = (s: string) => (s.trim() === "" ? null : s.trim());
const fieldsOf = (t: Task) => ({ title: t.title, doneWhen: t.doneWhen, notes: t.notes, priority: t.priority, due: t.due, tags: t.tags });

export function BacklogPanel(_props: PluginNavPanelProps) {
  const t = useT();
  const on = useSettings().values?.backlog === true;
  const rpc = useRpc<typeof rpcContract>();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [runs, setRuns] = useState<Record<number, Run>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [repo, setRepo] = useState(() => localStorage.getItem(REPO_KEY) ?? "");
  // Task đang chờ bấm lần hai để xoá.
  const [armed, setArmed] = useState<number | null>(null);
  // Flow chọn được + công tắc tạo issue; task đang mở ô chọn flow và flow đã chọn.
  const [options, setOptions] = useState<{ flows: { id: string; name: string }[]; issuesEnabled: boolean }>({ flows: [], issuesEnabled: false });
  const [flowFor, setFlowFor] = useState<number | null>(null);
  const [graphId, setGraphId] = useState("");
  // Cột đang thu gọn (chỉ còn tiêu đề).
  const [folded, setFolded] = useState<Lane[]>([]);
  // Thẻ đang chọn: thanh nút của thẻ này hiện (thẻ khác chỉ hiện khi rê chuột hoặc tab tới).
  const [selected, setSelected] = useState<number | null>(null);

  const refetch = useCallback(() => {
    if (!on) return;
    rpc
      .call("backlog_tasks", {})
      .then(async ({ tasks: list }) => {
        const [{ runs: latest }, opts] = await Promise.all([rpc.call("backlog_runs", { taskIds: list.map((x) => x.id).slice(0, 500) }), rpc.call("backlog_options", {})]);
        setRuns(Object.fromEntries(latest.map((r) => [r.taskId, r])));
        setOptions(opts);
        setTasks(list);
      })
      .catch((e) => setError(String(e?.message ?? e)));
  }, [rpc, on]);
  useEffect(refetch, [refetch]);
  useRealtime(REALTIME, refetch);
  // Flow tự báo khi run đổi bước/xong; tải lại để thẻ đổi cột theo.
  useRealtime(FLOW_REALTIME, refetch);

  const act = async (fn: () => Promise<{ ok?: boolean; message?: string } | void>) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const r = await fn();
      if (r && r.ok === false) setError(r.message ?? "");
      else if (r && r.message) setNotice(r.message);
      refetch();
    } catch (e) {
      setError(String((e as Error).message ?? e));
    } finally {
      setBusy(false);
      setArmed(null);
    }
  };

  const byLane = useMemo(() => {
    const out: Record<Lane, Task[]> = { queue: [], waiting: [], running: [], review: [], done: [], archived: [] };
    for (const task of tasks ?? []) out[laneOf(task.status, runs[task.id]?.state ?? null)].push(task);
    out.done.reverse();
    out.archived.reverse();
    return out;
  }, [tasks, runs]);

  // Popup Thêm/Sửa: <dialog> của trình duyệt (nền mờ, Esc đóng, Tab không ra ngoài). Bấm ra ngoài KHÔNG đóng để khỏi mất chữ đang gõ.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogOpen = draft !== null;
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (dialogOpen && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!dialogOpen && d.open) d.close();
  }, [dialogOpen]);

  if (!on) return <div className="hagi-backlog"><p className="hagi-flow__muted">{t("Backlog đang tắt. Bật ở cài đặt hagi-work, rồi chạy `bb plugin reload hagi-work`.", "Backlog is off. Switch it on in the hagi-work settings, then run `bb plugin reload hagi-work`.")}</p></div>;
  if (!tasks) return <div className="hagi-backlog"><p className="hagi-flow__muted">{error ?? t("Đang tải…", "Loading…")}</p></div>;

  const save = () =>
    act(async () => {
      if (!draft || draft.title.trim() === "") return { ok: false, message: t("Task cần có tiêu đề.", "A task needs a title.") };
      await rpc.call("backlog_task_save", {
        id: draft.id,
        status: draft.status,
        title: draft.title.trim(),
        doneWhen: null,
        notes: orNull(draft.notes),
        priority: draft.priority === "" ? null : draft.priority,
        due: orNull(draft.due),
        tags: draft.tags.split(",").map((x) => x.trim()).filter(Boolean),
      });
      setDraft(null);
    });

  const importIssues = () =>
    act(() => {
      const r = repo.trim();
      localStorage.setItem(REPO_KEY, r);
      return rpc.call("backlog_import_issues", { repo: r });
    });

  const repoOk = REPO_RE.test(repo.trim());
  const startFlow = (id: number) => act(async () => {
    const r = await rpc.call("backlog_start", { id, graphId });
    if (r.ok) setFlowFor(null);
    return r;
  });
  const createIssue = (id: number) => act(() => {
    localStorage.setItem(REPO_KEY, repo.trim());
    return rpc.call("backlog_issue_create", { id, repo: repo.trim() });
  });

  const card = (task: Task, lane: Lane) => {
    const run = runs[task.id];
    const canFlow = lane === "queue" && options.flows.length > 0 && task.sourceThreadId !== null;
    const canIssue = options.issuesEnabled && task.issueNumber === null;
    // Chip model chỉ hiện khi task đã có run (model thật); Queue không gợi ý model vì Flow tự chọn.
    const shown = run && lane !== "queue" ? run : null;
    const isClaude = shown?.providerId.startsWith("claude") === true;
    const detail = run && (lane === "waiting" || lane === "review" || lane === "done") ? run.summary : null;
    const crumb = [task.repo ?? "Backlog", task.sourceThreadId].filter(Boolean).join(" › ");
    // Thời gian: có run thì thời lượng run (đang chạy tính đến giờ), rồi giờ đổi gần nhất của task.
    const timing = [
      run && lane !== "queue" ? durationLabel((run.finishedAt ?? Date.now()) - run.startedAt) : null,
      task.updatedAt ? stampLabel(task.updatedAt) : null,
    ].filter(Boolean).join(" · ");
    const open = selected === task.id || armed === task.id || flowFor === task.id;
    return (
      <article
        key={task.id}
        className={`hagi-backlog__card${open ? " is-open" : ""}`}
        tabIndex={0}
        onClick={(e) => { if (!(e.target as HTMLElement).closest("button, a, select, input")) setSelected((cur) => (cur === task.id ? null : task.id)); }}
        onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); setSelected((cur) => (cur === task.id ? null : task.id)); } }}
      >
        <div className="hagi-flow__muted hagi-backlog__crumb">{crumb}</div>
        <div className="hagi-backlog__title">
          <LaneIcon lane={lane} />
          <strong>{task.title}</strong>
        </div>
        <div className="hagi-backlog__chips">
          {shown ? <span className={`hagi-backlog__chip${isClaude ? " hagi-backlog__chip--claude" : ""}`}>{[shown.modelLabel, shown.reasoningLevel].filter(Boolean).join(" · ")}</span> : null}
          {task.issueUrl ? <a className="hagi-backlog__chip hagi-backlog__chip--issue" href={task.issueUrl} target="_blank" rel="noreferrer">#{task.issueNumber}</a> : null}
          {task.priority ? <span className={`hagi-backlog__chip hagi-backlog__chip--${task.priority}`}>{task.priority}</span> : null}
          {task.due ? <span className="hagi-backlog__chip">{task.due}</span> : null}
          {run?.threadId && (lane === "waiting" || lane === "running" || lane === "review") ? <span className="hagi-backlog__chip">{run.threadId}</span> : null}
          {task.tags.map((x) => <span key={x} className="hagi-backlog__chip">#{x}</span>)}
        </div>
        {detail ? <div className="hagi-backlog__detail">{detail}</div> : null}
        {timing ? <div className="hagi-flow__muted">{timing}</div> : null}
        <div className="hagi-backlog__actions hagi-backlog__tray">
          {MOVES[lane].map((s) => (
            <button key={s} type="button" className="hagi-flow__btn" disabled={busy} onClick={() => act(async () => void (await rpc.call("backlog_task_save", { ...fieldsOf(task), id: task.id, status: s })))}>
              {lane === "done" && s === "todo" ? t("Mở lại", "Reopen") : lane === "archived" && s === "done" ? t("Khôi phục", "Restore") : t(...STATUS_LABEL[s])}
            </button>
          ))}
          {canFlow ? (
            <button type="button" className="hagi-flow__btn" disabled={busy} onClick={() => setFlowFor(flowFor === task.id ? null : task.id)}>{t("Chạy bằng Flow", "Run with Flow")}</button>
          ) : null}
          {canIssue ? (
            <button type="button" className="hagi-flow__btn" disabled={busy || !repoOk} title={repoOk ? undefined : t("Điền owner/repo ở trên cùng", "Fill owner/repo at the top")} onClick={() => void createIssue(task.id)}>{t("Tạo issue GitHub", "Create GitHub issue")}</button>
          ) : null}
          <button type="button" className="hagi-flow__btn" disabled={busy} onClick={() => setDraft(toDraft(task))}>{t("Sửa", "Edit")}</button>
          <button
            type="button"
            className="hagi-flow__btn hagi-flow__btn--danger"
            disabled={busy}
            onClick={() => (armed === task.id ? act(async () => void (await rpc.call("backlog_task_delete", { id: task.id }))) : setArmed(task.id))}
          >
            {armed === task.id ? t("Bấm lần nữa để xoá", "Press again to delete") : t("Xoá", "Delete")}
          </button>
        </div>
        {canFlow && flowFor === task.id ? (
          <div className="hagi-backlog__actions">
            <select aria-label="Flow" value={graphId} onChange={(e) => setGraphId(e.target.value)}>
              <option value="">{t("Chọn flow…", "Choose a flow…")}</option>
              {options.flows.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" disabled={busy || graphId === ""} onClick={() => void startFlow(task.id)}>{t("Chạy", "Run")}</button>
          </div>
        ) : null}
      </article>
    );
  };

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const onTextKey = (e: React.KeyboardEvent) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void save(); } };
  const dialog = (
    <dialog ref={dialogRef} className="hagi-backlog__dialog" aria-label={draft?.id == null ? t("Thêm task", "Add task") : t("Sửa task", "Edit task")} onCancel={(e) => { e.preventDefault(); setDraft(null); }}>
      {draft ? (
        <form className="hagi-backlog__form" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <div className="hagi-backlog__dhead">
            <h3>{draft.id === null ? t("Thêm task", "Add task") : t(`Sửa task #${draft.id}`, `Edit task #${draft.id}`)}</h3>
            <button type="button" className="hagi-backlog__fold" aria-label={t("Đóng", "Close")} onClick={() => setDraft(null)}>×</button>
          </div>
          <label className="hagi-backlog__field">
            <span>{t("Tiêu đề", "Title")}</span>
            <input data-autofocus maxLength={200} placeholder={t("Một dòng ngắn", "One short line")} value={draft.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="hagi-backlog__field">
            <span>{t("Nội dung", "Content")} <small>{t("— agent lead dựa vào đây để viết spec và brief", "— the lead agent writes the spec and briefs from this")}</small></span>
            <textarea rows={9} placeholder={t("Bối cảnh, mục tiêu, yêu cầu, ràng buộc, và khi nào coi là xong…", "Background, goal, requirements, constraints, and when it counts as done…")} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} onKeyDown={onTextKey} />
          </label>
          <div className="hagi-backlog__row">
            <label className="hagi-backlog__field">
              <span>{t("Ưu tiên", "Priority")}</span>
              <select value={draft.priority} onChange={(e) => set({ priority: e.target.value as Draft["priority"] })}>
                <option value="">{t("Không", "None")}</option>
                <option value="high">high</option>
                <option value="medium">medium</option>
                <option value="low">low</option>
              </select>
            </label>
            <label className="hagi-backlog__field">
              <span>{t("Hạn", "Due")}</span>
              <input type="date" value={draft.due} onChange={(e) => set({ due: e.target.value })} />
            </label>
          </div>
          <label className="hagi-backlog__field">
            <span>Tag <small>{t("— cách nhau dấu phẩy", "— comma separated")}</small></span>
            <input placeholder="santaikhoan, telegram" value={draft.tags} onChange={(e) => set({ tags: e.target.value })} />
          </label>
          {error ? <p className="hagi-flow__error">{error}</p> : null}
          <div className="hagi-backlog__dfoot">
            <button type="button" className="hagi-flow__btn" disabled={busy} onClick={() => setDraft(null)}>{t("Huỷ", "Cancel")}</button>
            <button type="submit" className="hagi-flow__btn hagi-flow__btn--primary" disabled={busy}>{t("Lưu", "Save")}</button>
          </div>
        </form>
      ) : null}
    </dialog>
  );

  return (
    <div className="hagi-backlog">
      <div className="hagi-backlog__head">
        <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" disabled={busy} onClick={() => setDraft({ ...emptyDraft })}>{t("+ Thêm task", "+ Add task")}</button>
        <span className="hagi-backlog__repo">
          <input aria-label="owner/repo" placeholder="owner/repo" value={repo} onChange={(e) => setRepo(e.target.value)} />
          <button type="button" className="hagi-flow__btn" disabled={busy || !repoOk} onClick={() => void importIssues()}>{t("Kéo issue mở", "Pull open issues")}</button>
        </span>
      </div>
      {error && !draft ? <p className="hagi-flow__error">{error}</p> : null}
      {notice ? <p className="hagi-flow__muted">{notice}</p> : null}
      {dialog}
      <div className="hagi-backlog__board">
        {LANES.map((lane) => {
          const isFolded = folded.includes(lane);
          return (
            <section key={lane} className={`hagi-backlog__col${isFolded ? " hagi-backlog__col--folded" : ""}`}>
              <h4 className="hagi-backlog__lane-head">
                <LaneIcon lane={lane} />
                <span className="hagi-backlog__lane-name">{LANE_LABEL[lane]}</span>
                <span className="hagi-flow__muted">{byLane[lane].length}</span>
                <button
                  type="button"
                  className="hagi-backlog__fold"
                  aria-expanded={!isFolded}
                  aria-label={isFolded ? t("Mở cột", "Expand lane") : t("Thu gọn cột", "Collapse lane")}
                  title={isFolded ? t("Mở cột", "Expand lane") : t("Thu gọn cột", "Collapse lane")}
                  onClick={() => setFolded((f) => (f.includes(lane) ? f.filter((x) => x !== lane) : [...f, lane]))}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={isFolded ? "m6 4 4 4-4 4" : "m4 6 4 4 4-4"} />
                  </svg>
                </button>
              </h4>
              {isFolded ? null : byLane[lane].length === 0 ? (
                <div className="hagi-backlog__empty">
                  <LaneIcon lane={lane} size={28} />
                  <strong>{t(...LANE_EMPTY[lane])}</strong>
                  <span className="hagi-flow__muted">{t(...LANE_HINT[lane])}</span>
                </div>
              ) : null}
              {isFolded ? null : byLane[lane].map((task) => card(task, lane))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
