// Gọi GitHub REST cho việc đồng bộ issue. Token chỉ đi trong header, không bao giờ vào thông báo lỗi.
import type { GhIssue } from "./reconcile";

const API = "https://api.github.com";

export class GithubError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function call<T>(token: string, method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "hagi-work",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new GithubError(res.status, `GitHub ${method} ${path.split("?")[0]} → HTTP ${res.status}`);
  return (await res.json()) as T;
}

type RawIssue = { number: number; title: string; body: string | null; html_url: string; state: string; pull_request?: unknown };

/** Mọi issue đang mở (không gồm pull request). Dừng sau 10 trang để một lần chạy không kéo dài vô hạn. */
export async function listOpenIssues(repo: string, token: string): Promise<GhIssue[]> {
  const out: GhIssue[] = [];
  for (let page = 1; page <= 10; page++) {
    const rows = await call<RawIssue[]>(token, "GET", `/repos/${repo}/issues?state=open&per_page=100&page=${page}`);
    for (const r of rows) {
      if (r.pull_request) continue;
      out.push({ number: r.number, title: r.title, body: r.body ?? "", url: r.html_url });
    }
    if (rows.length < 100) break;
  }
  return out;
}

/** Trạng thái thật của một issue, null nếu không tìm thấy (404). */
export async function getIssueState(repo: string, token: string, number: number): Promise<"open" | "closed" | null> {
  try {
    const r = await call<RawIssue>(token, "GET", `/repos/${repo}/issues/${number}`);
    return r.state === "closed" ? "closed" : "open";
  } catch (e) {
    if (e instanceof GithubError && e.status === 404) return null;
    throw e;
  }
}

export async function setIssueState(repo: string, token: string, number: number, state: "open" | "closed"): Promise<void> {
  await call<RawIssue>(token, "PATCH", `/repos/${repo}/issues/${number}`, { state });
}
