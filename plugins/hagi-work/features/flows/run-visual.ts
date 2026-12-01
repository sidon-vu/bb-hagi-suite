// Từ run → trạng thái vẽ trên sơ đồ. Chép từ graph-studio components/graph-studio-panel.tsx (MIT, sajov 532ed9f):
// statusesFromRun, useNow, travelledEdges, liveEdges.
import { useEffect, useState } from "react";
import type { RunDto } from "./server";
import { START_NODE, edgeKey } from "./lib/graph";
import { now as edgesTakenNow } from "./lib/edge-state";
import type { NodeVisualStatus } from "./graph-canvas";

/** Lượt chạy mới nhất của mỗi node quyết định màu trên sơ đồ. */
export function statusesFromRun(run: RunDto | null): Record<string, NodeVisualStatus> {
  if (!run) return {};
  const out: Record<string, NodeVisualStatus> = {};
  for (const nodeRun of run.nodeRuns) {
    out[nodeRun.nodeId] =
      nodeRun.status === "running" ? "running" : nodeRun.status === "failed" ? "failed" : nodeRun.status === "done" ? "done" : "idle";
  }
  // Node duyệt (human) không có nodeRun: đã đi qua rồi thì tính là xong, không để hiện "chưa chạy".
  for (const [nodeId, count] of Object.entries(run.state.visits ?? {})) if (count > 0 && !out[nodeId]) out[nodeId] = "done";
  if (run.pendingQuestion) out[run.pendingQuestion.nodeId] = "waiting";
  return out;
}

/** Đồng hồ chạy khi còn việc đang làm. Tin realtime chỉ đến khi run đổi, nên bộ đếm một bước dài sẽ đứng nếu thiếu cái này. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

/** Cạnh run đã đi qua: đích có lượt chạy, và nguồn cũng có (trừ Start). */
export function travelledEdges(run: RunDto | null): Set<string> {
  if (!run) return new Set();
  const attempted = new Set(run.nodeRuns.map((nodeRun) => nodeRun.nodeId));
  const keys = new Set<string>();
  for (const edge of run.graph.edges) {
    if (!attempted.has(edge.to)) continue;
    if (edge.from !== START_NODE && !attempted.has(edge.from)) continue;
    keys.add(edgeKey(edge));
  }
  return keys;
}

/** Cạnh đang đi vào một bước đang chạy. */
export function liveEdges(run: RunDto | null): Set<string> {
  return run ? edgesTakenNow(run) : new Set();
}
