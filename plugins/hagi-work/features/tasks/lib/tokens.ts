// Token GitHub theo owner: mỗi dòng (hoặc cách nhau bằng `;`) một cặp `owner=token`. Owner không phân biệt hoa thường.
// Dòng sai bị bỏ qua, không báo lỗi để không làm hỏng cả bảng.
export function parseTokens(text: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of (text ?? "").split(/[\n;]/)) {
    const eq = part.indexOf("=");
    const owner = part.slice(0, eq).trim().toLowerCase();
    const token = part.slice(eq + 1).trim();
    if (eq > 0 && token && /^[\w.-]+$/.test(owner)) out.set(owner, token);
  }
  return out;
}

/** Token của owner trong repo `owner/repo`; null nếu repo trống hoặc owner chưa khai token. */
export function tokenFor(tokens: Map<string, string>, repo: string | null): string | null {
  if (!repo) return null;
  return tokens.get(repo.split("/")[0].toLowerCase()) ?? null;
}
