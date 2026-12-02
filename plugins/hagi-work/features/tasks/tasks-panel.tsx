// Trang "Việc" ở thanh trái: bảng theo trạng thái, đồng bộ hai chiều với issue GitHub.
// Đổi trạng thái trong BB không đóng issue. Đóng/mở issue trên GitHub phải bấm hai lần để xác nhận.
import { useCallback, useEffect, useState } from "react";
import { useRealtime, useRpc, useSettings, type PluginNavPanelProps } from "@get-bb/plugin-sdk/app";
import { REALTIME, TASK_STATUSES, type TaskRow, type TaskStatusName, type TasksState } from "./contract";
import type { rpcContract } from "./contract";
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
  const [state, setState] = useState<TasksState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Task đang chờ bấm lần hai để xác nhận đổi trên GitHub.
  const [armed, setArmed] = useState<string | null>(null);

  const refetch = useCallback(() => {
    if (!on) return;
    rpc.call("tasks_state", null).then(setState, (e) => setError(String(e?.message ?? e)));
  }, [rpc, on]);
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

  const last = state.last;
  const head = (
    <div className="hagi-tasks__head">
      <span className="hagi-flow__name">{t("Việc", "Tasks")}{state.prefix ? ` · ${state.prefix}` : ""}</span>
      <span className="hagi-flow__muted">{state.repo}</span>
      <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" disabled={busy || !state.configured} onClick={() => run(() => rpc.call("tasks_sync", null))}>
        {t("Đồng bộ ngay", "Sync now")}
      </button>
    </div>
  );
  const status = last ? (
    <p className={last.ok ? "hagi-flow__muted" : "hagi-flow__error"}>
      {t("Lần đồng bộ cuối", "Last sync")}: {new Date(last.at).toLocaleString()} — {last.message}
      {last.ok ? ` (${t("tạo", "created")} ${last.created}, ${t("cập nhật", "updated")} ${last.updated}, ${t("đóng", "closed")} ${last.closed}, ${t("mở lại", "reopened")} ${last.reopened})` : ""}
    </p>
  ) : <p className="hagi-flow__muted">{t("Chưa đồng bộ lần nào. Tự chạy mỗi 10 phút.", "Not synced yet. Runs every 10 minutes.")}</p>;

  if (!state.configured) {
    return (
      <div className="hagi-tasks">
        {head}
        <p>{t("Chưa đủ cài đặt: điền Repo GitHub, Token GitHub và Prefix tracker project trong cài đặt hagi-work.", "Settings incomplete: fill GitHub repo, GitHub token and tracker project prefix in hagi-work settings.")}</p>
      </div>
    );
  }
  if (!state.projectFound) {
    return (
      <div className="hagi-tasks">
        {head}
        <p>{t(`Chưa có project ${state.prefix} trong BB Tasks. Tạo project đó trước, rồi bấm Đồng bộ ngay.`, `No ${state.prefix} project in BB Tasks yet. Create it first, then press Sync now.`)}</p>
      </div>
    );
  }

  const card = (r: TaskRow) => {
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
