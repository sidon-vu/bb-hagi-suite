// Gọi GitHub REST để kéo issue mở vào Backlog (chỉ đọc, không đóng/mở issue). Token chỉ đi trong header, không bao giờ vào thông báo lỗi.
import type { IssueRef } from "./tasks";

const API = "https://api.github.com";

export class GithubError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function get<T>(token: string, path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "hagi-work",
    },
  });
  if (!res.ok) throw new GithubError(res.status, `GitHub GET ${path.split("?")[0]} → HTTP ${res.status}`);
  return (await res.json()) as T;
}

type RawIssue = { number: number; title: string; body: string | null; html_url: string; pull_request?: unknown };

/** Mọi issue đang mở (không gồm pull request). Dừng sau 10 trang để một lần chạy không kéo dài vô hạn. */
export async function listOpenIssues(repo: string, token: string): Promise<IssueRef[]> {
  const out: IssueRef[] = [];
  for (let page = 1; page <= 10; page++) {
    const rows = await get<RawIssue[]>(token, `/repos/${repo}/issues?state=open&per_page=100&page=${page}`);
    for (const r of rows) {
      if (r.pull_request) continue;
      out.push({ number: r.number, title: r.title, body: r.body ?? "", url: r.html_url });
    }
    if (rows.length < 100) break;
  }
  return out;
}
