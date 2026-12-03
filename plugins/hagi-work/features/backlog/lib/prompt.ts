// Tin nhắn đầu tiên agent nhận cho một task. Chữ cho agent đọc viết tiếng Anh.
import type { BacklogTask } from "../contract";

const PRIORITY_TEXT: Record<"high" | "medium" | "low", string> = { high: "high", medium: "medium", low: "low" };

/** Có runId thì dặn agent báo trạng thái qua tool backlog_report bằng đúng run đó. */
export function buildPrompt(task: BacklogTask, language: string, runId?: number): string {
  const lines: string[] = [`Backlog task #${task.id}: ${task.title}`, ""];
  const facts = [
    task.priority ? `Priority: ${PRIORITY_TEXT[task.priority]}` : null,
    task.due ? `Due: ${task.due}` : null,
    task.tags.length > 0 ? `Tags: ${task.tags.join(", ")}` : null,
  ].filter((f): f is string => f !== null);
  if (facts.length > 0) lines.push(...facts, "");
  lines.push(`Done when: ${task.doneWhen?.trim() || "not set. Work out a clear result first and say it in your first reply."}`);
  if (task.notes?.trim()) lines.push("", "Notes:", task.notes.trim());
  if (runId !== undefined) {
    lines.push(
      "",
      `Report progress with the backlog_report tool and runId ${runId}. Use state "needs_you" when you need the user, "waiting" when someone else must act, "failed" if you cannot finish, and "done" with a short summary once Done when is met.`,
    );
  }
  lines.push("", `Write everything the user reads in ${language}.`);
  return lines.join("\n");
}
