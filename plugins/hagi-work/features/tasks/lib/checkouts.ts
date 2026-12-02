// Ghép checkout (máy + folder) của project BB với repo GitHub, rồi gom thành các lựa chọn cho ô chọn trên bảng.
import { githubRepoOf } from "./repo.ts";

export type Checkout = { projectId: string; projectName: string; machine: string | null; repo: string | null };
export type Entry = { id: string; projectId: string; projectName: string; repo: string | null; machines: string[] };

/** Khoá tra cài đặt tay "Project @ máy". */
export const overrideKey = (project: string, machine: string) => `${project.trim()}@${machine.trim()}`.toLowerCase();

/**
 * Cài đặt tay, mỗi cặp cách nhau bằng `;`: `SanTaiKhoan @ mmo = prj88-hub/santaikhoan-web`.
 * Vế phải nhận URL GitHub hoặc owner/repo. Dòng sai bị bỏ qua.
 */
export function parseOverrides(text: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of (text ?? "").split(";")) {
    const eq = part.indexOf("=");
    const at = part.indexOf("@");
    if (eq < 0 || at < 0 || at > eq) continue;
    const value = part.slice(eq + 1).trim();
    const repo = githubRepoOf(value) ?? (/^[\w.-]+\/[\w.-]+$/.test(value) ? value : null);
    if (repo) out.set(overrideKey(part.slice(0, at), part.slice(at + 1, eq)), repo);
  }
  return out;
}

/** Một lựa chọn = một project + một repo (repo null = chỉ việc BB). Các máy cùng repo gom vào một lựa chọn. */
export function groupEntries(list: Checkout[]): Entry[] {
  const out = new Map<string, Entry>();
  for (const c of list) {
    const id = `${c.projectId}|${c.repo ?? ""}`;
    const e = out.get(id) ?? { id, projectId: c.projectId, projectName: c.projectName, repo: c.repo, machines: [] };
    if (c.machine && !e.machines.includes(c.machine)) e.machines.push(c.machine);
    out.set(id, e);
  }
  return [...out.values()];
}
