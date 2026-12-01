// Song ngữ Việt / Anh cho mọi plugin hagi-*. BẢN GỐC — sửa ở đây rồi chạy `node scripts/sync-i18n.mjs`.
// Mỗi plugin giữ một bản chép ở plugins/<id>/i18n.ts vì plugin được cài riêng từng thư mục.
//
// Luật: mọi chữ người dùng thấy viết bằng pick(lang, { vi, en }) — thiếu một tiếng là TypeScript báo lỗi.
// Thuật ngữ (thread, flow, agent, run, node, token, model, commit, PR...) giữ tiếng Anh ở cả hai bản.
// Chữ chỉ agent đọc (mô tả tool, chỉ dẫn agent-only, prompt) viết tiếng Anh, không dịch.

export type Lang = "vi" | "en";
/** Một chữ đủ hai tiếng. */
export type Text = { vi: string; en: string };

/** Ô chọn ngôn ngữ, trải vào bb.settings.define. Key `language` giống nhau ở mọi plugin. */
export const languageSetting = {
  language: {
    type: "select" as const,
    label: "Ngôn ngữ / Language",
    description:
      "Chữ hiển thị của plugin. Tên cài đặt đổi theo sau `bb plugin reload`. / Display language. Setting labels follow after `bb plugin reload`.",
    default: "vi",
    options: ["vi", "en"],
    experimental_optionLabels: { vi: "Tiếng Việt", en: "English" },
  },
};

/** Giá trị cài đặt → Lang; lạ hoặc chưa có thì tiếng Việt. */
export const toLang = (value: unknown): Lang => (value === "en" ? "en" : "vi");

export const pick = (lang: Lang, text: Text): string => text[lang];
