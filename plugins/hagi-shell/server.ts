import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { languageSetting, toLang, type Text } from "./i18n";

export default async function plugin(bb: BbPluginApi) {
  bb.log.info("loaded");
  // Ngôn ngữ khai báo trước; tên cài đặt bên dưới theo tiếng lúc nạp (đổi tiếng → reload).
  const lang = toLang((await bb.settings.define(languageSetting).get()).language);
  const p = (text: Text) => text[lang];
  // Mỗi tính năng = một công tắc boolean, mặc định tắt. Ghi vào catalog/hagi-shell.md.
  // Ô số: 0 = theo preset. Giá trị preset nằm trong features/presets.ts (đồng bộ với mô tả dưới đây).
  const num = (label: Text, description: Text, max: number) => ({
    type: "number" as const,
    label: p(label),
    description: p(description),
    default: 0,
    experimental_schema: z.number().int().min(0).max(max),
  });
  bb.settings.define({
    threadTabsEnabled: {
      type: "boolean",
      label: p({ vi: "Dải tab thread trên cùng", en: "Thread tab strip" }),
      description: p({
        vi: "Tab các thread cùng dự án ngay dưới header. Tắt = không hiện.",
        en: "Tabs for the project's threads right under the header. Off = hidden.",
      }),
      default: false,
    },
    environmentCardEnabled: {
      type: "boolean",
      label: p({ vi: "Thẻ Environment: harness·model, tasks, terminal, notepad", en: "Environment card: harness·model, tasks, terminals, notepad" }),
      description: p({
        vi: "Thêm vào thẻ nổi góc phải thread: harness · model (bấm xem usage tài khoản), background tasks, terminal đang mở, notepad. Git, PR, máy, thư mục BB đã có sẵn. Tắt = không hiện.",
        en: "Adds to the thread's upper-right card: harness · model (click for account usage), background tasks, open terminals, notepad. Git, PR, machine, folder are already in BB's card. Off = hidden.",
      }),
      default: false,
    },
    preset: {
      type: "select",
      label: p({ vi: "Preset giao diện", en: "Layout preset" }),
      description: p({
        vi: "Bộ số có sẵn. Chỉ có tác dụng khi bật công tắc bên dưới.",
        en: "Ready-made values. Only applies when a switch below is on.",
      }),
      default: "comfortable",
      options: ["compact", "comfortable", "wide"],
      experimental_optionLabels: {
        compact: p({ vi: "Gọn (chat 60%, chữ 92%)", en: "Compact (chat 60%, text 92%)" }),
        comfortable: p({ vi: "Vừa (chat 72%, chữ 100%)", en: "Comfortable (chat 72%, text 100%)" }),
        wide: p({ vi: "Rộng (chat 88%, chữ 108%)", en: "Wide (chat 88%, text 108%)" }),
      },
    },
    chatWidthEnabled: {
      type: "boolean",
      label: p({ vi: "Chỉnh độ rộng khung chat", en: "Adjust chat width" }),
      description: p({
        vi: "Tắt = BB giữ nguyên. Chỉ áp dụng khi màn hình từ 768px.",
        en: "Off = BB unchanged. Only applies on screens 768px and wider.",
      }),
      default: false,
    },
    chatWidthPercent: num(
      { vi: "Độ rộng chat (% khung)", en: "Chat width (% of pane)" },
      { vi: "0 = theo preset. Nhập 1-100 để ghi đè.", en: "0 = use preset. Enter 1-100 to override." },
      100,
    ),
    chatWidthMaxRem: num(
      { vi: "Chat rộng tối đa (rem)", en: "Max chat width (rem)" },
      {
        vi: "0 = theo preset (56 / 72 / 96). 1 rem ≈ 1 cỡ chữ, nhập 80 ≈ 1280px.",
        en: "0 = use preset (56 / 72 / 96). 1 rem ≈ one text size; 80 ≈ 1280px.",
      },
      200,
    ),
    fontScaleEnabled: {
      type: "boolean",
      label: p({ vi: "Cỡ chữ co giãn theo màn hình", en: "Text size follows window width" }),
      description: p({
        vi: "Chữ to dần khi cửa sổ rộng, nhỏ lại khi hẹp (±15%). Tắt = BB giữ nguyên.",
        en: "Text grows in wide windows and shrinks in narrow ones (±15%). Off = BB unchanged.",
      }),
      default: false,
    },
    fontScalePercent: num(
      { vi: "Cỡ chữ (%)", en: "Text size (%)" },
      { vi: "0 = theo preset (92 / 100 / 108). Nhập 110 = to hơn 10%.", en: "0 = use preset (92 / 100 / 108). 110 = 10% larger." },
      150,
    ),
  });
}
