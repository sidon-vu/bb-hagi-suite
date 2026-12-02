// Quy tắc đồng bộ GitHub Issues ↔ BB Tasks, viết thuần (không gọi mạng, không DB) để test được.
// GitHub thắng khi hai bên khác nhau về tiêu đề, mô tả và trạng thái mở/đóng.
// Đổi trạng thái trên BB (done/canceled) KHÔNG tự đóng issue: chỉ đề xuất, người dùng bấm xác nhận.
// Không import gì để test chạy được bằng `node --test` mà không cần bundler.

export type TaskStatus = "backlog" | "todo" | "in_progress" | "in_review" | "done" | "canceled";

export type GhIssue = { number: number; title: string; body: string; url: string };
export type LinkRow = { repo: string; issueNumber: number; taskId: string; ghState: "open" | "closed" };
export type TaskRow = { id: string; status: TaskStatus; title: string; description: string };

export type SyncPlan = {
  /** Issue mở chưa có task: tạo task mới. */
  create: GhIssue[];
  /** Task đã gắn issue mà tiêu đề/mô tả lệch GitHub: ghi đè theo GitHub. */
  update: { taskId: string; issueNumber: number; title: string; description: string }[];
  /** Issue đang mở trên GitHub nhưng link ghi là đã đóng: mở lại link, đưa task đã đóng về todo. */
  reopen: { taskId: string; issueNumber: number; taskClosed: boolean }[];
  /** Link ghi là mở, nhưng issue không còn trong danh sách mở: hỏi GitHub để biết đã đóng chưa. */
  closeCheck: { taskId: string; issueNumber: number }[];
};

const CLOSED: readonly TaskStatus[] = ["done", "canceled"];

export const isClosedStatus = (status: TaskStatus): boolean => CLOSED.includes(status);

/** Mô tả task có dòng link GitHub ở đầu, để người đọc bấm được và để so sánh lệch. */
export function issueDescription(issue: { url: string; body: string }): string {
  const body = issue.body.replace(/\r\n/g, "\n").trim();
  return body ? `GitHub: ${issue.url}\n\n${body}` : `GitHub: ${issue.url}`;
}

/** Thao tác BB đang chờ người dùng xác nhận trên GitHub, hoặc null nếu hai bên khớp. */
export function pendingAction(status: TaskStatus, ghState: "open" | "closed" | null): "close" | "reopen" | null {
  if (ghState === "open" && isClosedStatus(status)) return "close";
  if (ghState === "closed" && !isClosedStatus(status)) return "reopen";
  return null;
}

/** planSync: so GitHub (issue đang mở) với link đã lưu và danh sách task của dự án. */
export function planSync(open: GhIssue[], links: LinkRow[], tasks: TaskRow[]): SyncPlan {
  const plan: SyncPlan = { create: [], update: [], reopen: [], closeCheck: [] };
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const linkByNumber = new Map(links.map((link) => [link.issueNumber, link]));
  const openNumbers = new Set(open.map((issue) => issue.number));

  for (const issue of open) {
    const link = linkByNumber.get(issue.number);
    if (!link) {
      plan.create.push(issue);
      continue;
    }
    const task = taskById.get(link.taskId);
    // Task bị xoá trên BB: bỏ qua, không tạo lại (xoá là ý người dùng).
    if (!task) continue;
    if (link.ghState === "closed") {
      plan.reopen.push({ taskId: task.id, issueNumber: issue.number, taskClosed: isClosedStatus(task.status) });
    }
    const description = issueDescription(issue);
    if (task.title !== issue.title || task.description !== description) {
      plan.update.push({ taskId: task.id, issueNumber: issue.number, title: issue.title, description });
    }
  }

  for (const link of links) {
    if (link.ghState !== "open" || openNumbers.has(link.issueNumber)) continue;
    if (!taskById.has(link.taskId)) continue;
    plan.closeCheck.push({ taskId: link.taskId, issueNumber: link.issueNumber });
  }
  return plan;
}

/** Trạng thái BB sau khi GitHub báo issue đã đóng: giữ done/canceled, còn lại thành done. */
export function statusAfterGithubClosed(status: TaskStatus): TaskStatus {
  return isClosedStatus(status) ? status : "done";
}
