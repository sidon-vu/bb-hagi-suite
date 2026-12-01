// Nút trả lời cho cổng duyệt: mỗi nhánh có điều kiện trên câu trả lời thành một nút.
// Bấm nút = gửi đúng giá trị nhánh cần; nhãn hiện tiếng Việt khi chọn vi.
import type { Lang } from "../../../i18n";

type Edge = { from: string; to: string; label?: string; when?: { source?: string; key?: string; op?: string; value?: string } | null };

export type GateChoice = { value: string; label: string };

/** Nhãn tiếng Việt cho các giá trị nhánh hay gặp trong flow mẫu. Lạ thì giữ nguyên. */
const VI: Record<string, string> = {
  APPROVE: "Duyệt", APPROVED: "Duyệt", OK: "Ổn", YES: "Có", NO: "Không", TRUE: "Có", FALSE: "Không",
  REWORK: "Làm lại", REJECT: "Từ chối", REJECTED: "Từ chối", REFUSE: "Từ chối làm", BLOCK: "Chặn",
  DONE: "Xong", CONTINUE: "Tiếp tục", READY: "Sẵn sàng", FIX_FIRST: "Sửa trước", NEEDS_INFO: "Cần thêm thông tin",
  STUCK: "Bị kẹt", ESCALATED: "Chuyển lên trên", HANDOFF: "Bàn giao", REVIEW: "Xem lại", ANSWER: "Trả lời",
  QUESTION: "Hỏi thêm", GREEN: "Đạt", RED: "Không đạt", PASS: "Đạt", FAIL: "Không đạt", SOLID: "Chắc chắn",
  THIN: "Còn mỏng", HOLDS: "Đứng vững", ENOUGH: "Đủ rồi", BROKEN: "Hỏng", BUG: "Lỗi", FEATURE: "Tính năng",
  DOCS: "Tài liệu", CODE: "Code", CHECKS: "Kiểm tra", OPEN: "Còn mở", RESOLVED: "Đã xong", SAFE: "An toàn", ACT: "Làm",
};

/** Các nhánh đi ra từ cổng `nodeId` mà rẽ theo chữ trả lời (equals/contains). Trùng giá trị thì gộp. */
export function gateChoices(edges: readonly Edge[], nodeId: string, lang: Lang): GateChoice[] {
  const seen = new Set<string>();
  const out: GateChoice[] = [];
  for (const edge of edges) {
    const w = edge.when;
    if (edge.from !== nodeId || !w || (w.source ?? "output") !== "output") continue;
    if (w.key && w.key !== nodeId) continue; // đọc chữ của node khác, không phải câu trả lời
    if (w.op !== "equals" && w.op !== "contains") continue;
    const value = (w.value ?? "").trim();
    if (!value || seen.has(value.toLowerCase())) continue;
    seen.add(value.toLowerCase());
    const label = lang === "vi" ? (VI[value.toUpperCase()] ?? edge.label ?? value) : (edge.label || value);
    out.push({ value, label: label || value });
  }
  return out;
}
