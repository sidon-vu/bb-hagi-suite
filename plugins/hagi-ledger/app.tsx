import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { OptimizerSettingsForm } from "./features/prompt-optimizer/settings-form";

export default definePluginApp((app) => {
  // Toàn bộ cài đặt của Ledger, kể cả ngôn ngữ. Tiêu đề nằm trong từng khung nên không truyền title.
  app.slots.settingsSection({ id: "prompt-optimizer-model", component: OptimizerSettingsForm });
});
