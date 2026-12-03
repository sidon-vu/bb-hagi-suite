// Tin nhắn đầu tiên agent nhận cho một task. Chữ cho agent đọc viết tiếng Anh.
import type { BacklogTask } from "../contract";

const PRIORITY_TEXT: Record<"high" | "medium" | "low", string> = { high: "high", medium: "medium", low: "low" };

export function buildPrompt(task: BacklogTask, language: string): string {
  const lines: string[] = [`Backlog task #${task.id}: ${task.title}`, ""];
  const facts = [
    task.priority ? `Priority: ${PRIORITY_TEXT[task.priority]}` : null,
    task.due ? `Due: ${task.due}` : null,
    task.tags.length > 0 ? `Tags: ${task.tags.join(", ")}` : null,
  ].filter((f): f is string => f !== null);
  if (facts.length > 0) lines.push(...facts, "");
  lines.push(`Done when: ${task.doneWhen?.trim() || "not set. Work out a clear result first and say it in your first reply."}`);
  if (task.notes?.trim()) lines.push("", "Notes:", task.notes.trim());
  lines.push("", `Write everything the user reads in ${language}.`);
  return lines.join("\n");
}
