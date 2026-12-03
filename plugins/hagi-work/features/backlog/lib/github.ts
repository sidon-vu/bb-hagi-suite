// Gọi GitHub REST để kéo issue mở vào Backlog (chỉ đọc, không đóng/mở issue). Token chỉ đi trong header, không bao giờ vào thông báo lỗi.
import type { IssueRef } from "./tasks";

const API = "https://api.github.com";

export class GithubError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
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

/** Tạo issue mới (ghi ra ngoài: chỉ gọi khi người dùng bấm và công tắc bật). 403/404 thường là token thiếu quyền ghi issue của repo. */
export async function createIssue(repo: string, token: string, title: string, body: string): Promise<{ number: number; url: string }> {
  const res = await fetch(`${API}/repos/${repo}/issues`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "hagi-work",
    },
    body: JSON.stringify({ title, body }),
  });
  if (!res.ok) throw new GithubError(res.status, `GitHub POST /repos/${repo}/issues → HTTP ${res.status}`);
  const j = (await res.json()) as { number: number; html_url: string };
  return { number: j.number, url: j.html_url };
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
