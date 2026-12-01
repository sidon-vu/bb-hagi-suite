// Banner trên ô soạn của thread sở hữu run: run đang chạy / chờ duyệt, mở ra để trả lời tại chỗ.
// Chép ý từ graph-studio run-banner.tsx (MIT, sajov 532ed9f), bỏ sơ đồ và nút mở panel (giai đoạn 2).
import { useCallback, useEffect, useState } from "react";
import { useBbContext, useRealtime, useRpc } from "@get-bb/plugin-sdk/app";
import type { RunDto, rpcContract } from "./server";
import { REALTIME, RunView, isLive, onRunFocusRequest, runStatusText, useFlowsOn } from "./run-card";
import { useT } from "../use-t";

/** Cắt câu hỏi dài để banner không đòi chiều rộng quá ô soạn. */
function firstLine(text: string, limit = 120): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > limit ? `${line.slice(0, limit - 1)}…` : line;
}

const COLLAPSED_KEY = "hagi-flow:run-banner-collapsed";
function readCollapsed(): boolean {
  try { return globalThis.localStorage?.getItem(COLLAPSED_KEY) === "1"; } catch { return false; }
}
function writeCollapsed(collapsed: boolean): void {
  try { globalThis.localStorage?.setItem(COLLAPSED_KEY, collapsed ? "1" : "0"); } catch { /* không lưu được thì chỉ nhớ trong phiên */ }
}

export function FlowRunBanner() {
  const t = useT();
  const on = useFlowsOn();
  const { threadId } = useBbContext();
  const rpc = useRpc<typeof rpcContract>();
  const [runs, setRuns] = useState<RunDto[]>([]);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [chosen, setChosen] = useState<string | null>(null);
  const [focusToken, setFocusToken] = useState(0);

  const refetch = useCallback(() => {
    if (!threadId || !on) { setRuns([]); return; }
    // Banner là phụ: lỗi tải thì ẩn, không chen vào lúc đang gõ.
    rpc.call("listRuns", { threadId }).then((r) => setRuns(r.runs), () => setRuns([]));
  }, [rpc, threadId, on]);
  useEffect(refetch, [refetch]);
  useRealtime(REALTIME, refetch);

  const active = runs.filter(isLive);
  const ids = active.map((run) => run.id).join(",");
  useEffect(
    () => onRunFocusRequest((runId) => {
      if (!ids.split(",").includes(runId)) return false;
      setChosen(runId);
      setCollapsed(false);
      writeCollapsed(false);
      setFocusToken((n) => n + 1);
      return true;
    }),
    [ids],
  );

  if (active.length === 0) return null;
  // Chỉ mở một run; chưa chọn thì ưu tiên run đang chờ duyệt.
  const expanded = collapsed
    ? null
    : (active.find((r) => r.id === chosen) ?? active.find((r) => r.status === "waiting-human") ?? active[0]!);
  const anyWaiting = active.some((r) => r.pendingQuestion);

  const toggle = (run: RunDto) => {
    const closing = expanded?.id === run.id;
    setChosen(run.id);
    setCollapsed(closing);
    writeCollapsed(closing);
  };

  return (
    <div className="hagi-flow__banner" data-waiting={anyWaiting || undefined}>
      {active.map((run) => {
        const open = expanded?.id === run.id;
        const running = run.nodeRuns.find((s) => s.status === "running");
        const line = run.pendingQuestion
          ? `${t("chờ bạn duyệt", "waiting for you")}: ${firstLine(run.pendingQuestion.question)}`
          : running
            ? `${run.graph.nodes.find((n) => n.id === running.nodeId)?.label ?? running.nodeId} · ${runStatusText(t, "running")}`
            : runStatusText(t, run.status);
        return (
          <div key={run.id} className="hagi-flow__banner-row">
            <button
              type="button"
              className="hagi-flow__banner-head"
              onClick={() => toggle(run)}
              aria-expanded={open}
              aria-label={open ? t("Ẩn chi tiết run", "Hide run details") : t("Xem chi tiết run", "Show run details")}
            >
              <span className="hagi-flow__name">{run.graph.name}</span>
              <span className="hagi-flow__muted hagi-flow__truncate">{line}</span>
              <span className="hagi-flow__chevron" aria-hidden>{open ? "▴" : "▾"}</span>
            </button>
            {open ? (
              <div className="hagi-flow__banner-body">
                <RunView run={run} refetch={refetch} focusToken={focusToken} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
