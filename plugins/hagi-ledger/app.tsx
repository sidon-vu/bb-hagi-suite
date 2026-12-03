import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { OptimizerModelSection } from "./features/prompt-optimizer/model-section";

export default definePluginApp((app) => {
  // Tiêu đề nằm trong component (để đổi theo ngôn ngữ), nên không truyền title ở đây.
  app.slots.settingsSection({ id: "prompt-optimizer-model", component: OptimizerModelSection });
});
