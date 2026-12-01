import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { registerFlows } from "./features/flows/server";

export default async function plugin(bb: BbPluginApi) {
  bb.log.info("loaded");
  // Mỗi tính năng = một công tắc boolean, mặc định tắt. Thêm vào đây rồi ghi vào catalog/hagi-work.md.
  const settings = bb.settings.define({
    flows: {
      type: "boolean",
      label: "Flow (luồng chạy theo bước)",
      description: "Chạy flow nhiều bước, mỗi bước là một thread agent; có cổng duyệt, vòng lặp, chạy tiếp sau khi khởi động lại. Tool hagi_flow_*, lệnh `bb hagi-flow`. Bật/tắt xong chạy `bb plugin reload hagi-work`.",
      default: false,
    },
  });
  // Đăng ký lúc nạp: tắt thì không có tool/lệnh/dịch vụ nào chạy. shortcut: đổi công tắc cần reload, đủ cho 1 người dùng.
  if ((await settings.get()).flows === true) registerFlows(bb);
}
