// Logic thuần của Backlog, không I/O: cột trên bảng và quy tắc chọn model cho task.
import type { BacklogTask, Lane, RunState, TaskStatus } from "../contract";

/** Cột của một task. Run (agent báo) chỉ có tiếng nói khi task đang `doing`; người dùng đặt todo/waiting/done thì người dùng thắng. */
export function laneOf(status: TaskStatus, runState: RunState | null): Lane {
  if (status === "done") return "done";
  if (status === "todo") return "queue";
  if (status === "waiting") return "others";
  switch (runState) {
    case "needs_you":
    case "check":
    case "review":
    case "failed":
      return "me";
    case "running":
    case "asking_agent":
      return "work";
    case "waiting":
      return "others";
    default:
      break;
  }
  return "work";
}

export interface ModelRule {
  key: string;
  label: string;
  providerId: string;
  model: string;
  reasoningLevel: string | null;
  /** Không có điều kiện nào = luật mặc định, luôn khớp. */
  when: { priority?: string[]; tags?: string[]; keywords?: string[] };
}

export const DEFAULT_RULES: ModelRule[] = [
  {
    key: "important",
    label: "Important",
    providerId: "claude-code",
    model: "claude-opus-5-5",
    reasoningLevel: "xhigh",
    when: { priority: ["high"], tags: ["important", "strategy"] },
  },
  {
    key: "code",
    label: "Code",
    providerId: "claude-code",
    model: "claude-opus-5-5",
    reasoningLevel: "high",
    when: { keywords: ["code", "bug", "deploy", "api", "script", "plugin", "github", "website", "refactor", "test"] },
  },
  {
    key: "default",
    label: "Regular",
    providerId: "claude-code",
    model: "claude-sonnet-5-5",
    reasoningLevel: "high",
    when: {},
  },
];

const MODEL_LABELS: Record<string, string> = {
  "claude-opus-5-5": "Opus 5.5",
  "claude-sonnet-5-5": "Sonnet 5.5",
  "claude-haiku-5-5": "Haiku 5.5",
  "claude-fable-5-2": "Fable 5.2",
};

export function modelLabel(model: string): string {
  return MODEL_LABELS[model] ?? model.replace(/^.*\//, "");
}

export interface ModelChoice {
  key: string;
  label: string;
  providerId: string;
  model: string;
  reasoningLevel: string | null;
  modelLabel: string;
  /** Lý do bằng chữ đơn giản, hiện trên thẻ task. */
  why: string;
}

/** Luật đầu tiên khớp với task; lý do ghi rõ vì sao. */
export function pickModel(
  task: Pick<BacklogTask, "title" | "doneWhen" | "notes" | "priority" | "tags">,
  rules: readonly ModelRule[] = DEFAULT_RULES,
): ModelChoice {
  const text = ` ${task.title} ${task.doneWhen ?? ""} ${task.notes ?? ""} `.toLowerCase();
  for (const rule of rules) {
    const reasons: string[] = [];
    const w = rule.when;
    if (task.priority !== null && w.priority?.includes(task.priority)) reasons.push(`${task.priority} priority`);
    const tag = task.tags.find((t) => w.tags?.includes(t.toLowerCase()));
    if (tag !== undefined) reasons.push(`tag ${tag}`);
    const word = w.keywords?.find((k) => wordIn(text, k));
    if (word !== undefined) reasons.push(`mentions “${word}”`);
    const isCatchAll = !w.priority?.length && !w.tags?.length && !w.keywords?.length;
    if (reasons.length > 0 || isCatchAll) {
      return {
        key: rule.key,
        label: rule.label,
        providerId: rule.providerId,
        model: rule.model,
        reasoningLevel: rule.reasoningLevel,
        modelLabel: modelLabel(rule.model),
        why: reasons.length > 0 ? reasons.join(", ") : "no special signs",
      };
    }
  }
  // Không có luật nào khớp (rules của người dùng thiếu luật mặc định): dùng luật cuối cùng của DEFAULT_RULES.
  const last = DEFAULT_RULES[DEFAULT_RULES.length - 1]!;
  return { key: last.key, label: last.label, providerId: last.providerId, model: last.model, reasoningLevel: last.reasoningLevel, modelLabel: modelLabel(last.model), why: "no special signs" };
}

/** Từ ngắn kiểu latin (api, pr) phải đứng riêng; từ dài hoặc có dấu (tiếng Việt) thì khớp trong chữ. */
export function wordIn(text: string, word: string): boolean {
  const w = word.trim().toLowerCase();
  if (w === "") return false;
  if (/^[a-z0-9]{1,4}$/.test(w)) return new RegExp(`(^|[^a-z0-9])${w}([^a-z0-9]|$)`).test(text);
  return text.includes(w);
}
