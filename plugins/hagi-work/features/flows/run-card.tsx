// Thẻ run trong tin nhắn + phần dùng chung với banner (danh sách bước, cổng duyệt bằng nút).
// Chép ý từ graph-studio run-card.tsx (MIT, sajov 532ed9f). Giai đoạn 2: sơ đồ GraphCanvas thay danh sách bước;
// bỏ nút mở panel ở bước này (openThreadPanel đã bỏ trong SDK 0.6.157, trang Flow làm ở bước 2).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Markdown,
  useRealtime,
  useRpc,
  useSettings,
  type PluginMessageDirectiveProps,
} from "@get-bb/plugin-sdk/app";
import type { RunDto, rpcContract } from "./server";
import { gateChoices } from "./lib/gate-choices";
import { fanOutProgress } from "./lib/graph";
import { activityByNode, durationByNode } from "./lib/activity";
import { GraphCanvas } from "./graph-canvas";
import { liveEdges, statusesFromRun, travelledEdges, useNow } from "./run-visual";
import { toLang } from "../../i18n";
import { useT } from "../use-t";

type T = ReturnType<typeof useT>;
export const REALTIME = "hagi-flow";
const RUN_ID = /^[A-Za-z0-9_-]{1,64}$/;

export const isLive = (run: RunDto) =>
  run.status === "running" || run.status === "stopping" || run.status === "waiting-human";

export function runStatusText(t: T, status: RunDto["status"]): string {
  switch (status) {
    case "running": return t("đang chạy", "running");
    case "stopping": return t("đang dừng", "stopping");
    case "waiting-human": return t("chờ duyệt", "waiting for you");
    case "done": return t("xong", "done");
    case "failed": return t("lỗi", "failed");
    case "stopped": return t("đã dừng", "stopped");
  }
}

/** Công tắc `flows` tắt thì RPC không có: thẻ/banner im lặng. */
export const useFlowsOn = () => useSettings().values?.flows === true;

/** Sơ đồ flow tô theo trạng thái run + lỗi của các bước hỏng. Gốc: graph-studio run-card.tsx RunView (MIT, sajov 532ed9f). */
export function FlowGraph({ run, className }: { run: RunDto; className?: string }) {
  const t = useT();
  const statuses = useMemo(() => {
    const base = statusesFromRun(run);
    for (const [nodeId, progress] of Object.entries(fanOutProgress(run.graph, run.state))) {
      if (base[nodeId] === "failed") continue;
      base[nodeId] = progress.done < progress.total ? "running" : "done";
    }
    return base;
  }, [run]);
  const branches = useMemo(() => fanOutProgress(run.graph, run.state), [run]);
  const travelled = useMemo(() => travelledEdges(run), [run]);
  const live = useMemo(() => liveEdges(run), [run]);
  const activity = useMemo(() => activityByNode(run.nodeRuns), [run]);
  const durations = useMemo(() => durationByNode(run.nodeRuns), [run]);
  // Đồng hồ chạy cả lúc đang dừng: dừng là việc đang kết thúc, chưa phải đã kết thúc.
  const now = useNow(run.status === "running" || run.status === "stopping");
  const label = (nodeId: string) => run.graph.nodes.find((n) => n.id === nodeId)?.label ?? nodeId;
  const failed = run.nodeRuns.filter((s) => s.error);
  return (
    <>
      <GraphCanvas
        graph={run.graph}
        statuses={statuses}
        branches={branches}
        activeEdgeKeys={travelled}
        liveEdgeKeys={live}
        activity={activity}
        durations={durations}
        now={now}
        dimUnreached={run.nodeRuns.length > 0}
        visits={run.state.visits ?? {}}
        className={className ?? "max-h-[360px]"}
      />
      {failed.map((step) => (
        <p key={step.id} className="hagi-flow__step-error">
          {label(step.nodeId)}
          {step.attempt > 1 ? ` · ${t("lượt", "pass")} ${step.attempt}` : ""}: {step.error}
        </p>
      ))}
    </>
  );
}

/**
 * Nút trả lời cổng duyệt. Flow có nhánh theo câu trả lời → mỗi nhánh một nút.
 * Không có nhánh → Đồng ý · Sửa… · Dừng run. "Khác…" luôn còn để gõ tự do.
 */
export function GateAnswer({ run, refetch, showQuestion = true }: { run: RunDto; refetch: () => void; showQuestion?: boolean }) {
  const t = useT();
  const lang = toLang(useSettings().values?.language);
  const rpc = useRpc<typeof rpcContract>();
  const [mode, setMode] = useState<"buttons" | "revise" | "other">("buttons");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const question = run.pendingQuestion!;
  useEffect(() => { if (mode !== "buttons") inputRef.current?.focus(); }, [mode]);

  const done = (call: Promise<unknown>) => {
    setSending(true);
    setError(null);
    call.then(
      () => { setText(""); setMode("buttons"); refetch(); },
      (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)),
    ).finally(() => setSending(false));
  };
  const answer = (value: string) => done(rpc.call("answerHuman", { runId: run.id, answer: value, nodeId: question.nodeId }));
  const stop = () => {
    // Bấm 2 lần mới dừng, không dùng hộp thoại (hộp thoại chặn BB).
    if (!confirmStop) { setConfirmStop(true); return; }
    done(rpc.call("stopRun", { runId: run.id }));
  };

  const choices = gateChoices(run.graph.edges, question.nodeId, lang);
  const submitText = () => {
    const body = text.trim();
    if (!body) return;
    answer(mode === "revise" ? `${t("sửa", "revise")}: ${body}` : body);
  };

  return (
    <div className="hagi-flow__question">
      <p className="hagi-flow__eyebrow">{t("Chờ bạn duyệt", "Waiting for you")} · {question.label}</p>
      {showQuestion ? <Markdown className="hagi-flow__question-text" content={question.question} /> : null}
      <div className="hagi-flow__choices">
        {choices.length > 0
          ? choices.map((c, i) => (
              <button
                key={c.value}
                type="button"
                className={`hagi-flow__btn${i === 0 ? " hagi-flow__btn--primary" : ""}`}
                title={t(`Gửi "${c.value}"`, `Sends "${c.value}"`)}
                disabled={sending}
                onClick={() => answer(c.value)}
              >
                {c.label}
              </button>
            ))
          : (
            <>
              <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" disabled={sending} onClick={() => answer(t("đồng ý", "approve"))}>
                {t("Đồng ý", "Approve")}
              </button>
              <button type="button" className="hagi-flow__btn" disabled={sending} aria-pressed={mode === "revise"} onClick={() => setMode(mode === "revise" ? "buttons" : "revise")}>
                {t("Sửa…", "Revise…")}
              </button>
            </>
          )}
        <button type="button" className="hagi-flow__btn" disabled={sending} aria-pressed={mode === "other"} onClick={() => setMode(mode === "other" ? "buttons" : "other")}>
          {t("Khác…", "Other…")}
        </button>
        <button
          type="button"
          className="hagi-flow__btn hagi-flow__btn--danger"
          disabled={sending}
          onClick={stop}
          onBlur={() => setConfirmStop(false)}
        >
          {confirmStop ? t("Bấm lần nữa để dừng", "Click again to stop") : t("Dừng run", "Stop run")}
        </button>
      </div>
      {mode !== "buttons" ? (
        <form className="hagi-flow__answer" onSubmit={(e) => { e.preventDefault(); submitText(); }}>
          <input
            ref={inputRef}
            className="hagi-flow__input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={mode === "revise" ? t("Cần sửa gì?", "What should change?") : t("Câu trả lời", "Your answer")}
            aria-label={t("Câu trả lời cho cổng duyệt", "Answer to the approval")}
            disabled={sending}
          />
          <button type="submit" className="hagi-flow__btn hagi-flow__btn--primary" disabled={sending || text.trim() === ""}>
            {t("Gửi", "Send")}
          </button>
        </form>
      ) : null}
      {error ? <p role="alert" className="hagi-flow__error">{error}</p> : null}
    </div>
  );
}

/** Danh sách bước + cổng duyệt (nếu đang chờ). */
export function RunView({ run, refetch, graphClassName }: { run: RunDto; refetch: () => void; graphClassName?: string }) {
  return (
    <div className="hagi-flow__view">
      <FlowGraph run={run} />
      {run.pendingQuestion ? <GateAnswer run={run} refetch={refetch} /> : null}
      {run.error ? <p className="hagi-flow__error">{run.error}</p> : null}
    </div>
  );
}

// Thẻ đầu tiên của một run vẽ đầy đủ; directive lặp lại ở tin sau chỉ còn một dòng.
const primaryCard = new Map<string, symbol>();
function usePrimaryCard(runId: string | null): boolean {
  const [token] = useState(() => Symbol("flow-run-card"));
  const [primary, setPrimary] = useState(false);
  useEffect(() => {
    if (!runId) return;
    if (!primaryCard.has(runId)) primaryCard.set(runId, token);
    setPrimary(primaryCard.get(runId) === token);
    return () => { if (primaryCard.get(runId) === token) primaryCard.delete(runId); };
  }, [runId, token]);
  return primary;
}

/**
 * `::graph-run{run="…"}` — tên directive giữ như gốc để tin nhắn cũ vẫn hiện.
 * `gate="…"`: thẻ nằm trong tin duyệt của cổng đó → chỉ hiện nút khi run còn chờ đúng cổng ấy.
 */
export function FlowRunCard({ attributes }: PluginMessageDirectiveProps) {
  const t = useT();
  const on = useFlowsOn();
  const runId = RUN_ID.test(attributes.run ?? "") ? attributes.run! : null;
  const gate = attributes.gate ?? null;
  const rpc = useRpc<typeof rpcContract>();
  const primary = usePrimaryCard(gate ? null : runId);
  const [run, setRun] = useState<RunDto | null | undefined>(undefined);

  const refetch = useCallback(() => {
    if (!runId || !on) return;
    rpc.call("getRun", { id: runId }).then((r) => setRun(r.run), () => setRun(null));
  }, [rpc, runId, on]);
  useEffect(refetch, [refetch]);
  useRealtime(REALTIME, refetch);

  if (!on) return <p className="hagi-flow__muted">{t("Flow đang tắt trong cài đặt hagi-work.", "Flow is off in hagi-work settings.")}</p>;
  if (!runId) return <p className="hagi-flow__muted">{t("Thẻ flow không ghi run nào.", "This flow card names no run.")}</p>;
  if (run === undefined) return <p className="hagi-flow__muted">{t("Đang tải run…", "Loading the run…")}</p>;
  if (run === null) return <p className="hagi-flow__muted">{t(`Không thấy run ${runId}.`, `Run ${runId} is not available here.`)}</p>;

  // Tin duyệt: câu hỏi đã có trong tin nhắn, chỉ cần nút; cổng đã trả lời thì chỉ còn dòng trạng thái.
  const waitingHere = run.pendingQuestion && (!gate || run.pendingQuestion.nodeId === gate);
  const done = run.nodeRuns.filter((s) => s.status === "done").length;
  const full = primary && !isLive(run);
  return (
    <div className="hagi-flow__card" aria-label={`Flow ${run.graph.name}`}>
      <div className="hagi-flow__head">
        <span className="hagi-flow__name">{run.graph.name}</span>
        <span className="hagi-flow__status" data-status={run.status}>
          {runStatusText(t, run.status)} · {done} {t("bước xong", "steps done")}
        </span>
      </div>
      {full ? <RunView run={run} refetch={refetch} /> : null}
      {!full && waitingHere ? <GateAnswer run={run} refetch={refetch} showQuestion={!gate} /> : null}
    </div>
  );
}
