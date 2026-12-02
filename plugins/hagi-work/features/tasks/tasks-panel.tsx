// Trang "Việc" ở thanh trái: chọn project BB; project có repo GitHub thì đồng bộ hai chiều với issue.
// Đổi trạng thái trong BB không đóng issue. Đóng/mở issue trên GitHub phải bấm hai lần để xác nhận.
import { useCallback, useEffect, useState } from "react";
import { useRealtime, useRpc, useSettings, type PluginNavPanelProps } from "@get-bb/plugin-sdk/app";
import { REALTIME, TASK_STATUSES, type TaskStatusName, type TasksState } from "./contract";
import type { rpcContract } from "./rpc";
import { useT } from "../use-t";

export const TASKS_PANEL_PATH = "tasks";

const STATUS_LABEL: Record<TaskStatusName, [string, string]> = {
  backlog: ["Backlog", "Backlog"],
  todo: ["Cần làm", "To do"],
  in_progress: ["Đang làm", "In progress"],
  in_review: ["Đang xem lại", "In review"],
  done: ["Xong", "Done"],
  canceled: ["Đã huỷ", "Canceled"],
};

type Result = { ok: boolean; message: string };

export function TasksPanel(_props: PluginNavPanelProps) {
  const t = useT();
  const on = useSettings().values?.tasks === true;
  const rpc = useRpc<typeof rpcContract>();
  // Lựa chọn (project + repo) đang chọn; null = để plugin chọn mặc định.
  const [optionId, setOptionId] = useState<string | null>(null);
  const [state, setState] = useState<TasksState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Task đang chờ bấm lần hai để xác nhận đổi trên GitHub.
  const [armed, setArmed] = useState<string | null>(null);

  const refetch = useCallback(() => {
    if (!on) return;
    rpc.call("tasks_state", { optionId }).then(setState, (e) => setError(String(e?.message ?? e)));
  }, [rpc, on, optionId]);
  useEffect(refetch, [refetch]);
  useRealtime(REALTIME, refetch);

  const run = async (fn: () => Promise<Result>) => {
    setError(null);
    setBusy(true);
    try {
      const r = await fn();
      if (!r.ok) setError(r.message);
      refetch();
    } catch (e) {
      setError(String((e as Error).message ?? e));
    } finally {
      setBusy(false);
      setArmed(null);
    }
  };

  if (!on) return <div className="hagi-tasks"><p className="hagi-flow__muted">{t("Việc đang tắt trong cài đặt hagi-work.", "Tasks are off in hagi-work settings.")}</p></div>;
  if (!state) return <div className="hagi-tasks"><p className="hagi-flow__muted">{error ?? t("Đang tải…", "Loading…")}</p></div>;

  const head = (
    <div className="hagi-tasks__head">
      {state.projects.length ? (
        <select aria-label={t("Project", "Project")} value={state.selectedId ?? ""} disabled={busy} onChange={(e) => setOptionId(e.target.value)}>
          {state.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.repo ?? t("chỉ việc BB", "BB tasks only")}{p.machines.length ? ` · ${p.machines.join(", ")}` : ""}
            </option>
          ))}
        </select>
      ) : null}
      {state.repo ? <span className="hagi-flow__muted">{state.repo}</span> : null}
      <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" disabled={busy || !state.hasToken} onClick={() => run(() => rpc.call("tasks_sync", null))}>
        {t("Đồng bộ ngay", "Sync now")}
      </button>
    </div>
  );

  const selected = state.projects.find((p) => p.id === state.selectedId);
  const notes: string[] = [];
  if (!state.projects.length) notes.push(t("Chưa có project BB nào.", "No BB project yet."));
  if (selected?.unmatched.length) {
    notes.push(t(
      `Máy ${selected.unmatched.join(", ")} có folder của project này nhưng chưa tìm ra repo. Khai tay trong cài đặt hagi-work, ô "Khai tay repo": ${selected.name} @ tên-máy = owner/repo.`,
      `Machine ${selected.unmatched.join(", ")} has this project's folder but no repo was found. Set it by hand in hagi-work settings, field "Manual repo": ${selected.name} @ machine-name = owner/repo.`,
    ));
  }
  if (state.selectedId && !state.repo) notes.push(t("Chưa ghép được repo GitHub cho lựa chọn này, chỉ hiện việc BB.", "No GitHub repo matched for this choice, so only BB tasks show."));
  if (state.selectedId && !state.tracker) notes.push(t("Project này chưa liên kết project BB Tasks. Trong BB Tasks, sửa project và liên kết BB project này.", "No BB Tasks project is linked to this project yet. In BB Tasks, edit the project and link this BB project."));
  if (state.repo && !state.hasToken) notes.push(t("Chưa có token cho owner của repo này: điền owner và token vào một cặp ô githubOwner / githubToken trong cài đặt hagi-work.", "No token for this repo's owner yet: fill the owner and token into one githubOwner / githubToken pair in hagi-work settings."));

  const last = state.last;
  const status = state.repo ? (
    <p className={last?.ok === false ? "hagi-flow__error" : "hagi-flow__muted"}>
      {last ? (
        <>
          {t("Lần đồng bộ cuối", "Last sync")}: {new Date(last.at).toLocaleString()} — {last.message}
          {last.ok ? ` (${t("tạo", "created")} ${last.created}, ${t("cập nhật", "updated")} ${last.updated}, ${t("đóng", "closed")} ${last.closed}, ${t("mở lại", "reopened")} ${last.reopened})` : ""}
        </>
      ) : t("Chưa đồng bộ lần nào. Tự chạy mỗi 10 phút.", "Not synced yet. Runs every 10 minutes.")}
    </p>
  ) : null;

  const card = (r: TasksState["rows"][number]) => {
    const pending = r.pending;
    return (
      <article key={r.id} className="hagi-tasks__card">
        <div className="hagi-tasks__title">
          {r.issueUrl ? <a href={r.issueUrl} target="_blank" rel="noreferrer">#{r.issueNumber}</a> : null} {r.title}
        </div>
        <div className="hagi-flow__muted">
          {r.key} · {r.priority}{r.ghState ? ` · GitHub ${r.ghState === "open" ? t("mở", "open") : t("đóng", "closed")}` : ""}
        </div>
        <select aria-label={t("Trạng thái trong BB", "Status in BB")} value={r.status} disabled={busy} onChange={(e) => run(() => rpc.call("tasks_set_status", { taskId: r.id, status: e.target.value as TaskStatusName }))}>
          {TASK_STATUSES.map((s) => <option key={s} value={s}>{t(...STATUS_LABEL[s])}</option>)}
        </select>
        {pending ? (
          <button
            type="button"
            className="hagi-flow__btn hagi-flow__btn--danger"
            disabled={busy}
            onClick={() => (armed === r.id ? run(() => rpc.call("tasks_github", { taskId: r.id, action: pending })) : setArmed(r.id))}
          >
            {armed === r.id
              ? t("Bấm lần nữa để xác nhận", "Press again to confirm")
              : pending === "close" ? t("Đóng issue trên GitHub", "Close issue on GitHub") : t("Mở lại issue trên GitHub", "Reopen issue on GitHub")}
          </button>
        ) : null}
      </article>
    );
  };

  return (
    <div className="hagi-tasks">
      {head}
      {notes.map((n) => <p key={n} className="hagi-flow__muted">{n}</p>)}
      {status}
      {error ? <p className="hagi-flow__error">{error}</p> : null}
      <div className="hagi-tasks__board">
        {TASK_STATUSES.map((s) => {
          const items = state.rows.filter((r) => r.status === s);
          return (
            <section key={s} className="hagi-tasks__col">
              <h4>{t(...STATUS_LABEL[s])} <span className="hagi-flow__muted">{items.length}</span></h4>
              {items.map(card)}
            </section>
          );
        })}
      </div>
    </div>
  );
}
