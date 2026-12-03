import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { languageSetting } from "./i18n";

export default async function plugin(bb: BbPluginApi) {
  bb.log.info("loaded");
  // Mỗi tính năng = một công tắc boolean, mặc định tắt. Thêm vào đây rồi ghi vào catalog/hagi-ledger.md.
  // Ngôn ngữ khai báo trước mọi công tắc. Tính năng mới: giữ handle này, đọc tiếng bằng toLang((await handle.get()).language).
  bb.settings.define(languageSetting);
  bb.settings.define({});
}
