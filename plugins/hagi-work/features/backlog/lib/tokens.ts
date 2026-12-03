// Token GitHub theo owner: mỗi cặp (owner, token) là một ô cài đặt. Owner không phân biệt hoa thường.
// Cặp thiếu owner hoặc token thì bỏ qua.
export type TokenSlot = { owner?: string; token?: string };

export function tokenMap(slots: TokenSlot[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of slots) {
    const owner = s.owner?.trim().toLowerCase() ?? "";
    const token = s.token?.trim() ?? "";
    if (owner && token) out.set(owner, token);
  }
  return out;
}

/** Token của owner trong repo `owner/repo`; null nếu repo trống hoặc owner chưa khai token. */
export function tokenFor(tokens: Map<string, string>, repo: string | null): string | null {
  if (!repo) return null;
  return tokens.get(repo.split("/")[0].toLowerCase()) ?? null;
}
