// Thẻ run trong tin nhắn + phần dùng chung với banner (danh sách bước, cổng duyệt).
// Chép ý từ graph-studio run-card.tsx (MIT, sajov 532ed9f). Giai đoạn 1 chưa có sơ đồ (@xyflow ở giai đoạn 2)
// nên thay GraphCanvas bằng danh sách bước; bỏ nút mở panel (openThreadPanel đã bỏ trong SDK 0.6.157).
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Markdown,
  useRealtime,
  useRpc,
  useSettings,
  type PluginMessageDirectiveProps,
} from "@get-bb/plugin-sdk/app";
import type { RunDto, rpcContract } from "./server";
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

// Thẻ và banner là hai slot không chung cây React: nút "Trả lời" trên thẻ gọi banner qua kênh nhỏ này.
type FocusListener = (runId: string) => boolean;
const focusListeners = new Set<FocusListener>();
export function onRunFocusRequest(listener: FocusListener): () => void {
  focusListeners.add(listener);
  return () => { focusListeners.delete(listener); };
}
function requestRunFocus(runId: string): boolean {
  let handled = false;
  for (const listener of focusListeners) handled = listener(runId) || handled;
  return handled;
}

const MARK: Record<RunDto["nodeRuns"][number]["status"], string> = {
  running: "●", done: "✓", failed: "✕", skipped: "–",
};

/** Các lần chạy bước theo thứ tự bắt đầu (vòng lặp hiện đủ từng lượt). */
export function StepList({ run }: { run: RunDto }) {
  const t = useT();
  const label = (nodeId: string) => run.graph.nodes.find((n) => n.id === nodeId)?.label ?? nodeId;
  const steps = [...run.nodeRuns].sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0));
  if (steps.length === 0) return <p className="hagi-flow__muted">{t("Chưa có bước nào chạy.", "No step has run yet.")}</p>;
  return (
    <ol className="hagi-flow__steps">
      {steps.map((step) => (
        <li key={step.id} className="hagi-flow__step" data-status={step.status}>
          <span className="hagi-flow__mark" aria-hidden>{MARK[step.status]}</span>
          <span className="hagi-flow__step-label">
            {label(step.nodeId)}
            {step.attempt > 1 ? ` · ${t("lượt", "pass")} ${step.attempt}` : ""}
          </span>
          {step.error ? <span className="hagi-flow__step-error">{step.error}</span> : null}
        </li>
      ))}
      {run.pendingQuestion ? (
        <li className="hagi-flow__step" data-status="waiting">
          <span className="hagi-flow__mark" aria-hidden>?</span>
          <span className="hagi-flow__step-label">{run.pendingQuestion.label}</span>
        </li>
      ) : null}
    </ol>
  );
}

/** Danh sách bước + câu hỏi đang chờ + ô trả lời. */
export function RunView({ run, refetch, focusToken = 0 }: { run: RunDto; refetch: () => void; focusToken?: number }) {
  const t = useT();
  const rpc = useRpc<typeof rpcContract>();
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answerRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focusToken > 0) answerRef.current?.focus();
  }, [focusToken, run.pendingQuestion?.nodeId]);

  const send = () => {
    const nodeId = run.pendingQuestion!.nodeId;
    setSending(true);
    setError(null);
    rpc.call("answerHuman", { runId: run.id, answer: answer.trim(), nodeId }).then(
      () => { setAnswer(""); refetch(); },
      (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)),
    ).finally(() => setSending(false));
  };

  return (
    <div className="hagi-flow__view">
      <StepList run={run} />
      {run.pendingQuestion ? (
        <div className="hagi-flow__question">
          <p className="hagi-flow__eyebrow">{t("Chờ bạn duyệt", "Waiting for you")} · {run.pendingQuestion.label}</p>
          <Markdown className="hagi-flow__question-text" content={run.pendingQuestion.question} />
          <form className="hagi-flow__answer" onSubmit={(e) => { e.preventDefault(); if (answer.trim()) send(); }}>
            <input
              ref={answerRef}
              className="hagi-flow__input"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={t("Trả lời (vd: duyệt, sửa: …, huỷ)", "Answer (e.g. approve, revise: …, cancel)")}
              aria-label={t("Câu trả lời cho cổng duyệt", "Answer to the approval")}
              disabled={sending}
            />
            <button type="submit" className="hagi-flow__btn hagi-flow__btn--primary" disabled={sending || answer.trim() === ""}>
              {t("Tiếp tục", "Continue")}
            </button>
          </form>
          {error ? <p role="alert" className="hagi-flow__error">{error}</p> : null}
        </div>
      ) : null}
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

/** `::graph-run{run="…"}` — tên directive giữ như gốc để tin nhắn cũ vẫn hiện. */
export function FlowRunCard({ attributes }: PluginMessageDirectiveProps) {
  const t = useT();
  const on = useFlowsOn();
  const runId = RUN_ID.test(attributes.run ?? "") ? attributes.run! : null;
  const rpc = useRpc<typeof rpcContract>();
  const primary = usePrimaryCard(runId);
  const [run, setRun] = useState<RunDto | null | undefined>(undefined);
  const [inline, setInline] = useState(false);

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

  const done = run.nodeRuns.filter((s) => s.status === "done").length;
  const full = primary && !isLive(run);
  return (
    <div className="hagi-flow__card" aria-label={`Flow ${run.graph.name}`}>
      <div className="hagi-flow__head">
        <span className="hagi-flow__name">{run.graph.name}</span>
        <span className="hagi-flow__status" data-status={run.status}>
          {runStatusText(t, run.status)} · {done} {t("bước xong", "steps done")}
          {isLive(run) ? ` · ${t("theo dõi ở trên ô soạn", "live above the composer")}` : ""}
        </span>
        {primary && run.pendingQuestion ? (
          <button
            type="button"
            className="hagi-flow__btn hagi-flow__btn--primary"
            // Không có banner nào giữ run này (thread khác): mở ô trả lời ngay trong thẻ.
            onClick={() => { if (!requestRunFocus(run.id)) setInline(true); }}
          >
            {t("Trả lời", "Answer")}
          </button>
        ) : null}
      </div>
      {full || (inline && run.pendingQuestion) ? <RunView run={run} refetch={refetch} focusToken={inline ? 1 : 0} /> : null}
    </div>
  );
}
