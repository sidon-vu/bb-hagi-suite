import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { registerFlows } from "./features/flows/server";
import { registerBacklog } from "./features/backlog/server";
import { githubSettings } from "./features/backlog/settings";
import { languageSetting, pick, toLang, type Lang } from "./i18n";

export default async function plugin(bb: BbPluginApi) {
  bb.log.info("loaded");
  // Ngôn ngữ khai báo trước để tên các công tắc bên dưới theo đúng tiếng (đổi tiếng → reload mới đổi tên công tắc).
  const langSettings = bb.settings.define(languageSetting);
  let lang: Lang = toLang((await langSettings.get()).language);
  langSettings.onChange((next) => { lang = toLang(next.language); });
  const l = lang;
  // Mỗi tính năng = một công tắc boolean, mặc định tắt. Thêm vào đây rồi ghi vào catalog/hagi-work.md.
  const settings = bb.settings.define({
    flows: {
      type: "boolean",
      label: pick(l, { vi: "Flow (chạy theo bước)", en: "Flow (step-by-step runs)" }),
      description: pick(l, {
        vi: "Chạy flow nhiều bước, mỗi bước là một thread agent; có cổng duyệt, vòng lặp, chạy tiếp sau khi khởi động lại. Tool hagi_flow_*, lệnh `bb hagi-flow`. Bật/tắt xong chạy `bb plugin reload hagi-work`.",
        en: "Multi-step flows, each step an agent thread; approval gates, loops, resume after restart. Tools hagi_flow_*, command `bb hagi-flow`. Run `bb plugin reload hagi-work` after switching.",
      }),
      default: false,
    },
    backlog: {
      type: "boolean",
      label: pick(l, { vi: "Backlog (agent nhận việc)", en: "Backlog (agents take tasks)" }),
      description: pick(l, {
        vi: "Backlog: bảng 5 cột ở thanh trái (thêm/sửa/xoá task, kéo issue GitHub mở). Agent nhận task bằng tool backlog_next, báo kết quả bằng backlog_report; ghi run và model đã chọn. Bật/tắt xong chạy `bb plugin reload hagi-work`.",
        en: "Backlog: a 5-column board in the sidebar (add/edit/delete tasks, pull open GitHub issues). Agents take tasks with the backlog_next tool and report with backlog_report; runs and chosen models are recorded. Run `bb plugin reload hagi-work` after switching.",
      }),
      default: false,
    },
    ...githubSettings(l),
  });
  // Đăng ký lúc nạp: tắt thì không có tool/lệnh/dịch vụ nào chạy. shortcut: đổi công tắc cần reload, đủ cho 1 người dùng.
  const flows = (await settings.get()).flows === true ? registerFlows(bb, () => lang) : null;
  // Backlog chạy task qua Flow khi cả hai công tắc bật.
  if ((await settings.get()).backlog === true) registerBacklog(bb, () => lang, () => settings.get(), flows);
}
