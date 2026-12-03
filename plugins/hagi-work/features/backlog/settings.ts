// Cài đặt token GitHub của Backlog (kéo issue mở). Năm cặp ô: githubOwner1..5 (tên owner) và githubToken1..5 (token, secret).
// Key giữ nguyên từ tính năng Việc cũ để người dùng không phải khai lại.
import { pick, type Lang } from "../../i18n";
import { tokenMap } from "./lib/tokens";

type Slot = 1 | 2 | 3 | 4 | 5;
const SLOTS: Slot[] = [1, 2, 3, 4, 5];
export type GithubConfig = { [N in Slot as `githubOwner${N}`]?: string } & { [N in Slot as `githubToken${N}`]?: string } & { backlogCreateIssues?: boolean };

// Token theo owner: cặp nào thiếu owner hoặc token thì bỏ qua.
export const tokensOf = (cfg: GithubConfig) => tokenMap(SLOTS.map((n) => ({ owner: cfg[`githubOwner${n}`], token: cfg[`githubToken${n}`] })));

const owner = (l: Lang, n: Slot) => ({
  type: "string" as const,
  label: pick(l, { vi: `Owner GitHub ${n}`, en: `GitHub owner ${n}` }),
  description:
    n === 1
      ? pick(l, { vi: "Tên owner GitHub, ví dụ prj88-hub. Để trống nếu không dùng ô này.", en: "GitHub owner name, e.g. prj88-hub. Leave empty if unused." })
      : pick(l, { vi: "Tên owner GitHub. Để trống nếu không dùng ô này.", en: "GitHub owner name. Leave empty if unused." }),
  default: "",
});
const token = (l: Lang, n: Slot) => ({
  type: "string" as const,
  label: pick(l, { vi: `Token của owner ${n}`, en: `Token for owner ${n}` }),
  description: pick(l, { vi: "Token GitHub của owner ở ô trên. Lưu kín, không hiện lại.", en: "GitHub token for the owner above. Stored secretly, never shown again." }),
  secret: true as const,
});

/** Cài đặt của Backlog. Trả về mô tả để server.ts gộp chung một lần define. */
export function githubSettings(l: Lang) {
  return {
    backlogCreateIssues: {
      type: "boolean" as const,
      label: pick(l, { vi: "Backlog: cho tạo issue GitHub", en: "Backlog: allow creating GitHub issues" }),
      description: pick(l, {
        vi: "Bật thì thẻ task có nút 'Tạo issue GitHub' (ghi ra GitHub, cần token có quyền ghi issue của repo). Mặc định tắt: chỉ kéo issue về, không ghi gì ra ngoài.",
        en: "When on, task cards get a 'Create GitHub issue' button (writes to GitHub; the token needs permission to write issues on the repo). Off by default: issues are only pulled, nothing is written out.",
      }),
      default: false,
    },
    githubOwner1: owner(l, 1),
    githubToken1: token(l, 1),
    githubOwner2: owner(l, 2),
    githubToken2: token(l, 2),
    githubOwner3: owner(l, 3),
    githubToken3: token(l, 3),
    githubOwner4: owner(l, 4),
    githubToken4: token(l, 4),
    githubOwner5: owner(l, 5),
    githubToken5: token(l, 5),
  } as const;
}
