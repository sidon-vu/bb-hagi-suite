// Trang Backlog ở thanh trái: 5 cột (Queue / Đang làm / Cần bạn / Chờ người khác / Xong).
// Cột do `laneOf` quyết định; không kéo thả. Mỗi thẻ có nút đổi trạng thái, Sửa, Xoá.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRealtime, useRpc, useSettings, type PluginNavPanelProps } from "@get-bb/plugin-sdk/app";
import { REALTIME, type Lane, type Run, type Task, type TaskStatus } from "./contract";
import { laneOf, pickModel } from "./lib/logic";
import type { rpcContract } from "./rpc";
import { useT } from "../use-t";

export const BACKLOG_PANEL_PATH = "backlog";

const LANES: Lane[] = ["queue", "work", "me", "others", "done"];
const LANE_LABEL: Record<Lane, [string, string]> = {
  queue: ["Queue", "Queue"],
  work: ["Đang làm", "In progress"],
  me: ["Cần bạn", "Needs you"],
  others: ["Chờ người khác", "Waiting on others"],
  done: ["Xong", "Done"],
};
const STATUS_LABEL: Record<TaskStatus, [string, string]> = {
  todo: ["Về Queue", "Back to Queue"],
  doing: ["Bắt đầu", "Start"],
  waiting: ["Chờ người khác", "Waiting on others"],
  done: ["Xong", "Done"],
};
/** Nút đổi trạng thái theo cột (todo ở cột Done là "Mở lại"). */
const MOVES: Record<Lane, TaskStatus[]> = {
  queue: ["doing", "waiting", "done"],
  work: ["todo", "waiting"],
  me: ["done", "todo"],
  others: ["todo", "done"],
  done: ["todo"],
};
const REPO_KEY = "hagi-backlog-repo";

interface Draft {
  id: number | null;
  title: string;
  doneWhen: string;
  notes: string;
  priority: "" | "high" | "medium" | "low";
  tags: string;
  due: string;
  status: TaskStatus;
}

const emptyDraft: Draft = { id: null, title: "", doneWhen: "", notes: "", priority: "", tags: "", due: "", status: "todo" };
const toDraft = (t: Task): Draft => ({
  id: t.id,
  title: t.title,
  doneWhen: t.doneWhen ?? "",
  notes: t.notes ?? "",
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

  const refetch = useCallback(() => {
    if (!on) return;
    rpc
      .call("backlog_tasks", {})
      .then(async ({ tasks: list }) => {
        const { runs: latest } = await rpc.call("backlog_runs", { taskIds: list.map((x) => x.id).slice(0, 500) });
        setRuns(Object.fromEntries(latest.map((r) => [r.taskId, r])));
        setTasks(list);
      })
      .catch((e) => setError(String(e?.message ?? e)));
  }, [rpc, on]);
  useEffect(refetch, [refetch]);
  useRealtime(REALTIME, refetch);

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
    const out: Record<Lane, Task[]> = { queue: [], work: [], me: [], others: [], done: [] };
    for (const task of tasks ?? []) out[laneOf(task.status, runs[task.id]?.state ?? null)].push(task);
    out.done.reverse();
    return out;
  }, [tasks, runs]);

  if (!on) return <div className="hagi-backlog"><p className="hagi-flow__muted">{t("Backlog đang tắt. Bật ở cài đặt hagi-work, rồi chạy `bb plugin reload hagi-work`.", "Backlog is off. Switch it on in the hagi-work settings, then run `bb plugin reload hagi-work`.")}</p></div>;
  if (!tasks) return <div className="hagi-backlog"><p className="hagi-flow__muted">{error ?? t("Đang tải…", "Loading…")}</p></div>;

  const save = () =>
    act(async () => {
      if (!draft || draft.title.trim() === "") return { ok: false, message: t("Task cần có tiêu đề.", "A task needs a title.") };
      await rpc.call("backlog_task_save", {
        id: draft.id,
        status: draft.status,
        title: draft.title.trim(),
        doneWhen: orNull(draft.doneWhen),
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

  const card = (task: Task, lane: Lane) => {
    const run = runs[task.id];
    // Chưa có run thì hiện model sẽ được khuyên (tính tại chỗ, cùng luật với backlog_next).
    const model = run && lane !== "queue" ? run.modelLabel : pickModel(task).modelLabel;
    const detail = run && (lane === "me" || lane === "done") ? run.summary : null;
    return (
      <article key={task.id} className="hagi-backlog__card">
        <div className="hagi-backlog__title">
          {task.issueUrl ? <a href={task.issueUrl} target="_blank" rel="noreferrer">#{task.issueNumber}</a> : null} {task.title}
        </div>
        <div className="hagi-flow__muted">
          {[task.priority, model, task.due, run?.threadId && lane !== "queue" && lane !== "done" ? run.threadId : null].filter(Boolean).join(" · ")}
        </div>
        {task.sourceThreadId ? <div className="hagi-flow__muted">{t("Phân tích ở thread", "Analysed in thread")} {task.sourceThreadId}</div> : null}
        {task.tags.length ? <div className="hagi-flow__muted">{task.tags.map((x) => `#${x}`).join(" ")}</div> : null}
        {detail ? <div className="hagi-backlog__detail">{detail}</div> : null}
        <div className="hagi-backlog__actions">
          {MOVES[lane].map((s) => (
            <button key={s} type="button" className="hagi-flow__btn" disabled={busy} onClick={() => act(async () => void (await rpc.call("backlog_task_save", { ...fieldsOf(task), id: task.id, status: s })))}>
              {lane === "done" && s === "todo" ? t("Mở lại", "Reopen") : t(...STATUS_LABEL[s])}
            </button>
          ))}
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
      </article>
    );
  };

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const form = draft ? (
    <form className="hagi-backlog__form" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <input autoFocus aria-label={t("Tiêu đề", "Title")} placeholder={t("Tiêu đề", "Title")} value={draft.title} onChange={(e) => set({ title: e.target.value })} />
      <textarea aria-label="Done when" placeholder={t("Xong khi… (agent dựa vào đây để biết mình đã xong chưa)", "Done when… (the agent uses this to know it is finished)")} rows={2} value={draft.doneWhen} onChange={(e) => set({ doneWhen: e.target.value })} />
      <textarea aria-label={t("Ghi chú", "Notes")} placeholder={t("Ghi chú", "Notes")} rows={2} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} />
      <div className="hagi-backlog__row">
        <select aria-label="Priority" value={draft.priority} onChange={(e) => set({ priority: e.target.value as Draft["priority"] })}>
          <option value="">{t("Ưu tiên: không", "Priority: none")}</option>
          <option value="high">high</option>
          <option value="medium">medium</option>
          <option value="low">low</option>
        </select>
        <input aria-label="Tags" placeholder={t("Tag, cách nhau dấu phẩy", "Tags, comma separated")} value={draft.tags} onChange={(e) => set({ tags: e.target.value })} />
        <input type="date" aria-label={t("Hạn", "Due")} value={draft.due} onChange={(e) => set({ due: e.target.value })} />
      </div>
      <div className="hagi-backlog__row">
        <button type="submit" className="hagi-flow__btn hagi-flow__btn--primary" disabled={busy}>{t("Lưu", "Save")}</button>
        <button type="button" className="hagi-flow__btn" disabled={busy} onClick={() => setDraft(null)}>{t("Huỷ", "Cancel")}</button>
      </div>
    </form>
  ) : null;

  return (
    <div className="hagi-backlog">
      <div className="hagi-backlog__head">
        <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" disabled={busy} onClick={() => setDraft({ ...emptyDraft })}>{t("+ Thêm task", "+ Add task")}</button>
        <input aria-label="owner/repo" placeholder="owner/repo" value={repo} onChange={(e) => setRepo(e.target.value)} />
        <button type="button" className="hagi-flow__btn" disabled={busy || !/^[^/\s]+\/[^/\s]+$/.test(repo.trim())} onClick={() => void importIssues()}>{t("Kéo issue mở", "Pull open issues")}</button>
      </div>
      {error ? <p className="hagi-flow__error">{error}</p> : null}
      {notice ? <p className="hagi-flow__muted">{notice}</p> : null}
      {form}
      <div className="hagi-backlog__board">
        {LANES.map((lane) => (
          <section key={lane} className="hagi-backlog__col">
            <h4>{t(...LANE_LABEL[lane])} <span className="hagi-flow__muted">{byLane[lane].length}</span></h4>
            {byLane[lane].map((task) => card(task, lane))}
          </section>
        ))}
      </div>
    </div>
  );
}
