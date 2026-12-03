import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { OptimizerSettingsForm } from "./features/prompt-optimizer/settings-form";

export default definePluginApp((app) => {
  // Form cài đặt của Ledger (trừ ngôn ngữ do BB vẽ). Tiêu đề nằm trong từng khung nên không truyền title.
  app.slots.settingsSection({ id: "prompt-optimizer-model", component: OptimizerSettingsForm });
});
