import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { registerFlows } from "./features/flows/server";
import { registerTasks, tasksSettings } from "./features/tasks/server";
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
    ...tasksSettings(l),
  });
  // Đăng ký lúc nạp: tắt thì không có tool/lệnh/dịch vụ nào chạy. shortcut: đổi công tắc cần reload, đủ cho 1 người dùng.
  if ((await settings.get()).flows === true) registerFlows(bb, () => lang);
  if ((await settings.get()).tasks === true) registerTasks(bb, () => lang, () => settings.get());
}
