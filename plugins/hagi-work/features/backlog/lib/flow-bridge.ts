// Phần của Flow mà Backlog dùng. registerFlows trả về đúng hình này; công tắc `flows` tắt thì Backlog nhận null.
import type { FlowRunInfo } from "./logic";

export interface FlowBridge {
  /** Flow chạy được: của người dùng rồi tới flow mẫu. */
  graphs(): { id: string; name: string }[];
  /** Bắt đầu một run, trả id run. Cần thread cha (worker kế thừa môi trường của nó). */
  startRun(args: { graphId: string; input: string; threadId: string; projectId: string | null }): Promise<string>;
  /** Trạng thái run; null nếu run đã bị xoá. */
  runInfo(runId: string): FlowRunInfo | null;
}
